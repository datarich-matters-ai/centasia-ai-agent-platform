"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Area,
  AreaChart,
} from "recharts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useState } from "react"

const dailyData = Array.from({ length: 30 }, (_, i) => ({
  day: `${i + 1}`,
  sales: Math.floor(Math.random() * 200000) + 100000,
  orders: Math.floor(Math.random() * 20) + 10,
}))

const yearlyComparisonData = [
  { month: "ม.ค.", year2024: 2800000, year2025: 3200000 },
  { month: "ก.พ.", year2024: 2600000, year2025: 2800000 },
  { month: "มี.ค.", year2024: 3000000, year2025: 3500000 },
  { month: "เม.ย.", year2024: 3500000, year2025: 4100000 },
  { month: "พ.ค.", year2024: 3300000, year2025: 3900000 },
  { month: "มิ.ย.", year2024: 3800000, year2025: 4500000 },
]

const categoryTrendData = [
  { month: "ม.ค.", electronics: 1200000, appliances: 900000, furniture: 600000, office: 500000 },
  { month: "ก.พ.", electronics: 1000000, appliances: 800000, furniture: 550000, office: 450000 },
  { month: "มี.ค.", electronics: 1400000, appliances: 950000, furniture: 650000, office: 500000 },
  { month: "เม.ย.", electronics: 1600000, appliances: 1100000, furniture: 700000, office: 700000 },
  { month: "พ.ค.", electronics: 1500000, appliances: 1000000, furniture: 680000, office: 720000 },
  { month: "มิ.ย.", electronics: 1800000, appliances: 1200000, furniture: 750000, office: 750000 },
]

export function SalesTrend() {
  const [timePeriod, setTimePeriod] = useState("daily")

  return (
    <div className="space-y-6">
      {/* Daily Trend */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>แนวโน้มยอดขายรายวัน</CardTitle>
          <Select value={timePeriod} onValueChange={setTimePeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">รายวัน</SelectItem>
              <SelectItem value="weekly">รายสัปดาห์</SelectItem>
              <SelectItem value="monthly">รายเดือน</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={dailyData}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => `฿${value.toLocaleString()}`}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="hsl(var(--chart-1))"
                fill="url(#colorSales)"
                strokeWidth={2}
                name="ยอดขาย"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Year Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>เปรียบเทียบยอดขายรายปี</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={yearlyComparisonData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => `฿${value.toLocaleString()}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="year2024"
                stroke="hsl(var(--chart-2))"
                strokeWidth={2}
                name="2024"
                dot={{ fill: "hsl(var(--chart-2))" }}
              />
              <Line
                type="monotone"
                dataKey="year2025"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                name="2025"
                dot={{ fill: "hsl(var(--chart-1))" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Category Trends */}
      <Card>
        <CardHeader>
          <CardTitle>แนวโน้มตามหมวดหมู่สินค้า</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={categoryTrendData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => `฿${value.toLocaleString()}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="electronics"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                name="อิเล็กทรอนิกส์"
              />
              <Line
                type="monotone"
                dataKey="appliances"
                stroke="hsl(var(--chart-2))"
                strokeWidth={2}
                name="เครื่องใช้ไฟฟ้า"
              />
              <Line type="monotone" dataKey="furniture" stroke="hsl(var(--chart-3))" strokeWidth={2} name="เฟอร์นิเจอร์" />
              <Line type="monotone" dataKey="office" stroke="hsl(var(--chart-4))" strokeWidth={2} name="อุปกรณ์สำนักงาน" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
