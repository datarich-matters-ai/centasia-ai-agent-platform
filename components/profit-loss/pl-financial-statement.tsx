"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, TrendingDown, ArrowRight, ToggleLeft, ToggleRight, Download } from "lucide-react"
import { exportProfitLoss } from "@/lib/excel-export"
import { useLanguage } from "@/contexts/language-context"
import {
  loadFinancialCSV,
  getFinancialYears,
  getPLForYear,
  type FinancialRecord,
  type PLData,
} from "@/lib/financial-parser"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  Area,
} from "recharts"

function formatBaht(val: number): string {
  if (val === 0) return "—"
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}K`
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function formatFull(val: number): string {
  if (val === 0) return "—"
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function calcChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

interface PLLineItem {
  labelEN: string
  labelTH: string
  current: number
  compare: number | null
  pctOfRev: number
  pctOfRevCompare: number | null
  isTotal?: boolean
  isSubtotal?: boolean
  indent?: number
  color?: string
}

export function PLFinancialStatement() {
  const { language } = useLanguage()
  const [records, setRecords] = useState<FinancialRecord[]>([])
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [selectedYear, setSelectedYear] = useState(2025)
  const [compareYear, setCompareYear] = useState<number | null>(2024)
  const [isCompareMode, setIsCompareMode] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFinancialCSV().then(data => {
      setRecords(data)
      const years = getFinancialYears(data)
      setAvailableYears(years)
      if (years.length > 0) {
        setSelectedYear(years[years.length - 1])
        if (years.length > 1) setCompareYear(years[years.length - 2])
      }
      setLoading(false)
    })
  }, [])

  const currentPL = useMemo(() => records.length > 0 ? getPLForYear(records, selectedYear) : null, [records, selectedYear])
  const comparePL = useMemo(() => (records.length > 0 && isCompareMode && compareYear) ? getPLForYear(records, compareYear) : null, [records, compareYear, isCompareMode])

  // Multi-year trend
  const trendData = useMemo(() => {
    return availableYears.map(year => {
      const pl = getPLForYear(records, year)
      return {
        year: year.toString(),
        revenue: pl.totalRevenue,
        cogs: pl.totalCOGS,
        grossProfit: pl.grossProfit,
        opex: pl.totalOpex,
        netProfit: pl.netProfit,
        grossMargin: +pl.grossMargin.toFixed(1),
        netMargin: +pl.netMargin.toFixed(1),
        operatingMargin: +pl.operatingMargin.toFixed(1),
      }
    })
  }, [records, availableYears])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!currentPL) return null

  const pctOf = (val: number, total: number) => total > 0 ? +((val / total) * 100).toFixed(1) : 0

  // Build P&L line items
  const lineItems: PLLineItem[] = [
    {
      labelEN: "Sales Revenue", labelTH: "รายได้จากการขาย",
      current: currentPL.salesRevenue, compare: comparePL?.salesRevenue ?? null,
      pctOfRev: pctOf(currentPL.salesRevenue, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.salesRevenue, comparePL.totalRevenue) : null,
      indent: 1,
    },
    {
      labelEN: "Sales Returns", labelTH: "รับคืนสินค้า",
      current: -currentPL.salesReturns, compare: comparePL ? -comparePL.salesReturns : null,
      pctOfRev: pctOf(currentPL.salesReturns, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.salesReturns, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Sales Discounts", labelTH: "ส่วนลดการขาย",
      current: -currentPL.salesDiscounts, compare: comparePL ? -comparePL.salesDiscounts : null,
      pctOfRev: pctOf(currentPL.salesDiscounts, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.salesDiscounts, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Other Revenue", labelTH: "รายได้อื่น",
      current: currentPL.otherRevenue, compare: comparePL?.otherRevenue ?? null,
      pctOfRev: pctOf(currentPL.otherRevenue, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.otherRevenue, comparePL.totalRevenue) : null,
      indent: 1,
    },
    {
      labelEN: "Total Revenue", labelTH: "รวมรายได้",
      current: currentPL.totalRevenue, compare: comparePL?.totalRevenue ?? null,
      pctOfRev: 100, pctOfRevCompare: 100,
      isTotal: true,
    },
    {
      labelEN: "Cost of Goods Sold", labelTH: "ต้นทุนสินค้าขาย",
      current: -currentPL.cogs, compare: comparePL ? -comparePL.cogs : null,
      pctOfRev: pctOf(currentPL.cogs, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.cogs, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Import Expenses", labelTH: "ค่าใช้จ่ายนำเข้า",
      current: -currentPL.importExpenses, compare: comparePL ? -comparePL.importExpenses : null,
      pctOfRev: pctOf(currentPL.importExpenses, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.importExpenses, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Total Cost of Sales", labelTH: "รวมต้นทุนขาย",
      current: -currentPL.totalCOGS, compare: comparePL ? -comparePL.totalCOGS : null,
      pctOfRev: pctOf(currentPL.totalCOGS, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.totalCOGS, comparePL.totalRevenue) : null,
      isSubtotal: true, color: "text-red-600",
    },
    {
      labelEN: "Gross Profit", labelTH: "กำไรขั้นต้น",
      current: currentPL.grossProfit, compare: comparePL?.grossProfit ?? null,
      pctOfRev: +currentPL.grossMargin.toFixed(1),
      pctOfRevCompare: comparePL ? +comparePL.grossMargin.toFixed(1) : null,
      isTotal: true, color: "text-green-600",
    },
    {
      labelEN: "Selling Expenses", labelTH: "ค่าใช้จ่ายในการขาย",
      current: -currentPL.sellingExpenses, compare: comparePL ? -comparePL.sellingExpenses : null,
      pctOfRev: pctOf(currentPL.sellingExpenses, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.sellingExpenses, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Administrative Expenses", labelTH: "ค่าใช้จ่ายบริหาร",
      current: -currentPL.adminExpenses, compare: comparePL ? -comparePL.adminExpenses : null,
      pctOfRev: pctOf(currentPL.adminExpenses, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.adminExpenses, comparePL.totalRevenue) : null,
      indent: 1, color: "text-red-600",
    },
    {
      labelEN: "Total Operating Expenses", labelTH: "รวมค่าใช้จ่ายดำเนินงาน",
      current: -currentPL.totalOpex, compare: comparePL ? -comparePL.totalOpex : null,
      pctOfRev: pctOf(currentPL.totalOpex, currentPL.totalRevenue),
      pctOfRevCompare: comparePL ? pctOf(comparePL.totalOpex, comparePL.totalRevenue) : null,
      isSubtotal: true, color: "text-red-600",
    },
    {
      labelEN: "Operating Profit", labelTH: "กำไรจากการดำเนินงาน",
      current: currentPL.operatingProfit, compare: comparePL?.operatingProfit ?? null,
      pctOfRev: +currentPL.operatingMargin.toFixed(1),
      pctOfRevCompare: comparePL ? +comparePL.operatingMargin.toFixed(1) : null,
      isTotal: true, color: currentPL.operatingProfit >= 0 ? "text-green-600" : "text-red-600",
    },
    {
      labelEN: "Net Profit", labelTH: "กำไร (ขาดทุน) สุทธิ",
      current: currentPL.netProfit, compare: comparePL?.netProfit ?? null,
      pctOfRev: +currentPL.netMargin.toFixed(1),
      pctOfRevCompare: comparePL ? +comparePL.netMargin.toFixed(1) : null,
      isTotal: true, color: currentPL.netProfit >= 0 ? "text-green-600" : "text-red-600",
    },
  ]

  const renderChange = (change: number | null, inverted = false) => {
    if (change === null) return null
    const isPositive = inverted ? change < 0 : change > 0
    return (
      <Badge variant={isPositive ? "default" : "destructive"} className="text-[10px] px-1.5 py-0">
        {change > 0 ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
        {change > 0 ? "+" : ""}{change.toFixed(1)}%
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {language === "th" ? "งบกำไรขาดทุน (ตามบัญชี)" : "Income Statement (Accounting)"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isCompareMode && compareYear
              ? (language === "th" ? `เปรียบเทียบปี ${compareYear} → ${selectedYear}` : `Comparative: ${compareYear} → ${selectedYear}`)
              : (language === "th" ? `ปี ${selectedYear}` : `Year ${selectedYear}`)}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant={isCompareMode ? "default" : "outline"}
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setIsCompareMode(!isCompareMode)
              if (!isCompareMode && compareYear === null && availableYears.length > 1) {
                const fallback = availableYears.filter(y => y !== selectedYear)
                setCompareYear(fallback[fallback.length - 1] || availableYears[0])
              }
            }}
          >
            {isCompareMode ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
            {language === "th" ? "เปรียบเทียบ" : "Compare"}
          </Button>
          {isCompareMode && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{language === "th" ? "ฐาน" : "Base"}:</span>
                <Select value={(compareYear ?? "").toString()} onValueChange={v => setCompareYear(parseInt(v))}>
                  <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {availableYears.filter(y => y !== selectedYear).map(y => (
                      <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{language === "th" ? (isCompareMode ? "ปัจจุบัน" : "ปี") : (isCompareMode ? "Current" : "Year")}:</span>
            <Select value={selectedYear.toString()} onValueChange={v => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {availableYears.map(y => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={() => {
            if (!currentPL) return
            exportProfitLoss({
              year: selectedYear,
              compareYear: isCompareMode ? compareYear : null,
              lineItems: lineItems.map(li => ({ labelEN: li.labelEN, current: li.current, compare: li.compare, pctOfRev: li.pctOfRev, isTotal: li.isTotal })),
            })
          }}>
            <Download className="h-4 w-4 mr-2" />
            {language === "th" ? "ส่งออก" : "Export"}
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {[
          { label: language === "th" ? "รายได้รวม" : "Total Revenue", val: currentPL.totalRevenue, comp: comparePL?.totalRevenue, icon: "💰" },
          { label: language === "th" ? "กำไรขั้นต้น" : "Gross Profit", val: currentPL.grossProfit, comp: comparePL?.grossProfit, icon: "📊", pct: `${currentPL.grossMargin.toFixed(1)}%` },
          { label: language === "th" ? "ค่าใช้จ่ายดำเนินงาน" : "Operating Expenses", val: currentPL.totalOpex, comp: comparePL?.totalOpex, icon: "📋", inverted: true },
          { label: language === "th" ? "กำไรดำเนินงาน" : "Operating Profit", val: currentPL.operatingProfit, comp: comparePL?.operatingProfit, icon: "📈", pct: `${currentPL.operatingMargin.toFixed(1)}%` },
          { label: language === "th" ? "กำไรสุทธิ" : "Net Profit", val: currentPL.netProfit, comp: comparePL?.netProfit, icon: "🏆", pct: `${currentPL.netMargin.toFixed(1)}%` },
        ].map((kpi, idx) => (
          <Card key={idx}>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <span>{kpi.icon}</span> {kpi.label}
              </CardDescription>
              <CardTitle className="text-xl tabular-nums">{formatBaht(kpi.val)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {kpi.pct && <p className="text-xs font-semibold text-muted-foreground">{kpi.pct} margin</p>}
              {kpi.comp !== undefined && kpi.comp !== null && renderChange(calcChange(kpi.val, kpi.comp), kpi.inverted)}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Full Income Statement Table */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "งบกำไรขาดทุน" : "Income Statement"}</CardTitle>
          <CardDescription>
            {isCompareMode && compareYear
              ? (language === "th" ? `เปรียบเทียบปี ${compareYear} → ${selectedYear} (บาท)` : `Comparative ${compareYear} → ${selectedYear} (Baht)`)
              : (language === "th" ? `ปี ${selectedYear} (บาท)` : `Year ${selectedYear} (Baht)`)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-b-2">
                <TableHead className="w-[35%]">{language === "th" ? "รายการ" : "Account"}</TableHead>
                {isCompareMode && comparePL && <TableHead className="text-right">{compareYear}</TableHead>}
                {isCompareMode && comparePL && <TableHead className="text-right w-[8%]">%Rev</TableHead>}
                <TableHead className="text-right">{selectedYear}</TableHead>
                <TableHead className="text-right w-[8%]">%Rev</TableHead>
                {isCompareMode && comparePL && <TableHead className="text-right">{language === "th" ? "เปลี่ยนแปลง" : "Change"}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lineItems.map((item, idx) => {
                const change = item.compare !== null ? calcChange(Math.abs(item.current), Math.abs(item.compare)) : null
                return (
                  <TableRow
                    key={idx}
                    className={`
                      ${item.isTotal ? "bg-muted/40 font-bold border-t-2" : ""}
                      ${item.isSubtotal ? "bg-muted/20 font-semibold border-t" : ""}
                      hover:bg-muted/50
                    `}
                  >
                    <TableCell className={`${item.indent ? "pl-8" : ""} ${item.isTotal || item.isSubtotal ? "font-semibold" : ""}`}>
                      {language === "th" ? item.labelTH : item.labelEN}
                    </TableCell>
                    {isCompareMode && comparePL && (
                      <TableCell className={`text-right tabular-nums ${item.color || ""}`}>
                        {item.compare !== null ? formatFull(item.compare) : "—"}
                      </TableCell>
                    )}
                    {isCompareMode && comparePL && (
                      <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                        {item.pctOfRevCompare !== null ? `${item.pctOfRevCompare}%` : ""}
                      </TableCell>
                    )}
                    <TableCell className={`text-right tabular-nums font-medium ${item.color || ""}`}>
                      {formatFull(item.current)}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                      {item.pctOfRev}%
                    </TableCell>
                    {isCompareMode && comparePL && (
                      <TableCell className="text-right">
                        {renderChange(change, item.color === "text-red-600")}
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Multi-Year Trend Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{language === "th" ? "แนวโน้มรายได้และกำไร (2014-2025)" : "Revenue & Profit Trend (2014-2025)"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => formatBaht(v)} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatFull(v)} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="revenue" fill="#3b82f6" name={language === "th" ? "รายได้" : "Revenue"} radius={[4, 4, 0, 0]} />
                <Bar dataKey="grossProfit" fill="#22c55e" name={language === "th" ? "กำไรขั้นต้น" : "Gross Profit"} radius={[4, 4, 0, 0]} />
                <Bar dataKey="netProfit" fill="#8b5cf6" name={language === "th" ? "กำไรสุทธิ" : "Net Profit"} radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{language === "th" ? "อัตรากำไร (%)" : "Margin Trends (%)"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis domain={[-20, 60]} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line type="monotone" dataKey="grossMargin" stroke="#22c55e" strokeWidth={2} name={language === "th" ? "อัตรากำไรขั้นต้น" : "Gross Margin"} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="operatingMargin" stroke="#f59e0b" strokeWidth={2} name={language === "th" ? "อัตรากำไรดำเนินงาน" : "Operating Margin"} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="netMargin" stroke="#8b5cf6" strokeWidth={2} name={language === "th" ? "อัตรากำไรสุทธิ" : "Net Margin"} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Cost Structure Waterfall */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "โครงสร้างต้นทุนและค่าใช้จ่าย" : "Cost & Expense Structure"}</CardTitle>
          <CardDescription>
            {language === "th" ? `สัดส่วนต่อรายได้รวม ปี ${selectedYear}` : `As % of Total Revenue - ${selectedYear}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                {
                  name: language === "th" ? "ต้นทุนขาย" : "COGS",
                  value: pctOf(currentPL.totalCOGS, currentPL.totalRevenue),
                  fill: "#ef4444",
                },
                {
                  name: language === "th" ? "ค่าขาย" : "Selling",
                  value: pctOf(currentPL.sellingExpenses, currentPL.totalRevenue),
                  fill: "#f59e0b",
                },
                {
                  name: language === "th" ? "ค่าบริหาร" : "Admin",
                  value: pctOf(currentPL.adminExpenses, currentPL.totalRevenue),
                  fill: "#6366f1",
                },
                {
                  name: language === "th" ? "กำไรสุทธิ" : "Net Profit",
                  value: pctOf(currentPL.netProfit, currentPL.totalRevenue),
                  fill: "#22c55e",
                },
              ]}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
              <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {[
                  { fill: "#ef4444" },
                  { fill: "#f59e0b" },
                  { fill: "#6366f1" },
                  { fill: "#22c55e" },
                ].map((entry, idx) => (
                  <rect key={idx} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
