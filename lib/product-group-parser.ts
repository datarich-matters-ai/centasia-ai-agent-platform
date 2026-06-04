// Product Group Sales CSV parser with caching

export interface ProductGroupRecord {
  year: number
  month: number
  bu: string
  productGroupCode: string
  productGroupName: string
  vendorNo: string
  vendorNameTH: string
  vendorNameEN: string
  salesAmount: number
  totalCost: number
  grossProfit: number
  invoiceCount: number
  qty: number
  uniqueItems: number
}

function parseCSVLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++ } else inQ = !inQ
    } else if (c === "," && !inQ) { out.push(cur); cur = "" }
    else cur += c
  }
  out.push(cur)
  return out.map(s => s.trim())
}

let cached: ProductGroupRecord[] | null = null

export async function loadProductGroupCSV(): Promise<ProductGroupRecord[]> {
  if (cached) return cached
  const { fetchCSVWithRetry } = await import("./fetch-utils")
  const raw = await fetchCSVWithRetry("/data/ProductGroupSales_NEW.csv")
  const lines = raw.split("\n").filter(l => l.trim())
  const header = parseCSVLine(lines[0])
  const idx: Record<string, number> = {}
  header.forEach((h, i) => { idx[h.replace(/^\uFEFF/, "").trim()] = i })

  const rows: ProductGroupRecord[] = []
  for (let i = 1; i < lines.length; i++) {
    const c = parseCSVLine(lines[i])
    const sales = parseFloat(c[idx["Sales_Amount"]] || "0") || 0
    rows.push({
      year: parseInt(c[idx["Year"]] || "0") || 0,
      month: parseInt(c[idx["Month"]] || "0") || 0,
      bu: c[idx["BU"]] || "",
      productGroupCode: c[idx["Product_Group_Code"]] || "",
      productGroupName: c[idx["Product_Group_Name"]] || "",
      vendorNo: c[idx["Vendor_No"]] || "",
      vendorNameTH: c[idx["Vendor_Name_TH"]] || "",
      vendorNameEN: c[idx["Vendor_Name_EN"]] || "",
      salesAmount: sales,
      totalCost: parseFloat(c[idx["Total_Cost"]] || "0") || 0,
      grossProfit: parseFloat(c[idx["Gross_Profit"]] || "0") || 0,
      invoiceCount: parseInt(c[idx["Invoice_Count"]] || "0") || 0,
      qty: parseFloat(c[idx["Qty"]] || "0") || 0,
      uniqueItems: parseInt(c[idx["Unique_Items"]] || "0") || 0,
    })
  }
  cached = rows
  return rows
}
