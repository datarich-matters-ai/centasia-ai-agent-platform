"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatBaht } from "@/lib/utils"
import { useLanguage } from "@/contexts/language-context"
import { loadProductGroupCSV, type ProductGroupRecord } from "@/lib/product-group-parser"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts"

const PALETTE = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#06b6d4", "#ec4899", "#f97316", "#84cc16", "#6366f1", "#94a3b8",
]

type SortKey = "code" | "name" | "supplier" | "sales" | "gp" | "margin" | "qty" | "items"

export function ProductGroupTab() {
  const { language } = useLanguage()
  const [rows, setRows] = useState<ProductGroupRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<string>("all")
  const [selectedBU, setSelectedBU] = useState<string>("all")
  const [selectedPG, setSelectedPG] = useState<string>("all")
  const [chartBU, setChartBU] = useState<string>("all")
  const [sortKey, setSortKey] = useState<SortKey>("sales")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")

  useEffect(() => {
    loadProductGroupCSV().then(r => { setRows(r); setLoading(false) })
  }, [])

  const years = useMemo(() => [...new Set(rows.map(r => r.year))].filter(Boolean).sort((a, b) => b - a), [rows])
  const bus = useMemo(() => [...new Set(rows.map(r => r.bu))].filter(Boolean).sort(), [rows])

  const productGroups = useMemo(() => {
    const set = new Set<string>()
    for (const r of rows) {
      if (selectedBU !== "all" && r.bu !== selectedBU) continue
      if (r.productGroupName) set.add(r.productGroupName)
    }
    return [...set].sort()
  }, [rows, selectedBU])

  useEffect(() => {
    if (selectedPG !== "all" && !productGroups.includes(selectedPG)) setSelectedPG("all")
  }, [productGroups, selectedPG])

  // Filtered for pie + table
  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (selectedYear !== "all" && r.year !== parseInt(selectedYear)) return false
      if (selectedBU !== "all" && r.bu !== selectedBU) return false
      if (selectedPG !== "all" && r.productGroupName !== selectedPG) return false
      return true
    })
  }, [rows, selectedYear, selectedBU, selectedPG])

  // Pie data: aggregate by Product Group; pick top supplier per group for tooltip
  const pieData = useMemo(() => {
    const map = new Map<string, { name: string; value: number; suppliers: Map<string, number> }>()
    for (const r of filtered) {
      if (!r.productGroupName || r.salesAmount <= 0) continue
      const key = r.productGroupName
      const entry = map.get(key) || { name: key, value: 0, suppliers: new Map() }
      entry.value += r.salesAmount
      const supplier = r.vendorNameEN || r.vendorNameTH || r.vendorNo
      if (supplier) entry.suppliers.set(supplier, (entry.suppliers.get(supplier) || 0) + r.salesAmount)
      map.set(key, entry)
    }
    const total = [...map.values()].reduce((s, x) => s + x.value, 0) || 1
    return [...map.values()]
      .sort((a, b) => b.value - a.value)
      .map((x, i) => {
        const topSupplier = [...x.suppliers.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "—"
        return {
          name: x.name,
          value: x.value,
          pct: +((x.value / total) * 100).toFixed(1),
          supplier: topSupplier,
          color: PALETTE[i % PALETTE.length],
        }
      })
  }, [filtered])

  // Bar chart YoY: top 10 product groups by total sales (filtered by chartBU only), rest Others
  const yoyData = useMemo(() => {
    const buFiltered = rows.filter(r => chartBU === "all" || r.bu === chartBU)
    const totalsByCode = new Map<string, number>()
    for (const r of buFiltered) {
      if (!r.productGroupCode) continue
      totalsByCode.set(r.productGroupCode, (totalsByCode.get(r.productGroupCode) || 0) + r.salesAmount)
    }
    const top = [...totalsByCode.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => e[0])
    const topSet = new Set(top)

    const yearMap = new Map<number, Record<string, number> & { gp?: number }>()
    for (const r of buFiltered) {
      const yr = r.year
      if (!yr) continue
      if (!yearMap.has(yr)) yearMap.set(yr, {} as any)
      const row: any = yearMap.get(yr)
      const key = topSet.has(r.productGroupCode) ? r.productGroupCode : "Others"
      row[key] = (row[key] || 0) + r.salesAmount
      row.gp = (row.gp || 0) + r.grossProfit
    }
    return [...yearMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([year, vals]) => ({ year, ...vals }))
  }, [rows, chartBU])

  const yoyKeys = useMemo(() => {
    const set = new Set<string>()
    for (const d of yoyData) {
      for (const k of Object.keys(d)) {
        if (k === "year" || k === "gp") continue
        set.add(k)
      }
    }
    const keys = [...set]
    keys.sort((a, b) => (a === "Others" ? 1 : b === "Others" ? -1 : a.localeCompare(b)))
    return keys
  }, [yoyData])

  // Table aggregation by Product Group + Supplier
  const tableData = useMemo(() => {
    const map = new Map<string, {
      code: string; name: string; supplier: string;
      sales: number; gp: number; qty: number; items: number;
    }>()
    for (const r of filtered) {
      const supplier = r.vendorNameEN || r.vendorNameTH || r.vendorNo || "—"
      const key = `${r.productGroupCode}__${r.productGroupName}__${supplier}`
      const e = map.get(key) || {
        code: r.productGroupCode, name: r.productGroupName, supplier,
        sales: 0, gp: 0, qty: 0, items: 0,
      }
      e.sales += r.salesAmount
      e.gp += r.grossProfit
      e.qty += r.qty
      e.items += r.uniqueItems
      map.set(key, e)
    }
    const arr = [...map.values()].map(e => ({
      ...e,
      margin: e.sales > 0 ? +((e.gp / e.sales) * 100).toFixed(1) : 0,
    }))
    const dir = sortDir === "asc" ? 1 : -1
    arr.sort((a, b) => {
      const av = (a as any)[sortKey]
      const bv = (b as any)[sortKey]
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir
      return String(av).localeCompare(String(bv)) * dir
    })
    return arr
  }, [filtered, sortKey, sortDir])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir(key === "code" || key === "name" || key === "supplier" ? "asc" : "desc") }
  }

  const SortIcon = ({ k }: { k: SortKey }) => sortKey !== k
    ? <ArrowUpDown className="inline h-3 w-3 ml-1 opacity-50" />
    : sortDir === "asc" ? <ArrowUp className="inline h-3 w-3 ml-1" /> : <ArrowDown className="inline h-3 w-3 ml-1" />

  if (loading) return <div className="space-y-4"><Skeleton className="h-12" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{language === "th" ? "ปี" : "Year"}</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{language === "th" ? "ทุกปี" : "All Years"}</SelectItem>
                  {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{language === "th" ? "ทีม (BU)" : "Team (BU)"}</label>
              <Select value={selectedBU} onValueChange={setSelectedBU}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{language === "th" ? "ทุก BU" : "All BUs"}</SelectItem>
                  {bus.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{language === "th" ? "กลุ่มสินค้า" : "Product Group"}</label>
              <Select value={selectedPG} onValueChange={setSelectedPG}>
                <SelectTrigger className="w-[240px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{language === "th" ? "ทุกกลุ่ม" : "All Groups"}</SelectItem>
                  {productGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Badge variant="outline" className="ml-auto">{tableData.length} {language === "th" ? "รายการ" : "rows"}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {language === "th" ? "สัดส่วนยอดขายตามกลุ่มสินค้า" : "% Revenue by Product Group"}
              {selectedBU !== "all" && <span className="text-muted-foreground text-sm font-normal"> · {selectedBU}</span>}
              {selectedYear !== "all" && <span className="text-muted-foreground text-sm font-normal"> · {selectedYear}</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="h-[320px] flex items-center justify-center text-muted-foreground text-sm">
                {language === "th" ? "ไม่มีข้อมูล" : "No data"}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    outerRadius={110}
                    dataKey="value"
                    label={({ pct }) => `${pct}%`}
                    labelLine={false}
                  >
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatBaht(v)}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const d: any = payload[0].payload
                      return (
                        <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                          <div className="font-semibold">{d.name}</div>
                          <div>{language === "th" ? "ยอดขาย" : "Sales"}: {formatBaht(d.value)} ({d.pct}%)</div>
                          <div className="text-muted-foreground">Supplier: {d.supplier}</div>
                        </div>
                      )
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-3 max-h-32 overflow-auto space-y-1 text-xs">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="tabular-nums">{d.pct}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <CardTitle className="text-base">
                {language === "th" ? "ยอดขายกลุ่มสินค้ารายปี" : "Product Group Sales Year-over-Year"}
              </CardTitle>
              <Select value={chartBU} onValueChange={setChartBU}>
                <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{language === "th" ? "ทุก BU" : "All BUs"}</SelectItem>
                  {bus.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={360}>
              <ComposedChart data={yoyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tickFormatter={(v) => formatBaht(v)} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => formatBaht(v)} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatBaht(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {yoyKeys.map((k, i) => (
                  <Bar key={k} yAxisId="left" dataKey={k} stackId="s" fill={PALETTE[i % PALETTE.length]} />
                ))}
                <Line yAxisId="right" type="monotone" dataKey="gp" name="Gross Profit" stroke="#dc2626" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{language === "th" ? "สรุปกลุ่มสินค้า" : "Product Group Summary"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort("code")}>Code<SortIcon k="code" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort("name")}>Product Group<SortIcon k="name" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort("supplier")}>Supplier<SortIcon k="supplier" /></TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => toggleSort("sales")}>Sales (THB)<SortIcon k="sales" /></TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => toggleSort("gp")}>GP (THB)<SortIcon k="gp" /></TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => toggleSort("margin")}>Margin %<SortIcon k="margin" /></TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => toggleSort("qty")}>Qty<SortIcon k="qty" /></TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => toggleSort("items")}>Items<SortIcon k="items" /></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    {language === "th" ? "ไม่มีข้อมูล" : "No data"}
                  </TableCell></TableRow>
                ) : tableData.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{r.code}</TableCell>
                    <TableCell>{r.name}</TableCell>
                    <TableCell className="text-xs">{r.supplier}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatBaht(r.sales)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatBaht(r.gp)}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.margin}%</TableCell>
                    <TableCell className="text-right tabular-nums">{Math.round(r.qty).toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.items.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
