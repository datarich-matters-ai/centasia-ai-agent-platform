// Parser backed by BalanceSheet_Final.csv (single source of truth).
//
// Columns: AcctGroup, AcctGroup1, No, SectionType, Year, Month,
// NetMovement, Balance, NetMovement_THB, Balance_THB
//
// Balance_THB is sign-corrected (always positive for display).
// Balance Sheet lines (No 1-19) → cumulative balance at end of Month.
// Income Statement lines (No 20-28) → YTD cumulative within the year.

export interface RawRow {
  acctGroup: string
  acctGroup1: string
  no: number
  sectionType: "Balance Sheet" | "Income Statement"
  year: number
  month: number
  balance: number
}

export interface FinancialRecord {
  year: number
  controlAccount: string
  controlName: string
  accountCategory: string
  accountCategoryTH: string
  accountGroup: string
  accountGroupTH: string
  isTotal: boolean
  isSubtotal: boolean
  totalAmount: number
  amountAbs: number
}

// English display labels per `No`
const LABEL_EN: Record<number, string> = {
  1: "Bank Deposit", 2: "Trade Account Receivable", 3: "Inventory", 4: "Other Current Asset",
  5: "Loans Receivable - Directors", 6: "Land", 7: "Building", 8: "Vehicle", 9: "Furniture", 10: "Deposit",
  11: "Trust Receipt", 12: "OD", 13: "Trade Account Payable", 14: "Accrued Expense",
  15: "Short Term Loan", 16: "Lease Agreement",
  17: "Paid-Up Capital", 18: "Retained Earning", 19: "Undistributed Profit",
  20: "Sales", 21: "Other Income", 22: "Cost of Goods Sold",
  23: "Selling Expenses", 24: "Administrative Expenses", 25: "Management Expenses",
  26: "Interest", 27: "Depreciation", 28: "Corporate Income Tax",
}
const LABEL_TH: Record<number, string> = {
  1: "เงินฝากธนาคาร", 2: "ลูกหนี้การค้า", 3: "สินค้าคงเหลือ", 4: "สินทรัพย์หมุนเวียนอื่น",
  5: "เงินให้กู้ยืมกรรมการ", 6: "ที่ดิน", 7: "อาคาร", 8: "ยานพาหนะ", 9: "เครื่องตกแต่ง", 10: "เงินมัดจำ",
  11: "ทรัสต์รีซีท", 12: "เงินเบิกเกินบัญชี", 13: "เจ้าหนี้การค้า", 14: "ค่าใช้จ่ายค้างจ่าย",
  15: "เงินกู้ระยะสั้น", 16: "สัญญาเช่า",
  17: "ทุนจดทะเบียน", 18: "กำไรสะสม", 19: "กำไรยังไม่จัดสรร",
  20: "ขาย", 21: "รายได้อื่น", 22: "ต้นทุนขาย",
  23: "ค่าใช้จ่ายในการขาย", 24: "ค่าใช้จ่ายในการบริหาร", 25: "ค่าใช้จ่ายในการจัดการ",
  26: "ดอกเบี้ย", 27: "ค่าเสื่อมราคา", 28: "ภาษีเงินได้นิติบุคคล",
}

const CURRENT_ASSET_NOS = [1, 2, 3, 4]
const NONCURRENT_ASSET_NOS = [5, 6, 7, 8, 9, 10]
const CURRENT_LIAB_NOS = [11, 12, 13, 14, 15, 16]
const NONCURRENT_LIAB_NOS: number[] = []
const EQUITY_NOS = [17, 18, 19]

function parseCSVLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') q = !q
    else if (ch === "," && !q) { out.push(cur.trim()); cur = "" }
    else cur += ch
  }
  out.push(cur.trim())
  return out
}

let cachedRows: RawRow[] | null = null
let cachedRecordsAnnual: FinancialRecord[] | null = null

