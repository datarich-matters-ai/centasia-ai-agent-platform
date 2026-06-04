// @ts-nocheck
import * as XLSX from "xlsx"

function autoWidth(ws: XLSX.WorkSheet, data: any[][]) {
  const colWidths = data[0].map((_, ci) => {
    let max = 10
    for (const row of data) {
      const cell = row[ci]
      const len = cell != null ? String(cell).length : 0
      if (len > max) max = len
    }
    return { wch: Math.min(max + 2, 40) }
  })
  ws["!cols"] = colWidths
}

function createSheet(data: any[][], sheetName: string, wb: XLSX.WorkBook) {
  const ws = XLSX.utils.aoa_to_sheet(data)
  autoWidth(ws, data)
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31))
}

function downloadWorkbook(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, filename)
}

function fmt(val: number): string {
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function fmtPct(val: number): string {
  return `${val.toFixed(1)}%`
}

// ============= SALES MODULE EXPORT =============
export function exportSalesData(options: {
  selectedYear: number
  compareYear: number | null
  teamName: string
  summary: { ytd: number; y2024: number; varY: string }
  monthlyData: Array<{ month: string; sales2025: number; sales2024: number }>
  customers: Array<{ name: string; ytdSales: number; ytd2024: number; variance: number; pctOfTeam: number }>
  buSummary: Array<{ name: string; ytd2025: number; ytd2024: number; varianceY: number }>
}) {
  const wb = XLSX.utils.book_new()
  const { selectedYear, compareYear, teamName, summary, monthlyData, customers, buSummary } = options

  // Sheet 1: Summary
  const summaryData = [
    ["Sales Performance Summary"],
    [""],
    ["Team", teamName],
    ["Year", selectedYear],
    ["Compare Year", compareYear || "N/A"],
    [""],
    ["Metric", `${selectedYear}`, compareYear ? `${compareYear}` : "", "Variance"],
    ["YTD Revenue", fmt(summary.ytd), compareYear ? fmt(summary.y2024) : "", summary.varY],
  ]
  createSheet(summaryData, "Summary", wb)

  // Sheet 2: Monthly Data
  const monthHeaders = ["Month", `Revenue ${selectedYear}`]
  if (compareYear) monthHeaders.push(`Revenue ${compareYear}`, "Variance")
  const monthRows = monthlyData.map(m => {
    const row: any[] = [m.month, m.sales2025]
    if (compareYear) {
      row.push(m.sales2024)
      row.push(m.sales2024 > 0 ? fmtPct(((m.sales2025 - m.sales2024) / m.sales2024) * 100) : "N/A")
    }
    return row
  })
  const totalRow: any[] = [
    "Total",
    monthlyData.reduce((s, m) => s + m.sales2025, 0),
  ]
  if (compareYear) {
    const total2024 = monthlyData.reduce((s, m) => s + m.sales2024, 0)
    totalRow.push(total2024)
    totalRow.push(total2024 > 0 ? fmtPct(((totalRow[1] - total2024) / total2024) * 100) : "N/A")
  }
  monthRows.push(totalRow)
  createSheet([monthHeaders, ...monthRows], "Monthly Revenue", wb)

  // Sheet 3: BU Summary
  const buHeaders = ["Business Unit", `Revenue ${selectedYear}`, compareYear ? `Revenue ${compareYear}` : "", "YoY %"].filter(Boolean)
  const buRows = buSummary.map(b => {
    const row: any[] = [b.name, b.ytd2025]
    if (compareYear) row.push(b.ytd2024)
    row.push(fmtPct(b.varianceY))
    return row
  })
  createSheet([buHeaders, ...buRows], "By BU", wb)

  // Sheet 4: Top Customers
  if (customers.length > 0) {
    const custHeaders = ["Rank", "Customer", `Revenue ${selectedYear}`, compareYear ? `Revenue ${compareYear}` : "", "Variance %", "% of Total"].filter(Boolean)
    const custRows = customers.map((c, i) => {
      const row: any[] = [i + 1, c.name, c.ytdSales]
      if (compareYear) row.push(c.ytd2024)
      row.push(fmtPct(c.variance))
      row.push(fmtPct(c.pctOfTeam))
      return row
    })
    createSheet([custHeaders, ...custRows], "Top Customers", wb)
  }

  downloadWorkbook(wb, `Sales_${teamName}_${selectedYear}.xlsx`)
}

// ============= AR AGING EXPORT =============
export function exportARAgingData(options: {
  records: Array<{
    customerName: string
    customerNo: string
    bu: string
    date: string
    total: number
    days0_30: number
    days31_60: number
    days61_90: number
    days91_120: number
    daysOver120: number
  }>
  selectedYear: string
}) {
  const wb = XLSX.utils.book_new()
  const { records, selectedYear } = options

  const headers = ["Customer No", "Customer Name", "BU", "Date", "Total", "0-30 Days", "31-60 Days", "61-90 Days", "91-120 Days", "Over 120 Days"]
  const rows = records.map(r => [
    r.customerNo, r.customerName, r.bu, r.date,
    r.total, r.days0_30, r.days31_60, r.days61_90, r.days91_120, r.daysOver120,
  ])

  // Summary by BU
  const buMap: Record<string, { total: number; overdue: number; count: number }> = {}
  for (const r of records) {
    if (!buMap[r.bu]) buMap[r.bu] = { total: 0, overdue: 0, count: 0 }
    buMap[r.bu].total += r.total
    buMap[r.bu].overdue += r.days31_60 + r.days61_90 + r.days91_120 + r.daysOver120
    buMap[r.bu].count++
  }

  const summaryHeaders = ["BU", "Customers", "Total A/R", "Total Overdue", "Overdue %"]
  const summaryRows = Object.entries(buMap).sort((a, b) => b[1].total - a[1].total).map(([bu, d]) => [
    bu, d.count, d.total, d.overdue, d.total > 0 ? fmtPct((d.overdue / d.total) * 100) : "0%",
  ])

  createSheet([summaryHeaders, ...summaryRows], "Summary by BU", wb)
  createSheet([headers, ...rows], "Detail", wb)

  downloadWorkbook(wb, `AR_Aging_${selectedYear}.xlsx`)
}

// ============= INVENTORY AGING EXPORT =============
export function exportInventoryAgingData(options: {
  items: Array<{
    itemNo: string
    itemName: string
    warehouse: string
    qtyTotal: number
    valTotal: number
    daysInStock: number
    entryDate: string
  }>
  selectedYear: string
}) {
  const wb = XLSX.utils.book_new()
  const { items, selectedYear } = options

  const headers = ["Item No", "Description", "Warehouse", "Qty on Hand", "Inventory Value", "Age (Days)", "Entry Date"]
  const rows = items.map(i => [
    i.itemNo, i.itemName, i.warehouse,
    i.qtyTotal, i.valTotal, i.daysInStock, i.entryDate,
  ])

  // Summary by warehouse
  const whMap: Record<string, { value: number; items: number; avgAge: number; count: number }> = {}
  for (const i of items) {
    if (!whMap[i.warehouse]) whMap[i.warehouse] = { value: 0, items: 0, avgAge: 0, count: 0 }
    whMap[i.warehouse].value += i.valTotal
    whMap[i.warehouse].items += i.qtyTotal
    whMap[i.warehouse].avgAge += i.daysInStock
    whMap[i.warehouse].count++
  }

  const whHeaders = ["Warehouse", "Items", "Total Qty", "Total Value", "Avg Age (Days)"]
  const whRows = Object.entries(whMap).sort((a, b) => b[1].value - a[1].value).map(([wh, d]) => [
    wh, d.count, d.items, d.value, d.count > 0 ? Math.round(d.avgAge / d.count) : 0,
  ])

  createSheet([whHeaders, ...whRows], "Summary by Warehouse", wb)
  createSheet([headers, ...rows], "Detail", wb)

  downloadWorkbook(wb, `Inventory_Aging_${selectedYear}.xlsx`)
}

// ============= BALANCE SHEET EXPORT =============
export function exportBalanceSheet(options: {
  year: number
  compareYear: number | null
  currentBS: {
    totalAssets: number
    totalLiabilities: number
    totalEquity: number
    currentAssets: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    nonCurrentAssets: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    currentLiabilities: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    nonCurrentLiabilities: number
    totalLiabilitiesAndEquity: number
  }
  compareBS: {
    totalAssets: number
    totalLiabilities: number
    totalEquity: number
    currentAssets: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    nonCurrentAssets: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    currentLiabilities: { items: Array<{ labelEN: string; amount: number }>; subtotal: { amount: number } }
    nonCurrentLiabilities: number
    totalLiabilitiesAndEquity: number
  } | null
}) {
  const wb = XLSX.utils.book_new()
  const { year, compareYear, currentBS, compareBS } = options

  const headers = compareBS
    ? ["Account", `${year}`, `${compareYear}`, "Change %"]
    : ["Account", `${year}`]

  const buildRows = (sectionName: string, items: Array<{ labelEN: string; amount: number }>, compareItems?: Array<{ labelEN: string; amount: number }>) => {
    const rows: any[][] = [[sectionName]]
    for (const item of items) {
      const row: any[] = [`  ${item.labelEN}`, item.amount]
      if (compareBS && compareItems) {
        const ci = compareItems.find(c => c.labelEN === item.labelEN)
        row.push(ci?.amount || 0)
        row.push(ci && ci.amount !== 0 ? fmtPct(((item.amount - ci.amount) / ci.amount) * 100) : "N/A")
      }
      rows.push(row)
    }
    return rows
  }

  const data: any[][] = [headers]
  data.push(...buildRows("Current Assets", currentBS.currentAssets.items, compareBS?.currentAssets.items))
  data.push(["  Subtotal Current Assets", currentBS.currentAssets.subtotal.amount, ...(compareBS ? [compareBS.currentAssets.subtotal.amount] : []), ""])
  data.push(...buildRows("Non-Current Assets", currentBS.nonCurrentAssets.items, compareBS?.nonCurrentAssets.items))
  data.push(["Total Assets", currentBS.totalAssets, ...(compareBS ? [compareBS.totalAssets] : []), ""])
  data.push([""])
  data.push(...buildRows("Current Liabilities", currentBS.currentLiabilities.items, compareBS?.currentLiabilities.items))
  data.push(["Non-Current Liabilities", currentBS.nonCurrentLiabilities, ...(compareBS ? [compareBS.nonCurrentLiabilities] : []), ""])
  data.push(["Total Liabilities", currentBS.totalLiabilities, ...(compareBS ? [compareBS.totalLiabilities] : []), ""])
  data.push(["Total Equity", currentBS.totalEquity, ...(compareBS ? [compareBS.totalEquity] : []), ""])
  data.push(["Total Liabilities & Equity", currentBS.totalLiabilitiesAndEquity, ...(compareBS ? [compareBS.totalLiabilitiesAndEquity] : []), ""])

  createSheet(data, "Balance Sheet", wb)
  downloadWorkbook(wb, `Balance_Sheet_${year}.xlsx`)
}

// ============= PROFIT & LOSS EXPORT =============
export function exportProfitLoss(options: {
  year: number
  compareYear: number | null
  lineItems: Array<{ labelEN: string; current: number; compare: number | null; pctOfRev: number; isTotal?: boolean }>
}) {
  const wb = XLSX.utils.book_new()
  const { year, compareYear, lineItems } = options

  const headers = compareYear
    ? ["Account", `${year}`, `${compareYear}`, "Change %", "% of Revenue"]
    : ["Account", `${year}`, "% of Revenue"]

  const rows = lineItems.map(item => {
    const row: any[] = [item.isTotal ? `** ${item.labelEN}` : `  ${item.labelEN}`, item.current]
    if (compareYear) {
      row.push(item.compare ?? "")
      row.push(item.compare != null && item.compare !== 0 ? fmtPct(((item.current - item.compare) / Math.abs(item.compare)) * 100) : "N/A")
    }
    row.push(fmtPct(item.pctOfRev))
    return row
  })

  createSheet([headers, ...rows], "Income Statement", wb)
  downloadWorkbook(wb, `Profit_Loss_${year}.xlsx`)
}

// ============= WORKING CAPITAL EXPORT =============
export function exportWorkingCapital(options: {
  arSummary: { totalAR: number; totalOverdue: number; customerCount: number; buckets: Array<{ label: string; value: number }> }
  invSummary: { totalValue: number; totalItems: number; avgAgeDays: number; buckets: Array<{ label: string; value: number }> }
  arByBU: Array<{ bu: string; total: number; overdue: number }>
}) {
  const wb = XLSX.utils.book_new()

  // AR Summary
  const arData = [
    ["A/R Aging Summary"],
    [""],
    ["Metric", "Value"],
    ["Total A/R", options.arSummary.totalAR],
    ["Total Overdue", options.arSummary.totalOverdue],
    ["Customer Count", options.arSummary.customerCount],
    [""],
    ["Aging Bucket", "Amount"],
    ...options.arSummary.buckets.map(b => [b.label, b.value]),
  ]
  createSheet(arData, "AR Summary", wb)

  // Inventory Summary
  const invData = [
    ["Inventory Aging Summary"],
    [""],
    ["Metric", "Value"],
    ["Total Value", options.invSummary.totalValue],
    ["Total Items", options.invSummary.totalItems],
    ["Avg Age (Days)", options.invSummary.avgAgeDays],
    [""],
    ["Aging Bucket", "Value"],
    ...options.invSummary.buckets.map(b => [b.label, b.value]),
  ]
  createSheet(invData, "Inventory Summary", wb)

  // AR by BU
  const buData = [
    ["BU", "Total A/R", "Overdue", "Overdue %"],
    ...options.arByBU.map(b => [b.bu, b.total, b.overdue, b.total > 0 ? fmtPct((b.overdue / b.total) * 100) : "0%"]),
  ]
  createSheet(buData, "AR by BU", wb)

  downloadWorkbook(wb, "Working_Capital_Report.xlsx")
}

// ============= HISTORICAL TRENDLINE EXPORT =============
export function exportTrendline(options: {
  yearlyData: Array<{ year: number; revenue: number; cost: number; profit: number; gpPercent: number }>
  monthlyData: Array<{ monthLabel: string; revenue: number; cost: number; profit: number; gpPercent: number }>
  selectedMonthYear: number
}) {
  const wb = XLSX.utils.book_new()

  const yearHeaders = ["Year", "Revenue", "Cost", "Profit", "GP%"]
  const yearRows = options.yearlyData.map(y => [y.year, y.revenue, y.cost, y.profit, fmtPct(y.gpPercent)])
  createSheet([yearHeaders, ...yearRows], "Yearly Trendline", wb)

  if (options.monthlyData.length > 0) {
    const monthHeaders = ["Month", "Revenue", "Cost", "Profit", "GP%"]
    const monthRows = options.monthlyData.map(m => [m.monthLabel, m.revenue, m.cost, m.profit, fmtPct(m.gpPercent)])
    const totalRev = options.monthlyData.reduce((s, m) => s + m.revenue, 0)
    const totalProfit = options.monthlyData.reduce((s, m) => s + m.profit, 0)
    monthRows.push([
      "Total",
      totalRev,
      options.monthlyData.reduce((s, m) => s + m.cost, 0),
      totalProfit,
      totalRev > 0 ? fmtPct((totalProfit / totalRev) * 100) : "0%",
    ])
    createSheet([monthHeaders, ...monthRows], `Monthly ${options.selectedMonthYear}`, wb)
  }

  downloadWorkbook(wb, `Historical_Trendline.xlsx`)
}
