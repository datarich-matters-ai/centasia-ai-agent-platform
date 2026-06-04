// Parser for CustomerAging_Clean.csv with caching
import { mapTeamToBU, loadMasterCSV } from "./csv-parser"

// Fallback English names for customers not found in Sales CSV
const FALLBACK_EN_NAMES: Record<string, string> = {
  "CTD-6511": "Sri Trang Gloves (Thailand) PCL",
  "CTD-6184": "KSP Isan Co., Ltd.",
  "ZZD-0001": "Suwit Duangpitchakul",
  "ZZD-0002": "Mook Duangpitchakul",
  "CTD-1058": "Dynamic Chemicals Co., Ltd.",
  "ZZD-0003": "Supoj Duangpitchakul",
  "ZZD-0004": "Sukhum Duangpitchakul",
  "CTD-1266": "Switch & Chemical Ink Co., Ltd.",
  "CZD-0031": "Kitthanet Akarajongvivat",
  "CTD-6513": "Cal-Comp Precision (Thailand) Co., Ltd.",
  "CTD-6508": "Teijin Polyester Co., Ltd.",
  "CTD-3200": "Electrical & Electronics Institute",
  "CTD-4220": "TPM (1980) Co., Ltd.",
  "CTD-1221": "Genesis Balloons Co., Ltd.",
  "CTD-6509": "Ogawa Asia Co., Ltd.",
}

export interface ARAgingRecord {
  customerNo: string
  customerName: string
  buCode: string
  bu: string
  documentNo: string
  date: string
  dueDate: string
  salespersonCode: string
  billingNo: string
  paymentMethod: string
  days0_30: number
  days31_60: number
  days61_90: number
  days91_120: number
  daysOver120: number
  total: number
  daysOverdue: number
  agingBucket: string
  reportDate: string
}

export interface ARAgingSummary {
  totalAR: number
  overdueAmount: number
  notDueAmount: number
  overduePercentage: number
  customerCount: number
  overdueCustomerCount: number
  reportDate: string
  buckets: {
    label: string
    labelTH: string
    amount: number
    count: number
    percentage: number
    color: string
    status: string
    statusTH: string
  }[]
  byBU: {
    bu: string
    totalAR: number
    current: number
    overdue: number
    invoiceCount: number
    customerCount: number
  }[]
  topOverdue: {
    customerName: string
    customerNo: string
    bu: string
    totalOverdue: number
    maxDaysOverdue: number
    invoiceCount: number
  }[]
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') { inQuotes = !inQuotes }
    else if (line[i] === "," && !inQuotes) { result.push(current.trim()); current = "" }
    else { current += line[i] }
  }
  result.push(current.trim())
  return result
}

let cached: ARAgingRecord[] | null = null

export async function loadARAgingCSV(): Promise<ARAgingRecord[]> {
  if (cached) return cached

  // Build English name map from Sales CSV
  const salesRecords = await loadMasterCSV()
  const enNameMap: Record<string, string> = {}
  for (const sr of salesRecords) {
    if (sr.customerNo && sr.customerNameEN && !enNameMap[sr.customerNo]) {
      enNameMap[sr.customerNo] = sr.customerNameEN
    }
  }

  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/CustomerAging_NEW.csv")
  const lines = raw.split("\n").filter(l => l.trim())

  const header = parseCSVLine(lines[0])
  const idx: Record<string, number> = {}
  header.forEach((h, i) => {
    idx[h.replace(/^\uFEFF/, "").trim()] = i
  })

  const hasEnCol = idx["Customer_Name_EN"] !== undefined

  const records: ARAgingRecord[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    if (cols.length < 10) continue

    const total = parseFloat(cols[idx["Total"]] || "0") || 0
    if (total === 0) continue

    const buCode = (cols[idx["BU_Code"]] || "").trim()
    const customerNo = (cols[idx["Customer_No"]] || "").trim()
    const thaiName = (cols[idx["Customer_Name"]] || "").trim()
    const enFromCsv = hasEnCol ? (cols[idx["Customer_Name_EN"]] || "").trim() : ""
    // Priority: CSV English name > Sales CSV English name > Fallback mapping > Thai name
    const customerName = enFromCsv || enNameMap[customerNo] || FALLBACK_EN_NAMES[customerNo] || thaiName

    records.push({
      customerNo,
      customerName,
      buCode,
      bu: mapTeamToBU(buCode),
      documentNo: (cols[idx["Document_No"]] || "").trim(),
      date: (cols[idx["Date"]] || "").trim(),
      dueDate: (cols[idx["Due_Date"]] || "").trim(),
      salespersonCode: (cols[idx["Salesperson_Code"]] || "").trim(),
      billingNo: (cols[idx["Billing_No"]] || "").trim(),
      paymentMethod: (cols[idx["Payment_Method"]] || "").trim(),
      days0_30: parseFloat(cols[idx["Days_0_30"]] || "0") || 0,
      days31_60: parseFloat(cols[idx["Days_31_60"]] || "0") || 0,
      days61_90: parseFloat(cols[idx["Days_61_90"]] || "0") || 0,
      days91_120: parseFloat(cols[idx["Days_91_120"]] || "0") || 0,
      daysOver120: parseFloat(cols[idx["Days_Over_120"]] || "0") || 0,
      total,
      daysOverdue: parseInt(cols[idx["Days_Overdue"]] || "0") || 0,
      agingBucket: (cols[idx["Aging_Bucket"]] || "").trim(),
      reportDate: (cols[idx["Report_Date"]] || "").trim(),
    })
  }

  cached = records
  return records
}

