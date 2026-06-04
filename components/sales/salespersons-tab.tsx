"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { formatValue, formatBaht } from "@/lib/utils"
import {
  loadSalespersonCSV,
  getSalespersonsByBU,
  getBUSummary,
  getSalespersonYears,
  type SalespersonMonthlyRecord,
} from "@/lib/salesperson-parser"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Users, TrendingUp, TrendingDown, DollarSign, UserCheck, X } from "lucide-react"

const BU_LIST = ["PPA", "IIE", "IIS", "CPC", "LCA", "Other"]
const BU_COLORS: Record<string, string> = {
  PPA: "#3b82f6",
  IIE: "#8b5cf6",
  IIS: "#06b6d4",
  CPC: "#f59e0b",
  LCA: "#10b981",
  Other: "#6b7280",
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

// Tiny inline sparkline (SVG bars). Pure presentational, no recharts overhead.
function Sparkline({ values, color, width = 100, height = 28 }: { values: number[]; color: string; width?: number; height?: number }) {
  const max = Math.max(...values, 1)
  const barW = width / values.length
  return (
    <svg width={width} height={height} className="inline-block align-middle">
      {values.map((v, i) => {
        const h = max > 0 ? (Math.abs(v) / max) * (height - 2) : 0
        return (
          <rect
            key={i}
            x={i * barW + 0.5}
            y={height - h}
            width={Math.max(barW - 1, 1)}
            height={h}
            fill={color}
            opacity={v >= 0 ? 0.85 : 0.4}
          />
        )
      })}
    </svg>
  )
}

export function SalespersonsTab() {
  const { language } = useLanguage()
  const [records, setRecords] = useState<SalespersonMonthlyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<number>(2025)
  const [compareYear, setCompareYear] = useState<number>(2024)
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [selectedBU, setSelectedBU] = useState<string>("ALL")
  const [selectedPersonCode, setSelectedPersonCode] = useState<string | null>(null)

  useEffect(() => {
    loadSalespersonCSV()
      .then((r) => {
        setRecords(r)
        const yrs = getSalespersonYears(r)
        setAvailableYears(yrs)
        if (yrs.length) {
          const latest = yrs[yrs.length - 1]
          const prev = yrs.length > 1 ? yrs[yrs.length - 2] : latest
          setSelectedYear(latest)
          setCompareYear(prev)
        }
      })
      .catch((e) => console.error("salesperson load failed", e))
      .finally(() => setLoading(false))
  }, [])

  // BU summaries
  const buRowsCurrent = useMemo(
    () => (records.length ? getBUSummary(records, selectedYear) : []),
    [records, selectedYear],
  )
  const buRowsCompare = useMemo(
    () => (records.length ? getBUSummary(records, compareYear) : []),
    [records, compareYear],
  )
  const buCompareMap = useMemo(
    () => new Map(buRowsCompare.map((b) => [b.bu, b])),
    [buRowsCompare],
  )

  // Per-person rows for selected BU (or ALL) with monthly arrays for sparklines
  type PersonRow = {
    code: string
    name: string
    bu: string
    ytdSales: number
    ytdCost: number
    ytdGrossProfit: number
    marginPct: number
    invoiceCount: number
    monthlySales: number[]
    compareSales: number
    yoyPct: number
  }

  const personRows: PersonRow[] = useMemo(() => {
    if (!records.length) return []
    const bus = selectedBU === "ALL" ? BU_LIST : [selectedBU]
    const rows: PersonRow[] = []
    for (const bu of bus) {
      const cur = getSalespersonsByBU(records, bu, selectedYear)
      const cmp = getSalespersonsByBU(records, bu, compareYear)
      const cmpMap = new Map(cmp.map((p) => [p.code, p]))
      for (const p of cur) {
        const c = cmpMap.get(p.code)
        const compareSales = c?.ytdSales || 0
        const yoyPct =
          compareSales > 0 ? +(((p.ytdSales - compareSales) / compareSales) * 100).toFixed(1) : 0
        rows.push({
          code: p.code,
          name: p.name || p.code,
          bu,
          ytdSales: p.ytdSales,
          ytdCost: p.ytdCost,
          ytdGrossProfit: p.ytdGrossProfit,
          marginPct: p.marginPct,
          invoiceCount: p.invoiceCount,
          monthlySales: p.monthlySales,
          compareSales,
          yoyPct,
        })
      }
    }
    return rows.sort((a, b) => b.ytdSales - a.ytdSales)
  }, [records, selectedYear, compareYear, selectedBU])

  // Per-capita rows
  const perCapitaRows = useMemo(() => {
    return buRowsCurrent
      .filter((b) => b.salespersonCount > 0)
      .map((b) => {
        const cmp = buCompareMap.get(b.bu)
        const costPerCapita = b.ytdCost / b.salespersonCount
        const revenuePerCapita = b.ytdSales / b.salespersonCount
        const gpPerCapita = b.grossProfit / b.salespersonCount
        const cmpRevPerCapita =
          cmp && cmp.salespersonCount > 0 ? cmp.ytdSales / cmp.salespersonCount : 0
        const yoyPct =
          cmpRevPerCapita > 0
            ? +(((revenuePerCapita - cmpRevPerCapita) / cmpRevPerCapita) * 100).toFixed(1)
            : 0
        return {
          bu: b.bu,
          headcount: b.salespersonCount,
          ytdSales: b.ytdSales,
          ytdCost: b.ytdCost,
          grossProfit: b.grossProfit,
          marginPct: b.marginPct,
          costPerCapita,
          revenuePerCapita,
          gpPerCapita,
          cmpRevPerCapita,
          yoyPct,
        }
      })
      .sort((a, b) => b.revenuePerCapita - a.revenuePerCapita)
  }, [buRowsCurrent, buCompareMap])

  const totals = useMemo(() => {
    const headcount = perCapitaRows.reduce((s, r) => s + r.headcount, 0)
    const ytdSales = perCapitaRows.reduce((s, r) => s + r.ytdSales, 0)
    const ytdCost = perCapitaRows.reduce((s, r) => s + r.ytdCost, 0)
    const grossProfit = perCapitaRows.reduce((s, r) => s + r.grossProfit, 0)
    return {
      headcount,
      ytdSales,
      ytdCost,
      grossProfit,
      revPerCapita: headcount ? ytdSales / headcount : 0,
      costPerCapita: headcount ? ytdCost / headcount : 0,
      gpPerCapita: headcount ? grossProfit / headcount : 0,
      marginPct: ytdSales ? +((grossProfit / ytdSales) * 100).toFixed(2) : 0,
    }
  }, [perCapitaRows])

  // Drilldown person data
  const drilldown = useMemo(() => {
    if (!selectedPersonCode || !records.length) return null
    const monthlyCur = new Array(12).fill(0)
    const monthlyCmp = new Array(12).fill(0)
    let name = selectedPersonCode
    let bu = ""
    let totalCur = 0
    let costCur = 0
    let gpCur = 0
    let invCur = 0
    let totalCmp = 0
    for (const r of records) {
      if (r.salespersonCode !== selectedPersonCode) continue
      if (!name || name === selectedPersonCode) name = r.salespersonName || selectedPersonCode
      bu = r.bu
      if (r.year === selectedYear) {
        monthlyCur[r.month - 1] += r.salesAmount
        totalCur += r.salesAmount
        costCur += r.totalCost
        gpCur += r.grossProfit
        invCur += r.invoiceCount
      } else if (r.year === compareYear) {
        monthlyCmp[r.month - 1] += r.salesAmount
        totalCmp += r.salesAmount
      }
    }
    const chart = MONTHS.map((m, i) => ({
      month: m,
      [`${selectedYear}`]: Math.round(monthlyCur[i]),
      [`${compareYear}`]: Math.round(monthlyCmp[i]),
    }))
    return {
      code: selectedPersonCode,
      name,
      bu,
      chart,
      totalCur,
      costCur,
      gpCur,
      invCur,
      totalCmp,
      marginPct: totalCur > 0 ? (gpCur / totalCur) * 100 : 0,
      avgPerInvoice: invCur > 0 ? totalCur / invCur : 0,
      yoyPct: totalCmp > 0 ? +(((totalCur - totalCmp) / totalCmp) * 100).toFixed(1) : 0,
    }
  }, [selectedPersonCode, records, selectedYear, compareYear])

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          {language === "th" ? "กำลังโหลดข้อมูล..." : "Loading..."}
        </CardContent>
      </Card>
    )
  }

  if (!records.length) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          {language === "th" ? "ไม่พบข้อมูล Salesperson" : "No salesperson data found"}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{language === "th" ? "ปี" : "Year"}:</span>
          <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {language === "th" ? "เทียบกับปี" : "Compare"}:
          </span>
          <Select value={String(compareYear)} onValueChange={(v) => setCompareYear(Number(v))}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears
                .filter((y) => y !== selectedYear)
                .map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{language === "th" ? "ทีม" : "Team"}:</span>
          <Select value={selectedBU} onValueChange={setSelectedBU}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{language === "th" ? "ทุกทีม" : "All Teams"}</SelectItem>
              {BU_LIST.map((bu) => (
                <SelectItem key={bu} value={bu}>
                  {bu}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* === SECTION 1: BU SUMMARY CARDS === */}
      <div>
        <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
          {language === "th" ? "สรุปตามทีม" : "BU / Team Summary"} — {selectedYear}
        </h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {buRowsCurrent
            .filter((b) => b.ytdSales > 0 || b.salespersonCount > 0)
            .map((b) => {
              const color = BU_COLORS[b.bu] || "#6b7280"
              const cmp = buCompareMap.get(b.bu)
              const yoy =
                cmp && cmp.ytdSales > 0
                  ? +(((b.ytdSales - cmp.ytdSales) / cmp.ytdSales) * 100).toFixed(1)
                  : 0
              return (
                <Card key={b.bu} className="overflow-hidden">
                  <div className="h-1" style={{ backgroundColor: color }} />
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {b.bu}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">
                        <Users className="h-3 w-3 mr-1" />
                        {b.salespersonCount}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <div className="text-xs text-muted-foreground">
                        {language === "th" ? "ยอดขาย YTD" : "YTD Sales"}
                      </div>
                      <div className="text-xl font-bold tabular-nums">{formatBaht(b.ytdSales)}</div>
                      {cmp && cmp.ytdSales > 0 && (
                        <div
                          className={`text-xs flex items-center gap-1 ${
                            yoy >= 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {yoy >= 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {yoy > 0 ? "+" : ""}
                          {yoy}% vs {compareYear}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <div className="text-[10px] text-muted-foreground uppercase">GP</div>
                        <div className="text-sm font-semibold tabular-nums text-emerald-600">
                          {formatBaht(b.grossProfit)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground uppercase">Margin</div>
                        <div className="text-sm font-semibold tabular-nums">
                          {b.marginPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="pt-1">
                      <div className="text-[10px] text-muted-foreground uppercase mb-1">
                        {language === "th" ? "แนวโน้มรายเดือน" : "Monthly trend"}
                      </div>
                      <Sparkline values={b.monthlySales} color={color} width={180} height={32} />
                    </div>
                  </CardContent>
                </Card>
              )
            })}
        </div>
      </div>

      {/* KPI cards (overall per-capita) */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              {language === "th" ? "พนักงานขายทั้งหมด" : "Total Salespersons"}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{totals.headcount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              {language === "th" ? "ยอดขาย/คน" : "Revenue / Capita"}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(totals.revPerCapita)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              {language === "th" ? "ต้นทุน/คน" : "Cost / Capita"}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(totals.costPerCapita)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              {language === "th" ? "กำไรขั้นต้น/คน" : "GP / Capita"}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(totals.gpPerCapita)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Per-Capita by Team */}
      <Card>
        <CardHeader>
          <CardTitle>
            {language === "th" ? "ประสิทธิภาพต่อหัว แยกตามทีม" : "Per-Capita Performance by Team"}
            {" — "}
            {selectedYear}
          </CardTitle>
          <CardDescription>
            {language === "th"
              ? `Revenue / Cost / Gross Profit ต่อพนักงาน 1 คน (เทียบ ${compareYear} → ${selectedYear})`
              : `Revenue / Cost / Gross Profit per salesperson (${compareYear} → ${selectedYear})`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={perCapitaRows.map((r) => ({
              bu: r.bu,
              revenue: Math.round(r.revenuePerCapita),
              cost: Math.round(r.costPerCapita),
              gp: Math.round(r.gpPerCapita),
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="bu" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatBaht(v)} />
              <Tooltip formatter={(v: number) => formatBaht(v)} />
              <Legend />
              <Bar dataKey="revenue" fill="#3b82f6" name={language === "th" ? "ยอดขาย/คน" : "Revenue/Capita"} />
              <Bar dataKey="cost" fill="#f59e0b" name={language === "th" ? "ต้นทุน/คน" : "Cost/Capita"} />
              <Bar dataKey="gp" fill="#10b981" name={language === "th" ? "กำไร/คน" : "GP/Capita"} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* === SECTION 2: SALESPERSON RANKING TABLE === */}
      <Card>
        <CardHeader>
          <CardTitle>
            {language === "th" ? "อันดับพนักงานขาย" : "Salesperson Ranking"}
            {" — "}
            {selectedBU === "ALL" ? (language === "th" ? "ทุกทีม" : "All Teams") : selectedBU}
            {" · "}
            {selectedYear}
          </CardTitle>
          <CardDescription>
            {language === "th"
              ? `เรียงตามยอดขาย YTD · เทียบ ${compareYear} → ${selectedYear} · คลิกแถวเพื่อดูรายละเอียด`
              : `Sorted by YTD sales · ${compareYear} → ${selectedYear} · click a row for drilldown`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left py-2 px-3 border">#</th>
                  <th className="text-left py-2 px-3 border">{language === "th" ? "ชื่อ" : "Name"}</th>
                  <th className="text-left py-2 px-3 border">BU</th>
                  <th className="text-right py-2 px-3 border">YTD {language === "th" ? "ยอดขาย" : "Sales"}</th>
                  <th className="text-right py-2 px-3 border">{language === "th" ? "กำไรขั้นต้น" : "Gross Profit"}</th>
                  <th className="text-right py-2 px-3 border">Margin %</th>
                  <th className="text-right py-2 px-3 border">{language === "th" ? "ใบกำกับ" : "Invoices"}</th>
                  <th className="text-right py-2 px-3 border">YoY</th>
                  <th className="text-center py-2 px-3 border">{language === "th" ? "แนวโน้ม MoM" : "MoM Trend"}</th>
                </tr>
              </thead>
              <tbody>
                {personRows.map((p, i) => {
                  const isSelected = selectedPersonCode === p.code
                  return (
                    <tr
                      key={`${p.bu}-${p.code}`}
                      onClick={() => setSelectedPersonCode(isSelected ? null : p.code)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-primary/10 hover:bg-primary/15"
                          : i % 2 === 0
                          ? "bg-muted/10 hover:bg-muted/30"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      <td className="py-2 px-3 border tabular-nums text-muted-foreground">{i + 1}</td>
                      <td className="py-2 px-3 border font-medium">{p.name}</td>
                      <td className="py-2 px-3 border">
                        <Badge
                          variant="outline"
                          style={{ borderColor: BU_COLORS[p.bu], color: BU_COLORS[p.bu] }}
                        >
                          {p.bu}
                        </Badge>
                      </td>
                      <td className="text-right py-2 px-3 border tabular-nums font-semibold">
                        {formatBaht(p.ytdSales)}
                      </td>
                      <td className="text-right py-2 px-3 border tabular-nums text-emerald-600">
                        {formatBaht(p.ytdGrossProfit)}
                      </td>
                      <td className="text-right py-2 px-3 border tabular-nums">
                        {p.marginPct.toFixed(1)}%
                      </td>
                      <td className="text-right py-2 px-3 border tabular-nums">{p.invoiceCount}</td>
                      <td className="text-right py-2 px-3 border tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            p.yoyPct >= 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {p.yoyPct >= 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {p.yoyPct > 0 ? "+" : ""}
                          {p.yoyPct}%
                        </span>
                      </td>
                      <td className="py-1 px-3 border text-center">
                        <Sparkline
                          values={p.monthlySales}
                          color={BU_COLORS[p.bu] || "#6b7280"}
                          width={120}
                          height={26}
                        />
                      </td>
                    </tr>
                  )
                })}
                {personRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-muted-foreground">
                      {language === "th" ? "ไม่พบข้อมูล" : "No data"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* === SECTION 3: INDIVIDUAL DRILLDOWN === */}
      {drilldown && (
        <Card className="border-primary/30">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {drilldown.name}
                  <Badge
                    variant="outline"
                    style={{ borderColor: BU_COLORS[drilldown.bu], color: BU_COLORS[drilldown.bu] }}
                  >
                    {drilldown.bu}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {language === "th"
                    ? `รายละเอียดประสิทธิภาพ ${selectedYear} (เทียบ ${compareYear})`
                    : `Performance detail ${selectedYear} (vs ${compareYear})`}
                </CardDescription>
              </div>
              <button
                onClick={() => setSelectedPersonCode(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Stats */}
            <div className="grid gap-3 md:grid-cols-5">
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">{language === "th" ? "ยอดขาย" : "Total Sales"}</div>
                <div className="text-lg font-bold tabular-nums">{formatBaht(drilldown.totalCur)}</div>
                <div
                  className={`text-xs flex items-center gap-1 ${
                    drilldown.yoyPct >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {drilldown.yoyPct >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {drilldown.yoyPct > 0 ? "+" : ""}
                  {drilldown.yoyPct}% vs {compareYear}
                </div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">{language === "th" ? "กำไรขั้นต้น" : "Gross Profit"}</div>
                <div className="text-lg font-bold tabular-nums text-emerald-600">{formatBaht(drilldown.gpCur)}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">Margin %</div>
                <div className="text-lg font-bold tabular-nums">{drilldown.marginPct.toFixed(1)}%</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">{language === "th" ? "ใบกำกับ" : "Invoices"}</div>
                <div className="text-lg font-bold tabular-nums">{drilldown.invCur.toLocaleString()}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">{language === "th" ? "เฉลี่ย/ใบ" : "Avg / Invoice"}</div>
                <div className="text-lg font-bold tabular-nums">{formatBaht(drilldown.avgPerInvoice)}</div>
              </div>
            </div>

            {/* Monthly comparison chart */}
            <div>
              <div className="text-sm font-medium mb-2">
                {language === "th" ? "ยอดขายรายเดือน" : "Monthly Sales"} — {selectedYear} vs {compareYear}
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={drilldown.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatValue(v / 1000)} />
                  <Tooltip formatter={(v: number) => formatBaht(v)} />
                  <Legend />
                  <Bar
                    dataKey={String(compareYear)}
                    fill="#94a3b8"
                    name={String(compareYear)}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey={String(selectedYear)}
                    fill={BU_COLORS[drilldown.bu] || "#3b82f6"}
                    name={String(selectedYear)}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
