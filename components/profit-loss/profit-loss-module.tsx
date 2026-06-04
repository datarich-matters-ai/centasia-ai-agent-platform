"use client"

import React from "react"
import { useState, useEffect, useMemo } from "react"
import useSWR from "swr"
import { fetchTopCustomers, getAvailableYears } from "@/lib/api"
import { formatValue } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, TrendingDown, DollarSign, Percent, FileText, Users } from "lucide-react"
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ComposedChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie,
  Area,
} from "recharts"
import { useLanguage } from "@/contexts/language-context"
import { PeriodFilter, getDefaultPeriod, type PeriodValue } from "@/components/shared/period-filter"
import { PLFinancialStatement } from "@/components/profit-loss/pl-financial-statement"

const BU_COLORS: Record<string, string> = {
  PPA: "#3b82f6", IIE: "#8b5cf6", IIS: "#06b6d4", CPC: "#f59e0b", LCA: "#10b981", Other: "#6b7280",
  Consolidated: "#3b82f6",
}

const TEAM_OPTIONS = [
  { value: "all", label: "Consolidated", labelTH: "รวมทั้งหมด" },
  { value: "PPA", label: "PPA", labelTH: "PPA" },
  { value: "IIE", label: "IIE", labelTH: "IIE" },
  { value: "IIS", label: "IIS", labelTH: "IIS" },
  { value: "CPC", label: "CPC", labelTH: "CPC" },
  { value: "LCA", label: "LCA", labelTH: "LCA" },
]

