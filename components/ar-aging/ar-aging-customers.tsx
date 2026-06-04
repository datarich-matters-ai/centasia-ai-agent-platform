"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { type ARAgingRecord } from "@/lib/ar-aging-parser"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"

interface ARAgingCustomersProps {
  records: ARAgingRecord[]
}

const BU_ORDER = ["PPA", "CPC", "IIE", "IIS", "LCA", "Other"]
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function getMonth(dateStr: string): number {
  if (!dateStr) return 0
  const m = dateStr.match(/^\d{4}-(\d{2})/)
  return m ? parseInt(m[1]) : 0
}
function getYear(dateStr: string): number {
  if (!dateStr) return 0
  const m = dateStr.match(/^(\d{4})/)
  return m ? parseInt(m[1]) : 0
}

const fmt = (v: number) =>
  v === 0 ? "-" : v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function ARAgingCustomers({ records }: ARAgingCustomersProps) {
  const { language } = useLanguage()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedMonth, setSelectedMonth] = useState<string>("all")
  const [selectedBU, setSelectedBU] = useState<string>("all")

  // Available months from records
  const availableMonths = useMemo(() => {
    const set = new Set<number>()
    for (const r of records) {
      const m = getMonth(r.date)
      if (m >= 1 && m <= 12) set.add(m)
    }
    return [...set].sort((a, b) => a - b)
  }, [records])

  // Available BUs from records
  const availableBUs = useMemo(() => {
    const set = new Set<string>()
    for (const r of records) {
      set.add(BU_ORDER.includes(r.bu) ? r.bu : "Other")
    }
    return BU_ORDER.filter(b => set.has(b))
  }, [records])

  // Filter by month
  const monthFiltered = useMemo(() => {
    if (selectedMonth === "all") return records
    const m = parseInt(selectedMonth)
    return records.filter(r => getMonth(r.date) === m)
  }, [records, selectedMonth])

  // Filter by search + BU
  const filtered = useMemo(() => {
    let res = monthFiltered
    if (selectedBU !== "all") {
      res = res.filter(r => (BU_ORDER.includes(r.bu) ? r.bu : "Other") === selectedBU)
    }
    if (searchTerm) {
      const s = searchTerm.toLowerCase()
      res = res.filter(r =>
        r.customerName.toLowerCase().includes(s) ||
        r.customerNo.toLowerCase().includes(s)
      )
    }
    return res
  }, [monthFiltered, searchTerm, selectedBU])

  // Build per-BU customer aggregates
  const buGroups = useMemo(() => {
    const groups = new Map<string, Map<string, {
      customerName: string
      d0_30: number; d31_60: number; d61_90: number; d91_120: number; dOver120: number; total: number
    }>>()
    for (const bu of BU_ORDER) groups.set(bu, new Map())
    for (const r of filtered) {
      const buKey = BU_ORDER.includes(r.bu) ? r.bu : "Other"
      const buMap = groups.get(buKey)!
      const key = r.customerNo || r.customerName
      if (!buMap.has(key)) buMap.set(key, {
        customerName: r.customerName,
        d0_30: 0, d31_60: 0, d61_90: 0, d91_120: 0, dOver120: 0, total: 0,
      })
      const e = buMap.get(key)!
      e.d0_30 += r.days0_30
      e.d31_60 += r.days31_60
      e.d61_90 += r.days61_90
      e.d91_120 += r.days91_120
      e.dOver120 += r.daysOver120
      e.total += r.total
    }
    return BU_ORDER.map(bu => {
      const rows = Array.from(groups.get(bu)!.values()).sort((a, b) => b.total - a.total)
      const totals = rows.reduce((acc, r) => ({
        d0_30: acc.d0_30 + r.d0_30,
        d31_60: acc.d31_60 + r.d31_60,
        d61_90: acc.d61_90 + r.d61_90,
        d91_120: acc.d91_120 + r.d91_120,
        dOver120: acc.dOver120 + r.dOver120,
        total: acc.total + r.total,
      }), { d0_30: 0, d31_60: 0, d61_90: 0, d91_120: 0, dOver120: 0, total: 0 })
      return { bu: bu === "Other" ? "Others" : bu, rows, totals }
    }).filter(g => g.rows.length > 0)
  }, [filtered])

  // Header title context
  const titleSuffix = useMemo(() => {
    const years = new Set(monthFiltered.map(r => getYear(r.date)).filter(y => y >= 2010 && y <= 2030))
    const year = years.size === 1 ? [...years][0] : (years.size > 0 ? Math.max(...years) : "")
    if (selectedMonth !== "all") {
      const m = parseInt(selectedMonth)
      return `${MONTH_NAMES[m - 1]} ${year}`
    }
    return year ? String(year) : (language === "th" ? "ทุกช่วงเวลา" : "All Periods")
  }, [monthFiltered, selectedMonth, language])

  if (records.length === 0) {
    return <div className="text-center py-12 text-muted-foreground">No data found for selected period</div>
  }

  const totalAR = filtered.reduce((s, r) => s + r.total, 0)
  const totalCustomers = new Set(filtered.map(r => r.customerNo)).size

  return (
    <div className="space-y-6">
      {/* Filters / Summary */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={language === "th" ? "ค้นหาลูกค้า..." : "Search customer..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedBU} onValueChange={setSelectedBU}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="BU" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === "th" ? "ทุก BU" : "All BUs"}</SelectItem>
            {availableBUs.map(b => (
              <SelectItem key={b} value={b}>{b === "Other" ? "Others" : b}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === "th" ? "ทุกเดือน" : "All Months"}</SelectItem>
            {availableMonths.map(m => (
              <SelectItem key={m} value={String(m)}>{MONTH_NAMES[m - 1]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto text-sm text-muted-foreground">
          {totalCustomers} {language === "th" ? "ลูกค้า" : "customers"} ·{" "}
          <span className="font-semibold text-foreground tabular-nums">{fmt(totalAR)}</span>
        </div>
      </div>

      {buGroups.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          {language === "th" ? "ไม่พบข้อมูลในช่วงที่เลือก" : "No data found for selected period"}
        </div>
      )}

      {/* Per-BU tables */}
      {buGroups.map(g => (
        <Card key={g.bu}>
          <CardHeader>
            <CardTitle className="text-lg">
              AR Balance end of {titleSuffix} : {g.bu}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/30">
                    <TableHead className="font-semibold">Row Labels</TableHead>
                    <TableHead className="text-right font-semibold">30 DAYS</TableHead>
                    <TableHead className="text-right font-semibold">31-60 DAYS</TableHead>
                    <TableHead className="text-right font-semibold">61-90 DAYS</TableHead>
                    <TableHead className="text-right font-semibold">91-120 DAYS</TableHead>
                    <TableHead className="text-right font-semibold">Over 120 DAYS</TableHead>
                    <TableHead className="text-right font-semibold">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {g.rows.map((r, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="max-w-[360px] truncate" title={r.customerName}>
                        {r.customerName}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(r.d0_30)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(r.d31_60)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(r.d61_90)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(r.d91_120)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(r.dOver120)}</TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">{fmt(r.total)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/30 font-bold">
                    <TableCell>Grand Total</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.d0_30)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.d31_60)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.d61_90)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.d91_120)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.dOver120)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(g.totals.total)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
