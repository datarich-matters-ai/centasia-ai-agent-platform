import useSWR from "swr"
import { fetchTopCustomers, getAvailableYears } from "@/lib/api"
import { formatValue, formatBaht } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  TrendingUp,
  DollarSign,
  AlertCircle,
  Download,
  ChevronRight,
  Package,
  Users,
  FileText,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import {
  Bar,
  Line,
  ComposedChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Tooltip,
} from "recharts"
import { useState, useEffect, lazy, Suspense } from "react"
import { useLanguage } from "@/contexts/language-context"
import { PeriodFilter, getDefaultPeriod, type PeriodValue } from "@/components/shared/period-filter"
import { Skeleton } from "@/components/ui/skeleton"
import { loadSalespersonCSV, type SalespersonMonthlyRecord } from "@/lib/salesperson-parser"

const FinancialHealthSection = lazy(() => import("@/components/dashboard/financial-health-section").then(m => ({ default: m.FinancialHealthSection })))

type TopCustomer = { name: string; amount: number; pct: number; teams: { team: string; pct: number }[] }
type BURevenue = { name: string; value: number; percentage: number; color: string; cost?: number; gp?: number }
type MonthlyData = {
  monthEN: string; monthTH: string; revenue: number; cost: number; profit: number
  revenueCompare: number; costCompare: number; profitCompare: number
}
type CompareData = {
  totalRevenue: number; totalCost: number; totalProfit: number; gpPercent: number
  revenueByBU: BURevenue[]; top20: TopCustomer[]
  monthly: { monthEN: string; monthTH: string; revenue: number; cost: number; profit: number }[]
  monthlyByBU: Record<string, Array<{ monthEN: string; revenue: number; cost: number; profit: number }>>
  topCustomersByBU: Record<string, Array<{ rank: number; name: string; ytdSales: number; pctOfTeam: number }>>
  topSalespersons: Array<{ name: string; amount: number; count: number; bu: string; pct: number }>
  totalCustomers: number; totalInvoices: number
}
type APIResponse = {
  top20: TopCustomer[]; revenueByBU: BURevenue[]; monthly: MonthlyData[]
  totalRevenue: number; totalCost: number; totalProfit: number; gpPercent: number
  totalCustomers: number; totalInvoices: number
  topSalespersons: Array<{ name: string; amount: number; count: number; bu: string; pct: number }>
  monthlyByBU: Record<string, Array<{ monthEN: string; revenue: number; cost: number; profit: number }>>
  topCustomersByBU: Record<string, Array<{ rank: number; name: string; ytdSales: number; pctOfTeam: number }>>
  yCompare: CompareData | null; yoyGrowth: number | null
}

const defaultBU: BURevenue[] = []
const defaultCustomers: TopCustomer[] = []

