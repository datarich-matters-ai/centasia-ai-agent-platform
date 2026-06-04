"use client"

import { useState } from "react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type PeriodType = "year" | "quarter" | "month" | "custom"

export interface PeriodValue {
  type: PeriodType
  monthFrom: number // 1-12
  monthTo: number   // 1-12
  label: string
  dateFrom?: Date
  dateTo?: Date
}

const QUARTERS = [
  { value: "1", label: "Q1", labelTH: "ไตรมาส 1", from: 1, to: 3 },
  { value: "2", label: "Q2", labelTH: "ไตรมาส 2", from: 4, to: 6 },
  { value: "3", label: "Q3", labelTH: "ไตรมาส 3", from: 7, to: 9 },
  { value: "4", label: "Q4", labelTH: "ไตรมาส 4", from: 10, to: 12 },
]

const MONTHS = [
  { value: "1", en: "January", th: "มกราคม", short: "Jan" },
  { value: "2", en: "February", th: "กุมภาพันธ์", short: "Feb" },
  { value: "3", en: "March", th: "มีนาคม", short: "Mar" },
  { value: "4", en: "April", th: "เมษายน", short: "Apr" },
  { value: "5", en: "May", th: "พฤษภาคม", short: "May" },
  { value: "6", en: "June", th: "มิถุนายน", short: "Jun" },
  { value: "7", en: "July", th: "กรกฎาคม", short: "Jul" },
  { value: "8", en: "August", th: "สิงหาคม", short: "Aug" },
  { value: "9", en: "September", th: "กันยายน", short: "Sep" },
  { value: "10", en: "October", th: "ตุลาคม", short: "Oct" },
  { value: "11", en: "November", th: "พฤศจิกายน", short: "Nov" },
  { value: "12", en: "December", th: "ธันวาคม", short: "Dec" },
]

interface PeriodFilterProps {
  value: PeriodValue
  onChange: (value: PeriodValue) => void
  year: number
  language?: "en" | "th"
}

export function getDefaultPeriod(): PeriodValue {
  return { type: "year", monthFrom: 1, monthTo: 12, label: "Full Year" }
}

export function PeriodFilter({ value, onChange, year, language = "en" }: PeriodFilterProps) {
  const [dateFrom, setDateFrom] = useState<Date | undefined>(value.dateFrom)
  const [dateTo, setDateTo] = useState<Date | undefined>(value.dateTo)

  const handleTypeChange = (type: string) => {
    if (type === "year") {
      onChange({ type: "year", monthFrom: 1, monthTo: 12, label: language === "th" ? "ทั้งปี" : "Full Year" })
    } else if (type === "quarter") {
      onChange({ type: "quarter", monthFrom: 1, monthTo: 3, label: "Q1" })
    } else if (type === "month") {
      onChange({ type: "month", monthFrom: 1, monthTo: 1, label: language === "th" ? "มกราคม" : "January" })
    } else if (type === "custom") {
      const from = new Date(year, 0, 1)
      const to = new Date(year, 11, 31)
      setDateFrom(from)
      setDateTo(to)
      onChange({ type: "custom", monthFrom: 1, monthTo: 12, label: `${format(from, "d MMM")} - ${format(to, "d MMM")}`, dateFrom: from, dateTo: to })
    }
  }

  const handleQuarterChange = (q: string) => {
    const quarter = QUARTERS.find(qr => qr.value === q)!
    onChange({
      type: "quarter",
      monthFrom: quarter.from,
      monthTo: quarter.to,
      label: quarter.label,
    })
  }

  const handleMonthChange = (m: string) => {
    const month = MONTHS.find(mo => mo.value === m)!
    const idx = parseInt(m)
    onChange({
      type: "month",
      monthFrom: idx,
      monthTo: idx,
      label: language === "th" ? month.th : month.en,
    })
  }

  const handleDateRangeApply = () => {
    if (dateFrom && dateTo) {
      const mFrom = dateFrom.getMonth() + 1
      const mTo = dateTo.getMonth() + 1
      onChange({
        type: "custom",
        monthFrom: mFrom,
        monthTo: mTo,
        label: `${format(dateFrom, "d MMM")} - ${format(dateTo, "d MMM")}`,
        dateFrom,
        dateTo,
      })
    }
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground font-medium">
        {language === "th" ? "ช่วงเวลา:" : "Period:"}
      </span>

      {/* Period Type Buttons */}
      <div className="flex gap-0.5 rounded-lg border bg-muted/40 p-0.5">
        {(["year", "quarter", "month", "custom"] as const).map(type => (
          <Button
            key={type}
            variant={value.type === type ? "default" : "ghost"}
            size="sm"
            className={cn("h-7 text-xs px-2.5", value.type !== type && "bg-transparent")}
            onClick={() => handleTypeChange(type)}
          >
            {type === "year" && (language === "th" ? "ทั้งปี" : "Full Year")}
            {type === "quarter" && (language === "th" ? "ไตรมาส" : "Quarterly")}
            {type === "month" && (language === "th" ? "รายเดือน" : "Monthly")}
            {type === "custom" && (language === "th" ? "กำหนดเอง" : "Custom")}
          </Button>
        ))}
      </div>

      {/* Quarter Selector */}
      {value.type === "quarter" && (
        <div className="flex gap-0.5 rounded-lg border bg-muted/40 p-0.5">
          {QUARTERS.map(q => (
            <Button
              key={q.value}
              variant={value.monthFrom === q.from ? "default" : "ghost"}
              size="sm"
              className={cn("h-7 text-xs px-3", value.monthFrom !== q.from && "bg-transparent")}
              onClick={() => handleQuarterChange(q.value)}
            >
              {q.label}
            </Button>
          ))}
        </div>
      )}

      {/* Month Selector */}
      {value.type === "month" && (
        <Select value={value.monthFrom.toString()} onValueChange={handleMonthChange}>
          <SelectTrigger size="sm" className="w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map(m => (
              <SelectItem key={m.value} value={m.value}>
                {language === "th" ? m.th : m.en}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Custom Date Range */}
      {value.type === "custom" && (
        <div className="flex items-center gap-1.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-7 text-xs gap-1.5 bg-transparent", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateFrom ? format(dateFrom, "d MMM yyyy") : "Start"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateFrom}
                onSelect={(d) => { setDateFrom(d); if (d && dateTo) handleDateRangeApply() }}
                defaultMonth={new Date(year, 0)}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          <span className="text-xs text-muted-foreground">→</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-7 text-xs gap-1.5 bg-transparent", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateTo ? format(dateTo, "d MMM yyyy") : "End"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateTo}
                onSelect={(d) => { setDateTo(d); if (dateFrom && d) { 
                  const mFrom = dateFrom.getMonth() + 1
                  const mTo = d.getMonth() + 1
                  onChange({
                    type: "custom",
                    monthFrom: mFrom,
                    monthTo: mTo,
                    label: `${format(dateFrom, "d MMM")} - ${format(d, "d MMM")}`,
                    dateFrom,
                    dateTo: d,
                  })
                }}}
                defaultMonth={new Date(year, 11)}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  )
}
