// Parser for TOP5ITEM_with_SalesTeam.csv

import { mapTeamToBU, getOtherTeamLabel } from "./csv-parser"

export interface TopProductRecord {
  saleYear: number
  salesTeam: string
  bu: string
  salespersonId: string
  itemNo: string
  description: string
  totalQty: number
  totalAmount: number
  rankInTeam: number
}

let cached: TopProductRecord[] | null = null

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

export async function loadTopProductsCSV(): Promise<TopProductRecord[]> {
  if (cached) return cached

  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/TopProducts_NEW.csv")
  const lines = raw.split("\n").filter(l => l.trim())

  // Header: Sale Year,Sales Team,Salesperson ID,Item No.,Description,Total Qty,Total Amount,Rank In Team
  const records: TopProductRecord[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    const saleYear = parseInt(cols[0]) || 0
    if (!saleYear) continue
    records.push({
      saleYear,
      salesTeam: (cols[1] || "").trim(),
      bu: mapTeamToBU((cols[1] || "").trim()),
      salespersonId: (cols[2] || "").trim(),
      itemNo: (cols[3] || "").trim(),
      description: (cols[4] || "").trim(),
      totalQty: parseFloat(cols[5]) || 0,
      totalAmount: parseFloat(cols[6]) || 0,
      rankInTeam: parseFloat(cols[7]) || 0,
    })
  }
  cached = records
  return records
}

export function getTopProductYears(records: TopProductRecord[]): number[] {
  return [...new Set(records.map(r => r.saleYear))].sort()
}

