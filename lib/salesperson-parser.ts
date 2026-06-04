// Parser for SalespersonSales_NEW.csv with caching

export interface SalespersonMonthlyRecord {
  salespersonCode: string
  salespersonName: string
  teamCode: string
  bu: string
  year: number
  month: number
  salesAmount: number
  totalCost: number
  invoiceCount: number
  grossProfit: number
  marginPct: number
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

let cached: SalespersonMonthlyRecord[] | null = null // updated: 2026-05-13

export async function loadSalespersonCSV(): Promise<SalespersonMonthlyRecord[]> {
  if (cached) return cached

  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/SalespersonSales_NEW.csv")
  const lines = splitCSVRows(raw)
  const header = parseCSVLine(lines[0])
  const idx: Record<string, number> = {}
  header.forEach((h, i) => { idx[h.replace(/^\uFEFF/, "").trim()] = i })

  const records: SalespersonMonthlyRecord[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    const year = parseInt(cols[idx["Year"]] || "0")
    const month = parseInt(cols[idx["Month"]] || "0")
    if (!year || !month) continue
    records.push({
      salespersonCode: (cols[idx["SP_Code"]] ?? cols[idx["Salesperson_Code"]] ?? "").trim(),
      salespersonName: (cols[idx["SP_Name"]] ?? cols[idx["Salesperson_Name"]] ?? "").trim(),
      teamCode: (cols[idx["Team_Code"]] || "").trim(),
      bu: (cols[idx["BU"]] || "").trim(),
      year,
      month,
      salesAmount: parseFloat(cols[idx["Sales_Amount"]] || "0") || 0,
      totalCost: parseFloat(cols[idx["Total_Cost"]] || "0") || 0,
      invoiceCount: parseInt(cols[idx["Invoice_Count"]] || "0") || 0,
      grossProfit: parseFloat(cols[idx["Gross_Profit"]] || "0") || 0,
      marginPct: parseFloat(cols[idx["Margin_Pct"]] || "0") || 0,
    })
  }

  cached = records
  return records
}

export function getSalespersonYears(records: SalespersonMonthlyRecord[]): number[] {
  return [...new Set(records.map(r => r.year))].sort((a, b) => a - b)
}

export function getSalespersonsByBU(
  records: SalespersonMonthlyRecord[],
  bu: string,
  year: number
): Array<{
  code: string
  name: string
  monthlySales: number[]
  monthlyCost: number[]
  ytdSales: number
  ytdCost: number
  ytdGrossProfit: number
  marginPct: number
  invoiceCount: number
}> {
  const byPerson = new Map<string, {
    code: string
    name: string
    monthlySales: number[]
    monthlyCost: number[]
    ytdSales: number
    ytdCost: number
    ytdGrossProfit: number
    invoiceCount: number
  }>()

  for (const r of records) {
    if (r.year !== year || r.bu !== bu) continue
    const key = r.salespersonCode
    if (!byPerson.has(key)) {
      byPerson.set(key, {
        code: r.salespersonCode,
        name: r.salespersonName,
        monthlySales: new Array(12).fill(0),
        monthlyCost: new Array(12).fill(0),
        ytdSales: 0,
        ytdCost: 0,
        ytdGrossProfit: 0,
        invoiceCount: 0,
      })
    }
    const p = byPerson.get(key)!
    const m = r.month - 1
    p.monthlySales[m] += r.salesAmount
    p.monthlyCost[m] += r.totalCost
    p.ytdSales += r.salesAmount
    p.ytdCost += r.totalCost
    p.ytdGrossProfit += r.grossProfit
    p.invoiceCount += r.invoiceCount
  }

  return Array.from(byPerson.values())
    .map(p => ({
      ...p,
      marginPct: p.ytdSales > 0 ? +((p.ytdGrossProfit / p.ytdSales) * 100).toFixed(2) : 0,
    }))
    .sort((a, b) => b.ytdSales - a.ytdSales)
}

export function getBUSummary(
  records: SalespersonMonthlyRecord[],
  year: number
): Array<{
  bu: string
  teamCode: string
  ytdSales: number
  ytdCost: number
  grossProfit: number
  marginPct: number
  salespersonCount: number
  invoiceCount: number
  monthlySales: number[]
}> {
  const byBU = new Map<string, {
    bu: string
    teamCode: string
    ytdSales: number
    ytdCost: number
    grossProfit: number
    invoiceCount: number
    persons: Set<string>
    monthlySales: number[]
  }>()

  for (const r of records) {
    if (r.year !== year) continue
    if (!byBU.has(r.bu)) {
      byBU.set(r.bu, {
        bu: r.bu,
        teamCode: r.teamCode,
        ytdSales: 0,
        ytdCost: 0,
        grossProfit: 0,
        invoiceCount: 0,
        persons: new Set(),
        monthlySales: new Array(12).fill(0),
      })
    }
    const b = byBU.get(r.bu)!
    b.ytdSales += r.salesAmount
    b.ytdCost += r.totalCost
    b.grossProfit += r.grossProfit
    b.invoiceCount += r.invoiceCount
    b.persons.add(r.salespersonCode)
    b.monthlySales[r.month - 1] += r.salesAmount
  }

  return Array.from(byBU.values())
    .map(b => ({
      bu: b.bu,
      teamCode: b.teamCode,
      ytdSales: b.ytdSales,
      ytdCost: b.ytdCost,
      grossProfit: b.grossProfit,
      marginPct: b.ytdSales > 0 ? +((b.grossProfit / b.ytdSales) * 100).toFixed(2) : 0,
      salespersonCount: b.persons.size,
      invoiceCount: b.invoiceCount,
      monthlySales: b.monthlySales,
    }))
    .sort((a, b) => b.ytdSales - a.ytdSales)
}
