"use client"

import { useState, useEffect, useMemo } from "react"
import { formatValue, formatBaht } from "@/lib/utils"
import { loadTopProductsCSV, getTopProductsByTeam, getTopProductsYoY, getTopProductsBySalesperson, getTeamProductSummary, getOtherSubTeamBreakdown, type TopProductRecord } from "@/lib/top-products-parser"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Package, TrendingUp, TrendingDown, Users, BarChart3, ChevronDown, ChevronRight } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import {
  Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart,
  PieChart as RechartsPieChart, Pie, Cell,
} from "recharts"

const BU_COLORS: Record<string, string> = {
  PPA: "#3b82f6", IIE: "#10b981", IIS: "#f59e0b", CPC: "#8b5cf6", LCA: "#ef4444", Other: "#6b7280",
}
const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899", "#06b6d4", "#84cc16", "#f97316", "#6366f1",
  "#14b8a6", "#a855f7", "#e11d48", "#0ea5e9", "#d946ef", "#facc15", "#22d3ee", "#4ade80", "#fb923c", "#818cf8"]

interface TopProductsTabProps {
  selectedTeam: string
}

export function TopProductsTab({ selectedTeam }: TopProductsTabProps) {
  const { language } = useLanguage()
  const [records, setRecords] = useState<TopProductRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [subTab, setSubTab] = useState("ranking")
  const [showOtherDetail, setShowOtherDetail] = useState(false)
  const [localYear, setLocalYear] = useState<number>(0)
  const [localCompareYear, setLocalCompareYear] = useState<number | null>(null)

  useEffect(() => {
    loadTopProductsCSV().then(r => {
      setRecords(r)
      const years = [...new Set(r.map(x => x.saleYear))].sort()
      if (years.length > 0) {
        setLocalYear(years[years.length - 1])
        if (years.length > 1) setLocalCompareYear(years[years.length - 2])
      }
      setLoading(false)
    })
  }, [])

  const availableYears = useMemo(() => [...new Set(records.map(r => r.saleYear))].sort(), [records])
  const selectedYear = localYear
  const compareYear = localCompareYear

  // Top 20 products (aggregated across salespersons)
  const topProducts = useMemo(() => getTopProductsByTeam(records, selectedYear, selectedTeam, 20), [records, selectedYear, selectedTeam])

  // YoY comparison
  const yoyProducts = useMemo(() => {
    if (!compareYear) return []
    return getTopProductsYoY(records, selectedYear, compareYear, selectedTeam, 20)
  }, [records, selectedYear, compareYear, selectedTeam])

  // Per salesperson breakdown
  const bySalesperson = useMemo(() => getTopProductsBySalesperson(records, selectedYear, selectedTeam, 5), [records, selectedYear, selectedTeam])

  // Team product summary
  const teamSummary = useMemo(() => getTeamProductSummary(records, selectedYear), [records, selectedYear])
  const otherBreakdown = useMemo(() => getOtherSubTeamBreakdown(records, selectedYear), [records, selectedYear])

  // KPI totals
  const totalAmount = useMemo(() => topProducts.reduce((s, p) => s + p.totalAmount, 0), [topProducts])
  const totalQty = useMemo(() => topProducts.reduce((s, p) => s + p.totalQty, 0), [topProducts])
  const uniqueItems = topProducts.length
  const totalSalespersons = useMemo(() => new Set(bySalesperson.map(s => s.salespersonId)).size, [bySalesperson])

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
      </div>
    )
  }

  const teamLabel = selectedTeam === "consolidated" ? "Consolidated" : selectedTeam

  return (
    <div className="space-y-6">
      {/* Independent Year Filter */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">{language === "th" ? "ปี:" : "Year:"}</span>
          <Select value={localYear.toString()} onValueChange={v => setLocalYear(parseInt(v))}>
            <SelectTrigger size="sm" className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">{language === "th" ? "เทียบกับ:" : "Compare:"}</span>
          <Select value={localCompareYear?.toString() ?? "none"} onValueChange={v => setLocalCompareYear(v === "none" ? null : parseInt(v))}>
            <SelectTrigger size="sm" className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{language === "th" ? "ไม่เทียบ" : "None"}</SelectItem>
              {availableYears.filter(y => y !== localYear).map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "ยอดขายรวม Top 20" : "Top 20 Revenue"}</p>
                <h3 className="text-2xl font-bold mt-1">{formatBaht(totalAmount)}</h3>
                <p className="text-xs text-muted-foreground mt-1">YTD {selectedYear} • {teamLabel}</p>
              </div>
              <div className="rounded-full bg-blue-500/10 p-3"><BarChart3 className="h-6 w-6 text-blue-500" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "จำนวนรวม (Qty)" : "Total Quantity"}</p>
                <h3 className="text-2xl font-bold mt-1">{totalQty.toLocaleString()}</h3>
                <p className="text-xs text-muted-foreground mt-1">{language === "th" ? "หน่วย" : "Units"}</p>
              </div>
              <div className="rounded-full bg-green-500/10 p-3"><Package className="h-6 w-6 text-green-500" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "จำนวนสินค้า" : "Unique Products"}</p>
                <h3 className="text-2xl font-bold mt-1">{uniqueItems}</h3>
                <p className="text-xs text-muted-foreground mt-1">Top items</p>
              </div>
              <div className="rounded-full bg-purple-500/10 p-3"><Package className="h-6 w-6 text-purple-500" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "จำนวนพนักงานขาย" : "Salespersons"}</p>
                <h3 className="text-2xl font-bold mt-1">{totalSalespersons}</h3>
                <p className="text-xs text-muted-foreground mt-1">{language === "th" ? "คน" : "People"}</p>
              </div>
              <div className="rounded-full bg-orange-500/10 p-3"><Users className="h-6 w-6 text-orange-500" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sub-tabs */}
      <Tabs value={subTab} onValueChange={setSubTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="ranking">{language === "th" ? "อันดับสินค้า" : "Product Ranking"}</TabsTrigger>
          {compareYear && <TabsTrigger value="yoy">{language === "th" ? "เปรียบเทียบ YoY" : "YoY Comparison"}</TabsTrigger>}
          <TabsTrigger value="salesperson">{language === "th" ? "ตามพนักงานขาย" : "By Salesperson"}</TabsTrigger>
          <TabsTrigger value="team-summary">{language === "th" ? "ตามทีม" : "By Team"}</TabsTrigger>
        </TabsList>

        {/* ===== RANKING ===== */}
        <TabsContent value="ranking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? `Top 20 สินค้าขายดี ${selectedYear}` : `Top 20 Products ${selectedYear}`} — {teamLabel}</CardTitle>
              <CardDescription>{language === "th" ? "เรียงตามยอดขายรวม (Aggregated across salespersons)" : "Sorted by total revenue (aggregated across salespersons)"}</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Bar chart */}
              <ResponsiveContainer width="100%" height={Math.max(400, topProducts.length * 28)}>
                <BarChart data={topProducts.slice(0, 15)} layout="vertical" margin={{ left: 200, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tickFormatter={(v: number) => formatBaht(v)} />
                   <YAxis type="category" dataKey="description" width={190} tick={{ fontSize: 11 }} />
                   <Tooltip formatter={(v: number) => formatBaht(v)} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  <Bar dataKey="totalAmount" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} name={language === "th" ? "ยอดขาย" : "Revenue"} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "รายละเอียดสินค้า" : "Product Details"}</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm border">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-center py-2 px-2 font-semibold border w-12">#</th>
                    <th className="text-left py-2 px-3 font-semibold border">{language === "th" ? "รหัสสินค้า" : "Item No."}</th>
                    <th className="text-left py-2 px-3 font-semibold border">{language === "th" ? "รายละเอียด" : "Description"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-28">{language === "th" ? "จำนวน" : "Qty"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-36">{language === "th" ? "ยอดขาย (฿)" : "Revenue (฿)"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-20">{language === "th" ? "% สัดส่วน" : "% Share"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-20">{language === "th" ? "พนง.ขาย" : "Sales Reps"}</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, idx) => (
                    <tr key={p.itemNo} className={idx % 2 === 0 ? "" : "bg-muted/30"}>
                      <td className="text-center py-2 px-2 border font-medium">{idx + 1}</td>
                      <td className="py-2 px-3 border font-mono text-xs">{p.itemNo}</td>
                      <td className="py-2 px-3 border">{p.description}</td>
                      <td className="text-right py-2 px-3 border tabular-nums">{p.totalQty.toLocaleString()}</td>
                       <td className="text-right py-2 px-3 border font-semibold tabular-nums">{formatBaht(p.totalAmount)}</td>
                      <td className="text-right py-2 px-3 border">{totalAmount > 0 ? ((p.totalAmount / totalAmount) * 100).toFixed(1) : 0}%</td>
                      <td className="text-right py-2 px-3 border">{p.salespersonCount}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-primary/5 font-semibold">
                    <td colSpan={3} className="py-2 px-3 border">{language === "th" ? "รวมทั้งหมด" : "Grand Total"}</td>
                    <td className="text-right py-2 px-3 border tabular-nums">{totalQty.toLocaleString()}</td>
                     <td className="text-right py-2 px-3 border tabular-nums">{formatBaht(totalAmount)}</td>
                    <td className="text-right py-2 px-3 border">100%</td>
                    <td className="text-right py-2 px-3 border">{totalSalespersons}</td>
                  </tr>
                </tfoot>
              </table>
            </CardContent>
          </Card>

          {/* Pie chart */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "สัดส่วนยอดขาย Top 10" : "Top 10 Revenue Share"}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <RechartsPieChart>
                  <Pie
                    data={topProducts.slice(0, 10).map((p, i) => ({ name: p.description, value: p.totalAmount, fill: CHART_COLORS[i % CHART_COLORS.length] }))}
                    cx="50%" cy="50%" outerRadius={140} dataKey="value"
                    label={({ name, percent }) => `${name?.toString().substring(0, 20)}${(name?.toString().length || 0) > 20 ? "…" : ""} ${(percent * 100).toFixed(0)}%`}
                  >
                    {topProducts.slice(0, 10).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                   <Tooltip formatter={(v: number) => formatBaht(v)} />
                   <Legend />
                </RechartsPieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== YoY COMPARISON ===== */}
        {compareYear && (
          <TabsContent value="yoy" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? `เปรียบเทียบสินค้า ${compareYear} → ${selectedYear}` : `Product Comparison ${compareYear} → ${selectedYear}`} — {teamLabel}</CardTitle>
                <CardDescription>{language === "th" ? "เปรียบเทียบยอดขายสินค้า Top 20 ระหว่างสองปี" : "Year-over-year comparison of top 20 products"}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={500}>
                  <BarChart data={yoyProducts.slice(0, 15)} layout="vertical" margin={{ left: 200, right: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                     <XAxis type="number" tickFormatter={(v: number) => formatBaht(v)} />
                     <YAxis type="category" dataKey="description" width={190} tick={{ fontSize: 11 }} />
                     <Tooltip formatter={(v: number) => formatBaht(v)} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                    <Legend />
                    <Bar dataKey="prevAmount" fill="hsl(var(--chart-2))" name={`${compareYear}`} radius={[0, 4, 4, 0]} />
                    <Bar dataKey="currentAmount" fill="hsl(var(--chart-1))" name={`${selectedYear}`} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? "ตารางเปรียบเทียบ" : "Comparison Table"}</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm border">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-center py-2 px-2 font-semibold border w-12">#</th>
                      <th className="text-left py-2 px-3 font-semibold border">{language === "th" ? "รายละเอียด" : "Description"}</th>
                      <th className="text-right py-2 px-3 font-semibold border w-28">{language === "th" ? "Qty" : "Qty"} {compareYear}</th>
                      <th className="text-right py-2 px-3 font-semibold border w-32">{language === "th" ? "ยอดขาย" : "Revenue"} {compareYear}</th>
                      <th className="text-right py-2 px-3 font-semibold border w-28">{language === "th" ? "Qty" : "Qty"} {selectedYear}</th>
                      <th className="text-right py-2 px-3 font-semibold border w-32">{language === "th" ? "ยอดขาย" : "Revenue"} {selectedYear}</th>
                      <th className="text-right py-2 px-3 font-semibold border w-24">%{language === "th" ? "เปลี่ยนแปลง" : "Change"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yoyProducts.map((p, idx) => (
                      <tr key={p.itemNo} className={idx % 2 === 0 ? "" : "bg-muted/30"}>
                        <td className="text-center py-2 px-2 border">{idx + 1}</td>
                        <td className="py-2 px-3 border">{p.description}</td>
                         <td className="text-right py-2 px-3 border text-muted-foreground tabular-nums">{p.prevQty.toLocaleString()}</td>
                         <td className="text-right py-2 px-3 border text-muted-foreground tabular-nums">{formatBaht(p.prevAmount)}</td>
                         <td className="text-right py-2 px-3 border tabular-nums">{p.currentQty.toLocaleString()}</td>
                         <td className="text-right py-2 px-3 border font-semibold tabular-nums">{formatBaht(p.currentAmount)}</td>
                        <td className={`text-right py-2 px-3 border font-semibold ${p.amountChangePct >= 0 ? "text-green-600" : "text-red-600"}`}>
                          <div className="flex items-center justify-end gap-1">
                            {p.amountChangePct >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {p.amountChangePct >= 0 ? "+" : ""}{p.amountChangePct}%
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* ===== BY SALESPERSON ===== */}
        <TabsContent value="salesperson" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? `Top 5 สินค้าตามพนักงานขาย ${selectedYear}` : `Top 5 Products by Salesperson ${selectedYear}`} — {teamLabel}</CardTitle>
              <CardDescription>{language === "th" ? "สินค้าขายดี 5 อันดับแรกของแต่ละพนักงานขาย" : "Top 5 selling products per salesperson"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {bySalesperson.map((sp) => {
                const spTotal = sp.products.reduce((s, p) => s + p.totalAmount, 0)
                return (
                  <div key={sp.salespersonId} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono">{sp.salespersonId}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {language === "th" ? "ยอดรวม Top 5:" : "Top 5 Total:"} {formatBaht(spTotal)}
                        </span>
                      </div>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-center py-1 px-2 font-medium w-10">#</th>
                          <th className="text-left py-1 px-2 font-medium">{language === "th" ? "สินค้า" : "Product"}</th>
                          <th className="text-right py-1 px-2 font-medium w-24">{language === "th" ? "จำนวน" : "Qty"}</th>
                          <th className="text-right py-1 px-2 font-medium w-32">{language === "th" ? "ยอดขาย" : "Revenue"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sp.products.map((p, idx) => (
                          <tr key={p.itemNo} className={idx % 2 === 0 ? "" : "bg-muted/20"}>
                            <td className="text-center py-1 px-2">{idx + 1}</td>
                            <td className="py-1 px-2 text-xs">{p.description}</td>
                             <td className="text-right py-1 px-2 tabular-nums">{p.totalQty.toLocaleString()}</td>
                             <td className="text-right py-1 px-2 font-medium tabular-nums">{formatBaht(p.totalAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              })}
              {bySalesperson.length === 0 && (
                <p className="text-center text-muted-foreground py-8">{language === "th" ? "ไม่พบข้อมูลสำหรับปีและทีมที่เลือก" : "No data for selected year and team"}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== TEAM SUMMARY ===== */}
        <TabsContent value="team-summary" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? `สรุปสินค้าตามทีม ${selectedYear}` : `Product Summary by Team ${selectedYear}`}</CardTitle>
              <CardDescription>{language === "th" ? "จำนวนสินค้า ยอดขาย และสินค้าขายดีอันดับ 1 ของแต่ละทีม" : "Product count, revenue, and top product per team"}</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Bar chart by team */}
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={teamSummary}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="bu" />
                   <YAxis tickFormatter={(v: number) => formatBaht(v)} />
                   <Tooltip formatter={(v: number) => formatBaht(v)} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  <Bar dataKey="totalAmount" name={language === "th" ? "ยอดขาย" : "Revenue"} radius={[4, 4, 0, 0]}>
                    {teamSummary.map((entry, i) => <Cell key={i} fill={BU_COLORS[entry.bu] || "#6b7280"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="overflow-x-auto pt-6">
              <table className="w-full text-sm border">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left py-2 px-3 font-semibold border">{language === "th" ? "ทีม" : "Team"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-28">{language === "th" ? "จำนวนสินค้า" : "Products"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-28">{language === "th" ? "จำนวนรวม" : "Total Qty"}</th>
                    <th className="text-right py-2 px-3 font-semibold border w-36">{language === "th" ? "ยอดขาย (฿)" : "Revenue (฿)"}</th>
                    <th className="text-left py-2 px-3 font-semibold border">{language === "th" ? "สินค้าขายดีอันดับ 1" : "Top Product"}</th>
                  </tr>
                </thead>
                <tbody>
                  {teamSummary.map((t, idx) => (
                    <>
                      <tr key={t.bu} className={`${idx % 2 === 0 ? "" : "bg-muted/30"} ${t.bu === "Other" ? "cursor-pointer hover:bg-muted/50" : ""}`}
                        onClick={() => t.bu === "Other" && setShowOtherDetail(!showOtherDetail)}
                      >
                        <td className="py-2 px-3 border">
                          <div className="flex items-center gap-1">
                            {t.bu === "Other" && (showOtherDetail ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                            <Badge style={{ backgroundColor: BU_COLORS[t.bu] || "#6b7280", color: "#fff" }}>{t.bu}</Badge>
                          </div>
                        </td>
                        <td className="text-right py-2 px-3 border">{t.uniqueProducts}</td>
                         <td className="text-right py-2 px-3 border tabular-nums">{t.totalQty.toLocaleString()}</td>
                         <td className="text-right py-2 px-3 border font-semibold tabular-nums">{formatBaht(t.totalAmount)}</td>
                        <td className="py-2 px-3 border text-xs">{t.topProduct}</td>
                      </tr>
                      {t.bu === "Other" && showOtherDetail && otherBreakdown.map((sub, si) => (
                        <tr key={`other-${sub.teamCode}`} className="bg-muted/10">
                          <td className="py-1.5 px-3 border pl-10">
                            <Badge variant="outline" className="text-xs font-mono">{sub.label}</Badge>
                          </td>
                          <td className="text-right py-1.5 px-3 border text-muted-foreground">{sub.uniqueProducts}</td>
                           <td className="text-right py-1.5 px-3 border text-muted-foreground tabular-nums">{sub.totalQty.toLocaleString()}</td>
                           <td className="text-right py-1.5 px-3 border text-muted-foreground tabular-nums">{formatBaht(sub.totalAmount)}</td>
                          <td className="py-1.5 px-3 border text-xs text-muted-foreground">{sub.topProduct}</td>
                        </tr>
                      ))}
                    </>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
