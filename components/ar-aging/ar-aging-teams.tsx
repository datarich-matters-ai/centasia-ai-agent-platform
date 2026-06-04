"use client"

import { useMemo } from "react"
import { formatBaht } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Download, TrendingUp, TrendingDown, User } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { type ARAgingRecord } from "@/lib/ar-aging-parser"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Cell, Legend,
} from "recharts"

interface TeamStats {
  bu: string
  totalAR: number
  current: number
  overdue: number
  customerCount: number
  invoiceCount: number
  overduePct: number
}

const BU_COLORS: Record<string, string> = {
  PPA: "#3b82f6", IIE: "#22c55e", IIS: "#f59e0b", CPC: "#8b5cf6", LCA: "#ec4899", Other: "#6b7280",
}

interface ARAgingTeamsProps {
  records: ARAgingRecord[]
}

export function ARAgingTeams({ records }: ARAgingTeamsProps) {
  const { language } = useLanguage()

  const teams = useMemo(() => {
    const buMap = new Map<string, { totalAR: number; current: number; overdue: number; customers: Set<string>; invoices: Set<string> }>()
    for (const r of records) {
      const bu = r.bu
      if (!buMap.has(bu)) buMap.set(bu, { totalAR: 0, current: 0, overdue: 0, customers: new Set(), invoices: new Set() })
      const e = buMap.get(bu)!
      e.totalAR += r.total
      if (r.daysOverdue > 0) e.overdue += r.total
      else e.current += r.total
      e.customers.add(r.customerNo)
      e.invoices.add(r.documentNo)
    }
    return Array.from(buMap.entries()).map(([bu, d]) => ({
      bu,
      totalAR: d.totalAR,
      current: d.current,
      overdue: d.overdue,
      customerCount: d.customers.size,
      invoiceCount: d.invoices.size,
      overduePct: d.totalAR > 0 ? (d.overdue / d.totalAR * 100) : 0,
    })).sort((a, b) => b.totalAR - a.totalAR)
  }, [records])

  // A/R Aging Distribution pivot by BU
  const BU_ORDER = ["PPA", "CPC", "IIE", "IIS", "LCA", "Other"]
  const distribution = useMemo(() => {
    const map = new Map<string, { d0_30: number; d31_60: number; d61_90: number; d91_120: number; dOver120: number; total: number }>()
    for (const bu of BU_ORDER) map.set(bu, { d0_30: 0, d31_60: 0, d61_90: 0, d91_120: 0, dOver120: 0, total: 0 })
    for (const r of records) {
      const key = BU_ORDER.includes(r.bu) ? r.bu : "Other"
      const e = map.get(key)!
      e.d0_30 += r.days0_30
      e.d31_60 += r.days31_60
      e.d61_90 += r.days61_90
      e.d91_120 += r.days91_120
      e.dOver120 += r.daysOver120
      e.total += r.total
    }
    const rows = BU_ORDER.map(bu => ({ bu: bu === "Other" ? "Others" : bu, ...map.get(bu)! }))
    const totals = rows.reduce((acc, r) => ({
      d0_30: acc.d0_30 + r.d0_30, d31_60: acc.d31_60 + r.d31_60, d61_90: acc.d61_90 + r.d61_90,
      d91_120: acc.d91_120 + r.d91_120, dOver120: acc.dOver120 + r.dOver120, total: acc.total + r.total,
    }), { d0_30: 0, d31_60: 0, d61_90: 0, d91_120: 0, dOver120: 0, total: 0 })
    return { rows, totals }
  }, [records])

  if (teams.length === 0) {
    return <div className="text-center py-12 text-muted-foreground">No data found for selected period</div>
  }

  const totalAR = teams.reduce((s, t) => s + t.totalAR, 0)
  const totalOverdue = teams.reduce((s, t) => s + t.overdue, 0)
  const totalCustomers = teams.reduce((s, t) => s + t.customerCount, 0)

  const chartData = teams.map(t => ({
    bu: t.bu,
    current: t.current,
    overdue: t.overdue,
  }))

  const fmtCell = (v: number) => v === 0 ? "-" : v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{language === "th" ? "จำนวนทีมงาน" : "Business Units"}</p>
            <h3 className="text-3xl font-bold mt-2">{teams.length}</h3>
            <p className="text-xs text-muted-foreground mt-2">{language === "th" ? "หน่วยธุรกิจ" : "teams"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{language === "th" ? "ลูกหนี้รวมทุกทีม" : "Total A/R All Teams"}</p>
            <h3 className="text-3xl font-bold mt-2">{formatBaht(totalAR)}</h3>
            <p className="text-xs text-red-500 mt-2">{language === "th" ? "เกินกำหนด:" : "Overdue:"} {formatBaht(totalOverdue)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{language === "th" ? "ลูกค้ารวม" : "Total Customers"}</p>
            <h3 className="text-3xl font-bold mt-2">{totalCustomers}</h3>
            <p className="text-xs text-muted-foreground mt-2">{language === "th" ? "ราย" : "customers"}</p>
          </CardContent>
        </Card>
      </div>

      {/* A/R Aging Distribution Pivot by BU */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "การกระจายตัวลูกหนี้ตามอายุ (แยกตาม BU)" : "A/R Aging Distribution"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Business Unit</TableHead>
                  <TableHead className="text-right">0-30 Days</TableHead>
                  <TableHead className="text-right">31-60 Days</TableHead>
                  <TableHead className="text-right">61-90 Days</TableHead>
                  <TableHead className="text-right">91-120 Days</TableHead>
                  <TableHead className="text-right">Over 120 Days</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {distribution.rows.map((r) => (
                  <TableRow key={r.bu}>
                    <TableCell className="font-semibold">{r.bu}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtCell(r.d0_30)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtCell(r.d31_60)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtCell(r.d61_90)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtCell(r.d91_120)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtCell(r.dOver120)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{fmtCell(r.total)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/30 font-bold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.d0_30)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.d31_60)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.d61_90)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.d91_120)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.dOver120)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtCell(distribution.totals.total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "ลูกหนี้แยกตาม BU (ปกติ vs เกินกำหนด)" : "A/R by BU (Current vs Overdue)"}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="bu" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => formatBaht(v)} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
                formatter={(value: number) => formatBaht(value)}
              />
              <Legend />
              <Bar dataKey="current" name={language === "th" ? "ยังไม่ครบกำหนด" : "Not Due"} stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="overdue" name={language === "th" ? "เกินกำหนด" : "Overdue"} stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Team Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "ผลการดำเนินงานของแต่ละทีม" : "Team Performance"}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>BU</TableHead>
                <TableHead className="text-right">{language === "th" ? "ลูกหนี้รวม" : "Total A/R"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "ยังไม่ครบกำหนด" : "Not Due"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "เกินกำหนด" : "Overdue"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "% เกินกำหนด" : "% Overdue"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "จำนวนลูกค้า" : "Customers"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "ใบแจ้งหนี้" : "Invoices"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teams.map((team, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-semibold">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: BU_COLORS[team.bu] || "#6b7280" }} />
                      {team.bu}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatBaht(team.totalAR)}</TableCell>
                  <TableCell className="text-right text-green-600">{formatBaht(team.current)}</TableCell>
                  <TableCell className="text-right text-red-600">{formatBaht(team.overdue)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {team.overduePct < 30 ? (
                        <TrendingDown className="h-4 w-4 text-green-500" />
                      ) : (
                        <TrendingUp className="h-4 w-4 text-red-500" />
                      )}
                      <span className={`font-semibold ${team.overduePct < 30 ? "text-green-600" : team.overduePct < 50 ? "text-amber-600" : "text-red-600"}`}>
                        {team.overduePct.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{team.customerCount}</TableCell>
                  <TableCell className="text-right">{team.invoiceCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Best vs Worst */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{language === "th" ? "ทีมที่มีประสิทธิภาพสูงสุด" : "Best Performing Teams"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {teams
              .sort((a, b) => a.overduePct - b.overduePct)
              .slice(0, 3)
              .map((team, idx) => (
                <div key={idx} className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-sm">{team.bu}</p>
                      <p className="text-xs text-muted-foreground">{team.customerCount} {language === "th" ? "ลูกค้า" : "customers"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">{team.overduePct.toFixed(1)}%</p>
                      <p className="text-xs text-muted-foreground">{language === "th" ? "ค้างชำระ" : "overdue"}</p>
                    </div>
                  </div>
                  <Progress value={100 - team.overduePct} className="h-2" />
                </div>
              ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{language === "th" ? "ทีมที่ต้องปรับปรุง" : "Teams Needing Improvement"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {teams
              .sort((a, b) => b.overduePct - a.overduePct)
              .slice(0, 3)
              .map((team, idx) => (
                <div key={idx} className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-sm">{team.bu}</p>
                      <p className="text-xs text-muted-foreground">{team.customerCount} {language === "th" ? "ลูกค้า" : "customers"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-red-600">{team.overduePct.toFixed(1)}%</p>
                      <p className="text-xs text-muted-foreground">{language === "th" ? "ค้างชำระ" : "overdue"}</p>
                    </div>
                  </div>
                  <Progress value={team.overduePct} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {language === "th" ? "ลูกหนี้เกินกำหนด:" : "Overdue:"} {formatBaht(team.overdue)}
                  </p>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
