"use client"

import { useState, useEffect, useMemo } from "react"
import { formatBaht } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertCircle,
  Clock,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  AlertTriangle,
  Target,
} from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  Cell,
} from "recharts"
import { computeARAgingSummary, type ARAgingSummary, type ARAgingRecord } from "@/lib/ar-aging-parser"
import { Skeleton } from "@/components/ui/skeleton"

const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#f97316", "#e11d48", "#ef4444"]

interface ARAgingOverviewProps {
  records: ARAgingRecord[]
}

export function ARAgingOverview({ records }: ARAgingOverviewProps) {
  const { t, language } = useLanguage()

  const summary = useMemo(() => computeARAgingSummary(records), [records])

  if (records.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        {language === "th" ? "ไม่พบข้อมูลสำหรับช่วงเวลาที่เลือก" : "No data found for selected period"}
      </div>
    )
  }

  const agingData = summary.buckets.map(b => ({
    period: language === "th" ? b.labelTH : b.label,
    amount: b.amount,
    count: b.count,
    percentage: b.percentage,
    status: language === "th" ? b.statusTH : b.status,
    color: b.color,
  }))

  // Only overdue buckets for charts (exclude "Not Due")
  const overdueBuckets = agingData.filter((_, i) => i > 0)

  const reportDateStr = summary.reportDate
    ? new Date(summary.reportDate).toLocaleDateString(language === "th" ? "th-TH" : "en-US", { year: "numeric", month: "long", day: "numeric" })
    : "-"

  return (
    <div className="space-y-6">
      {/* Report Date */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" />
        {language === "th" ? `ข้อมูล ณ วันที่ ${reportDateStr}` : `Data as of ${reportDateStr}`}
      </div>

      {/* Executive KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "ลูกหนี้การค้ารวม" : "Total A/R"}</p>
                <h3 className="text-2xl font-bold mt-1">{formatBaht(summary.totalAR)}</h3>
                <div className="flex items-center gap-1 mt-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {summary.customerCount} {language === "th" ? "ราย" : "customers"}
                  </span>
                </div>
              </div>
              <div className="rounded-full bg-blue-500/10 p-3">
                <DollarSign className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "ยังไม่ครบกำหนด" : "Not Due"}</p>
                <h3 className="text-2xl font-bold mt-1 text-green-600">{formatBaht(summary.notDueAmount)}</h3>
                <div className="flex items-center gap-1 mt-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600">
                    {(100 - summary.overduePercentage).toFixed(1)}% {language === "th" ? "ของทั้งหมด" : "of total"}
                  </span>
                </div>
              </div>
              <div className="rounded-full bg-green-500/10 p-3">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "ลูกหนี้เกินกำหนด" : "Overdue A/R"}</p>
                <h3 className="text-2xl font-bold mt-1 text-red-600">{formatBaht(summary.overdueAmount)}</h3>
                <div className="flex items-center gap-1 mt-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-500">{summary.overduePercentage}%</span>
                  <span className="text-xs text-muted-foreground">{language === "th" ? "ของทั้งหมด" : "of total"}</span>
                </div>
              </div>
              <div className="rounded-full bg-red-500/10 p-3">
                <AlertCircle className="h-6 w-6 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{language === "th" ? "ลูกค้าค้างชำระ" : "Overdue Customers"}</p>
                <h3 className="text-2xl font-bold mt-1 text-amber-600">{summary.overdueCustomerCount}</h3>
                <div className="flex items-center gap-1 mt-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {language === "th" ? `จากทั้งหมด ${summary.customerCount} ราย` : `of ${summary.customerCount} total`}
                  </span>
                </div>
              </div>
              <div className="rounded-full bg-amber-500/10 p-3">
                <Users className="h-6 w-6 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Aging Distribution Bar Chart */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>{language === "th" ? "การกระจายตัวของลูกหนี้ตามอายุ" : "A/R Aging Distribution"}</CardTitle>
            <CardDescription>{language === "th" ? "มูลค่าลูกหนี้การค้าแยกตามช่วงอายุ" : "A/R value by aging period"}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={agingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(value) => formatBaht(value)} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
                  formatter={(value: number) => [formatBaht(value), language === "th" ? "มูลค่า" : "Value"]}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie Chart + Legend */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{language === "th" ? "สัดส่วนตามอายุลูกหนี้" : "A/R Aging Proportion"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={agingData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  dataKey="amount"
                  label={({ percentage }) => `${percentage}%`}
                >
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatBaht(value)} />
              </PieChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="space-y-2 mt-4">
              {agingData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span>{item.period}</span>
                    <Badge
                      variant="outline"
                      className={
                        idx === 0 ? "bg-green-500/10 text-green-600 border-green-500/20" :
                        idx === 1 ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                        idx === 2 ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                        idx === 3 ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
                        "bg-red-500/10 text-red-600 border-red-500/20"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <span className="font-semibold">{item.count} {language === "th" ? "ราย" : "customers"}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* By Business Unit */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "ลูกหนี้แยกตามหน่วยธุรกิจ" : "A/R by Business Unit"}</CardTitle>
          <CardDescription>{language === "th" ? "เปรียบเทียบลูกหนี้แต่ละ BU" : "Compare A/R by BU"}</CardDescription>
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
                <TableHead>{language === "th" ? "สถานะ" : "Status"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.byBU.map((bu, idx) => {
                const overduePct = bu.totalAR > 0 ? (bu.overdue / bu.totalAR * 100) : 0
                return (
                  <TableRow key={idx}>
                    <TableCell className="font-semibold">{bu.bu}</TableCell>
                    <TableCell className="text-right font-semibold">{formatBaht(bu.totalAR)}</TableCell>
                    <TableCell className="text-right text-green-600">{formatBaht(bu.current)}</TableCell>
                    <TableCell className="text-right text-red-600">{formatBaht(bu.overdue)}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={overduePct <= 20 ? "default" : overduePct <= 40 ? "secondary" : "destructive"}>
                        {overduePct.toFixed(1)}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{bu.customerCount}</TableCell>
                    <TableCell>
                      {overduePct <= 20 ? (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20">{language === "th" ? "ดี" : "Good"}</Badge>
                      ) : overduePct <= 40 ? (
                        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">{language === "th" ? "เฝ้าระวัง" : "Monitor"}</Badge>
                      ) : (
                        <Badge className="bg-red-500/10 text-red-600 border-red-500/20">{language === "th" ? "ต้องปรับปรุง" : "Action Needed"}</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Top Overdue + Recommendations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              {language === "th" ? "Top 10 ลูกค้าค้างชำระ" : "Top 10 Overdue Customers"}
            </CardTitle>
            <CardDescription>{language === "th" ? "รายการที่ต้องติดตามเร่งด่วน" : "Urgent follow-up required"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.topOverdue.map((customer, idx) => (
              <div key={idx} className="p-3 border rounded-lg hover:bg-muted/50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{customer.customerName}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-xs">{customer.bu}</Badge>
                      <span>{language === "th" ? `เกิน ${customer.maxDaysOverdue} วัน` : `${customer.maxDaysOverdue} days overdue`}</span>
                      <span>{customer.invoiceCount} {language === "th" ? "รายการ" : "invoices"}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-600">{formatBaht(customer.totalOverdue)}</p>
                    <Badge
                      variant="outline"
                      className={`text-xs mt-1 ${
                        customer.maxDaysOverdue > 120 ? "bg-red-500/10 text-red-600 border-red-500/20" :
                        customer.maxDaysOverdue > 60 ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
                        "bg-amber-500/10 text-amber-600 border-amber-500/20"
                      }`}
                    >
                      {customer.maxDaysOverdue > 120 ? (language === "th" ? "สูงมาก" : "Critical") :
                       customer.maxDaysOverdue > 60 ? (language === "th" ? "สูง" : "High") :
                       (language === "th" ? "ปานกลาง" : "Medium")}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Dynamic Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              {language === "th" ? "ข้อเสนอแนะสำหรับผู้บริหาร" : "Executive Recommendations"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.topOverdue.some(c => c.maxDaysOverdue > 120) && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-700">
                      {language === "th" ? "ลูกหนี้เกิน 120 วัน ต้องดำเนินการ" : "120+ days overdue - Action required"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {language === "th"
                        ? `มี ${summary.topOverdue.filter(c => c.maxDaysOverdue > 120).length} ราย มูลค่ารวม ${formatBaht(summary.topOverdue.filter(c => c.maxDaysOverdue > 120).reduce((s, c) => s + c.totalOverdue, 0))} มีความเสี่ยงเป็นหนี้สูญ`
                        : `${summary.topOverdue.filter(c => c.maxDaysOverdue > 120).length} customers totaling ${formatBaht(summary.topOverdue.filter(c => c.maxDaysOverdue > 120).reduce((s, c) => s + c.totalOverdue, 0))} at bad debt risk`
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            {summary.overduePercentage > 30 && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-700">
                      {language === "th" ? "อัตราค้างชำระสูง" : "High overdue ratio"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {language === "th"
                        ? `${summary.overduePercentage}% ของลูกหนี้ทั้งหมดเกินกำหนดชำระ ควรเร่งติดตาม`
                        : `${summary.overduePercentage}% of total A/R is overdue. Accelerate collection.`
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <Target className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-blue-700">
                    {language === "th" ? "สรุปภาพรวม" : "Summary"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {language === "th"
                      ? `ลูกหนี้รวม ${formatBaht(summary.totalAR)} จาก ${summary.customerCount} ราย | ค้างชำระ ${summary.overdueCustomerCount} ราย (${summary.overduePercentage}%)`
                      : `Total A/R ${formatBaht(summary.totalAR)} from ${summary.customerCount} customers | ${summary.overdueCustomerCount} overdue (${summary.overduePercentage}%)`
                    }
                  </p>
                </div>
              </div>
            </div>

            {summary.byBU.filter(bu => bu.totalAR > 0 && (bu.overdue / bu.totalAR) > 0.4).length > 0 && (
              <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5" />
                  <div>
                    <p className="font-semibold text-orange-700">
                      {language === "th" ? "BU ที่ต้องปรับปรุง" : "BUs needing improvement"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {summary.byBU.filter(bu => bu.totalAR > 0 && (bu.overdue / bu.totalAR) > 0.4).map(bu => bu.bu).join(", ")}
                      {language === "th" ? " มีอัตราค้างชำระเกิน 40%" : " have overdue rate exceeding 40%"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Aging Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>{language === "th" ? "รายละเอียดตามช่วงอายุ" : "Aging Period Details"}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>{language === "th" ? "ช่วงอายุ" : "Period"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "มูลค่า (บาท)" : "Value (Baht)"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "จำนวนลูกค้า" : "Customers"}</TableHead>
                <TableHead className="text-right">{language === "th" ? "สัดส่วน" : "Proportion"}</TableHead>
                <TableHead>{language === "th" ? "สถานะ" : "Status"}</TableHead>
                <TableHead>Progress</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agingData.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.period}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatBaht(item.amount)}</TableCell>
                  <TableCell className="text-right">{item.count}</TableCell>
                  <TableCell className="text-right">{item.percentage}%</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        idx === 0 ? "bg-green-500/10 text-green-600 border-green-500/20" :
                        idx === 1 ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                        idx === 2 ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                        idx === 3 ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
                        "bg-red-500/10 text-red-600 border-red-500/20"
                      }
                    >
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-32">
                    <Progress value={item.percentage} className="h-2" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
