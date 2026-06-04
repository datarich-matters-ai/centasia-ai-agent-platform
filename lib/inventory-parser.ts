// Inventory Aging CSV parser with caching

export interface InventoryItem {
  itemNo: string
  itemName: string
  vendorNo: string
  vendorName: string
  warehouse: string
  lotNo: string
  entryDate: string
  unit: string
  qty030: number
  qty3160: number
  qty6190: number
  qtyOver90: number
  qtyTotal: number
  val030: number
  val3160: number
  val6190: number
  valOver90: number
  valTotal: number
  daysInStock: number
  ageBucket: string
  unitCost: number
  reportDate: string
  bu: string
  productGroupCode: string
  productGroupName: string
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') { inQuotes = !inQuotes }
    else if (line[i] === ',' && !inQuotes) { result.push(current.trim()); current = "" }
    else { current += line[i] }
  }
  result.push(current.trim())
  return result
}

let cached: InventoryItem[] | null = null

export async function loadInventoryCSV(): Promise<InventoryItem[]> {
  if (cached) return cached

  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/InventoryAging_NEW.csv")
  const lines = raw.split("\n").filter(l => l.trim())
  const header = parseCSVLine(lines[0])
  const idx: Record<string, number> = {}
  header.forEach((h, i) => { idx[h.replace(/^\uFEFF/, "").trim()] = i })

  const items: InventoryItem[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    const valTotal = parseFloat(cols[idx["Val_Total"]] || "0") || 0
    const qtyTotal = parseFloat(cols[idx["Qty_Total"]] || "0") || 0
    if (qtyTotal === 0 && valTotal === 0) continue

    items.push({
      itemNo: (cols[idx["Item_No"]] || "").trim(),
      itemName: (cols[idx["Item_Name"]] || "").trim(),
      vendorNo: (cols[idx["Vendor_No"]] || "").trim(),
      vendorName: (cols[idx["Vendor_Name_EN"]] || "").trim(),
      warehouse: (cols[idx["Warehouse"]] || "").trim(),
      lotNo: (cols[idx["Lot_No"]] || "").trim(),
      entryDate: (cols[idx["Entry_Date"]] || "").trim(),
      unit: (cols[idx["Unit"]] || "").trim(),
      qty030: parseFloat(cols[idx["Qty_0_30"]] || "0") || 0,
      qty3160: parseFloat(cols[idx["Qty_31_60"]] || "0") || 0,
      qty6190: parseFloat(cols[idx["Qty_61_90"]] || "0") || 0,
      qtyOver90: parseFloat(cols[idx["Qty_Over_90"]] || "0") || 0,
      qtyTotal,
      val030: parseFloat(cols[idx["Val_0_30"]] || "0") || 0,
      val3160: parseFloat(cols[idx["Val_31_60"]] || "0") || 0,
      val6190: parseFloat(cols[idx["Val_61_90"]] || "0") || 0,
      valOver90: parseFloat(cols[idx["Val_Over_90"]] || "0") || 0,
      valTotal,
      daysInStock: parseFloat(cols[idx["Days_In_Stock"]] || "0") || 0,
      ageBucket: (cols[idx["Stock_Age_Bucket"]] || "").trim(),
      unitCost: parseFloat(cols[idx["Unit_Cost"]] || "0") || 0,
      reportDate: (cols[idx["Report_Date"]] || "").trim(),
      bu: (cols[idx["BU"]] || "").trim(),
      productGroupCode: (cols[idx["Product_Group_Code"]] || "").trim(),
      productGroupName: (cols[idx["Product_Group_Name"]] || "").trim(),
    })
  }

  cached = items
  return items
}

// Warehouse display names
const WAREHOUSE_NAMES: Record<string, string> = {
  W1: "Warehouse 1 (Main)",
  W9: "Warehouse 9 (Bulk)",
  WDM: "WDM",
  HOA: "Head Office A",
  HOB: "Head Office B",
  HOC: "Head Office C",
  HOD: "Head Office D",
  WPP: "WPP",
  HST: "HST",
  WWC: "WWC",
}

export function getWarehouseName(code: string): string {
  return WAREHOUSE_NAMES[code] || code || "Unknown"
}

export interface AgingSummary {
  totalValue: number
  totalItems: number
  totalSKUs: number
  avgDaysInStock: number
  buckets: Array<{
    label: string
    labelTH: string
    value: number
    qty: number
    skuCount: number
    pct: number
    color: string
    status: string
    statusTH: string
  }>
  byWarehouse: Array<{
    warehouse: string
    warehouseName: string
    totalValue: number
    totalItems: number
    skuCount: number
    val030: number
    val3160: number
    val6190: number
    valOver90: number
    pctOver90: number
  }>
  topSlowMoving: Array<{
    itemNo: string
    itemName: string
    warehouse: string
    value: number
    qty: number
    unit: string
    days: number
    entryDate: string
  }>
  topValueItems: Array<{
    itemNo: string
    itemName: string
    warehouse: string
    value: number
    qty: number
    unit: string
    days: number
    ageBucket: string
  }>
}