export function computeARAgingSummary(records: ARAgingRecord[]): ARAgingSummary {
  const totalAR = records.reduce((s, r) => s + r.total, 0)
  const overdueRecords = records.filter(r => r.daysOverdue > 0)
  const overdueAmount = overdueRecords.reduce((s, r) => s + r.total, 0)
  const notDueAmount = totalAR - overdueAmount

  const uniqueCustomers = new Set(records.map(r => r.customerNo))
  const uniqueOverdueCustomers = new Set(overdueRecords.map(r => r.customerNo))

  // Buckets from CSV Aging_Bucket
  const bucketDefs = [
    { key: "Not Due", label: "Not Due", labelTH: "ยังไม่ครบกำหนด", color: "#22c55e", status: "Current", statusTH: "ปกติ" },
    { key: "0-30", label: "0-30 days", labelTH: "0-30 วัน", color: "#3b82f6", status: "Monitor", statusTH: "เฝ้าระวัง" },
    { key: "31-60", label: "31-60 days", labelTH: "31-60 วัน", color: "#f59e0b", status: "Follow-up", statusTH: "ติดตาม" },
    { key: "61-90", label: "61-90 days", labelTH: "61-90 วัน", color: "#f97316", status: "At Risk", statusTH: "เสี่ยง" },
    { key: "91-120", label: "91-120 days", labelTH: "91-120 วัน", color: "#e11d48", status: "High Risk", statusTH: "เสี่ยงสูง" },
    { key: "Over 120", label: "Over 120 days", labelTH: "เกิน 120 วัน", color: "#ef4444", status: "Bad Debt", statusTH: "หนี้เสีย" },
  ]

  const buckets = bucketDefs.map(def => {
    const items = records.filter(r => r.agingBucket === def.key)
    const amount = items.reduce((s, r) => s + r.total, 0)
    const uniqueC = new Set(items.map(r => r.customerNo))
    return {
      label: def.label,
      labelTH: def.labelTH,
      amount,
      count: uniqueC.size,
      percentage: totalAR > 0 ? Math.round(amount / totalAR * 1000) / 10 : 0,
      color: def.color,
      status: def.status,
      statusTH: def.statusTH,
    }
  })

  // By BU
  const buMap = new Map<string, { totalAR: number; current: number; overdue: number; invoices: Set<string>; customers: Set<string> }>()
  for (const r of records) {
    const bu = r.bu
    if (!buMap.has(bu)) buMap.set(bu, { totalAR: 0, current: 0, overdue: 0, invoices: new Set(), customers: new Set() })
    const entry = buMap.get(bu)!
    entry.totalAR += r.total
    if (r.daysOverdue > 0) entry.overdue += r.total
    else entry.current += r.total
    entry.invoices.add(r.documentNo)
    entry.customers.add(r.customerNo)
  }
  const byBU = Array.from(buMap.entries())
    .map(([bu, d]) => ({ bu, totalAR: d.totalAR, current: d.current, overdue: d.overdue, invoiceCount: d.invoices.size, customerCount: d.customers.size }))
    .sort((a, b) => b.totalAR - a.totalAR)

  // Top overdue customers (aggregate by customer)
  const custOverdue = new Map<string, { customerName: string; customerNo: string; bu: string; totalOverdue: number; maxDays: number; count: number }>()
  for (const r of overdueRecords) {
    const key = r.customerNo
    if (!custOverdue.has(key)) custOverdue.set(key, { customerName: r.customerName, customerNo: r.customerNo, bu: r.bu, totalOverdue: 0, maxDays: 0, count: 0 })
    const e = custOverdue.get(key)!
    e.totalOverdue += r.total
    e.maxDays = Math.max(e.maxDays, r.daysOverdue)
    e.count++
  }
  const topOverdue = Array.from(custOverdue.values())
    .sort((a, b) => b.totalOverdue - a.totalOverdue)
    .slice(0, 10)
    .map(c => ({ customerName: c.customerName, customerNo: c.customerNo, bu: c.bu, totalOverdue: c.totalOverdue, maxDaysOverdue: c.maxDays, invoiceCount: c.count }))

  const reportDate = records.length > 0 ? records[0].reportDate : ""

  return {
    totalAR,
    overdueAmount,
    notDueAmount,
    overduePercentage: totalAR > 0 ? Math.round(overdueAmount / totalAR * 1000) / 10 : 0,
    customerCount: uniqueCustomers.size,
    overdueCustomerCount: uniqueOverdueCustomers.size,
    reportDate,
    buckets,
    byBU,
    topOverdue,
  }
}
