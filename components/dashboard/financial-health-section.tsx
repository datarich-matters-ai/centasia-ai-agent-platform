"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Shield, Activity, Wallet, BarChart3 } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import {
  loadFinancialCSV,
  getFinancialYears,
  getBalanceSheetForYear,
  getPLForYear,
} from "@/lib/financial-parser"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts"

function formatBaht(val: number): string {
  if (val === 0) return "—"
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}K`
  return val.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

interface FinancialHealthProps {
  selectedYear: number
}

export function FinancialHealthSection({ selectedYear }: FinancialHealthProps) {
  const { language } = useLanguage()
  const [loaded, setLoaded] = useState(false)
  const [healthData, setHealthData] = useState<any>(null)

  useEffect(() => {
    loadFinancialCSV().then(records => {
      const years = getFinancialYears(records)
      const currentYear = years.includes(selectedYear) ? selectedYear : years[years.length - 1]
      const prevYear = years.includes(currentYear - 1) ? currentYear - 1 : null

      const bs = getBalanceSheetForYear(records, currentYear)
      const pl = getPLForYear(records, currentYear)
      const bsPrev = prevYear ? getBalanceSheetForYear(records, prevYear) : null
      const plPrev = prevYear ? getPLForYear(records, prevYear) : null

      const workingCapital = bs.currentAssets.subtotal.amount - bs.currentLiabilities.subtotal.amount
      const currentRatio = bs.currentLiabilities.subtotal.amount > 0
        ? bs.currentAssets.subtotal.amount / bs.currentLiabilities.subtotal.amount : 0
      const deRatio = bs.totalEquity > 0 ? bs.totalLiabilities / bs.totalEquity : 0
      const roa = bs.totalAssets > 0 ? (pl.netProfit / bs.totalAssets) * 100 : 0
      const roe = bs.totalEquity > 0 ? (pl.netProfit / bs.totalEquity) * 100 : 0
      const assetTurnover = bs.totalAssets > 0 ? pl.totalRevenue / bs.totalAssets : 0

      const prevWC = bsPrev ? bsPrev.currentAssets.subtotal.amount - bsPrev.currentLiabilities.subtotal.amount : null
      const prevROA = bsPrev && plPrev && bsPrev.totalAssets > 0 ? (plPrev.netProfit / bsPrev.totalAssets) * 100 : null
      const prevROE = bsPrev && plPrev && bsPrev.totalEquity > 0 ? (plPrev.netProfit / bsPrev.totalEquity) * 100 : null

      // Multi-year ratio trend
      const ratioTrend = years.slice(-6).map(y => {
        const bsY = getBalanceSheetForYear(records, y)
        const plY = getPLForYear(records, y)
        return {
          year: y.toString(),
          currentRatio: bsY.currentLiabilities.subtotal.amount > 0
            ? +(bsY.currentAssets.subtotal.amount / bsY.currentLiabilities.subtotal.amount).toFixed(2) : 0,
          deRatio: bsY.totalEquity > 0 ? +(bsY.totalLiabilities / bsY.totalEquity).toFixed(2) : 0,
          roe: bsY.totalEquity > 0 ? +((plY.netProfit / bsY.totalEquity) * 100).toFixed(1) : 0,
          roa: bsY.totalAssets > 0 ? +((plY.netProfit / bsY.totalAssets) * 100).toFixed(1) : 0,
          netMargin: +plY.netMargin.toFixed(1),
        }
      })

      // Health score for radar
      const radarData = [
        { metric: language === "th" ? "สภาพคล่อง" : "Liquidity", value: Math.min(currentRatio * 50, 100), fullMark: 100 },
        { metric: language === "th" ? "ความสามารถทำกำไร" : "Profitability", value: Math.min(Math.max(pl.netMargin + 20, 0) * 2, 100), fullMark: 100 },
        { metric: language === "th" ? "ประสิทธิภาพ" : "Efficiency", value: Math.min(assetTurnover * 30, 100), fullMark: 100 },
        { metric: language === "th" ? "เสถียรภาพ" : "Stability", value: Math.min(Math.max(100 - deRatio * 30, 0), 100), fullMark: 100 },
        { metric: language === "th" ? "การเติบโต" : "Growth", value: plPrev && plPrev.totalRevenue > 0 ? Math.min(Math.max(((pl.totalRevenue - plPrev.totalRevenue) / plPrev.totalRevenue) * 100 + 50, 0), 100) : 50, fullMark: 100 },
      ]

      setHealthData({
        year: currentYear,
        workingCapital, currentRatio, deRatio, roa, roe, assetTurnover,
        prevWC, prevROA, prevROE,
        ratioTrend, radarData,
        netMargin: pl.netMargin,
        grossMargin: pl.grossMargin,
      })
      setLoaded(true)
    })
  }, [selectedYear, language])

  if (!loaded || !healthData) return null

  const getHealthColor = (metric: string, value: number) => {
    if (metric === "currentRatio") return value >= 1.5 ? "text-green-600" : value >= 1 ? "text-yellow-600" : "text-red-600"
    if (metric === "deRatio") return value <= 1 ? "text-green-600" : value <= 2 ? "text-yellow-600" : "text-red-600"
    if (metric === "roe" || metric === "roa") return value >= 10 ? "text-green-600" : value >= 5 ? "text-yellow-600" : "text-red-600"
    return ""
  }

  const getHealthBadge = (metric: string, value: number) => {
    if (metric === "currentRatio") return value >= 1.5 ? "Healthy" : value >= 1 ? "Caution" : "Risk"
    if (metric === "deRatio") return value <= 1 ? "Low Risk" : value <= 2 ? "Moderate" : "High Risk"
    return ""
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">
          {language === "th" ? `สุขภาพทางการเงิน ${healthData.year}` : `Financial Health ${healthData.year}`}
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Working Capital */}
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" />
              {language === "th" ? "เงินทุนหมุนเวียน" : "Working Capital"}
            </CardDescription>
            <CardTitle className="text-xl tabular-nums">{formatBaht(healthData.workingCapital)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-semibold ${getHealthColor("currentRatio", healthData.currentRatio)}`}>
                CR: {healthData.currentRatio.toFixed(2)}x
              </span>
              <Badge variant={healthData.currentRatio >= 1.5 ? "default" : "destructive"} className="text-[10px]">
                {getHealthBadge("currentRatio", healthData.currentRatio)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* ROE */}
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" />
              {language === "th" ? "ผลตอบแทนผู้ถือหุ้น" : "Return on Equity (ROE)"}
            </CardDescription>
            <CardTitle className={`text-xl tabular-nums ${getHealthColor("roe", healthData.roe)}`}>
              {healthData.roe.toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              ROA: <span className={`font-semibold ${getHealthColor("roa", healthData.roa)}`}>{healthData.roa.toFixed(1)}%</span>
              {" • "}
              {language === "th" ? "หมุนเวียนสินทรัพย์" : "Asset Turnover"}: <span className="font-semibold text-foreground">{healthData.assetTurnover.toFixed(2)}x</span>
            </div>
          </CardContent>
        </Card>

        {/* D/E Ratio */}
        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              {language === "th" ? "อัตราหนี้สินต่อทุน" : "Debt-to-Equity Ratio"}
            </CardDescription>
            <CardTitle className={`text-xl tabular-nums ${getHealthColor("deRatio", healthData.deRatio)}`}>
              {healthData.deRatio.toFixed(2)}x
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-xs">
              <Badge variant={healthData.deRatio <= 1 ? "default" : "destructive"} className="text-[10px]">
                {getHealthBadge("deRatio", healthData.deRatio)}
              </Badge>
              <span className="text-muted-foreground">
                {language === "th" ? `GP ${healthData.grossMargin.toFixed(1)}% • NP ${healthData.netMargin.toFixed(1)}%` : `GP ${healthData.grossMargin.toFixed(1)}% • NP ${healthData.netMargin.toFixed(1)}%`}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Ratio Trends */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {language === "th" ? "แนวโน้มอัตราส่วนทางการเงิน" : "Financial Ratio Trends"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={healthData.ratioTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="roe" stroke="#22c55e" strokeWidth={2} name="ROE %" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="roa" stroke="#3b82f6" strokeWidth={2} name="ROA %" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="netMargin" stroke="#8b5cf6" strokeWidth={2} name="Net Margin %" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Health Radar */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {language === "th" ? "ดัชนีสุขภาพธุรกิจ" : "Business Health Index"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={healthData.radarData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="Score" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
