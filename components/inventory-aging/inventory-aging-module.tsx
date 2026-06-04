"use client"

import { useState, useEffect, useMemo } from "react"
import { formatValue } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertTriangle,
  Package,
  TrendingDown,
  Download,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  Warehouse,
} from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  Cell,
} from "recharts"
import { loadInventoryCSV, computeAgingSummary, type AgingSummary, type InventoryItem } from "@/lib/inventory-parser"
import { Skeleton } from "@/components/ui/skeleton"
import { exportInventoryAgingData } from "@/lib/excel-export"
import { OverviewYearBuckets, DAY_BUCKETS, bucketIndex } from "./overview-year-buckets"

function extractYear(dateStr: string): number {
  if (!dateStr) return 0
  const match = dateStr.match(/^(\d{4})/)
  return match ? parseInt(match[1]) : 0
}

export function InventoryAgingModule() {
  const [allItems, setAllItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedWarehouse, setSelectedWarehouse] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState<string>("all")
  const [selectedBU, setSelectedBU] = useState<string>("all")
  const [selectedProductGroup, setSelectedProductGroup] = useState<string>("all")
  const { language } = useLanguage()

  useEffect(() => {
    loadInventoryCSV().then(items => {
      setAllItems(items)
      setLoading(false)
    })
  }, [])

  const availableYears = useMemo(() => {
    const years = new Set<number>()
    for (const item of allItems) {
      const y = extractYear(item.entryDate)
      if (y >= 2010 && y <= 2030) years.add(y)
    }
    return [...years].sort((a, b) => b - a)
  }, [allItems])

  const availableBUs = useMemo(() => {
    const s = new Set<string>()
    for (const it of allItems) if (it.bu) s.add(it.bu)
    return [...s].sort()
  }, [allItems])

  const availableProductGroups = useMemo(() => {
    const s = new Set<string>()
    for (const it of allItems) {
      if (selectedBU !== "all" && it.bu !== selectedBU) continue
      if (it.productGroupName) s.add(it.productGroupName)
    }
    return [...s].sort()
  }, [allItems, selectedBU])

  // Reset product group when BU changes and current selection no longer valid
  useEffect(() => {
    if (selectedProductGroup !== "all" && !availableProductGroups.includes(selectedProductGroup)) {
      setSelectedProductGroup("all")
    }
  }, [selectedBU, availableProductGroups, selectedProductGroup])

  const filteredItems = useMemo(() => {
    let items = allItems
    if (selectedYear !== "all") {
      const year = parseInt(selectedYear)
      items = items.filter(item => extractYear(item.entryDate) === year)
    }
    if (selectedBU !== "all") items = items.filter(i => i.bu === selectedBU)
    if (selectedProductGroup !== "all") items = items.filter(i => i.productGroupName === selectedProductGroup)
    return items
  }, [allItems, selectedYear, selectedBU, selectedProductGroup])

  const summary = useMemo<AgingSummary | null>(() => {
    if (filteredItems.length === 0) return null
    return computeAgingSummary(filteredItems)
  }, [filteredItems])

  // Standardized 5-bucket day aggregation (1-90, 91-180, 181-270, 271-365, >365)
  const dayAgg = useMemo(() => {
    const N = DAY_BUCKETS.length
    const totalsByBucket = new Array(N).fill(0)
    let grand = 0
    const whMap = new Map<string, { vals: number[]; skus: Set<string>; total: number }>()
    for (const it of filteredItems) {
      const i = bucketIndex(it.daysInStock)
      totalsByBucket[i] += it.valTotal
      grand += it.valTotal
      const wh = it.warehouse || "Unknown"
      if (!whMap.has(wh)) whMap.set(wh, { vals: new Array(N).fill(0), skus: new Set(), total: 0 })
      const w = whMap.get(wh)!
      w.vals[i] += it.valTotal
      w.total += it.valTotal
      w.skus.add(it.itemNo)
    }
    const warehouses = [...whMap.entries()]
      .filter(([, d]) => d.total > 0)
      .map(([wh, d]) => {
        const atRisk = d.vals[N - 1]
        return {
          warehouse: wh,
          vals: d.vals,
          skuCount: d.skus.size,
          total: d.total,
          pctAtRisk: d.total > 0 ? +((atRisk / d.total) * 100).toFixed(1) : 0,
        }
      })
      .sort((a, b) => b.total - a.total)
    return { totalsByBucket, grand, warehouses }
  }, [filteredItems])

  const filteredSlowMoving = useMemo(() => {
    if (!summary) return []
    let items = summary.topSlowMoving
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      items = items.filter(i => i.itemName.toLowerCase().includes(term) || i.itemNo.toLowerCase().includes(term))
    }
    if (selectedWarehouse) {
      items = items.filter(i => i.warehouse === selectedWarehouse)
    }
    return items
  }, [summary, searchTerm, selectedWarehouse])

  const reportDate = useMemo(() => {
    let maxDate = ""
    for (const item of allItems) {
      if (item.reportDate && item.reportDate > maxDate) maxDate = item.reportDate
    }
    if (!maxDate) return ""
    const d = new Date(maxDate)
    if (isNaN(d.getTime())) return maxDate
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, " ")
  }, [allItems])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Inventory Aging</h1>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[140px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === "th" ? "ทุกปี" : "All Years"}</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-center py-12 text-muted-foreground">
          {language === "th" ? "ไม่พบข้อมูลสำหรับปีที่เลือก" : "No data found for selected year"}
        </div>
      </div>
    )
  }




  const N = DAY_BUCKETS.length
  const freshValue = dayAgg.totalsByBucket[0] || 0
  const freshPct = dayAgg.grand > 0 ? +((freshValue / dayAgg.grand) * 100).toFixed(1) : 0
  const capitalTied = dayAgg.totalsByBucket[N - 1] || 0
  const over365Pct = dayAgg.grand > 0 ? ((capitalTied / dayAgg.grand) * 100).toFixed(1) : "0"
  const aging271_365 = dayAgg.totalsByBucket[N - 2] || 0
  const atRiskSkuSet = new Set<string>()
  for (const it of filteredItems) if (it.daysInStock > 365) atRiskSkuSet.add(it.itemNo)
  const atRiskSkuCount = atRiskSkuSet.size

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory Aging</h1>
          <p className="text-muted-foreground mt-1">
            {language === "th"
              ? `ข้อมูล ณ วันที่ ${reportDate}${selectedYear !== "all" ? ` (ปี ${selectedYear})` : ""}`
              : `Data as of ${reportDate}${selectedYear !== "all" ? ` (${selectedYear})` : ""}`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={selectedBU} onValueChange={setSelectedBU}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={language === "th" ? "ทีม (BU)" : "Team (BU)"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === "th" ? "ทุก BU" : "All BUs"}</SelectItem>
              {availableBUs.map(b => (
                <SelectItem key={b} value={b}>{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedProductGroup} onValueChange={setSelectedProductGroup}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder={language === "th" ? "กลุ่มสินค้า" : "Product Group"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === "th" ? "ทุกกลุ่มสินค้า" : "All Product Groups"}</SelectItem>
              {availableProductGroups.map(g => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[140px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === "th" ? "ทุกปี" : "All Years"}</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => exportInventoryAgingData({ items: filteredItems, selectedYear })}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Executive KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "มูลค่าสินค้าคงคลัง" : "Total Inventory Value"}</p>
                <h3 className="text-2xl font-bold mt-1">{formatValue(Math.round(summary.totalValue / 1000))}</h3>
                <p className="text-xs text-muted-foreground mt-1">{summary.totalSKUs.toLocaleString()} SKUs</p>
              </div>
              <div className="rounded-full bg-blue-500/10 p-3">
                <Package className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "สินค้าใหม่ (1-90 วัน)" : "Fresh Stock (1-90 days)"}</p>
                <h3 className="text-2xl font-bold mt-1">{formatValue(Math.round(freshValue / 1000))}</h3>
                <p className="text-xs text-green-600 mt-1">{freshPct}% {language === "th" ? "ของคลัง" : "of total"}</p>
              </div>
              <div className="rounded-full bg-green-500/10 p-3">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "อายุเฉลี่ย (วัน)" : "Avg Days In Stock"}</p>
                <h3 className="text-2xl font-bold mt-1">{summary.avgDaysInStock.toLocaleString()} {language === "th" ? "วัน" : "days"}</h3>
                <p className="text-xs text-muted-foreground mt-1">{language === "th" ? "ถ่วงน้ำหนักตามปริมาณ" : "Weighted by quantity"}</p>
              </div>
              <div className="rounded-full bg-amber-500/10 p-3">
                <Clock className="h-6 w-6 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "สินค้าเสี่ยง (เกิน 365 วัน)" : "At Risk (>365 days)"}</p>
                <h3 className="text-2xl font-bold mt-1 text-red-600">{formatValue(Math.round(capitalTied / 1000))}</h3>
                <div className="flex items-center gap-1 mt-1">
                  <AlertTriangle className="h-3 w-3 text-red-500" />
                  <span className="text-xs text-red-500 font-medium">{over365Pct}% {language === "th" ? "ของคลัง" : "of inventory"}</span>
                </div>
              </div>
              <div className="rounded-full bg-red-500/10 p-3">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full max-w-2xl grid-cols-4">
          <TabsTrigger value="overview">{language === "th" ? "ภาพรวม" : "Overview"}</TabsTrigger>
          <TabsTrigger value="warehouse">{language === "th" ? "ตามคลัง" : "By Warehouse"}</TabsTrigger>
          <TabsTrigger value="slow-moving">{language === "th" ? "สินค้าเคลื่อนไหวช้า" : "Slow Moving"}</TabsTrigger>
          <TabsTrigger value="top-value">{language === "th" ? "มูลค่าสูงสุด" : "Top Value"}</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <OverviewYearBuckets items={filteredItems} selectedBU={selectedBU} language={language} />
        </TabsContent>


        {/* By Warehouse Tab */}
        <TabsContent value="warehouse" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "สินค้าคงคลังแยกตามคลังสินค้า" : "Inventory by Warehouse"}</CardTitle>
              <CardDescription>{language === "th" ? "มูลค่าและ Aging Distribution แต่ละคลัง" : "Value and aging distribution by warehouse"}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>{language === "th" ? "คลังสินค้า" : "Warehouse"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "มูลค่ารวม (K)" : "Total Value (K)"}</TableHead>
                    <TableHead className="text-right">SKUs</TableHead>
                    {DAY_BUCKETS.map((b, i) => (
                      <TableHead key={i} className="text-right" style={{ backgroundColor: `${b.color}10` }}>
                        {language === "th" ? b.labelTH : b.short}
                      </TableHead>
                    ))}
                    <TableHead className="text-right">{language === "th" ? "% เสี่ยง" : "% At Risk"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dayAgg.warehouses.map((wh, idx) => (
                    <TableRow key={idx} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Warehouse className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold">{wh.warehouse}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatValue(Math.round(wh.total / 1000))}</TableCell>
                      <TableCell className="text-right">{wh.skuCount}</TableCell>
                      {wh.vals.map((v, i) => (
                        <TableCell key={i} className="text-right tabular-nums" style={{ color: DAY_BUCKETS[i].color }}>
                          {v > 0 ? formatValue(Math.round(v / 1000)) : "-"}
                        </TableCell>
                      ))}
                      <TableCell className="text-right">
                        <Badge variant={wh.pctAtRisk > 50 ? "destructive" : wh.pctAtRisk > 20 ? "secondary" : "default"}>
                          {wh.pctAtRisk}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Warehouse Value Chart */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "มูลค่าตามคลังสินค้า" : "Value by Warehouse"}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={dayAgg.warehouses.slice(0, 8).map(wh => {
                  const row: Record<string, string | number> = { name: wh.warehouse }
                  DAY_BUCKETS.forEach((b, i) => { row[b.short] = Math.round(wh.vals[i] / 1000) })
                  return row
                })}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => formatValue(v)} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} formatter={(v: number) => formatValue(v)} />
                  <Legend />
                  {DAY_BUCKETS.map((b, i) => (
                    <Bar key={b.key} dataKey={b.short} stackId="a" fill={b.color} radius={i === DAY_BUCKETS.length - 1 ? [4, 4, 0, 0] : undefined} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Slow Moving Tab */}
        <TabsContent value="slow-moving" className="space-y-6">
          {/* Alert Summary */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-red-500/5 border-red-500/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <AlertTriangle className="h-10 w-10 text-red-500" />
                  <div>
                    <p className="text-sm text-red-700">{language === "th" ? "สินค้าเกิน 365 วัน (มูลค่า)" : "Items >365 days (Value)"}</p>
                    <h3 className="text-2xl font-bold text-red-700">{formatValue(Math.round(capitalTied / 1000))}</h3>
                    <p className="text-xs text-red-600">{over365Pct}% {language === "th" ? "ของคลังทั้งหมด" : "of total inventory"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-amber-500/5 border-amber-500/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <Clock className="h-10 w-10 text-amber-500" />
                  <div>
                    <p className="text-sm text-amber-700">{language === "th" ? "จำนวน SKU เสี่ยง" : "At-Risk SKU Count"}</p>
                    <h3 className="text-2xl font-bold text-amber-700">{atRiskSkuCount.toLocaleString()}</h3>
                    <p className="text-xs text-amber-600">{language === "th" ? "รายการเกิน 365 วัน" : "items over 365 days"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-500/5 border-blue-500/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <DollarSign className="h-10 w-10 text-blue-500" />
                  <div>
                    <p className="text-sm text-blue-700">{language === "th" ? "เงินทุนที่ติดอยู่" : "Capital Tied Up"}</p>
                    <h3 className="text-2xl font-bold text-blue-700">{formatValue(Math.round((aging271_365 + capitalTied) / 1000))}</h3>
                    <p className="text-xs text-blue-600">{language === "th" ? "สินค้าเกิน 270 วัน" : "Items 271+ days"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={language === "th" ? "ค้นหาชื่อสินค้า..." : "Search item name..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            {selectedWarehouse && (
              <Button variant="outline" size="sm" onClick={() => setSelectedWarehouse(null)}>
                {selectedWarehouse} ✕
              </Button>
            )}
          </div>

          {/* Top Slow Moving Items */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "Top 20 สินค้าเคลื่อนไหวช้า (มูลค่าสูงสุด)" : "Top 20 Slow Moving Items (Highest Value)"}</CardTitle>
              <CardDescription>{language === "th" ? "สินค้าที่อยู่ในคลังเกิน 90 วัน เรียงตามมูลค่า" : "Items in stock over 90 days, sorted by value"}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>#</TableHead>
                    <TableHead>{language === "th" ? "รหัสสินค้า" : "Item No"}</TableHead>
                    <TableHead>{language === "th" ? "ชื่อสินค้า" : "Item Name"}</TableHead>
                    <TableHead>{language === "th" ? "คลัง" : "Warehouse"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "ปริมาณ" : "Qty"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "มูลค่า (บาท)" : "Value (Baht)"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "อายุ (วัน)" : "Days"}</TableHead>
                    <TableHead>{language === "th" ? "วันที่รับเข้า" : "Entry Date"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSlowMoving.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{item.itemNo}</TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate" title={item.itemName}>{item.itemName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="cursor-pointer" onClick={() => setSelectedWarehouse(item.warehouse)}>
                          {item.warehouse}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{item.qty.toLocaleString()} {item.unit}</TableCell>
                      <TableCell className="text-right font-semibold text-red-600">{item.value.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={item.days > 365 ? "destructive" : "secondary"}>
                          {item.days.toLocaleString()} {language === "th" ? "วัน" : "d"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.entryDate}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Top Value Tab */}
        <TabsContent value="top-value" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "Top 20 สินค้ามูลค่าสูงสุด" : "Top 20 Highest Value Items"}</CardTitle>
              <CardDescription>{language === "th" ? "สินค้าที่มีมูลค่าสูงสุดในคลัง" : "Highest value items across all warehouses"}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>#</TableHead>
                    <TableHead>{language === "th" ? "รหัสสินค้า" : "Item No"}</TableHead>
                    <TableHead>{language === "th" ? "ชื่อสินค้า" : "Item Name"}</TableHead>
                    <TableHead>{language === "th" ? "คลัง" : "Warehouse"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "ปริมาณ" : "Qty"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "มูลค่า (บาท)" : "Value (Baht)"}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "อายุ (วัน)" : "Days"}</TableHead>
                    <TableHead>{language === "th" ? "ช่วงอายุ" : "Age Bucket"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.topValueItems.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{item.itemNo}</TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate" title={item.itemName}>{item.itemName}</TableCell>
                      <TableCell><Badge variant="outline">{item.warehouse}</Badge></TableCell>
                      <TableCell className="text-right">{item.qty.toLocaleString()} {item.unit}</TableCell>
                      <TableCell className="text-right font-semibold">{item.value.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-right">{item.days.toLocaleString()} {language === "th" ? "วัน" : "d"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={item.ageBucket.includes(">90") ? "destructive" : item.ageBucket.includes("61") ? "secondary" : "default"}
                        >
                          {item.ageBucket}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Executive Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                {language === "th" ? "ข้อเสนอแนะสำหรับผู้บริหาร" : "Executive Recommendations"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
                <p className="font-semibold text-red-700">
                  {language === "th" ? "⚠️ สินค้าเกิน 365 วัน คิดเป็น " : "⚠️ Items >365 days represent "}
                  {over365Pct}%
                  {language === "th" ? " ของมูลค่าคลังทั้งหมด" : " of total inventory value"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {language === "th"
                    ? `มูลค่า ${formatValue(Math.round(capitalTied / 1000))} ควรพิจารณาจัดโปรโมชั่นหรือตัดจำหน่าย`
                    : `Value ${formatValue(Math.round(capitalTied / 1000))} — consider promotions or write-off`}
                </p>
              </div>
              <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                <p className="font-semibold text-amber-700">
                  {language === "th" ? "📦 คลัง W9 และ W1 ถือครองมูลค่ารวม 88% ของทั้งหมด" : "📦 Warehouses W9 and W1 hold 88% of total value"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {language === "th" ? "ควรเน้นบริหารสต็อก 2 คลังนี้เป็นพิเศษ" : "Focus inventory management on these 2 warehouses"}
                </p>
              </div>
              <div className="p-4 bg-green-500/5 border border-green-500/20 rounded-lg">
                <p className="font-semibold text-green-700">
                  {language === "th" ? "✅ ปรับ Min-Max Stock Level ลดเงินทุนจม" : "✅ Adjust Min-Max Stock to reduce tied-up capital"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {language === "th" ? "ลดระดับ Safety Stock ของสินค้า Slow-moving เพื่อปรับปรุง Cash Flow" : "Lower safety stock for slow-moving items to improve cash flow"}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