/** Aggregate top products by team for a given year, returning top N by total amount */
export function getTopProductsByTeam(
  records: TopProductRecord[],
  year: number,
  team: string, // "consolidated" or BU name like "PPA"
  topN = 20
): Array<{ itemNo: string; description: string; totalQty: number; totalAmount: number; salespersonCount: number }> {
  const filtered = records.filter(r => {
    if (r.saleYear !== year) return false
    if (team !== "consolidated" && r.bu !== team) return false
    return true
  })

  // Aggregate by itemNo across salespersons
  const map = new Map<string, { description: string; totalQty: number; totalAmount: number; salespersons: Set<string> }>()
  for (const r of filtered) {
    const existing = map.get(r.itemNo)
    if (existing) {
      existing.totalQty += r.totalQty
      existing.totalAmount += r.totalAmount
      existing.salespersons.add(r.salespersonId)
    } else {
      map.set(r.itemNo, {
        description: r.description,
        totalQty: r.totalQty,
        totalAmount: r.totalAmount,
        salespersons: new Set([r.salespersonId]),
      })
    }
  }

  return [...map.entries()]
    .map(([itemNo, v]) => ({ itemNo, description: v.description, totalQty: v.totalQty, totalAmount: v.totalAmount, salespersonCount: v.salespersons.size }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, topN)
}

/** Get top products per salesperson for a given year and team */
export function getTopProductsBySalesperson(
  records: TopProductRecord[],
  year: number,
  team: string,
  topN = 5
): Array<{ salespersonId: string; products: Array<{ itemNo: string; description: string; totalQty: number; totalAmount: number; rank: number }> }> {
  const filtered = records.filter(r => {
    if (r.saleYear !== year) return false
    if (team !== "consolidated" && r.bu !== team) return false
    return true
  })

  const map = new Map<string, Array<{ itemNo: string; description: string; totalQty: number; totalAmount: number; rank: number }>>()
  for (const r of filtered) {
    if (!map.has(r.salespersonId)) map.set(r.salespersonId, [])
    map.get(r.salespersonId)!.push({
      itemNo: r.itemNo,
      description: r.description,
      totalQty: r.totalQty,
      totalAmount: r.totalAmount,
      rank: r.rankInTeam,
    })
  }

  return [...map.entries()]
    .map(([salespersonId, products]) => ({
      salespersonId,
      products: products.sort((a, b) => a.rank - b.rank).slice(0, topN),
    }))
    .sort((a, b) => {
      const aTotal = a.products.reduce((s, p) => s + p.totalAmount, 0)
      const bTotal = b.products.reduce((s, p) => s + p.totalAmount, 0)
      return bTotal - aTotal
    })
}

/** Year-over-year comparison for top products */
export function getTopProductsYoY(
  records: TopProductRecord[],
  year: number,
  compareYear: number,
  team: string,
  topN = 20
): Array<{ itemNo: string; description: string; currentQty: number; currentAmount: number; prevQty: number; prevAmount: number; amountChange: number; amountChangePct: number }> {
  const current = getTopProductsByTeam(records, year, team, topN)
  
  // Build lookup for compare year
  const compareFiltered = records.filter(r => {
    if (r.saleYear !== compareYear) return false
    if (team !== "consolidated" && r.bu !== team) return false
    return true
  })
  const compareMap = new Map<string, { totalQty: number; totalAmount: number }>()
  for (const r of compareFiltered) {
    const existing = compareMap.get(r.itemNo)
    if (existing) {
      existing.totalQty += r.totalQty
      existing.totalAmount += r.totalAmount
    } else {
      compareMap.set(r.itemNo, { totalQty: r.totalQty, totalAmount: r.totalAmount })
    }
  }

  return current.map(p => {
    const prev = compareMap.get(p.itemNo)
    const prevAmount = prev?.totalAmount || 0
    const prevQty = prev?.totalQty || 0
    const amountChange = p.totalAmount - prevAmount
    const amountChangePct = prevAmount > 0 ? +((amountChange / prevAmount) * 100).toFixed(1) : (p.totalAmount > 0 ? 100 : 0)
    return {
      itemNo: p.itemNo,
      description: p.description,
      currentQty: p.totalQty,
      currentAmount: p.totalAmount,
      prevQty,
      prevAmount,
      amountChange,
      amountChangePct,
    }
  })
}

/** Get team-level product summary for a year */
export function getTeamProductSummary(
  records: TopProductRecord[],
  year: number
): Array<{ bu: string; uniqueProducts: number; totalAmount: number; totalQty: number; topProduct: string }> {
  const buMap = new Map<string, { items: Set<string>; totalAmount: number; totalQty: number; topProduct: string; topAmount: number }>()
  
  for (const r of records.filter(r => r.saleYear === year)) {
    if (!buMap.has(r.bu)) {
      buMap.set(r.bu, { items: new Set(), totalAmount: 0, totalQty: 0, topProduct: "", topAmount: 0 })
    }
    const entry = buMap.get(r.bu)!
    entry.items.add(r.itemNo)
    entry.totalAmount += r.totalAmount
    entry.totalQty += r.totalQty
    if (r.totalAmount > entry.topAmount) {
      entry.topAmount = r.totalAmount
      entry.topProduct = r.description
    }
  }

  return [...buMap.entries()]
    .map(([bu, v]) => ({ bu, uniqueProducts: v.items.size, totalAmount: v.totalAmount, totalQty: v.totalQty, topProduct: v.topProduct }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
}

/** Get sub-team breakdown within "Other" for a given year */
export function getOtherSubTeamBreakdown(
  records: TopProductRecord[],
  year: number
): Array<{ teamCode: string; label: string; uniqueProducts: number; totalAmount: number; totalQty: number; topProduct: string }> {
  const subMap = new Map<string, { items: Set<string>; totalAmount: number; totalQty: number; topProduct: string; topAmount: number }>()

  for (const r of records.filter(r => r.saleYear === year && r.bu === "Other")) {
    const label = getOtherTeamLabel(r.salesTeam)
    if (!subMap.has(r.salesTeam)) {
      subMap.set(r.salesTeam, { items: new Set(), totalAmount: 0, totalQty: 0, topProduct: "", topAmount: 0 })
    }
    const entry = subMap.get(r.salesTeam)!
    entry.items.add(r.itemNo)
    entry.totalAmount += r.totalAmount
    entry.totalQty += r.totalQty
    if (r.totalAmount > entry.topAmount) {
      entry.topAmount = r.totalAmount
      entry.topProduct = r.description
    }
  }

  return [...subMap.entries()]
    .map(([teamCode, v]) => ({
      teamCode,
      label: getOtherTeamLabel(teamCode),
      uniqueProducts: v.items.size,
      totalAmount: v.totalAmount,
      totalQty: v.totalQty,
      topProduct: v.topProduct,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
}