export function DashboardOverview() {
  const [selectedYear, setSelectedYear] = useState(2025)
  const [compareYear, setCompareYear] = useState<number | null>(2024)
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [period, setPeriod] = useState<PeriodValue>(getDefaultPeriod())
  const [spRecords, setSpRecords] = useState<SalespersonMonthlyRecord[]>([])
  const [spTeam, setSpTeam] = useState<string>("ALL")
  const { language } = useLanguage()

  useEffect(() => {
    getAvailableYears().then(years => setAvailableYears(years))
    loadSalespersonCSV().then(setSpRecords).catch(() => setSpRecords([]))
  }, [])

  const { data: apiData, isLoading } = useSWR<APIResponse>(
    `dashboard-${selectedYear}-${compareYear}-${period.monthFrom}-${period.monthTo}`,
    () => fetchTopCustomers(selectedYear, compareYear || undefined, period.monthFrom, period.monthTo) as Promise<APIResponse>,
    { revalidateOnFocus: false, revalidateOnReconnect: false, dedupingInterval: 60000 }
  )

  const topCustomers = apiData?.top20 || defaultCustomers
  const revenueByBU = apiData?.revenueByBU || defaultBU
  const ytdRevenue = apiData?.totalRevenue || 0
  const ytdCost = apiData?.totalCost || 0
  const ytdProfit = apiData?.totalProfit || 0
  const gpPercent = apiData?.gpPercent || 0
  const compRevenue = apiData?.yCompare?.totalRevenue || 0
  const compProfit = apiData?.yCompare?.totalProfit || 0
  const yoyGrowth = apiData?.yoyGrowth
  const totalCustomers = apiData?.totalCustomers || 0
  const totalInvoices = apiData?.totalInvoices || 0
  const topSalespersons = apiData?.topSalespersons || []

  // Top salespersons from CSV (real names + team filterable)
  const spYearRecords = spRecords.filter(r => r.year === selectedYear && (period.monthFrom ? r.month >= period.monthFrom : true) && (period.monthTo ? r.month <= period.monthTo : true))
  const spTeams = Array.from(new Set(spYearRecords.map(r => r.bu))).sort()
  const spFiltered = spTeam === "ALL" ? spYearRecords : spYearRecords.filter(r => r.bu === spTeam)
  const spAggMap = new Map<string, { name: string; bu: string; amount: number; count: number }>()
  for (const r of spFiltered) {
    const key = r.salespersonCode
    if (!spAggMap.has(key)) spAggMap.set(key, { name: r.salespersonName || r.salespersonCode, bu: r.bu, amount: 0, count: 0 })
    const a = spAggMap.get(key)!
    a.amount += r.salesAmount
    a.count += r.invoiceCount
  }
  const spTotal = Array.from(spAggMap.values()).reduce((s, x) => s + x.amount, 0)
  const topSalespersonsCSV = Array.from(spAggMap.values())
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10)
    .map(x => ({
      name: x.name,
      amount: x.amount,
      count: x.count,
      bu: x.bu,
      pct: spTotal > 0 ? +((x.amount / spTotal) * 100).toFixed(1) : 0,
    }))

  // Build chart data
  const salesData = (apiData?.monthly || []).map((m, idx, arr) => {
    let cumRev = 0, cumRevComp = 0
    for (let i = 0; i <= idx; i++) {
      cumRev += arr[i].revenue
      cumRevComp += arr[i].revenueCompare || 0
    }
    return {
      month: language === "en" ? m.monthEN : m.monthTH,
      revenue: m.revenue,
      cost: m.cost,
      profit: m.profit,
      revenueCompare: compareYear ? (m.revenueCompare || 0) : 0,
      cumulativeRevenue: cumRev,
      cumulativeRevenueCompare: compareYear ? cumRevComp : 0,
    }
  })

  const LoadingSkeleton = () => (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="pt-6"><Skeleton className="h-6 w-24 mb-2" /><Skeleton className="h-8 w-32" /></CardContent></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardContent className="pt-6"><Skeleton className="h-[320px] w-full" /></CardContent></Card>
        <Card><CardContent className="pt-6"><Skeleton className="h-[320px] w-full" /></CardContent></Card>
      </div>
    </div>
  )

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-4 pb-4 border-b">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Executive Dashboard</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Real-time business intelligence • Year {selectedYear} ({period.label})
                {compareYear ? ` (${compareYear} → ${selectedYear})` : ""}
                {isLoading ? " (Loading...)" : ""}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Compare Year (Base/Old) */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Base:</span>
                <Select
                  value={compareYear?.toString() || "none"}
                  onValueChange={(v) => setCompareYear(v === "none" ? null : parseInt(v))}
                >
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
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
          {/* Period Filter */}
          <PeriodFilter value={period} onChange={setPeriod} year={selectedYear} language={language as "en" | "th"} />
        </div>

        {isLoading ? <LoadingSkeleton /> : <>
        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="relative overflow-hidden border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-blue-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{formatValue(ytdRevenue)}</div>
                <div className="flex items-center justify-between text-xs">
                  {compareYear && <span className="text-muted-foreground">Y{compareYear}: {formatValue(compRevenue)}</span>}
                  {yoyGrowth !== null && yoyGrowth !== undefined && (
                    <span className={`font-semibold ${yoyGrowth >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {yoyGrowth >= 0 ? "+" : ""}{yoyGrowth}% YoY
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-l-4 border-l-orange-500 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Cost (COG + Import)</CardTitle>
                <Package className="h-4 w-4 text-orange-500" />
              </div>
            </CardHeader>
            <CardContent>
              {/* TODO: add import cost column to CSV when data is available */}
              {(() => {
                const importCost = 0 // placeholder until CSV provides import/shipping cost
                const totalCostWithImport = ytdCost + importCost
                return (
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">{formatValue(totalCostWithImport)}</div>
                    <div className="text-[10px] text-amber-600 font-medium">(COG only — import cost TBD)</div>
                    <div className="text-xs text-muted-foreground">
                      {ytdRevenue > 0 ? ((totalCostWithImport / ytdRevenue) * 100).toFixed(1) : 0}% of Revenue
                    </div>
                  </div>
                )
              })()}
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-l-4 border-l-green-500 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Gross Profit</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold text-green-600">{formatValue(ytdProfit)}</div>
                <div className="flex items-center gap-1.5 text-xs">
                  <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(gpPercent, 100)}%` }} />
                  </div>
                  <span className="font-semibold">{gpPercent}% GP</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden border-l-4 border-l-purple-500 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Customers / Invoices</CardTitle>
                <Users className="h-4 w-4 text-purple-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{totalCustomers}</div>
                <div className="text-xs text-muted-foreground">{totalInvoices.toLocaleString()} invoices</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Sales Trend */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">Sales Performance Trend</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {compareYear ? `${selectedYear} vs ${compareYear} Monthly` : `Year ${selectedYear} Monthly`}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => formatValue(v)} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => formatValue(v)} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number) => [formatValue(value), ""]}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" iconSize={8} />
                    <Bar yAxisId="left" dataKey="revenue" fill="#3b82f6" name={`Revenue ${selectedYear}`} radius={[4, 4, 0, 0]} />
                    {compareYear && (
                      <Bar yAxisId="left" dataKey="revenueCompare" fill="#93c5fd" name={`Revenue ${compareYear}`} radius={[4, 4, 0, 0]} />
                    )}
                    <Bar yAxisId="left" dataKey="profit" fill="#22c55e" name={`Profit ${selectedYear}`} radius={[4, 4, 0, 0]} />
                    <Line
                      yAxisId="right" type="monotone" dataKey="cumulativeRevenue"
                      stroke="#8b5cf6" strokeWidth={3} name={`Cum. Rev ${selectedYear}`}
                      dot={{ r: 4, fill: "#8b5cf6" }}
                    />
                    {compareYear && (
                      <Line
                        yAxisId="right" type="monotone" dataKey="cumulativeRevenueCompare"
                        stroke="#c4b5fd" strokeWidth={2} strokeDasharray="5 5"
                        name={`Cum. Rev ${compareYear}`} dot={{ r: 3, fill: "#c4b5fd" }}
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Revenue by BU */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Revenue by Business Unit</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Year {selectedYear} Distribution</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {revenueByBU.map((bu, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded" style={{ backgroundColor: bu.color }} />
                        <span className="text-sm font-medium">{bu.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold">{formatValue(bu.value)}</span>
                        <span className="text-sm font-bold w-14 text-right">{bu.percentage}%</span>
                      </div>
                    </div>
                    <div className="relative h-2.5 bg-muted rounded-full overflow-hidden">
                      <div className="absolute h-full rounded-full transition-all" style={{ width: `${bu.percentage}%`, backgroundColor: bu.color }} />
                    </div>
                    {bu.gp !== undefined && (
                      <div className="text-xs text-muted-foreground text-right">GP: {bu.gp}%</div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-4 border-t">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Total Revenue</span>
                  <span className="font-bold">{formatValue(ytdRevenue)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>


        {/* Bottom Grid */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Top 20 Customers */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">Top Performing Customers</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">Year {selectedYear} - Top 20 by Revenue</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative overflow-x-auto max-h-[520px] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5 text-left font-medium w-8">#</th>
                      <th className="px-3 py-2.5 text-left font-medium">Customer</th>
                      <th className="px-3 py-2.5 text-right font-medium">YTD Sales</th>
                      <th className="px-3 py-2.5 text-right font-medium">% Total</th>
                      <th className="px-3 py-2.5 text-left font-medium">Team</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {topCustomers.map((customer, idx) => (
                      <tr key={idx} className="hover:bg-muted/50 transition-colors">
                        <td className="px-3 py-2.5 text-muted-foreground">{idx + 1}</td>
                        <td className="px-3 py-2.5 font-medium text-xs leading-tight max-w-[200px] truncate" title={customer.name}>{customer.name}</td>
                        <td className="px-3 py-2.5 text-right font-semibold">{formatValue(customer.amount)}</td>
                        <td className="px-3 py-2.5 text-right">
                          <span className="text-muted-foreground">{customer.pct}%</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {customer.teams.map((t, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] px-1.5 py-0">
                                {t.team} {customer.teams.length > 1 && `${t.pct}%`}
                              </Badge>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Top Salespersons + Insights */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-500" />
                  Top Salespersons
                </CardTitle>
                <Select value={spTeam} onValueChange={setSpTeam}>
                  <SelectTrigger size="sm" className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Teams</SelectItem>
                    {spTeams.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Year {selectedYear} • {spTeam === "ALL" ? "All Teams" : spTeam}
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topSalespersonsCSV.length === 0 && (
                  <p className="text-sm text-muted-foreground">No salesperson data available</p>
                )}
                {topSalespersonsCSV.map((sp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-5">{idx + 1}</span>
                      <div>
                        <p className="text-sm font-medium">{sp.name}</p>
                        <p className="text-xs text-muted-foreground">{sp.bu} • {sp.count.toLocaleString()} invoices</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatBaht(sp.amount)}</p>
                      <p className="text-xs text-muted-foreground">{sp.pct}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Financial Health Section - lazy loaded */}
        <Suspense fallback={
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-6 w-24 mb-2" /><Skeleton className="h-8 w-32" /></CardContent></Card>
            ))}
          </div>
        }>
          <FinancialHealthSection selectedYear={selectedYear} />
        </Suspense>
        </>}
      </div>
    </DashboardLayout>
  )
}
