"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TrendingUp, TrendingDown, Download } from "lucide-react"
import { formatValue } from "@/lib/utils"
import { exportTrendline } from "@/lib/excel-export"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
} from "recharts"
import { fetchAllYearsSummary, fetchYearlyMonthlyData, type YearlySummary, type MonthlyDetail } from "@/lib/api"

type RangePreset = "all" | "5y" | "3y" | "custom"

export function HistoricalTrendline() {
  const [data, setData] = useState<YearlySummary[]>([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<RangePreset>("all")
  const [customFrom, setCustomFrom] = useState(2014)
  const [customTo, setCustomTo] = useState(2025)
  const [cumulative, setCumulative] = useState(false)
  const [showMetrics, setShowMetrics] = useState({
    revenue: true,
    cost: true,
    profit: true,
    gpPercent: true,
  })

  // Monthly detail state
  const [selectedMonthYear, setSelectedMonthYear] = useState<number>(2025)
  const [monthlyData, setMonthlyData] = useState<MonthlyDetail[]>([])
  const [monthlyLoading, setMonthlyLoading] = useState(false)

  useEffect(() => {
    fetchAllYearsSummary().then((d) => {
      setData(d)
      if (d.length > 0) {
        setCustomFrom(d[0].year)
        setCustomTo(d[d.length - 1].year)
        setSelectedMonthYear(d[d.length - 1].year)
      }
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    setMonthlyLoading(true)
    fetchYearlyMonthlyData(selectedMonthYear).then((d) => {
      setMonthlyData(d)
      setMonthlyLoading(false)
    })
  }, [selectedMonthYear])

  const filteredData = useMemo(() => {
    if (!data.length) return []
    const latest = data[data.length - 1].year
    let from = data[0].year
    let to = latest

    if (range === "5y") from = latest - 4
    else if (range === "3y") from = latest - 2
    else if (range === "custom") {
      from = customFrom
      to = customTo
    }

    return data.filter((d) => d.year >= from && d.year <= to)
  }, [data, range, customFrom, customTo])

  const availableYears = data.map((d) => d.year)

  const cagr = useMemo(() => {
    if (filteredData.length < 2) return null
    const first = filteredData[0].revenue
    const last = filteredData[filteredData.length - 1].revenue
    if (first <= 0) return null
    const years = filteredData.length - 1
    return ((Math.pow(last / first, 1 / years) - 1) * 100).toFixed(1)
  }, [filteredData])

  const latestGrowth = useMemo(() => {
    if (filteredData.length < 2) return null
    const curr = filteredData[filteredData.length - 1].revenue
    const prev = filteredData[filteredData.length - 2].revenue
    if (prev <= 0) return null
    return (((curr - prev) / prev) * 100).toFixed(1)
  }, [filteredData])

  const chartData = useMemo(() => {
    const base = filteredData.map((d) => ({
      year: d.year.toString(),
      revenue: Math.round(d.revenue / 1000),
      cost: Math.round(d.cost / 1000),
      profit: Math.round(d.profit / 1000),
      gpPercent: d.gpPercent,
    }))
    if (!cumulative) return base
    let accRevenue = 0, accCost = 0, accProfit = 0
    return base.map((d) => {
      accRevenue += d.revenue
      accCost += d.cost
      accProfit += d.profit
      return { ...d, revenue: accRevenue, cost: accCost, profit: accProfit }
    })
  }, [filteredData, cumulative])

  const toggleMetric = (key: keyof typeof showMetrics) => {
    setShowMetrics((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Card><CardContent className="pt-6"><Skeleton className="h-[400px] w-full" /></CardContent></Card>
        <Card><CardContent className="pt-6"><Skeleton className="h-[350px] w-full" /></CardContent></Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Yearly Trendline */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-semibold">
                Historical Performance Trendline
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Revenue, Cost & Profit Overview ({filteredData[0]?.year}–{filteredData[filteredData.length - 1]?.year})
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {(["all", "5y", "3y"] as RangePreset[]).map((r) => (
                <Button
                  key={r}
                  variant={range === r ? "default" : "outline"}
                  size="sm"
                  onClick={() => setRange(r)}
                  className="text-xs h-7 px-3"
                >
                  {r === "all" ? "All Years" : r === "5y" ? "5 Years" : "3 Years"}
                </Button>
              ))}
              <Button
                variant={range === "custom" ? "default" : "outline"}
                size="sm"
                onClick={() => setRange("custom")}
                className="text-xs h-7 px-3"
              >
                Custom
              </Button>
              <span className="mx-1 text-border">|</span>
              <Button
                variant={cumulative ? "default" : "outline"}
                size="sm"
                onClick={() => setCumulative(!cumulative)}
                className="text-xs h-7 px-3"
              >
                {cumulative ? "📈 Cumulative" : "Cumulative"}
              </Button>
              <span className="mx-1 text-border">|</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportTrendline({
                  yearlyData: filteredData.map(d => ({ year: d.year, revenue: d.revenue, cost: d.cost, profit: d.profit, gpPercent: d.gpPercent })),
                  monthlyData,
                  selectedMonthYear,
                })}
                className="text-xs h-7 px-3"
              >
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          </div>

          {range === "custom" && (
            <div className="flex items-center gap-2 mt-2">
              <select
                value={customFrom}
                onChange={(e) => setCustomFrom(Number(e.target.value))}
                className="text-xs border rounded px-2 py-1 bg-background text-foreground"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground">→</span>
              <select
                value={customTo}
                onChange={(e) => setCustomTo(Number(e.target.value))}
                className="text-xs border rounded px-2 py-1 bg-background text-foreground"
              >
                {availableYears.filter((y) => y >= customFrom).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="text-xs text-muted-foreground">Show:</span>
            {([
              { key: "revenue" as const, label: "Revenue", color: "bg-blue-500" },
              { key: "cost" as const, label: "Cost", color: "bg-orange-500" },
              { key: "profit" as const, label: "Profit", color: "bg-green-500" },
              { key: "gpPercent" as const, label: "GP%", color: "bg-purple-500" },
            ]).map((m) => (
              <Button
                key={m.key}
                variant={showMetrics[m.key] ? "default" : "outline"}
                size="sm"
                onClick={() => toggleMetric(m.key)}
                className="text-xs h-6 px-2.5 gap-1"
              >
                <div className={`w-2.5 h-2.5 rounded-full ${m.color}`} />
                {m.label}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-3 flex-wrap">
            {cagr !== null && (
              <Badge variant="outline" className="gap-1 text-xs">
                {Number(cagr) >= 0 ? <TrendingUp className="h-3 w-3 text-green-500" /> : <TrendingDown className="h-3 w-3 text-red-500" />}
                CAGR: {cagr}%
              </Badge>
            )}
            {latestGrowth !== null && (
              <Badge variant="outline" className="gap-1 text-xs">
                {Number(latestGrowth) >= 0 ? <TrendingUp className="h-3 w-3 text-green-500" /> : <TrendingDown className="h-3 w-3 text-red-500" />}
                Latest YoY: {latestGrowth}%
              </Badge>
            )}
            {filteredData.length > 0 && (
              <Badge variant="outline" className="text-xs">
                Peak: {filteredData.reduce((max, d) => d.revenue > max.revenue ? d : max, filteredData[0]).year}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                  tickFormatter={(v) => formatValue(v)}
                  label={{ value: "Amount (K Baht)", angle: -90, position: "insideLeft", style: { fontSize: 10, fill: "hsl(var(--muted-foreground))" } }}
                />
                {showMetrics.gpPercent && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11 }}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, 100]}
                    label={{ value: "GP%", angle: 90, position: "insideRight", style: { fontSize: 10, fill: "hsl(var(--muted-foreground))" } }}
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === "GP%") return [`${value.toFixed(1)}%`, name]
                    return [formatValue(value), name]
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} iconType="circle" iconSize={8} />

                {showMetrics.revenue && (
                  <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2.5} name="Revenue" dot={{ r: 4, fill: "#3b82f6" }} />
                )}
                {showMetrics.cost && (
                  <Line yAxisId="left" type="monotone" dataKey="cost" stroke="#f97316" strokeWidth={2.5} name="Cost" dot={{ r: 4, fill: "#f97316" }} />
                )}
                {showMetrics.profit && (
                  <Area yAxisId="left" type="monotone" dataKey="profit" fill="#22c55e" fillOpacity={0.15} stroke="#22c55e" strokeWidth={2.5} name="Profit" dot={{ r: 4, fill: "#22c55e" }} />
                )}
                {showMetrics.gpPercent && (
                  <Line yAxisId="right" type="monotone" dataKey="gpPercent" stroke="#a855f7" strokeWidth={2} strokeDasharray="6 3" name="GP%" dot={{ r: 3, fill: "#a855f7" }} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Breakdown by Year */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-semibold">
                Monthly Breakdown
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Revenue, Cost & Profit by month for {selectedMonthYear}
              </p>
            </div>
            <Select value={selectedMonthYear.toString()} onValueChange={(v) => setSelectedMonthYear(Number(v))}>
              <SelectTrigger className="w-[120px]" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((y) => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {monthlyLoading ? (
            <Skeleton className="h-[350px] w-full" />
          ) : (
            <>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11 }}
                      stroke="hsl(var(--muted-foreground))"
                      tickFormatter={(v) => formatValue(v)}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11 }}
                      stroke="hsl(var(--muted-foreground))"
                      tickFormatter={(v) => `${v}%`}
                      domain={[0, 100]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                      formatter={(value: number, name: string) => {
                        if (name === "GP%") return [`${value.toFixed(1)}%`, name]
                        return [formatValue(value), name]
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} iconType="circle" iconSize={8} />
                    <Bar yAxisId="left" dataKey="revenue" fill="#3b82f6" name="Revenue" radius={[4, 4, 0, 0]} barSize={20} />
                    <Bar yAxisId="left" dataKey="cost" fill="#f97316" name="Cost" radius={[4, 4, 0, 0]} barSize={20} />
                    <Bar yAxisId="left" dataKey="profit" fill="#22c55e" name="Profit" radius={[4, 4, 0, 0]} barSize={20} />
                    <Line yAxisId="right" type="monotone" dataKey="gpPercent" stroke="#a855f7" strokeWidth={2} strokeDasharray="6 3" name="GP%" dot={{ r: 3, fill: "#a855f7" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Monthly summary table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">Month</th>
                      <th className="text-right py-2 px-2 font-medium text-blue-500">Revenue</th>
                      <th className="text-right py-2 px-2 font-medium text-orange-500">Cost</th>
                      <th className="text-right py-2 px-2 font-medium text-green-500">Profit</th>
                      <th className="text-right py-2 px-2 font-medium text-purple-500">GP%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map((m) => (
                      <tr key={m.month} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="py-1.5 px-2 font-medium">{m.monthLabel}</td>
                        <td className="py-1.5 px-2 text-right">{formatValue(m.revenue)}</td>
                        <td className="py-1.5 px-2 text-right">{formatValue(m.cost)}</td>
                        <td className="py-1.5 px-2 text-right">
                          <span className={m.profit >= 0 ? "text-green-600" : "text-red-500"}>
                            {formatValue(m.profit)}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-right">{m.gpPercent}%</td>
                      </tr>
                    ))}
                    <tr className="font-semibold bg-muted/50">
                      <td className="py-2 px-2">Total</td>
                      <td className="py-2 px-2 text-right">{formatValue(monthlyData.reduce((s, m) => s + m.revenue, 0))}</td>
                      <td className="py-2 px-2 text-right">{formatValue(monthlyData.reduce((s, m) => s + m.cost, 0))}</td>
                      <td className="py-2 px-2 text-right">
                        <span className={monthlyData.reduce((s, m) => s + m.profit, 0) >= 0 ? "text-green-600" : "text-red-500"}>
                          {formatValue(monthlyData.reduce((s, m) => s + m.profit, 0))}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right">
                        {(() => {
                          const totalRev = monthlyData.reduce((s, m) => s + m.revenue, 0)
                          const totalProfit = monthlyData.reduce((s, m) => s + m.profit, 0)
                          return totalRev > 0 ? ((totalProfit / totalRev) * 100).toFixed(1) : "0"
                        })()}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
