import { useRef, useState } from "react"
import { format } from "date-fns"
import { CalendarIcon, Download, Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

type ExportType = {
  id: string
  label: string
  file: string
  dateColumn: string
  prefix: string
}

const EXPORT_TYPES: ExportType[] = [
  { id: "sales", label: "Sales Detail", file: "/data/Sales_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "Sales_Export" },
  { id: "ar_aging", label: "AR Aging", file: "/data/AR_Aging_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "AR_Aging_Export" },
  { id: "ar_payment", label: "AR Payment History", file: "/data/AR_PaymentHistory_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "AR_PaymentHistory_Export" },
  { id: "inventory", label: "Inventory Movement", file: "/data/Inventory_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "Inventory_Export" },
  { id: "purchase", label: "Purchase Detail", file: "/data/Purchase_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "Purchase_Export" },
  { id: "bspl", label: "Balance Sheet & P&L", file: "/data/BalanceSheet_PnL_Export_5yr.csv", dateColumn: "Posting_Date", prefix: "BalanceSheet_PnL_Export" },
  { id: "cni", label: "Credit Note Invoice (CNI)", file: "/data/CNI_Export_Raw.csv", dateColumn: "Posting_Date", prefix: "CNI_Export" },
  { id: "cn",  label: "Credit Note (CN)",          file: "/data/CN_Export_Raw.csv",  dateColumn: "Posting_Date", prefix: "CN_Export" },
]

// ---- Date parsing (fast path: handle YYYY-MM-DD and DD/MM/YYYY without new Date when possible) ----
// Returns a numeric key (YYYYMMDD as integer) for fast comparison. -1 = invalid.
function parseDateKey(s: string): number {
  if (!s) return -1
  // Fast path 1: YYYY-MM-DD...
  if (s.length >= 10 && s.charCodeAt(4) === 45 /* - */ && s.charCodeAt(7) === 45) {
    const y = +s.slice(0, 4)
    const m = +s.slice(5, 7)
    const d = +s.slice(8, 10)
    if (y && m && d) return y * 10000 + m * 100 + d
  }
  // Fast path 2: DD/MM/YYYY
  const slash1 = s.indexOf("/")
  if (slash1 > 0) {
    const slash2 = s.indexOf("/", slash1 + 1)
    if (slash2 > slash1) {
      const d = +s.slice(0, slash1)
      const m = +s.slice(slash1 + 1, slash2)
      const y = +s.slice(slash2 + 1, slash2 + 5)
      if (y && m && d) return y * 10000 + m * 100 + d
    }
  }
  // Fallback
  const t = s.trim()
  const dt = new Date(t)
  if (!isNaN(dt.getTime())) {
    return dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate()
  }
  return -1
}

function dateToKey(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}

// ---- Streaming CSV parse + filter in ONE pass.
// Yields filtered raw lines (preserving original formatting) — no per-row allocation of arrays.
// Returns the header line (raw) and an array of matching raw lines.
type StreamResult = {
  headerLine: string
  matchedLines: string[]
  totalRows: number
}

function streamParseAndFilter(
  text: string,
  dateColumn: string,
  startKey: number,
  endKey: number
): StreamResult {
  // Strip BOM
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const len = text.length

  // 1. Find end of header line (respecting quotes is unnecessary for header in practice;
  //    but be safe)
  let i = 0
  let inQ = false
  let headerEnd = -1
  for (; i < len; i++) {
    const c = text.charCodeAt(i)
    if (c === 34 /* " */) inQ = !inQ
    else if (!inQ && (c === 10 || c === 13)) { headerEnd = i; break }
  }
  if (headerEnd === -1) headerEnd = len
  const headerLine = text.slice(0, headerEnd)

  // 2. Parse header to find date column index
  const headers = splitCsvLine(headerLine)
  const dateIdx = headers.indexOf(dateColumn)
  if (dateIdx === -1) throw new Error(`Date column "${dateColumn}" not found`)

  // Skip line ending(s)
  if (text.charCodeAt(headerEnd) === 13 && text.charCodeAt(headerEnd + 1) === 10) i = headerEnd + 2
  else i = headerEnd + 1

  const matched: string[] = []
  let totalRows = 0

  // 3. Walk rows. For each row, extract the dateIdx-th field on the fly without
  //    building the full split array.
  let rowStart = i
  inQ = false
  let fieldIdx = 0
  let dateFieldStart = -1
  let dateFieldEnd = -1
  let dateFieldHasQuotes = false

  if (dateIdx === 0) dateFieldStart = i

  for (; i < len; i++) {
    const c = text.charCodeAt(i)
    if (inQ) {
      if (c === 34) {
        if (text.charCodeAt(i + 1) === 34) { i++; continue }
        inQ = false
      }
    } else {
      if (c === 34) {
        inQ = true
        if (fieldIdx === dateIdx) dateFieldHasQuotes = true
      } else if (c === 44 /* , */) {
        if (fieldIdx === dateIdx && dateFieldEnd === -1) dateFieldEnd = i
        fieldIdx++
        if (fieldIdx === dateIdx) dateFieldStart = i + 1
      } else if (c === 10 || c === 13) {
        // End of row
        if (fieldIdx === dateIdx && dateFieldEnd === -1) dateFieldEnd = i
        const rowEnd = i
        if (rowEnd > rowStart) {
          totalRows++
          let ds = ""
          if (dateFieldStart >= 0 && dateFieldEnd >= dateFieldStart) {
            ds = text.slice(dateFieldStart, dateFieldEnd)
            if (dateFieldHasQuotes) ds = ds.replace(/^"|"$/g, "").replace(/""/g, '"')
          }
          const k = parseDateKey(ds)
          if (k >= startKey && k <= endKey) {
            matched.push(text.slice(rowStart, rowEnd))
          }
        }
        // Skip CRLF
        if (c === 13 && text.charCodeAt(i + 1) === 10) i++
        // Reset for next row
        rowStart = i + 1
        fieldIdx = 0
        dateFieldStart = dateIdx === 0 ? rowStart : -1
        dateFieldEnd = -1
        dateFieldHasQuotes = false
      }
    }
  }
  // Last row (no trailing newline)
  if (rowStart < len) {
    if (fieldIdx === dateIdx && dateFieldEnd === -1) dateFieldEnd = len
    totalRows++
    let ds = ""
    if (dateFieldStart >= 0 && dateFieldEnd >= dateFieldStart) {
      ds = text.slice(dateFieldStart, dateFieldEnd)
      if (dateFieldHasQuotes) ds = ds.replace(/^"|"$/g, "").replace(/""/g, '"')
    }
    const k = parseDateKey(ds)
    if (k >= startKey && k <= endKey) {
      matched.push(text.slice(rowStart, len))
    }
  }

  return { headerLine, matchedLines: matched, totalRows }
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (inQ) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ }
        else inQ = false
      } else cur += c
    } else {
      if (c === ',') { out.push(cur); cur = "" }
      else if (c === '"') inQ = true
      else cur += c
    }
  }
  out.push(cur)
  return out
}

// ---- Module-level cache: raw text per file URL (survives component remounts) ----
const fileTextCache = new Map<string, string>()

async function fetchFileCached(url: string, onProgress: (msg: string) => void): Promise<string> {
  const cached = fileTextCache.get(url)
  if (cached) {
    onProgress("Using cached file...")
    return cached
  }
  onProgress("Fetching file...")
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const sizeHeader = res.headers.get("Content-Length")
  const sizeMb = sizeHeader ? (parseInt(sizeHeader) / (1024 * 1024)).toFixed(1) : "?"
  onProgress(`Loading ${sizeMb} MB...`)
  const text = await res.text()
  fileTextCache.set(url, text)
  return text
}

export function ExportModule() {
  const currentYear = new Date().getFullYear()
  const [selectedType, setSelectedType] = useState<string>("sales")
  const [startDate, setStartDate] = useState<Date>(new Date(currentYear, 0, 1))
  const [endDate, setEndDate] = useState<Date>(new Date(currentYear, 11, 31))
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState("")
  const [result, setResult] = useState<{
    headerLine: string
    matchedLines: string[]
    totalRows: number
    type: ExportType
    rangeStart: Date
    rangeEnd: Date
  } | null>(null)

  const exportType = EXPORT_TYPES.find((t) => t.id === selectedType)!
  // Track in-flight token to ignore stale results if the user changes selection mid-load
  const reqIdRef = useRef(0)

  const handleLoad = async () => {
    const myReq = ++reqIdRef.current
    setLoading(true)
    setResult(null)
    try {
      const text = await fetchFileCached(exportType.file, setLoadingMsg)
      if (myReq !== reqIdRef.current) return
      setLoadingMsg("Parsing & filtering...")
      // Yield to UI before heavy sync work
      await new Promise((r) => setTimeout(r, 16))
      const startKey = dateToKey(startDate)
      const endKey = dateToKey(endDate)
      const t0 = performance.now()
      const out = streamParseAndFilter(text, exportType.dateColumn, startKey, endKey)
      const ms = Math.round(performance.now() - t0)
      if (myReq !== reqIdRef.current) return
      setResult({
        headerLine: out.headerLine,
        matchedLines: out.matchedLines,
        totalRows: out.totalRows,
        type: exportType,
        rangeStart: startDate,
        rangeEnd: endDate,
      })
      toast.success(`Loaded ${out.totalRows.toLocaleString()} rows · matched ${out.matchedLines.length.toLocaleString()} (${ms} ms)`)
    } catch (err: any) {
      if (myReq !== reqIdRef.current) return
      toast.error("Failed to load: " + (err?.message ?? "unknown error"))
    } finally {
      if (myReq === reqIdRef.current) {
        setLoading(false)
        setLoadingMsg("")
      }
    }
  }

  const handleExport = () => {
    if (!result || result.matchedLines.length === 0) {
      toast.warning("No rows in selected date range")
      return
    }
    // Build CSV by simply joining preserved raw lines — zero re-escaping needed.
    const csv = result.headerLine + "\n" + result.matchedLines.join("\n")
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${result.type.prefix}_${format(result.rangeStart, "yyyy-MM-dd")}_${format(result.rangeEnd, "yyyy-MM-dd")}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success(`Exported ${result.matchedLines.length.toLocaleString()} rows`)
  }

  const headerCount = result ? splitCsvLine(result.headerLine).length : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Export Data</h1>
        <p className="text-muted-foreground mt-1">
          Download raw transaction data filtered by date range
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Export Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-2">
            <Label>Select Export Type</Label>
            <Select value={selectedType} onValueChange={(v) => { setSelectedType(v); setResult(null) }}>
              <SelectTrigger className="w-full md:w-[400px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPORT_TYPES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
            <div className="grid gap-2">
              <Label>Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("justify-start text-left font-normal", !startDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => { if (d) { setStartDate(d); setResult(null) } }}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid gap-2">
              <Label>End Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("justify-start text-left font-normal", !endDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(d) => { if (d) { setEndDate(d); setResult(null) } }}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button onClick={handleLoad} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {loadingMsg || "Loading..."}
                </>
              ) : (
                "Load Data"
              )}
            </Button>

            <Button
              variant="default"
              onClick={handleExport}
              disabled={!result || loading || result.matchedLines.length === 0}
              className="bg-primary"
            >
              <Download className="mr-2 h-4 w-4" />
              Export to CSV
            </Button>
          </div>

          {result && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="text-sm">
                <span className="font-semibold text-foreground">
                  Found {result.matchedLines.length.toLocaleString()} rows
                </span>{" "}
                <span className="text-muted-foreground">
                  for selected period ({format(result.rangeStart, "yyyy-MM-dd")} to {format(result.rangeEnd, "yyyy-MM-dd")})
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Total in file: {result.totalRows.toLocaleString()} rows · {headerCount} columns
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