export async function loadRawRows(): Promise<RawRow[]> {
  if (cachedRows) return cachedRows
  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/BalanceSheet_Final.csv")
  const lines = raw.split("\n").filter(l => l.trim())
  const header = parseCSVLine(lines[0]).map(h => h.replace(/^\uFEFF/, "").trim())
  const idx: Record<string, number> = {}
  header.forEach((h, i) => { idx[h] = i })

  const rows: RawRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const c = parseCSVLine(lines[i])
    const year = parseInt(c[idx["Year"]] || "0")
    const month = parseInt(c[idx["Month"]] || "0")
    const no = parseInt(c[idx["No"]] || "0")
    if (!year || !month || !no) continue
    rows.push({
      acctGroup: (c[idx["AcctGroup"]] || "").trim(),
      acctGroup1: (c[idx["AcctGroup1"]] || "").trim(),
      no,
      sectionType: ((c[idx["SectionType"]] || "").trim() as RawRow["sectionType"]),
      year, month,
      balance: parseFloat(c[idx["Balance_THB"]] || "0") || 0,
    })
  }
  cachedRows = rows
  return rows
}

function rowsToRecords(rows: RawRow[], year: number, month: number): FinancialRecord[] {
  // Aggregate by No (sum across AcctGroup1 variants like No=15 with two names)
  const byNo: Record<number, { label: string; group: string; amt: number }> = {}
  for (const r of rows) {
    if (r.year !== year || r.month !== month) continue
    const e = byNo[r.no] || { label: LABEL_EN[r.no] || r.acctGroup1, group: r.acctGroup, amt: 0 }
    e.amt += r.balance
    byNo[r.no] = e
  }
  const recs: FinancialRecord[] = []
  Object.entries(byNo).forEach(([noStr, v]) => {
    const no = parseInt(noStr)
    const cat = no <= 10 ? "Assets" : no <= 16 ? "Liabilities" : no <= 19 ? "Equity"
      : no === 20 || no === 21 ? "Revenue" : "Cost & Expenses"
    recs.push({
      year,
      controlAccount: noStr,
      controlName: LABEL_EN[no] || v.label,
      accountCategory: cat,
      accountCategoryTH: cat,
      accountGroup: v.group,
      accountGroupTH: v.group,
      isTotal: false, isSubtotal: false,
      totalAmount: v.amt,
      amountAbs: Math.abs(v.amt),
    })
  })
  return recs
}

export async function loadFinancialCSV(): Promise<FinancialRecord[]> {
  if (cachedRecordsAnnual) return cachedRecordsAnnual
  const rows = await loadRawRows()
  const years = [...new Set(rows.map(r => r.year))]
  const out: FinancialRecord[] = []
  for (const y of years) {
    // pick latest month that has data for that year
    const monthsForYear = [...new Set(rows.filter(r => r.year === y && r.balance !== 0).map(r => r.month))].sort((a, b) => a - b)
    if (monthsForYear.length === 0) continue
    // For full-year snapshot, prefer Month=12 if present, else latest available
    const m = monthsForYear.includes(12) ? 12 : monthsForYear[monthsForYear.length - 1]
    out.push(...rowsToRecords(rows, y, m))
  }
  cachedRecordsAnnual = out
  return out
}

export function getFinancialYears(records: FinancialRecord[]): number[] {
  return [...new Set(records.map(r => r.year))].sort((a, b) => a - b)
}

export interface BSLineItem {
  code: string
  labelEN: string
  labelTH: string
  amount: number
}

export interface BSSection {
  titleEN: string
  titleTH: string
  items: BSLineItem[]
  subtotal: BSLineItem
}

export interface BalanceSheetData {
  year: number
  currentAssets: BSSection
  nonCurrentAssets: BSSection
  totalAssets: number
  currentLiabilities: BSSection
  nonCurrentLiabilities: number
  nonCurrentLiabilitiesLabel: { en: string; th: string }
  totalLiabilities: number
  equity: BSSection
  totalEquity: number
  totalLiabilitiesAndEquity: number
}

function buildSection(records: FinancialRecord[], nos: number[], titleEN: string, titleTH: string, subtotalLabelEN: string, subtotalLabelTH: string): BSSection {
  const items: BSLineItem[] = nos.map(no => {
    const rec = records.find(r => r.controlAccount === no.toString())
    return {
      code: no.toString(),
      labelEN: LABEL_EN[no] || rec?.controlName || `#${no}`,
      labelTH: LABEL_TH[no] || rec?.controlName || `#${no}`,
      amount: rec?.amountAbs || 0,
    }
  }).filter(i => i.amount > 0)
  const subtotal = items.reduce((s, i) => s + i.amount, 0)
  return {
    titleEN, titleTH, items,
    subtotal: { code: `subtotal-${nos.join("-")}`, labelEN: subtotalLabelEN, labelTH: subtotalLabelTH, amount: subtotal },
  }
}

