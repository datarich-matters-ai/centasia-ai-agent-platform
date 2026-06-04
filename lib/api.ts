import { loadMasterCSV, getAvailableYears, mapTeamToBU, type SalesRecord } from "./csv-parser"

const BU_KEYS = ["PPA", "IIE", "IIS", "CPC", "LCA", "Other"]
const BU_COLORS: Record<string, string> = {
  PPA: "#3b82f6", IIE: "#8b5cf6", IIS: "#06b6d4", CPC: "#f59e0b", LCA: "#10b981", Other: "#6b7280",
}
const MONTH_NAMES_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MONTH_NAMES_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

function buildYearData(records: SalesRecord[]) {
  let totalRevenue = 0
  let totalCost = 0
  const buMap: Record<string, number> = {}
  const buCostMap: Record<string, number> = {}
  const buCustomerMap: Record<string, Record<string, number>> = {}
  const monthlyMap: Record<string, { revenue: number; cost: number }> = {}
  const buMonthlyMap: Record<string, Record<string, { revenue: number; cost: number }>> = {}
  const customerMap: Record<string, { amount: number; cost: number; teams: Record<string, number> }> = {}
  const salespersonMap: Record<string, { amount: number; count: number; bu: string }> = {}

  for (const bu of BU_KEYS) {
    buMap[bu] = 0
    buCostMap[bu] = 0
    buCustomerMap[bu] = {}
    buMonthlyMap[bu] = {}
    for (let m = 1; m <= 12; m++) {
      const key = m.toString().padStart(2, "0")
      buMonthlyMap[bu][key] = { revenue: 0, cost: 0 }
    }
  }
  for (let m = 1; m <= 12; m++) {
    monthlyMap[m.toString().padStart(2, "0")] = { revenue: 0, cost: 0 }
  }

  for (const r of records) {
    totalRevenue += r.amount
    totalCost += r.totalCost
    const monthKey = r.month.toString().padStart(2, "0")

    buMap[r.bu] = (buMap[r.bu] || 0) + r.amount
    buCostMap[r.bu] = (buCostMap[r.bu] || 0) + r.totalCost
    if (!buCustomerMap[r.bu]) buCustomerMap[r.bu] = {}
    buCustomerMap[r.bu][r.customerNameEN] = (buCustomerMap[r.bu][r.customerNameEN] || 0) + r.amount

    if (monthlyMap[monthKey]) {
      monthlyMap[monthKey].revenue += r.amount
      monthlyMap[monthKey].cost += r.totalCost
    }
    if (buMonthlyMap[r.bu]?.[monthKey]) {
      buMonthlyMap[r.bu][monthKey].revenue += r.amount
      buMonthlyMap[r.bu][monthKey].cost += r.totalCost
    }

    if (!customerMap[r.customerNameEN]) {
      customerMap[r.customerNameEN] = { amount: 0, cost: 0, teams: {} }
    }
    customerMap[r.customerNameEN].amount += r.amount
    customerMap[r.customerNameEN].cost += r.totalCost
    customerMap[r.customerNameEN].teams[r.bu] = (customerMap[r.customerNameEN].teams[r.bu] || 0) + r.amount

    if (r.salesperson) {
      if (!salespersonMap[r.salesperson]) salespersonMap[r.salesperson] = { amount: 0, count: 0, bu: r.bu }
      salespersonMap[r.salesperson].amount += r.amount
      salespersonMap[r.salesperson].count++
    }
  }

  return { totalRevenue, totalCost, buMap, buCostMap, buCustomerMap, monthlyMap, buMonthlyMap, customerMap, salespersonMap }
}

