// Master CSV parser with caching for Sale_Revenue_Slim.csv

export interface SalesRecord {
  year: number
  docNo: string
  amount: number
  totalCost: number
  totalDiscount: number
  postingDate: string
  month: number // 1-12
  customerNo: string
  customerNameEN: string
  customerNameTH: string
  salesperson: string
  team: string // raw dimension code e.g. MS-PPA
  bu: string   // mapped BU e.g. PPA
}

// Main BUs - everything else is "Other"
const MAIN_BUS: Record<string, string> = {
  "MS-PPA": "PPA",
  "MS-IIE": "IIE",
  "MS-SBD": "IIE",
  "MS-IIES": "IIS",
  "MS-CPCM": "CPC",
  "MS-LCA": "LCA",
}

export function mapTeamToBU(raw: string): string {
  return MAIN_BUS[raw] || "Other"
}

/** Get the original team code for records in "Other" (for drill-down) */
export function getOtherTeamLabel(raw: string): string {
  if (MAIN_BUS[raw]) return MAIN_BUS[raw]
  return raw || "Unknown"
}
// Check if string contains Thai characters
function hasThai(s: string): boolean {
  return /[\u0e00-\u0e7f]/.test(s)
}
// Treat python-exported NaN/empty placeholders as missing
function isMissing(s: string): boolean {
  const v = (s || "").trim().toLowerCase()
  return !v || v === "nan" || v === "null" || v === "none" || v === "n/a"
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++ }
      else { inQuotes = !inQuotes }
    }
    else if (ch === "," && !inQuotes) { result.push(current.trim()); current = "" }
    else { current += ch }
  }
  result.push(current.trim())
  return result
}

function parsePostingMonth(value: string): number {
  const date = value.trim()
  if (!date) return 0

  const isoMatch = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (isoMatch) return parseInt(isoMatch[2], 10) || 0

  const slashMatch = date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (slashMatch) return parseInt(slashMatch[2], 10) || 0

  const parsed = new Date(date)
  const month = parsed.getMonth() + 1
  return Number.isFinite(parsed.getTime()) ? month : 0
}

// Split CSV into logical rows, respecting quoted multi-line fields
function splitCSVRows(raw: string): string[] {
  const rows: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch === '"') {
      if (inQuotes && raw[i + 1] === '"') { current += '""'; i++ }
      else { inQuotes = !inQuotes; current += ch }
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && raw[i + 1] === "\n") i++
      if (current.trim()) rows.push(current)
      current = ""
    } else {
      current += ch
    }
  }
  if (current.trim()) rows.push(current)
  return rows
}

let cachedRecords: SalesRecord[] | null = null // updated: 2026-05-13
let cachedYears: number[] | null = null

export async function loadMasterCSV(): Promise<SalesRecord[]> {
  if (cachedRecords) return cachedRecords

  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/Sale_Revenue_NEW.csv")
  const lines = splitCSVRows(raw)

  // Parse header to find column indices dynamically
  const header = parseCSVLine(lines[0])
  const idx: Record<string, number> = {}
  const targetCols = [
    "Year", "No_", "Amount", "TotalCost", "TotalDiscount",
    "Posting Date", "Sell-to Customer No_", "NameE",
    "Salesperson Code", "Shortcut Dimension 1 Code",
    "Bill-to Name", "Sell-to Customer Name"
  ]
  header.forEach((h, i) => {
    const clean = h.replace(/^\uFEFF/, "").trim()
    if (targetCols.includes(clean)) idx[clean] = i
  })

  // First pass: collect English names by customerNo
  const enNameByCustomer: Record<string, string> = {}

  interface RawRow {
    year: number; docNo: string; amount: number; totalCost: number;
    totalDiscount: number; postingDate: string; month: number;
    customerNo: string; nameE: string; sellToName: string; billToName: string;
    salesperson: string; team: string;
  }
  const rawRows: RawRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    const year = parseInt(cols[idx["Year"]] || "0")
    if (!year || year < 2011) continue

    const amount = parseFloat(cols[idx["Amount"]] || "0") || 0
    const totalCost = parseFloat(cols[idx["TotalCost"]] || "0") || 0
    const docNo = (cols[idx["No_"]] || "").trim()

    if (amount <= 0) continue
    if (!/^(IV|DN)/.test(docNo)) continue

    const postingDate = (cols[idx["Posting Date"]] || "").trim()
    const month = parsePostingMonth(postingDate)
    if (month < 1 || month > 12) continue

    const customerNo = (cols[idx["Sell-to Customer No_"]] || "").trim()
    const nameE = (cols[idx["NameE"]] || "").trim()
    const sellToName = (cols[idx["Sell-to Customer Name"]] || "").trim()
    const billToName = (cols[idx["Bill-to Name"]] || "").trim()

    // Collect pure English names keyed by customerNo
    if (customerNo && !isMissing(nameE) && !hasThai(nameE)) {
      enNameByCustomer[customerNo] = nameE
    }

    rawRows.push({
      year, docNo, amount, totalCost,
      totalDiscount: parseFloat(cols[idx["TotalDiscount"]] || "0") || 0,
      postingDate, month, customerNo, nameE, sellToName, billToName,
      salesperson: (cols[idx["Salesperson Code"]] || "").trim(),
      team: (cols[idx["Shortcut Dimension 1 Code"]] || "").trim(),
    })
  }

  // Second pass: build records with English name resolution
  const records: SalesRecord[] = []
  for (const r of rawRows) {
    // Priority: NameE (if English) > lookup by customerNo > Sell-to > Bill-to
    let displayName = isMissing(r.nameE) ? "" : r.nameE
    if (!displayName || hasThai(displayName)) {
      displayName = enNameByCustomer[r.customerNo] || ""
    }
    if (!displayName) {
      displayName = (!hasThai(r.sellToName) && !isMissing(r.sellToName) ? r.sellToName : "") ||
                    (!hasThai(r.billToName) && !isMissing(r.billToName) ? r.billToName : "") ||
                    r.sellToName || r.billToName || (r.customerNo ? `Customer ${r.customerNo}` : "Unknown")
    }

    records.push({
      year: r.year,
      docNo: r.docNo,
      amount: r.amount,
      totalCost: r.totalCost,
      totalDiscount: r.totalDiscount,
      postingDate: r.postingDate,
      month: r.month,
      customerNo: r.customerNo,
      customerNameEN: displayName,
      customerNameTH: r.billToName,
      salesperson: r.salesperson,
      team: r.team,
      bu: mapTeamToBU(r.team),
    })
  }

  cachedRecords = records
  cachedYears = [...new Set(records.map(r => r.year))].sort()
  return records
}

export async function getAvailableYears(): Promise<number[]> {
  await loadMasterCSV()
  return cachedYears || []
}
