"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts"
import type { InventoryItem } from "@/lib/inventory-parser"
import { formatValue } from "@/lib/utils"

type Lang = "en" | "th"

export const DAY_BUCKETS = [
  { key: "d1_90",    label: "1-90 Days",     labelTH: "1-90 วัน",     short: "1-90d",    color: "#22c55e", status: "Good",    statusTH: "ดี",       min: 0,   max: 91 },
  { key: "d91_180",  label: "91-180 Days",   labelTH: "91-180 วัน",   short: "91-180d",  color: "#3b82f6", status: "Normal",  statusTH: "ปกติ",     min: 91,  max: 181 },
  { key: "d181_270", label: "181-270 Days",  labelTH: "181-270 วัน",  short: "181-270d", color: "#f59e0b", status: "Monitor", statusTH: "เฝ้าระวัง", min: 181, max: 271 },
  { key: "d271_365", label: "271-365 Days",  labelTH: "271-365 วัน",  short: "271-365d", color: "#f97316", status: "Aging",   statusTH: "อายุมาก",  min: 271, max: 366 },
  { key: "dOver365", label: "Over 365 Days", labelTH: "เกิน 365 วัน", short: ">365d",    color: "#ef4444", status: "At Risk", statusTH: "เสี่ยง",    min: 366, max: Infinity },
] as const

export function bucketIndex(days: number): number {
  for (let i = 0; i < DAY_BUCKETS.length; i++) {
    if (days >= DAY_BUCKETS[i].min && days < DAY_BUCKETS[i].max) return i
  }
  return DAY_BUCKETS.length - 1
}

function fmtCell(v: number): string {
  if (!v || v === 0) return "-"
  return Math.round(v).toLocaleString("en-US")
}

interface Props {
  items: InventoryItem[]
  selectedBU: string
  language: Lang
}

export function OverviewYearBuckets({ items, selectedBU, language }: Props) {
  const N = DAY_BUCKETS.length

  const buPivot = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const it of items) {
      const bu = it.bu || "Others"
      if (!map.has(bu)) map.set(bu, new Array(N).fill(0))
      map.get(bu)![bucketIndex(it.daysInStock)] += it.valTotal
    }
    const rows = [...map.entries()].map(([bu, vals]) => ({
      bu,
      vals,
      total: vals.reduce((a, b) => a + b, 0),
    }))
    rows.sort((a, b) => b.total - a.total)
    const totals = new Array(N).fill(0)
    let grand = 0
    for (const r of rows) {
      r.vals.forEach((v, i) => (totals[i] += v))
      grand += r.total
    }
    return { rows, totals, grand }
  }, [items, N])

  const donut = useMemo(() => {
    const vals = new Array(N).fill(0)
    let total = 0
    for (const it of items) {
      vals[bucketIndex(it.daysInStock)] += it.valTotal
      total += it.valTotal
    }
    return DAY_BUCKETS.map((b, i) => ({
      label: language === "th" ? b.labelTH : b.label,
      status: language === "th" ? b.statusTH : b.status,
      color: b.color,
      value: vals[i],
      pct: total > 0 ? +((vals[i] / total) * 100).toFixed(1) : 0,
    }))
  }, [items, language, N])

  const vendorRows = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const it of items) {
      const name = it.vendorName || it.vendorNo || "Unknown"
      if (!map.has(name)) map.set(name, new Array(N).fill(0))
      map.get(name)![bucketIndex(it.daysInStock)] += it.valTotal
    }
    const rows = [...map.entries()].map(([name, vals]) => ({
      name,
      vals,
      total: vals.reduce((a, b) => a + b, 0),
    }))
    rows.sort((a, b) => b.total - a.total)
    const totals = new Array(N).fill(0)
    let grand = 0
    for (const r of rows) {
      r.vals.forEach((v, i) => (totals[i] += v))
      grand += r.total
    }
    return { rows, totals, grand }
  }, [items, N])

  const buLabel = selectedBU !== "all" ? selectedBU : (language === "th" ? "ทุก BU" : "All BUs")

  const columnHeader = (i: number) =>
    language === "th" ? DAY_BUCKETS[i].labelTH : DAY_BUCKETS[i].label

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>
              {language === "th" ? "อายุสินค้าคงคลังตาม Business Unit" : "Inventory Aging by Business Unit"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Business Unit</TableHead>
                  {DAY_BUCKETS.map((_, i) => (
                    <TableHead key={i} className="text-right">{columnHeader(i)}</TableHead>
                  ))}
                  <TableHead className="text-right font-semibold">{language === "th" ? "รวม" : "Total"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {buPivot.rows.map((r) => (
                  <TableRow key={r.bu}>
                    <TableCell className="font-medium">{r.bu}</TableCell>
                    {r.vals.map((v, i) => (
                      <TableCell key={i} className="text-right tabular-nums">{fmtCell(v)}</TableCell>
                    ))}
                    <TableCell className="text-right font-semibold tabular-nums">{fmtCell(r.total)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2 bg-muted/30">
                  <TableCell className="font-bold">{language === "th" ? "รวมทั้งหมด" : "Total"}</TableCell>
                  {buPivot.totals.map((v, i) => (
                    <TableCell key={i} className="text-right font-bold tabular-nums">{fmtCell(v)}</TableCell>
                  ))}
                  <TableCell className="text-right font-bold tabular-nums">{fmtCell(buPivot.grand)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{language === "th" ? "สัดส่วนตามอายุ" : "Aging Proportion"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={donut}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                  label={({ pct }) => `${pct}%`}
                >
                  {donut.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatValue(Math.round(value / 1000))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-4">
              {donut.map((d, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                    <span>{d.label}</span>
                    <Badge variant="outline" className="text-xs">{d.status}</Badge>
                  </div>
                  <span className="font-semibold tabular-nums">{d.pct}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {buLabel} {language === "th" ? "อายุสินค้าคงคลัง" : "Inventory Aging"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>{language === "th" ? "ชื่อผู้ผลิต" : "Vendor Name (Short)"}</TableHead>
                {DAY_BUCKETS.map((_, i) => (
                  <TableHead key={i} className="text-right">{columnHeader(i)}</TableHead>
                ))}
                <TableHead className="text-right font-semibold">{language === "th" ? "รวม" : "Total"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorRows.rows.map((r) => (
                <TableRow key={r.name}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  {r.vals.map((v, i) => (
                    <TableCell key={i} className="text-right tabular-nums">{fmtCell(v)}</TableCell>
                  ))}
                  <TableCell className="text-right font-semibold tabular-nums">{fmtCell(r.total)}</TableCell>
                </TableRow>
              ))}
              <TableRow className="border-t-2 bg-muted/30">
                <TableCell className="font-bold">{language === "th" ? "รวมทั้งหมด" : "Grand Total"}</TableCell>
                {vendorRows.totals.map((v, i) => (
                  <TableCell key={i} className="text-right font-bold tabular-nums">{fmtCell(v)}</TableCell>
                ))}
                <TableCell className="text-right font-bold tabular-nums">{fmtCell(vendorRows.grand)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