function buildResponse(data: ReturnType<typeof buildYearData>) {
  const { totalRevenue, totalCost, buMap, buCostMap, buCustomerMap, monthlyMap, buMonthlyMap, customerMap, salespersonMap } = data

  const top20 = Object.entries(customerMap)
    .map(([name, d]) => ({
      name,
      amount: Math.round(d.amount / 1000),
      amountBaht: d.amount,
      pct: totalRevenue > 0 ? +((d.amount / totalRevenue) * 100).toFixed(1) : 0,
      teams: Object.entries(d.teams)
        .sort((a, b) => b[1] - a[1])
        .map(([team, amt]) => ({
          team,
          pct: +((amt / d.amount) * 100).toFixed(0),
        })),
    }))
    .sort((a, b) => b.amountBaht - a.amountBaht)
    .slice(0, 20)

  const revenueByBU = Object.entries(buMap)
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([name, amt]) => ({
      name,
      value: Math.round(amt / 1000),
      valueBaht: amt,
      percentage: totalRevenue > 0 ? +((amt / totalRevenue) * 100).toFixed(1) : 0,
      color: BU_COLORS[name] || "#6b7280",
      cost: Math.round((buCostMap[name] || 0) / 1000),
      gp: amt > 0 ? +(((amt - (buCostMap[name] || 0)) / amt) * 100).toFixed(1) : 0,
    }))

  const monthly = Object.entries(monthlyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, d], idx) => ({
      monthEN: MONTH_NAMES_EN[idx],
      monthTH: MONTH_NAMES_TH[idx],
      revenue: Math.round(d.revenue / 1000),
      cost: Math.round(d.cost / 1000),
      profit: Math.round((d.revenue - d.cost) / 1000),
      revenueBaht: d.revenue,
      costBaht: d.cost,
    }))

  const monthlyByBU: Record<string, Array<{ monthEN: string; revenue: number; cost: number; profit: number }>> = {}
  for (const [bu, months] of Object.entries(buMonthlyMap)) {
    monthlyByBU[bu] = Object.entries(months)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, d], idx) => ({
        monthEN: MONTH_NAMES_EN[idx],
        revenue: Math.round(d.revenue / 1000),
        cost: Math.round(d.cost / 1000),
        profit: Math.round((d.revenue - d.cost) / 1000),
      }))
  }

  const topCustomersByBU: Record<string, Array<{ rank: number; name: string; ytdSales: number; pctOfTeam: number }>> = {}
  for (const [bu, customers] of Object.entries(buCustomerMap)) {
    const buTotal = buMap[bu] || 1
    topCustomersByBU[bu] = Object.entries(customers)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, amt], idx) => ({
        rank: idx + 1,
        name,
        ytdSales: Math.round(amt / 1000),
        pctOfTeam: +((amt / buTotal) * 100).toFixed(1),
      }))
  }

  const topSalespersons = Object.entries(salespersonMap)
    .sort((a, b) => b[1].amount - a[1].amount)
    .slice(0, 15)
    .map(([name, d]) => ({
      name,
      amount: Math.round(d.amount / 1000),
      count: d.count,
      bu: d.bu,
      pct: totalRevenue > 0 ? +((d.amount / totalRevenue) * 100).toFixed(1) : 0,
    }))

  return {
    totalRevenue: Math.round(totalRevenue / 1000),
    totalRevenueBaht: totalRevenue,
    totalCost: Math.round(totalCost / 1000),
    totalCostBaht: totalCost,
    totalProfit: Math.round((totalRevenue - totalCost) / 1000),
    gpPercent: totalRevenue > 0 ? +((totalRevenue - totalCost) / totalRevenue * 100).toFixed(1) : 0,
    totalCustomers: Object.keys(customerMap).length,
    totalInvoices: Object.values(salespersonMap).reduce((s, d) => s + d.count, 0),
    top20,
    revenueByBU,
    monthly,
    monthlyByBU,
    topCustomersByBU,
    topSalespersons,
  }
}

// Cache for parsed year data
const yearCache: Record<string, ReturnType<typeof buildResponse>> = {}