export function ProfitLossModule() {
  const { language } = useLanguage()
  const [selectedYear, setSelectedYear] = useState(2025)
  const [compareYear, setCompareYear] = useState<number | null>(2024)
  const [selectedTeam, setSelectedTeam] = useState("all")
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [period, setPeriod] = useState<PeriodValue>(getDefaultPeriod())

  useEffect(() => {
    getAvailableYears().then(years => setAvailableYears(years))
  }, [])

  const { data: apiData } = useSWR(
    `pl-${selectedYear}-${compareYear}-${period.monthFrom}-${period.monthTo}`,
    () => fetchTopCustomers(selectedYear, compareYear || undefined, period.monthFrom, period.monthTo)
  )

  // Derive values based on selected team
  const teamData = useMemo(() => {
    if (!apiData) return null

    if (selectedTeam === "all") {
      const rev = apiData.totalRevenue || 0
      const cost = apiData.totalCost || 0
      const profit = apiData.totalProfit || 0
      const gp = apiData.gpPercent || 0
      const revCompare = apiData.yCompare?.totalRevenue || 0
      const costCompare = apiData.yCompare?.totalCost || 0
      const profitCompare = apiData.yCompare?.totalProfit || 0
      const gpCompare = apiData.yCompare?.gpPercent || 0

      const monthly = (apiData.monthly || []).map((m: any) => ({
        month: m.monthEN,
        revenue: m.revenue,
        cost: m.cost,
        profit: m.profit,
        revenueCompare: m.revenueCompare || 0,
        costCompare: m.costCompare || 0,
        profitCompare: (m.revenueCompare || 0) - (m.costCompare || 0),
      }))

      return { rev, cost, profit, gp, revCompare, costCompare, profitCompare, gpCompare, monthly }
    }

    // Per-team data
    const buData = (apiData.revenueByBU || []).find((b: any) => b.name === selectedTeam)
    const rev = buData?.valueBaht ? Math.round(buData.valueBaht / 1000) : (buData?.value || 0)
    const cost = buData?.cost || 0
    const profit = rev - cost
    const gp = rev > 0 ? +((profit / rev) * 100).toFixed(1) : 0

    const buCompare = (apiData.yCompare?.revenueByBU || []).find((b: any) => b.name === selectedTeam)
    const revCompare = buCompare?.valueBaht ? Math.round(buCompare.valueBaht / 1000) : (buCompare?.value || 0)
    const costCompare = buCompare?.cost || 0
    const profitCompare = revCompare - costCompare
    const gpCompare = revCompare > 0 ? +((profitCompare / revCompare) * 100).toFixed(1) : 0

    const monthlyBU = apiData.monthlyByBU?.[selectedTeam] || []
    const monthlyBUCompare = apiData.yCompare?.monthlyByBU?.[selectedTeam] || []
    const monthly = monthlyBU.map((m: any, idx: number) => ({
      month: m.monthEN,
      revenue: m.revenue,
      cost: m.cost,
      profit: m.profit,
      revenueCompare: monthlyBUCompare[idx]?.revenue || 0,
      costCompare: monthlyBUCompare[idx]?.cost || 0,
      profitCompare: monthlyBUCompare[idx]?.profit || 0,
    }))

    return { rev, cost, profit, gp, revCompare, costCompare, profitCompare, gpCompare, monthly }
  }, [apiData, selectedTeam])

  const rev = teamData?.rev || 0
  const cost = teamData?.cost || 0
  const profit = teamData?.profit || 0
  const gp = teamData?.gp || 0
  const revCompare = teamData?.revCompare || 0
  const costCompare = teamData?.costCompare || 0
  const profitCompare = teamData?.profitCompare || 0
  const gpCompare = teamData?.gpCompare || 0
  const revenueGrowth = revCompare > 0 ? +(((rev - revCompare) / revCompare) * 100).toFixed(1) : 0
  const costGrowth = costCompare > 0 ? +(((cost - costCompare) / costCompare) * 100).toFixed(1) : 0
  const monthlyData = teamData?.monthly || []

  // Revenue breakdown (only for consolidated)
  const revenueByBU = (apiData?.revenueByBU || []).map((bu: any) => ({
    name: bu.name,
    value: bu.value || 0,
    percent: bu.percentage || 0,
    color: BU_COLORS[bu.name] || "#6b7280",
    cost: bu.cost || 0,
    gp: bu.gp || 0,
    profit: (bu.value || 0) - (bu.cost || 0),
  }))
  const totalProfitByBU = revenueByBU.reduce((s: number, x: any) => s + (x.profit || 0), 0)
  const profitByBU = revenueByBU
    .map((bu: any) => ({
      ...bu,
      profitPercent: totalProfitByBU > 0 ? +((bu.profit / totalProfitByBU) * 100).toFixed(1) : 0,
    }))
    .filter((bu: any) => bu.profit > 0)
    .sort((a: any, b: any) => b.profit - a.profit)

  const teamLabel = selectedTeam === "all"
    ? (language === "th" ? "รวมทั้งหมด" : "Consolidated")
    : selectedTeam
  const teamColor = BU_COLORS[selectedTeam] || BU_COLORS.Consolidated

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-balance">Profit & Loss Statement</h1>
            <p className="text-muted-foreground mt-2">
              {language === "th" ? `งบกำไรขาดทุน ${teamLabel} ปี ${selectedYear}` : `P&L - ${teamLabel} - ${selectedYear}`}
              {period.type !== "year" ? ` (${period.label})` : ""}
              {compareYear ? ` (${compareYear} → ${selectedYear})` : ""}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Team Selector */}
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger size="sm" className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_OPTIONS.map(t => (
                    <SelectItem key={t.value} value={t.value}>
                      {language === "th" ? t.labelTH : t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Compare Year (Base/Old) */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Base:</span>
              <Select value={compareYear?.toString() || "none"} onValueChange={(v) => setCompareYear(v === "none" ? null : parseInt(v))}>
                <SelectTrigger size="sm" className="w-[90px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {[...availableYears].reverse().filter(y => y !== selectedYear).map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {compareYear && <span className="text-xs text-muted-foreground font-medium">→</span>}
            {/* Current Year */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">{compareYear ? "" : "Year:"}</span>
              <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                <SelectTrigger size="sm" className="w-[80px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...availableYears].reverse().map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        {/* Period Filter */}
        <PeriodFilter value={period} onChange={setPeriod} year={selectedYear} language={language as "en" | "th"} />
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{language === "th" ? "รายได้รวม" : "Total Revenue"}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatValue(rev)}</div>
            {compareYear && (
              <div className={`flex items-center text-xs mt-1 ${revenueGrowth >= 0 ? "text-green-600" : "text-red-600"}`}>
                {revenueGrowth >= 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                {revenueGrowth >= 0 ? "+" : ""}{revenueGrowth}% vs {compareYear}
              </div>
            )}
            {compareYear && <p className="text-xs text-muted-foreground mt-1">{compareYear}: {formatValue(revCompare)}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{language === "th" ? "ต้นทุนขาย" : "COGS"}</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatValue(cost)}</div>
            <p className="text-xs text-muted-foreground mt-1">{rev > 0 ? ((cost / rev) * 100).toFixed(1) : 0}% of Revenue</p>
            {compareYear && (
              <div className={`flex items-center text-xs mt-1 ${costGrowth <= 0 ? "text-green-600" : "text-red-600"}`}>
                {costGrowth <= 0 ? <TrendingDown className="h-3 w-3 mr-1" /> : <TrendingUp className="h-3 w-3 mr-1" />}
                {costGrowth >= 0 ? "+" : ""}{costGrowth}% vs {compareYear}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{language === "th" ? "กำไรขั้นต้น" : "Gross Profit"}</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatValue(profit)}</div>
            <div className={`flex items-center text-xs mt-1 ${gp >= 0 ? "text-green-600" : "text-red-600"}`}>
              <TrendingUp className="h-3 w-3 mr-1" />GP {gp}%
            </div>
            {compareYear && <p className="text-xs text-muted-foreground mt-1">{compareYear}: GP {gpCompare}%</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{language === "th" ? "อัตรากำไร" : "Margin Change"}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{gp}%</div>
            {compareYear && (
              <div className={`flex items-center text-xs mt-1 ${(gp - gpCompare) >= 0 ? "text-green-600" : "text-red-600"}`}>
                {(gp - gpCompare) >= 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                {(gp - gpCompare) >= 0 ? "+" : ""}{(gp - gpCompare).toFixed(1)}pp vs {compareYear}
              </div>
            )}
            {compareYear && <p className="text-xs text-muted-foreground mt-1">{compareYear}: {gpCompare}%</p>}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList>
          <TabsTrigger value="summary">{language === "th" ? "สรุปภาพรวม" : "Summary"}</TabsTrigger>
          <TabsTrigger value="monthly">{language === "th" ? "รายเดือน" : "Monthly"}</TabsTrigger>
          {selectedTeam === "all" && (
            <TabsTrigger value="by-team">{language === "th" ? "แยกรายทีม" : "By Team"}</TabsTrigger>
          )}
          <TabsTrigger value="financial-statement">{language === "th" ? "งบกำไรขาดทุน" : "Financial Statement"}</TabsTrigger>
        </TabsList>

        {/* Summary Tab */}
        <TabsContent value="summary" className="space-y-4">
          {/* YTD Profit Comparison */}
          {compareYear && (() => {
            const profitGrowth = profitCompare > 0 ? +(((profit - profitCompare) / profitCompare) * 100).toFixed(1) : 0
            const gpDelta = +(gp - gpCompare).toFixed(1)
            const avgMonthly = monthlyData.length > 0
              ? monthlyData.reduce((s: number, m: any) => s + (m.profit || 0), 0) / monthlyData.length
              : 0
            return (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {language === "th"
                      ? `เปรียบเทียบกำไร YTD ${teamLabel} (${compareYear} vs ${selectedYear})`
                      : `YTD Profit Performance ${teamLabel} (${compareYear} vs ${selectedYear})`}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart
                      data={[
                        { name: language === "th" ? "ต้นทุนขาย" : "COGS", current: cost, compare: costCompare },
                        { name: language === "th" ? "กำไรขั้นต้น" : "Gross Profit", current: profit, compare: profitCompare },
                      ]}
                      barGap={6}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(v) => formatValue(v)} />
                      <Tooltip formatter={(v: number) => formatValue(v)} />
                      <Legend />
                      <Bar dataKey="compare" fill="#94a3b8" name={compareYear.toString()} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="current" fill={teamColor} name={selectedYear.toString()} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>

                  {/* KPI footer focused on profitability */}
                  <div className="mt-4 pt-4 border-t grid grid-cols-3 divide-x">
                    <div className="text-center px-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        {language === "th" ? "เติบโตกำไร YoY" : "Gross Profit YoY"}
                      </p>
                      <p className={`text-lg font-bold tabular-nums mt-1 ${profitGrowth >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {profitGrowth >= 0 ? "+" : ""}{profitGrowth}%
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {formatValue(profitCompare)} → {formatValue(profit)}
                      </p>
                    </div>
                    <div className="text-center px-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        {language === "th" ? "อัตรากำไรขั้นต้น" : "Gross Profit Margin"}
                      </p>
                      <p className="text-lg font-bold tabular-nums mt-1 text-foreground">{gp}%</p>
                      <p className={`text-[11px] tabular-nums ${gpDelta >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {gpDelta >= 0 ? "+" : ""}{gpDelta} pp vs {compareYear} ({gpCompare}%)
                      </p>
                    </div>
                    <div className="text-center px-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        {language === "th" ? "กำไรเฉลี่ย/เดือน" : "Avg Monthly Profit"}
                      </p>
                      <p className="text-lg font-bold tabular-nums mt-1 text-foreground">{formatValue(avgMonthly)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {language === "th" ? `ปี ${selectedYear}` : `FY ${selectedYear}`}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })()}


          {/* Profit by BU Pie (consolidated only) */}
          {selectedTeam === "all" && profitByBU.length > 0 && (() => {
            const pieTotal = totalProfitByBU
            return (
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>{language === "th" ? `สัดส่วนกำไรตาม BU ปี ${selectedYear}` : `Profit Share by BU ${selectedYear}`}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={profitByBU}
                        cx="50%" cy="50%"
                        labelLine={false}
                        label={({ name, profitPercent }: any) => `${name}: ${profitPercent}%`}
                        innerRadius={55}
                        outerRadius={90}
                        dataKey="profit"
                      >
                        {profitByBU.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground">
                        <tspan x="50%" dy="-0.5em" className="text-[11px] fill-muted-foreground">{language === "th" ? "รวมกำไร" : "Total Profit"}</tspan>
                        <tspan x="50%" dy="1.4em" className="text-sm font-semibold tabular-nums">{formatValue(pieTotal)}</tspan>
                      </text>
                      <Tooltip formatter={(v: number) => [formatValue(v as number), language === "th" ? "กำไร" : "Profit"]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-3 space-y-1.5">
                    {profitByBU.map((item: any) => (
                      <div key={item.name} className="flex justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="font-medium tabular-nums">{formatValue(item.profit)} ({item.profitPercent}%)</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm pt-2 mt-2 border-t font-semibold">
                      <span>{language === "th" ? "รวมทั้งหมด" : "Total"}</span>
                      <span className="tabular-nums">{formatValue(pieTotal)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>


              {/* GP by BU */}
              <Card>
                <CardHeader>
                  <CardTitle>{language === "th" ? `GP% แยกตาม BU ปี ${selectedYear}` : `GP% by BU ${selectedYear}`}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={revenueByBU} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                      <YAxis type="category" dataKey="name" width={50} />
                      <Tooltip formatter={(v: number) => `${v}%`} />
                      <Bar dataKey="gp" name="GP%" radius={[0, 4, 4, 0]}>
                        {revenueByBU.map((entry: any, idx: number) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-3 space-y-1.5">
                    {revenueByBU.map((item: any) => (
                      <div key={item.name} className="flex justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="font-medium">
                          Rev: {formatValue(item.value)} | Cost: {formatValue(item.cost)} | GP: {item.gp}%
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )})()}

          {/* P&L Summary Table */}
          <Card>
            <CardHeader>
              <CardTitle>
                {language === "th"
                  ? `งบกำไรขาดทุนแบบย่อ ${teamLabel} (Thousands Baht)`
                  : `Condensed P&L - ${teamLabel} (Thousands Baht)`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left p-3">{language === "th" ? "รายการ" : "Item"}</th>
                      {compareYear && <th className="text-right p-3">{compareYear}</th>}
                      {compareYear && <th className="text-right p-3">%</th>}
                      <th className="text-right p-3">{selectedYear}</th>
                      <th className="text-right p-3">%</th>
                      {compareYear && <th className="text-right p-3">Δ</th>}
                      {compareYear && <th className="text-right p-3">%Δ</th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b font-medium bg-blue-50 dark:bg-blue-950/30">
                      <td className="p-3">{language === "th" ? "รายได้" : "Revenue"}</td>
                      {compareYear && <td className="text-right p-3">{revCompare.toLocaleString()}</td>}
                      {compareYear && <td className="text-right p-3">100</td>}
                      <td className="text-right p-3 font-bold">{rev.toLocaleString()}</td>
                      <td className="text-right p-3">100</td>
                      {compareYear && <td className={`text-right p-3 ${(rev - revCompare) >= 0 ? "text-green-600" : "text-red-600"}`}>{(rev - revCompare).toLocaleString()}</td>}
                      {compareYear && <td className={`text-right p-3 ${revenueGrowth >= 0 ? "text-green-600" : "text-red-600"}`}>{revenueGrowth}%</td>}
                    </tr>
                    <tr className="border-b">
                      <td className="p-3 pl-6">{language === "th" ? "ต้นทุนขาย" : "COGS"}</td>
                      {compareYear && <td className="text-right p-3 text-red-600">({costCompare.toLocaleString()})</td>}
                      {compareYear && <td className="text-right p-3">{revCompare > 0 ? ((costCompare / revCompare) * 100).toFixed(0) : 0}</td>}
                      <td className="text-right p-3 text-red-600 font-medium">({cost.toLocaleString()})</td>
                      <td className="text-right p-3">{rev > 0 ? ((cost / rev) * 100).toFixed(0) : 0}</td>
                      {compareYear && <td className={`text-right p-3 ${costGrowth <= 0 ? "text-green-600" : "text-red-600"}`}>{(cost - costCompare).toLocaleString()}</td>}
                      {compareYear && <td className={`text-right p-3 ${costGrowth <= 0 ? "text-green-600" : "text-red-600"}`}>{costGrowth}%</td>}
                    </tr>
                    <tr className="border-b font-medium bg-green-50 dark:bg-green-950/30">
                      <td className="p-3">{language === "th" ? "กำไรขั้นต้น" : "Gross Profit"}</td>
                      {compareYear && <td className="text-right p-3">{profitCompare.toLocaleString()}</td>}
                      {compareYear && <td className="text-right p-3">{gpCompare}%</td>}
                      <td className="text-right p-3 font-bold">{profit.toLocaleString()}</td>
                      <td className="text-right p-3">{gp}%</td>
                      {compareYear && <td className={`text-right p-3 ${(profit - profitCompare) >= 0 ? "text-green-600" : "text-red-600"}`}>{(profit - profitCompare).toLocaleString()}</td>}
                      {compareYear && (() => {
                        const profitGrowth = profitCompare > 0 ? +(((profit - profitCompare) / profitCompare) * 100).toFixed(1) : 0
                        return <td className={`text-right p-3 ${profitGrowth >= 0 ? "text-green-600" : "text-red-600"}`}>{profitGrowth}%</td>
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monthly Tab */}
        <TabsContent value="monthly" className="space-y-4">
          {/* Monthly Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle>
                {language === "th"
                  ? `แนวโน้มรายเดือน ${teamLabel} (${selectedYear}${compareYear ? ` vs ${compareYear}` : ""})`
                  : `Monthly Trend - ${teamLabel} (${selectedYear}${compareYear ? ` vs ${compareYear}` : ""})`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={monthlyData.map(m => ({
                  ...m,
                  gpPct: m.revenue > 0 ? +((m.profit / m.revenue) * 100).toFixed(1) : 0,
                  gpPctCompare: m.revenueCompare > 0 ? +((m.profitCompare / m.revenueCompare) * 100).toFixed(1) : 0,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" tickFormatter={(v) => formatValue(v)} />
                  <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                  <Tooltip formatter={(v: number, name: string) => name.startsWith("GP%") ? `${v}%` : formatValue(v)} />
                  <Legend />
                  {compareYear && <Bar yAxisId="left" dataKey="profitCompare" fill="#cbd5e1" name={`Profit ${compareYear}`} radius={[4, 4, 0, 0]} />}
                  <Bar yAxisId="left" dataKey="profit" fill={teamColor} name={`Profit ${selectedYear}`} radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="gpPct" stroke="#10b981" name={`GP% ${selectedYear}`} strokeWidth={2} dot={{ r: 3 }} />
                  {compareYear && <Line yAxisId="right" type="monotone" dataKey="gpPctCompare" stroke="#94a3b8" name={`GP% ${compareYear}`} strokeDasharray="5 5" />}
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Monthly GP% Trend */}
          <Card>
            <CardHeader>
              <CardTitle>
                {language === "th" ? `อัตรากำไรขั้นต้นรายเดือน ${teamLabel}` : `Monthly GP% - ${teamLabel}`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData.map(m => ({
                  ...m,
                  gpPct: m.revenue > 0 ? +((m.profit / m.revenue) * 100).toFixed(1) : 0,
                  gpPctCompare: m.revenueCompare > 0 ? +((m.profitCompare / m.revenueCompare) * 100).toFixed(1) : 0,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" />
                  <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Legend />
                  <Line type="monotone" dataKey="gpPct" stroke={teamColor} name={`GP% ${selectedYear}`} strokeWidth={2} dot={{ r: 3 }} />
                  {compareYear && <Line type="monotone" dataKey="gpPctCompare" stroke="#94a3b8" name={`GP% ${compareYear}`} strokeDasharray="5 5" />}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Monthly Data Table */}
          <Card>
            <CardHeader>
              <CardTitle>{language === "th" ? `ตารางข้อมูลรายเดือน ${teamLabel}` : `Monthly Data - ${teamLabel}`}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left p-2">{language === "th" ? "เดือน" : "Month"}</th>
                      {compareYear && <th className="text-right p-2">Rev {compareYear}</th>}
                      <th className="text-right p-2">Rev {selectedYear}</th>
                      {compareYear && <th className="text-right p-2">COGS {compareYear}</th>}
                      <th className="text-right p-2">COGS {selectedYear}</th>
                      <th className="text-right p-2">GP {selectedYear}</th>
                      <th className="text-right p-2">GP%</th>
                      {compareYear && <th className="text-right p-2">Δ Rev</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map((row: any) => {
                      const gpPct = row.revenue > 0 ? ((row.profit / row.revenue) * 100).toFixed(1) : "0"
                      const delta = row.revenue - row.revenueCompare
                      return (
                        <tr key={row.month} className="border-b hover:bg-muted/50">
                          <td className="p-2 font-medium">{row.month}</td>
                          {compareYear && <td className="text-right p-2 text-muted-foreground">{row.revenueCompare.toLocaleString()}</td>}
                          <td className="text-right p-2 font-medium">{row.revenue.toLocaleString()}</td>
                          {compareYear && <td className="text-right p-2 text-muted-foreground">{row.costCompare.toLocaleString()}</td>}
                          <td className="text-right p-2 text-red-600">{row.cost.toLocaleString()}</td>
                          <td className="text-right p-2 text-green-600">{row.profit.toLocaleString()}</td>
                          <td className="text-right p-2 font-medium">{gpPct}%</td>
                          {compareYear && (
                            <td className={`text-right p-2 ${delta >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {delta >= 0 ? "+" : ""}{delta.toLocaleString()}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                    {/* Totals row */}
                    <tr className="border-t-2 font-bold bg-muted/50">
                      <td className="p-2">Total</td>
                      {compareYear && <td className="text-right p-2">{revCompare.toLocaleString()}</td>}
                      <td className="text-right p-2">{rev.toLocaleString()}</td>
                      {compareYear && <td className="text-right p-2">{costCompare.toLocaleString()}</td>}
                      <td className="text-right p-2 text-red-600">{cost.toLocaleString()}</td>
                      <td className="text-right p-2 text-green-600">{profit.toLocaleString()}</td>
                      <td className="text-right p-2">{gp}%</td>
                      {compareYear && (
                        <td className={`text-right p-2 ${(rev - revCompare) >= 0 ? "text-green-600" : "text-red-600"}`}>
                          {(rev - revCompare) >= 0 ? "+" : ""}{(rev - revCompare).toLocaleString()}
                        </td>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* By Team Tab (consolidated only) */}
        {selectedTeam === "all" && (
          <TabsContent value="by-team" className="space-y-4">
            {/* Team Comparison Chart */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {language === "th" ? `เปรียบเทียบผลงานรายทีม ปี ${selectedYear}` : `Team Performance Comparison ${selectedYear}`}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={revenueByBU} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="name" />
                    <YAxis tickFormatter={(v) => formatValue(v)} />
                    <Tooltip formatter={(v: number) => formatValue(v)} />
                    <Legend />
                    <Bar dataKey="value" name={language === "th" ? "รายได้" : "Revenue"} radius={[4, 4, 0, 0]}>
                      {revenueByBU.map((entry: any, idx: number) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                    <Bar dataKey="cost" name={language === "th" ? "ต้นทุน" : "COGS"} fill="#ef4444" opacity={0.6} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Team P&L Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {revenueByBU.map((bu: any) => {
                const buProfit = bu.value - bu.cost
                return (
                  <Card key={bu.name} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedTeam(bu.name)}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: bu.color }} />
                        {bu.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Revenue</span>
                          <span className="font-medium">{formatValue(bu.value)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">COGS</span>
                          <span className="font-medium text-red-600">{formatValue(bu.cost)}</span>
                        </div>
                        <div className="flex justify-between text-sm border-t pt-2">
                          <span className="font-medium">Gross Profit</span>
                          <span className="font-bold text-green-600">{formatValue(buProfit)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">GP%</span>
                          <span className={`font-bold ${bu.gp >= 30 ? "text-green-600" : bu.gp >= 15 ? "text-yellow-600" : "text-red-600"}`}>{bu.gp}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">% of Total</span>
                          <span className="font-medium">{bu.percent}%</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-3">{language === "th" ? "คลิกเพื่อดูรายละเอียด" : "Click to view details"}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Team Monthly Comparison Table */}
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? "สรุป P&L รายทีม" : "Team P&L Summary"}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-3">Team</th>
                        <th className="text-right p-3">Revenue</th>
                        <th className="text-right p-3">COGS</th>
                        <th className="text-right p-3">Gross Profit</th>
                        <th className="text-right p-3">GP%</th>
                        <th className="text-right p-3">% of Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenueByBU.map((bu: any) => (
                        <tr key={bu.name} className="border-b hover:bg-muted/50 cursor-pointer" onClick={() => setSelectedTeam(bu.name)}>
                          <td className="p-3">
                            <span className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: bu.color }} />
                              <span className="font-medium">{bu.name}</span>
                            </span>
                          </td>
                          <td className="text-right p-3">{formatValue(bu.value)}</td>
                          <td className="text-right p-3 text-red-600">{formatValue(bu.cost)}</td>
                          <td className="text-right p-3 text-green-600">{formatValue(bu.value - bu.cost)}</td>
                          <td className={`text-right p-3 font-medium ${bu.gp >= 30 ? "text-green-600" : bu.gp >= 15 ? "text-yellow-600" : "text-red-600"}`}>{bu.gp}%</td>
                          <td className="text-right p-3">{bu.percent}%</td>
                        </tr>
                      ))}
                      <tr className="border-t-2 font-bold bg-muted/50">
                        <td className="p-3">Total</td>
                        <td className="text-right p-3">{formatValue(rev)}</td>
                        <td className="text-right p-3 text-red-600">{formatValue(cost)}</td>
                        <td className="text-right p-3 text-green-600">{formatValue(profit)}</td>
                        <td className="text-right p-3">{gp}%</td>
                        <td className="text-right p-3">100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Financial Statement Tab */}
        <TabsContent value="financial-statement">
          <PLFinancialStatement />
        </TabsContent>
      </Tabs>
    </div>
  )
}
