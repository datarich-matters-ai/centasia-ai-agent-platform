"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ARAgingOverview } from "@/components/ar-aging/ar-aging-overview"
import { ARAgingTeams } from "@/components/ar-aging/ar-aging-teams"
import { ARAgingCustomers } from "@/components/ar-aging/ar-aging-customers"
import { Download, Calendar } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { loadARAgingCSV, type ARAgingRecord } from "@/lib/ar-aging-parser"
import { Skeleton } from "@/components/ui/skeleton"
import { exportARAgingData } from "@/lib/excel-export"

function extractYear(dateStr: string): number {
  if (!dateStr) return 0
  const match = dateStr.match(/^(\d{4})/)
  return match ? parseInt(match[1]) : 0
}

export function ARAgingModule() {
  const { language } = useLanguage()
  const [allRecords, setAllRecords] = useState<ARAgingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<string>("all")

  useEffect(() => {
    loadARAgingCSV().then(data => {
      setAllRecords(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const availableYears = useMemo(() => {
    const years = new Set<number>()
    for (const r of allRecords) {
      const y = extractYear(r.date)
      if (y >= 2010 && y <= 2030) years.add(y)
    }
    return [...years].sort((a, b) => b - a)
  }, [allRecords])

  const reportDate = useMemo(() => {
    let maxDate = ""
    for (const r of allRecords) {
      if (r.reportDate && r.reportDate > maxDate) maxDate = r.reportDate
    }
    if (!maxDate) return ""
    const d = new Date(maxDate)
    if (isNaN(d.getTime())) return maxDate
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, " ")
  }, [allRecords])

  const filteredRecords = useMemo(() => {
    if (selectedYear === "all") return allRecords
    const year = parseInt(selectedYear)
    return allRecords.filter(r => extractYear(r.date) === year)
  }, [allRecords, selectedYear])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">A/R Aging</h1>
          <p className="text-muted-foreground mt-1">
            {language === "th"
              ? `ข้อมูล ณ วันที่ ${reportDate}${selectedYear !== "all" ? ` (ปี ${selectedYear})` : ""}`
              : `Data as of ${reportDate}${selectedYear !== "all" ? ` (${selectedYear})` : ""}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[140px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === "th" ? "ทุกปี" : "All Years"}</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => exportARAgingData({ records: filteredRecords, selectedYear })}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="overview">Executive Summary</TabsTrigger>
          <TabsTrigger value="teams">{language === "th" ? "ตาม BU" : "By BU"}</TabsTrigger>
          <TabsTrigger value="customers">{language === "th" ? "รายลูกค้า" : "By Customer"}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <ARAgingOverview records={filteredRecords} />
        </TabsContent>

        <TabsContent value="teams" className="space-y-4">
          <ARAgingTeams records={filteredRecords} />
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <ARAgingCustomers records={filteredRecords} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
