"use client"

import { formatValue } from "@/lib/utils"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts"

const data = [
  { month: "ม.ค.", sales: 3200000, target: 3000000 },
  { month: "ก.พ.", sales: 2800000, target: 3000000 },
  { month: "มี.ค.", sales: 3500000, target: 3200000 },
  { month: "เม.ย.", sales: 4100000, target: 3500000 },
  { month: "พ.ค.", sales: 3900000, target: 3800000 },
  { month: "มิ.ย.", sales: 4500000, target: 4000000 },
  { month: "ก.ค.", sales: 4200000, target: 4200000 },
  { month: "ส.ค.", sales: 4800000, target: 4500000 },
  { month: "ก.ย.", sales: 5100000, target: 4800000 },
  { month: "ต.ค.", sales: 4900000, target: 5000000 },
  { month: "พ.ย.", sales: 5400000, target: 5200000 },
  { month: "ธ.ค.", sales: 5800000, target: 5500000 },
]

export function SalesChart() {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="month" className="text-xs" />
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
        <Line
          type="monotone"
          dataKey="sales"
          stroke="hsl(var(--chart-1))"
          strokeWidth={2}
          name="ยอดขายจริง"
          dot={{ fill: "hsl(var(--chart-1))" }}
        />
        <Line
          type="monotone"
          dataKey="target"
          stroke="hsl(var(--chart-2))"
          strokeWidth={2}
          strokeDasharray="5 5"
          name="เป้าหมาย"
          dot={{ fill: "hsl(var(--chart-2))" }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