export async function fetchYearData(year: number, monthFrom = 1, monthTo = 12) {
  const cacheKey = `${year}-${monthFrom}-${monthTo}`
  if (yearCache[cacheKey]) return yearCache[cacheKey]
  const allRecords = await loadMasterCSV()
  const yearRecords = allRecords.filter(r => r.year === year && r.month >= monthFrom && r.month <= monthTo)
  const data = buildYearData(yearRecords)
  const response = buildResponse(data)
  yearCache[cacheKey] = response
  return response
}

export async function fetchTopCustomers(primaryYear = 2025, compareYear?: number, monthFrom = 1, monthTo = 12) {
  const allRecords = await loadMasterCSV()

  const primaryRecords = allRecords.filter(r => r.year === primaryYear && r.month >= monthFrom && r.month <= monthTo)
  const primaryData = buildYearData(primaryRecords)
  const resp = buildResponse(primaryData)

  let respCompare = null
  if (compareYear) {
    const compareRecords = allRecords.filter(r => r.year === compareYear && r.month >= monthFrom && r.month <= monthTo)
    const compareData = buildYearData(compareRecords)
    respCompare = buildResponse(compareData)
  }

  const combinedMonthly = resp.monthly.map((m, idx) => ({
    ...m,
    revenueCompare: respCompare?.monthly[idx]?.revenue || 0,
    costCompare: respCompare?.monthly[idx]?.cost || 0,
    profitCompare: respCompare?.monthly[idx]?.profit || 0,
  }))

  return {
    ...resp,
    monthly: combinedMonthly,
    yCompare: respCompare,
    yoyGrowth: respCompare && respCompare.totalRevenue > 0
      ? +(((resp.totalRevenue - respCompare.totalRevenue) / respCompare.totalRevenue) * 100).toFixed(1)
      : null,
  }
}

export interface YearlySummary {
  year: number
  revenue: number
  cost: number
  profit: number
  gpPercent: number
  customers: number
  invoices: number
}

const allYearsCache: { data: YearlySummary[] | null } = { data: null }

export async function fetchAllYearsSummary(): Promise<YearlySummary[]> {
  if (allYearsCache.data) return allYearsCache.data
  const allRecords = await loadMasterCSV()
  const years = [...new Set(allRecords.map(r => r.year))].sort()
  const result: YearlySummary[] = years.map(year => {
    const yearRecords = allRecords.filter(r => r.year === year)
    let revenue = 0, cost = 0
    const customers = new Set<string>()
    let invoiceCount = 0
    for (const r of yearRecords) {
      revenue += r.amount
      cost += r.totalCost
      customers.add(r.customerNameEN)
      invoiceCount++
    }
    const profit = revenue - cost
    return {
      year,
      revenue,
      cost,
      profit,
      gpPercent: revenue > 0 ? +((profit / revenue) * 100).toFixed(1) : 0,
      customers: customers.size,
      invoices: invoiceCount,
    }
  })
  allYearsCache.data = result
  return result
}

export interface MonthlyDetail {
  month: number
  monthLabel: string
  revenue: number
  cost: number
  profit: number
  gpPercent: number
}

export async function fetchYearlyMonthlyData(year: number): Promise<MonthlyDetail[]> {
  const allRecords = await loadMasterCSV()
  const yearRecords = allRecords.filter(r => r.year === year)
  const monthlyMap: Record<number, { revenue: number; cost: number }> = {}
  for (let m = 1; m <= 12; m++) monthlyMap[m] = { revenue: 0, cost: 0 }
  for (const r of yearRecords) {
    monthlyMap[r.month].revenue += r.amount
    monthlyMap[r.month].cost += r.totalCost
  }
  return Object.entries(monthlyMap)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([m, d]) => {
      const profit = d.revenue - d.cost
      return {
        month: Number(m),
        monthLabel: MONTH_NAMES_EN[Number(m) - 1],
        revenue: Math.round(d.revenue / 1000),
        cost: Math.round(d.cost / 1000),
        profit: Math.round(profit / 1000),
        gpPercent: d.revenue > 0 ? +((profit / d.revenue) * 100).toFixed(1) : 0,
      }
    })
}

export { getAvailableYears }
