"use client"

import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { formatValue } from "@/lib/utils"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
} from "recharts"

interface CustomerData {
  name: string
  amount: number
  pct: number
}

interface CustomerConcentrationProps {
  customers: CustomerData[]
  totalRevenue: number
  selectedYear: number
}

export function CustomerConcentration({ customers, totalRevenue, selectedYear }: CustomerConcentrationProps) {
  const { language } = useLanguage()

  const paretoData = useMemo(() => {
    const sorted = [...customers].sort((a, b) => b.amount - a.amount)
    let cumPct = 0
    return sorted.map((c, idx) => {
      cumPct += c.pct
      return {
        rank: idx + 1,
        name: c.name.length > 20 ? c.name.substring(0, 20) + "..." : c.name,
        fullName: c.name,
        amount: c.amount,
        pct: c.pct,
        cumPct: +cumPct.toFixed(1),
      }
    })
  }, [customers])

  // Find concentration metrics
  const top5Pct = paretoData.slice(0, 5).reduce((s, c) => s + c.pct, 0)
  const top10Pct = paretoData.slice(0, 10).reduce((s, c) => s + c.pct, 0)
  const pct80 = paretoData.findIndex(c => c.cumPct >= 80) + 1
  const totalCustomers = paretoData.length

  const concentrationRisk = top5Pct >= 60 ? "high" : top5Pct >= 40 ? "medium" : "low"

  return (
    <div className="space-y-4">
      {/* Concentration KPIs */}
      <div className="grid gap-3 md:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">{language === "th" ? "Top 5 ลูกค้า" : "Top 5 Customers"}</p>
            <p className="text-xl font-bold">{top5Pct.toFixed(1)}%</p>
            <p className="text-[10px] text-muted-foreground">{language === "th" ? "ของรายได้ทั้งหมด" : "of total revenue"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">{language === "th" ? "Top 10 ลูกค้า" : "Top 10 Customers"}</p>
            <p className="text-xl font-bold">{top10Pct.toFixed(1)}%</p>
            <p className="text-[10px] text-muted-foreground">{language === "th" ? "ของรายได้ทั้งหมด" : "of total revenue"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">{language === "th" ? "Pareto (80%)" : "80% Revenue from"}</p>
            <p className="text-xl font-bold">{pct80} / {totalCustomers}</p>
            <p className="text-[10px] text-muted-foreground">{language === "th" ? "ลูกค้า" : "customers"}</p>
          </CardContent>
        </Card>
        <Card className={`border-l-4 ${concentrationRisk === "high" ? "border-l-red-500" : concentrationRisk === "medium" ? "border-l-yellow-500" : "border-l-green-500"}`}>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground">{language === "th" ? "ความเสี่ยงกระจุกตัว" : "Concentration Risk"}</p>
            <Badge variant={concentrationRisk === "high" ? "destructive" : concentrationRisk === "medium" ? "outline" : "default"} className="mt-1">
              {concentrationRisk === "high"
                ? (language === "th" ? "⚠️ สูง" : "⚠️ High")
                : concentrationRisk === "medium"
                  ? (language === "th" ? "ปานกลาง" : "Medium")
                  : (language === "th" ? "✅ ต่ำ" : "✅ Low")}
            </Badge>
            <p className="text-[10px] text-muted-foreground mt-1">{language === "th" ? "ขึ้นกับ Top 5" : "Based on Top 5 share"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Pareto Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {language === "th" ? `Pareto Analysis - ปี ${selectedYear}` : `Pareto Analysis - ${selectedYear}`}
          </CardTitle>
          <CardDescription>
            {language === "th" ? "สัดส่วนรายได้สะสมตามลูกค้า (80/20 Rule)" : "Cumulative revenue concentration by customer (80/20 Rule)"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={paretoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="rank"
                tick={{ fontSize: 11 }}
                label={{ value: language === "th" ? "ลำดับลูกค้า" : "Customer Rank", position: "bottom", fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={v => `${v}%`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(v: number, name: string) => [`${v}%`, name === "cumPct" ? "Cumulative %" : "Individual %"]}
                labelFormatter={(rank) => {
                  const c = paretoData[rank - 1]
                  return c ? c.fullName : `Customer #${rank}`
                }}
              />
              <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="5 5" label={{ value: "80%", position: "right", fontSize: 11 }} />
              <Area
                type="monotone"
                dataKey="cumPct"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.15}
                strokeWidth={2}
                name={language === "th" ? "สัดส่วนสะสม" : "Cumulative %"}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top 10 Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {language === "th" ? `Top 10 ลูกค้า - ปี ${selectedYear}` : `Top 10 Customers - ${selectedYear}`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={paretoData.slice(0, 10)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" tickFormatter={v => formatValue(v)} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(v: number) => formatValue(v)}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ""}
              />
              <Bar dataKey="amount" name={language === "th" ? "ยอดขาย" : "Sales"} radius={[0, 4, 4, 0]}>
                {paretoData.slice(0, 10).map((_, idx) => (
                  <Cell key={idx} fill={idx < 3 ? "#3b82f6" : idx < 5 ? "#60a5fa" : "#93c5fd"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
