"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, TrendingDown, TrendingUp, ArrowRight, Building2, Wallet, PiggyBank, BarChart3, ToggleLeft, ToggleRight, CalendarRange } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { loadFinancialCSV, getFinancialYears, getBalanceSheetForYear, type FinancialRecord, type BalanceSheetData, type BSSection } from "@/lib/financial-parser"
import { loadMonthlyBSCSV, getMonthlyYears, getMonthsForYear, getBalanceSheetYTD, MONTH_NAMES_EN, MONTH_NAMES_TH, type MonthlyBSRecord } from "@/lib/balance-sheet-monthly-parser"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts"
import { exportBalanceSheet } from "@/lib/excel-export"

const COLORS = {
  assets: "hsl(var(--chart-1))",
  liabilities: "hsl(var(--chart-2))",
  equity: "hsl(var(--chart-3))",
  primary: "hsl(var(--primary))",
  muted: "hsl(var(--muted-foreground))",
}

const PIE_COLORS = ["#3b82f6", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#ef4444", "#6b7280"]

function formatBaht(val: number): string {
  if (val === 0) return "—"
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}K`
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function formatFullBaht(val: number): string {
  if (val === 0) return "—"
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function calcChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

export function BalanceSheetModule() {
  const { language } = useLanguage()
  const [records, setRecords] = useState<FinancialRecord[]>([])
  const [monthlyRecs, setMonthlyRecs] = useState<MonthlyBSRecord[]>([])
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [selectedYear, setSelectedYear] = useState<number>(2025)
  const [compareYear, setCompareYear] = useState<number | null>(2024)
  const [isCompareMode, setIsCompareMode] = useState(true)
  const [isYTDMode, setIsYTDMode] = useState(false)
  const [ytdMonth, setYTDMonth] = useState<number>(12)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([loadFinancialCSV(), loadMonthlyBSCSV()]).then(([data, monthly]) => {
      setRecords(data)
      setMonthlyRecs(monthly)
      const years = getFinancialYears(data)
      setAvailableYears(years)
      if (years.length > 0) {
        setSelectedYear(years[years.length - 1])
        if (years.length > 1) setCompareYear(years[years.length - 2])
      }
      // default YTD month = latest month available for latest year
      const monthlyYears = getMonthlyYears(monthly)
      if (monthlyYears.length > 0) {
        const latest = monthlyYears[monthlyYears.length - 1]
        const months = getMonthsForYear(monthly, latest)
        if (months.length > 0) setYTDMonth(months[months.length - 1])
      }
      setLoading(false)
    })
  }, [])

  const ytdMonthsAvailable = useMemo(() => {
    if (!isYTDMode || monthlyRecs.length === 0) return [] as number[]
    // intersect months available for both selectedYear and compareYear (if compare on)
    const curMonths = new Set(getMonthsForYear(monthlyRecs, selectedYear))
    if (isCompareMode && compareYear !== null) {
      const cmpMonths = new Set(getMonthsForYear(monthlyRecs, compareYear))
      return [...curMonths].filter(m => cmpMonths.has(m)).sort((a, b) => a - b)
    }
    return [...curMonths].sort((a, b) => a - b)
  }, [isYTDMode, monthlyRecs, selectedYear, compareYear, isCompareMode])

  // clamp ytdMonth to available months
  useEffect(() => {
    if (isYTDMode && ytdMonthsAvailable.length > 0 && !ytdMonthsAvailable.includes(ytdMonth)) {
      setYTDMonth(ytdMonthsAvailable[ytdMonthsAvailable.length - 1])
    }
  }, [isYTDMode, ytdMonthsAvailable, ytdMonth])

  const currentBS = useMemo(() => {
    if (isYTDMode && monthlyRecs.length > 0) return getBalanceSheetYTD(monthlyRecs, selectedYear, ytdMonth)
    return records.length > 0 ? getBalanceSheetForYear(records, selectedYear) : null
  }, [records, monthlyRecs, selectedYear, isYTDMode, ytdMonth])
  const compareBS = useMemo(() => {
    if (!isCompareMode || compareYear === null) return null
    if (isYTDMode && monthlyRecs.length > 0) return getBalanceSheetYTD(monthlyRecs, compareYear, ytdMonth)
    return records.length > 0 ? getBalanceSheetForYear(records, compareYear) : null
  }, [records, monthlyRecs, compareYear, isCompareMode, isYTDMode, ytdMonth])

  // Column header label — just year (matches the reference layout where
  // the snapshot month is shown in the section title, not on each column).
  const periodLabel = (year: number) => year.toString()

  // Verbose label for the page description / section titles, e.g. "end of April 2026".
  const snapshotLabel = (year: number) => {
    const mName = (language === "th" ? MONTH_NAMES_TH : MONTH_NAMES_EN)[ytdMonth - 1]
    return language === "th" ? `ณ สิ้นเดือน ${mName} ${year}` : `end of ${mName} ${year}`
  }


  // Multi-year trend data
  const trendData = useMemo(() => {
    return availableYears.map(year => {
      const bs = getBalanceSheetForYear(records, year)
      return {
        year: year.toString(),
        assets: bs.totalAssets,
        liabilities: bs.totalLiabilities,
        equity: bs.totalEquity,
      }
    })
  }, [records, availableYears])

  // Asset composition for pie chart
  const assetComposition = useMemo(() => {
    if (!currentBS) return []
    return [
      ...currentBS.currentAssets.items.map((item, i) => ({
        name: language === "th" ? item.labelTH : item.labelEN,
        value: item.amount,
        color: PIE_COLORS[i % PIE_COLORS.length],
      })),
      ...currentBS.nonCurrentAssets.items.map((item, i) => ({
        name: language === "th" ? item.labelTH : item.labelEN,
        value: item.amount,
        color: PIE_COLORS[(currentBS.currentAssets.items.length + i) % PIE_COLORS.length],
      })),
    ].filter(i => i.value > 0)
  }, [currentBS, language])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!currentBS) return null

  const assetsChange = compareBS ? calcChange(currentBS.totalAssets, compareBS.totalAssets) : null
  const liabilitiesChange = compareBS ? calcChange(currentBS.totalLiabilities, compareBS.totalLiabilities) : null
  const equityChange = compareBS ? calcChange(currentBS.totalEquity, compareBS.totalEquity) : null
  const debtToEquity = currentBS.totalEquity > 0 ? currentBS.totalLiabilities / currentBS.totalEquity : 0
  const currentRatio = currentBS.currentLiabilities.subtotal.amount > 0
    ? currentBS.currentAssets.subtotal.amount / currentBS.currentLiabilities.subtotal.amount : 0

  const renderChange = (change: number | null, inverted = false) => {
    if (change === null) return null
    const isPositive = inverted ? change < 0 : change > 0
    return (
      <Badge variant={isPositive ? "default" : "destructive"} className="flex items-center gap-1 w-fit text-xs">
        {change > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {change > 0 ? "+" : ""}{change.toFixed(1)}%
      </Badge>
    )
  }

  const renderSection = (section: BSSection, compareSection: BSSection | null) => (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-semibold text-base">
          {language === "th" ? section.titleTH : section.titleEN}
        </h3>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="border-b-2">
            <TableHead className="w-[40%]">{language === "th" ? "รายการ" : "Account"}</TableHead>
            {isCompareMode && compareBS && <TableHead className="text-right">{periodLabel(compareYear!)}</TableHead>}
            <TableHead className="text-right">{periodLabel(selectedYear)}</TableHead>
            {isCompareMode && compareBS && <TableHead className="text-right">{language === "th" ? "เปลี่ยนแปลง" : "Change"}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {section.items.map(item => {
            const compareItem = compareSection?.items.find(ci => ci.code === item.code)
            const change = compareItem ? calcChange(item.amount, compareItem.amount) : null
            return (
              <TableRow key={item.code} className="hover:bg-muted/50">
                <TableCell className="font-medium">
                  <span>{language === "th" ? item.labelTH : item.labelEN}</span>
                </TableCell>
                {isCompareMode && compareBS && (
                  <TableCell className="text-right tabular-nums">{formatFullBaht(compareItem?.amount || 0)}</TableCell>
                )}
                <TableCell className="text-right tabular-nums font-medium">{formatFullBaht(item.amount)}</TableCell>
                {isCompareMode && compareBS && (
                  <TableCell className="text-right">{renderChange(change)}</TableCell>
                )}
              </TableRow>
            )
          })}
          <TableRow className="bg-muted/30 font-bold border-t-2">
            <TableCell>{language === "th" ? section.subtotal.labelTH : section.subtotal.labelEN}</TableCell>
            {isCompareMode && compareBS && (
              <TableCell className="text-right tabular-nums">{formatFullBaht(compareSection?.subtotal.amount || 0)}</TableCell>
            )}
            <TableCell className="text-right tabular-nums">{formatFullBaht(section.subtotal.amount)}</TableCell>
            {isCompareMode && compareBS && (
              <TableCell className="text-right">
                {renderChange(calcChange(section.subtotal.amount, compareSection?.subtotal.amount || 0))}
              </TableCell>
            )}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {language === "th" ? "งบแสดงฐานะการเงิน" : "Statement of Financial Position"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isCompareMode && compareYear
              ? (language === "th"
                  ? `เปรียบเทียบ ${isYTDMode ? snapshotLabel(compareYear) : compareYear} → ${isYTDMode ? snapshotLabel(selectedYear) : selectedYear}`
                  : `Comparative: ${isYTDMode ? snapshotLabel(compareYear) : compareYear} → ${isYTDMode ? snapshotLabel(selectedYear) : selectedYear}`)
              : (language === "th"
                  ? `งวด ${isYTDMode ? snapshotLabel(selectedYear) : selectedYear}`
                  : `Period: ${isYTDMode ? snapshotLabel(selectedYear) : selectedYear}`)}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant={isYTDMode ? "default" : "outline"}
            size="sm"
            className="gap-1.5"
            onClick={() => setIsYTDMode(!isYTDMode)}
          >
            <CalendarRange className="h-4 w-4" />
            {language === "th" ? "รายเดือน" : "Monthly"}
          </Button>
          {isYTDMode && ytdMonthsAvailable.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{language === "th" ? "เดือน" : "Month"}:</span>
              <Select value={ytdMonth.toString()} onValueChange={v => setYTDMonth(parseInt(v))}>
                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ytdMonthsAvailable.map(m => (
                    <SelectItem key={m} value={m.toString()}>
                      {(language === "th" ? MONTH_NAMES_TH : MONTH_NAMES_EN)[m - 1]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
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
            if (!currentBS) return
            exportBalanceSheet({
              year: selectedYear,
              compareYear: isCompareMode ? compareYear : null,
              currentBS,
              compareBS: isCompareMode ? compareBS : null,
            })
          }}>
            <Download className="h-4 w-4 mr-2" />
            {language === "th" ? "ส่งออก" : "Export"}
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <CardDescription>{language === "th" ? "สินทรัพย์รวม" : "Total Assets"}</CardDescription>
            </div>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(currentBS.totalAssets)}</CardTitle>
          </CardHeader>
          <CardContent>{renderChange(assetsChange)}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-muted-foreground" />
              <CardDescription>{language === "th" ? "หนี้สินรวม" : "Total Liabilities"}</CardDescription>
            </div>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(currentBS.totalLiabilities)}</CardTitle>
          </CardHeader>
          <CardContent>{renderChange(liabilitiesChange, true)}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-4 w-4 text-muted-foreground" />
              <CardDescription>{language === "th" ? "ส่วนของผู้ถือหุ้น" : "Shareholders' Equity"}</CardDescription>
            </div>
            <CardTitle className="text-2xl tabular-nums">{formatBaht(currentBS.totalEquity)}</CardTitle>
          </CardHeader>
          <CardContent>{renderChange(equityChange)}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              <CardDescription>{language === "th" ? "อัตราส่วนทางการเงิน" : "Key Ratios"}</CardDescription>
            </div>
            <CardTitle className="text-lg">
              <span className="text-sm text-muted-foreground">D/E: </span>
              <span className="tabular-nums">{debtToEquity.toFixed(2)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              <span>{language === "th" ? "อัตราส่วนหมุนเวียน" : "Current Ratio"}: </span>
              <span className="font-semibold text-foreground tabular-nums">{currentRatio.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="statement" className="space-y-4">
        <TabsList>
          <TabsTrigger value="statement">
            {language === "th" ? "งบแสดงฐานะ" : "Statement"}
          </TabsTrigger>
          <TabsTrigger value="trend">
            {language === "th" ? "แนวโน้ม" : "Trend Analysis"}
          </TabsTrigger>
          <TabsTrigger value="composition">
            {language === "th" ? "โครงสร้าง" : "Composition"}
          </TabsTrigger>
        </TabsList>

        {/* Statement Tab — side-by-side Assets | Liabilities & Equity */}
        <TabsContent value="statement" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xl text-primary">
                {language === "th"
                  ? `งบแสดงฐานะการเงิน${isYTDMode ? " " + snapshotLabel(selectedYear) : ` ปี ${selectedYear}`}`
                  : `Statement of Financial Position ${isYTDMode ? snapshotLabel(selectedYear) : `for ${selectedYear}`}`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const fmt = (n: number) => n === 0 ? "—" : Math.round(n).toLocaleString("en-US")
                const pct = (cur: number, prev: number) => {
                  if (!prev) return null
                  return ((cur - prev) / prev) * 100
                }
                const pctCell = (p: number | null) => {
                  if (p === null) return <span className="text-muted-foreground">—</span>
                  const positive = p >= 0
                  return (
                    <span className={positive ? "text-emerald-600" : "text-red-600"}>
                      {positive ? "" : ""}{p.toFixed(0)}%
                    </span>
                  )
                }

                type Row = { label: string; cur: number; prev: number; bold?: boolean; total?: boolean; indent?: boolean; code?: string }

                const assetRows: Row[] = []
                // Current Assets header
                assetRows.push({ label: language === "th" ? "สินทรัพย์หมุนเวียน" : "Current Asset", cur: NaN, prev: NaN, bold: true })
                currentBS.currentAssets.items.forEach(it => {
                  const c = compareBS?.currentAssets.items.find(ci => ci.code === it.code)
                  assetRows.push({ label: language === "th" ? it.labelTH : it.labelEN, cur: it.amount, prev: c?.amount || 0, indent: true, code: it.code })
                })
                assetRows.push({ label: language === "th" ? "รวมสินทรัพย์หมุนเวียน" : "Total Current Asset", cur: currentBS.currentAssets.subtotal.amount, prev: compareBS?.currentAssets.subtotal.amount || 0, bold: true })
                // Non-Current Assets
                assetRows.push({ label: language === "th" ? "สินทรัพย์ไม่หมุนเวียน" : "Non-Current Asset", cur: NaN, prev: NaN, bold: true })
                currentBS.nonCurrentAssets.items.forEach(it => {
                  const c = compareBS?.nonCurrentAssets.items.find(ci => ci.code === it.code)
                  assetRows.push({ label: language === "th" ? it.labelTH : it.labelEN, cur: it.amount, prev: c?.amount || 0, indent: true, code: it.code })
                })
                assetRows.push({ label: language === "th" ? "รวมสินทรัพย์ไม่หมุนเวียน" : "Total Non-Current Asset", cur: currentBS.nonCurrentAssets.subtotal.amount, prev: compareBS?.nonCurrentAssets.subtotal.amount || 0, bold: true })
                assetRows.push({ label: language === "th" ? "รวมสินทรัพย์" : "TOTAL ASSET", cur: currentBS.totalAssets, prev: compareBS?.totalAssets || 0, total: true })

                const liabRows: Row[] = []
                liabRows.push({ label: language === "th" ? "หนี้สินหมุนเวียน" : "Current Liability", cur: NaN, prev: NaN, bold: true })
                currentBS.currentLiabilities.items.forEach(it => {
                  const c = compareBS?.currentLiabilities.items.find(ci => ci.code === it.code)
                  liabRows.push({ label: language === "th" ? it.labelTH : it.labelEN, cur: it.amount, prev: c?.amount || 0, indent: true, code: it.code })
                })
                liabRows.push({ label: language === "th" ? "รวมหนี้สินหมุนเวียน" : "Total Current Liability", cur: currentBS.currentLiabilities.subtotal.amount, prev: compareBS?.currentLiabilities.subtotal.amount || 0, bold: true })
                if (currentBS.nonCurrentLiabilities > 0 || (compareBS?.nonCurrentLiabilities || 0) > 0) {
                  liabRows.push({ label: language === "th" ? "หนี้สินไม่หมุนเวียน" : "Non-Current Liability", cur: NaN, prev: NaN, bold: true })
                  liabRows.push({ label: language === "th" ? "รวมหนี้สินไม่หมุนเวียน" : "Total Non-Current Liability", cur: currentBS.nonCurrentLiabilities, prev: compareBS?.nonCurrentLiabilities || 0, bold: true, indent: true })
                }
                liabRows.push({ label: language === "th" ? "ส่วนของผู้ถือหุ้น" : "Shareholder's equity", cur: NaN, prev: NaN, bold: true })
                currentBS.equity.items.forEach(it => {
                  const c = compareBS?.equity.items.find(ci => ci.code === it.code)
                  liabRows.push({ label: language === "th" ? it.labelTH : it.labelEN, cur: it.amount, prev: c?.amount || 0, indent: true, code: it.code })
                })
                liabRows.push({ label: language === "th" ? "รวมส่วนของผู้ถือหุ้น" : "Total Shareholder's equity", cur: currentBS.totalEquity, prev: compareBS?.totalEquity || 0, bold: true })
                liabRows.push({ label: language === "th" ? "รวมหนี้สินและส่วนของผู้ถือหุ้น" : "TOTAL LIABILITIES & SHAREHOLDER", cur: currentBS.totalLiabilitiesAndEquity, prev: compareBS ? compareBS.totalLiabilitiesAndEquity : 0, total: true })

                const showCompare = isCompareMode && !!compareBS

                const renderTable = (title: string, rows: Row[]) => (
                  <div>
                    <div className="text-center font-bold tracking-wider text-sm py-2 border-b">{title}</div>
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b">
                          <TableHead className="w-[42%]"></TableHead>
                          <TableHead className="w-[8%]"></TableHead>
                          {showCompare && <TableHead className="text-right">{compareYear}</TableHead>}
                          <TableHead className="text-right">{selectedYear}</TableHead>
                          {showCompare && <TableHead className="text-right w-[60px]">%</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((r, i) => {
                          const isHeaderRow = Number.isNaN(r.cur)
                          const numIdx = r.code ?? null
                          const change = !isHeaderRow ? pct(r.cur, r.prev) : null
                          return (
                            <TableRow key={i} className={r.total ? "border-t-2 border-b-2 font-bold bg-muted/40" : r.bold ? "font-semibold" : "hover:bg-muted/30"}>
                              <TableCell className={(r.indent ? "pl-6 " : "") + (r.bold || r.total ? "font-semibold" : "")}>
                                {r.label}
                              </TableCell>
                              <TableCell className="text-muted-foreground text-xs text-right">{numIdx ?? ""}</TableCell>
                              {showCompare && (
                                <TableCell className="text-right tabular-nums">
                                  {isHeaderRow ? "" : fmt(r.prev)}
                                </TableCell>
                              )}
                              <TableCell className="text-right tabular-nums">
                                {isHeaderRow ? "" : fmt(r.cur)}
                              </TableCell>
                              {showCompare && (
                                <TableCell className="text-right tabular-nums text-xs">
                                  {isHeaderRow ? "" : pctCell(change)}
                                </TableCell>
                              )}
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )

                return (
                  <div className="grid gap-6 md:grid-cols-2">
                    {renderTable(language === "th" ? "สินทรัพย์" : "ASSETS", assetRows)}
                    {renderTable(language === "th" ? "หนี้สินและส่วนของผู้ถือหุ้น" : "LIABILITIES AND EQUITY", liabRows)}
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </TabsContent>


        {/* Trend Tab */}
        <TabsContent value="trend" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "แนวโน้มฐานะการเงิน" : "Financial Position Trend"}</CardTitle>
              <CardDescription>
                {language === "th"
                  ? `สินทรัพย์ หนี้สิน และส่วนของผู้ถือหุ้น ปี ${availableYears[0]}–${availableYears[availableYears.length - 1]}`
                  : `Assets, Liabilities & Equity ${availableYears[0]}–${availableYears[availableYears.length - 1]}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={trendData} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={v => formatBaht(v)} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value: number, name: string) => [formatFullBaht(value) + " ฿", name]}
                    labelFormatter={l => `${language === "th" ? "ปี" : "Year"} ${l}`}
                  />
                  <Legend />
                  <Bar dataKey="assets" name={language === "th" ? "สินทรัพย์" : "Assets"} fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="liabilities" name={language === "th" ? "หนี้สิน" : "Liabilities"} fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="equity" name={language === "th" ? "ส่วนของผู้ถือหุ้น" : "Equity"} fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* D/E Ratio Trend */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? "อัตราส่วนหนี้สินต่อทุน (D/E)" : "Debt-to-Equity Ratio Trend"}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={trendData.map(d => ({
                    year: d.year,
                    de: d.equity > 0 ? +(d.liabilities / d.equity).toFixed(2) : 0,
                    cr: (() => {
                      const bs = getBalanceSheetForYear(records, parseInt(d.year))
                      return bs.currentLiabilities.subtotal.amount > 0
                        ? +(bs.currentAssets.subtotal.amount / bs.currentLiabilities.subtotal.amount).toFixed(2)
                        : 0
                    })(),
                  }))}
                  margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="de" name="D/E Ratio" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="cr" name="Current Ratio" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Composition Tab */}
        <TabsContent value="composition" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Asset Composition Pie */}
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? `โครงสร้างสินทรัพย์ ${periodLabel(selectedYear)}` : `Asset Composition ${periodLabel(selectedYear)}`}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={assetComposition}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={120}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => `${name.substring(0, 15)}${name.length > 15 ? "..." : ""} ${(percent * 100).toFixed(0)}%`}
                    >
                      {assetComposition.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatFullBaht(value) + " ฿"} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Liabilities vs Equity */}
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? `แหล่งเงินทุน ${periodLabel(selectedYear)}` : `Funding Sources ${periodLabel(selectedYear)}`}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: language === "th" ? "หนี้สินหมุนเวียน" : "Current Liabilities", value: currentBS.currentLiabilities.subtotal.amount, color: "#ef4444" },
                        { name: language === "th" ? "หนี้สินไม่หมุนเวียน" : "Non-Current Liabilities", value: currentBS.nonCurrentLiabilities, color: "#f97316" },
                        { name: language === "th" ? "ส่วนของผู้ถือหุ้น" : "Shareholders' Equity", value: currentBS.totalEquity, color: "#10b981" },
                      ].filter(i => i.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={120}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {[
                        { color: "#ef4444" },
                        { color: "#f97316" },
                        { color: "#10b981" },
                      ].map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatFullBaht(value) + " ฿"} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {isCompareMode && compareBS && (
          <Card>
            <CardHeader>
              <CardTitle>
                {language === "th"
                  ? `สรุปเปรียบเทียบ ${periodLabel(compareYear!)} → ${periodLabel(selectedYear)}`
                  : `Summary Comparison ${periodLabel(compareYear!)} → ${periodLabel(selectedYear)}`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{language === "th" ? "รายการ" : "Item"}</TableHead>
                    <TableHead className="text-right">{periodLabel(compareYear!)}</TableHead>
                    <TableHead className="text-right">{periodLabel(selectedYear)}</TableHead>
                    <TableHead className="text-right">{language === "th" ? "เปลี่ยนแปลง (฿)" : "Change (฿)"}</TableHead>
                    <TableHead className="text-right">%</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { label: language === "th" ? "สินทรัพย์หมุนเวียน" : "Current Assets", cur: currentBS.currentAssets.subtotal.amount, prev: compareBS.currentAssets.subtotal.amount },
                    { label: language === "th" ? "สินทรัพย์ไม่หมุนเวียน" : "Non-Current Assets", cur: currentBS.nonCurrentAssets.subtotal.amount, prev: compareBS.nonCurrentAssets.subtotal.amount },
                    { label: language === "th" ? "รวมสินทรัพย์" : "Total Assets", cur: currentBS.totalAssets, prev: compareBS.totalAssets, bold: true },
                    { label: language === "th" ? "หนี้สินหมุนเวียน" : "Current Liabilities", cur: currentBS.currentLiabilities.subtotal.amount, prev: compareBS.currentLiabilities.subtotal.amount },
                    { label: language === "th" ? "หนี้สินไม่หมุนเวียน" : "Non-Current Liabilities", cur: currentBS.nonCurrentLiabilities, prev: compareBS.nonCurrentLiabilities },
                    { label: language === "th" ? "รวมหนี้สิน" : "Total Liabilities", cur: currentBS.totalLiabilities, prev: compareBS.totalLiabilities, bold: true },
                    { label: language === "th" ? "ส่วนของผู้ถือหุ้น" : "Shareholders' Equity", cur: currentBS.totalEquity, prev: compareBS.totalEquity, bold: true },
                  ].map((row, i) => {
                    const diff = row.cur - row.prev
                    const pct = calcChange(row.cur, row.prev)
                    return (
                      <TableRow key={i} className={row.bold ? "bg-muted/30 font-bold" : ""}>
                        <TableCell>{row.label}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatFullBaht(row.prev)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatFullBaht(row.cur)}</TableCell>
                        <TableCell className={`text-right tabular-nums ${diff > 0 ? "text-green-600" : diff < 0 ? "text-red-600" : ""}`}>
                          {diff > 0 ? "+" : ""}{formatFullBaht(diff)}
                        </TableCell>
                        <TableCell className="text-right">
                          {pct !== null ? `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%` : "—"}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