export function computeAgingSummary(items: InventoryItem[]): AgingSummary {
  const totalValue = items.reduce((s, i) => s + i.valTotal, 0)
  const totalItems = items.reduce((s, i) => s + i.qtyTotal, 0)
  const skuSet = new Set(items.map(i => i.itemNo))
  const totalSKUs = skuSet.size
  const avgDays = items.length > 0
    ? items.reduce((s, i) => s + i.daysInStock * i.qtyTotal, 0) / totalItems
    : 0

  // Buckets
  const b030 = { value: 0, qty: 0, skus: new Set<string>() }
  const b3160 = { value: 0, qty: 0, skus: new Set<string>() }
  const b6190 = { value: 0, qty: 0, skus: new Set<string>() }
  const bOver90 = { value: 0, qty: 0, skus: new Set<string>() }

  for (const item of items) {
    b030.value += item.val030; b030.qty += item.qty030; if (item.qty030 > 0) b030.skus.add(item.itemNo)
    b3160.value += item.val3160; b3160.qty += item.qty3160; if (item.qty3160 > 0) b3160.skus.add(item.itemNo)
    b6190.value += item.val6190; b6190.qty += item.qty6190; if (item.qty6190 > 0) b6190.skus.add(item.itemNo)
    bOver90.value += item.valOver90; bOver90.qty += item.qtyOver90; if (item.qtyOver90 > 0) bOver90.skus.add(item.itemNo)
  }

  const buckets = [
    { label: "0-30 Days", labelTH: "0-30 วัน", ...b030, skuCount: b030.skus.size, color: "#22c55e", status: "Good", statusTH: "ดี" },
    { label: "31-60 Days", labelTH: "31-60 วัน", ...b3160, skuCount: b3160.skus.size, color: "#3b82f6", status: "Normal", statusTH: "ปกติ" },
    { label: "61-90 Days", labelTH: "61-90 วัน", ...b6190, skuCount: b6190.skus.size, color: "#f59e0b", status: "Monitor", statusTH: "เฝ้าระวัง" },
    { label: ">90 Days", labelTH: ">90 วัน", ...bOver90, skuCount: bOver90.skus.size, color: "#ef4444", status: "At Risk", statusTH: "เสี่ยง" },
  ].map(b => ({
    label: b.label,
    labelTH: b.labelTH,
    value: b.value,
    qty: b.qty,
    skuCount: b.skuCount,
    pct: totalValue > 0 ? +((b.value / totalValue) * 100).toFixed(1) : 0,
    color: b.color,
    status: b.status,
    statusTH: b.statusTH,
  }))

  // By Warehouse
  const whMap: Record<string, { value: number; items: number; skus: Set<string>; v030: number; v3160: number; v6190: number; vOver90: number }> = {}
  for (const item of items) {
    const wh = item.warehouse || "Unknown"
    if (!whMap[wh]) whMap[wh] = { value: 0, items: 0, skus: new Set(), v030: 0, v3160: 0, v6190: 0, vOver90: 0 }
    whMap[wh].value += item.valTotal
    whMap[wh].items += item.qtyTotal
    whMap[wh].skus.add(item.itemNo)
    whMap[wh].v030 += item.val030
    whMap[wh].v3160 += item.val3160
    whMap[wh].v6190 += item.val6190
    whMap[wh].vOver90 += item.valOver90
  }

  const byWarehouse = Object.entries(whMap)
    .filter(([, d]) => d.value > 0)
    .sort((a, b) => b[1].value - a[1].value)
    .map(([wh, d]) => ({
      warehouse: wh,
      warehouseName: getWarehouseName(wh),
      totalValue: d.value,
      totalItems: d.items,
      skuCount: d.skus.size,
      val030: d.v030,
      val3160: d.v3160,
      val6190: d.v6190,
      valOver90: d.vOver90,
      pctOver90: d.value > 0 ? +((d.vOver90 / d.value) * 100).toFixed(1) : 0,
    }))

  // Top slow moving (>90 days, sorted by value desc)
  const topSlowMoving = items
    .filter(i => i.daysInStock > 90 && i.valTotal > 0)
    .sort((a, b) => b.valTotal - a.valTotal)
    .slice(0, 20)
    .map(i => ({
      itemNo: i.itemNo,
      itemName: i.itemName,
      warehouse: i.warehouse,
      value: i.valTotal,
      qty: i.qtyTotal,
      unit: i.unit,
      days: Math.round(i.daysInStock),
      entryDate: i.entryDate,
    }))

  // Top value items overall
  const topValueItems = [...items]
    .sort((a, b) => b.valTotal - a.valTotal)
    .slice(0, 20)
    .map(i => ({
      itemNo: i.itemNo,
      itemName: i.itemName,
      warehouse: i.warehouse,
      value: i.valTotal,
      qty: i.qtyTotal,
      unit: i.unit,
      days: Math.round(i.daysInStock),
      ageBucket: i.ageBucket,
    }))

  return { totalValue, totalItems, totalSKUs, avgDaysInStock: Math.round(avgDays), buckets, byWarehouse, topSlowMoving, topValueItems }
}