export function getBalanceSheetForYear(records: FinancialRecord[], year: number): BalanceSheetData {
  const yr = records.filter(r => r.year === year)
  const currentAssets = buildSection(yr, CURRENT_ASSET_NOS, "Current Assets", "สินทรัพย์หมุนเวียน", "Total Current Assets", "รวมสินทรัพย์หมุนเวียน")
  const nonCurrentAssets = buildSection(yr, NONCURRENT_ASSET_NOS, "Non-Current Assets", "สินทรัพย์ไม่หมุนเวียน", "Total Non-Current Assets", "รวมสินทรัพย์ไม่หมุนเวียน")
  const currentLiabilities = buildSection(yr, CURRENT_LIAB_NOS, "Current Liabilities", "หนี้สินหมุนเวียน", "Total Current Liabilities", "รวมหนี้สินหมุนเวียน")
  const nonCurrentLiabSection = buildSection(yr, NONCURRENT_LIAB_NOS, "Non-Current Liabilities", "หนี้สินไม่หมุนเวียน", "Total Non-Current Liabilities", "รวมหนี้สินไม่หมุนเวียน")
  const totalAssets = currentAssets.subtotal.amount + nonCurrentAssets.subtotal.amount
  const totalLiabilities = currentLiabilities.subtotal.amount + nonCurrentLiabSection.subtotal.amount
  const equity = buildSection(yr, EQUITY_NOS, "Shareholder's Equity", "ส่วนของผู้ถือหุ้น", "Total Shareholder's Equity", "รวมส่วนของผู้ถือหุ้น")
  const totalEquity = equity.subtotal.amount
  return {
    year,
    currentAssets,
    nonCurrentAssets,
    totalAssets,
    currentLiabilities,
    nonCurrentLiabilities: nonCurrentLiabSection.subtotal.amount,
    nonCurrentLiabilitiesLabel: { en: "Non-Current Liabilities", th: "หนี้สินไม่หมุนเวียน" },
    totalLiabilities,
    equity,
    totalEquity,
    totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
  }
}

export interface PLData {
  year: number
  salesRevenue: number
  salesReturns: number
  salesDiscounts: number
  otherRevenue: number
  totalRevenue: number
  cogs: number
  importExpenses: number
  totalCOGS: number
  grossProfit: number
  grossMargin: number
  sellingExpenses: number
  adminExpenses: number
  totalOpex: number
  operatingProfit: number
  operatingMargin: number
  totalCostAndExpenses: number
  netProfit: number
  netMargin: number
}

export function getPLForYear(records: FinancialRecord[], year: number): PLData {
  const yr = records.filter(r => r.year === year)
  const amt = (no: number) => yr.find(r => r.controlAccount === no.toString())?.amountAbs || 0
  const salesRevenue = amt(20)
  const otherRevenue = amt(21)
  const totalRevenue = salesRevenue + otherRevenue
  const cogs = amt(22)
  const totalCOGS = cogs
  const grossProfit = totalRevenue - totalCOGS
  const sellingExpenses = amt(23)
  const adminExpenses = amt(24)
  const mgmtExpenses = amt(25)
  const interest = amt(26)
  const depreciation = amt(27)
  const tax = amt(28)
  const totalOpex = sellingExpenses + adminExpenses + mgmtExpenses + interest + depreciation
  const operatingProfit = grossProfit - totalOpex
  const totalCostAndExpenses = totalCOGS + totalOpex + tax
  const netProfit = totalRevenue - totalCostAndExpenses
  return {
    year,
    salesRevenue, salesReturns: 0, salesDiscounts: 0, otherRevenue,
    totalRevenue,
    cogs, importExpenses: 0, totalCOGS,
    grossProfit,
    grossMargin: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0,
    sellingExpenses, adminExpenses, totalOpex,
    operatingProfit,
    operatingMargin: totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0,
    totalCostAndExpenses,
    netProfit,
    netMargin: totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0,
  }
}

// Build a synthetic FinancialRecord[] for a specific (year, month) snapshot.
// Used by the monthly/YTD view.
export async function getRecordsForMonth(year: number, month: number): Promise<FinancialRecord[]> {
  const rows = await loadRawRows()
  return rowsToRecords(rows, year, month)
}

export const ACCOUNT_LABELS_EN = LABEL_EN
