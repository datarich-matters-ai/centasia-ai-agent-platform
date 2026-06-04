"use client"

import { formatValue } from "@/lib/utils"
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts"

const data = [
  { category: "อิเล็กทรอนิกส์", revenue: 12500000 },
  { category: "เครื่องใช้ไฟฟ้า", revenue: 9800000 },
  { category: "เฟอร์นิเจอร์", revenue: 8200000 },
  { category: "อุปกรณ์สำนักงาน", revenue: 6900000 },
  { category: "อื่นๆ", revenue: 7800000 },
]

export function RevenueChart() {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="category" className="text-xs" angle={-15} textAnchor="end" height={80} />
        <YAxis className="text-xs" />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
          formatter={(value: number) => formatValue(value)}
        />
        <Legend />
        <Bar dataKey="revenue" fill="hsl(var(--chart-1))" name="รายได้" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
