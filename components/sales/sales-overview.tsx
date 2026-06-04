"use client"

import { formatValue } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, DollarSign, ShoppingCart, Users, Package2 } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts"

const monthlySalesData = [
  { month: "ม.ค.", sales: 17660, orders: 225 },
  { month: "ก.พ.", sales: 23000, orders: 223 },
  { month: "มี.ค.", sales: 31394, orders: 260 },
  { month: "เม.ย.", sales: 20474, orders: 202 },
  { month: "พ.ค.", sales: 24139, orders: 252 },
  { month: "มิ.ย.", sales: 18619, orders: 260 },
  { month: "ก.ค.", sales: 18332, orders: 190 },
  { month: "ส.ค.", sales: 22967, orders: 226 },
  { month: "ก.ย.", sales: 20564, orders: 242 },
  { month: "ต.ค.", sales: 16737, orders: 210 },
]

const topProducts = [
  { name: "บจก. ทีโอเอ เพ้นท์ (ประเทศไทย)", units: 94, revenue: 59416 },
  { name: "บจก. สีไทยกันไซเพ้นท์", units: 26, revenue: 11324 },
  { name: "บจก. เบเยอร์", units: 13, revenue: 9836 },
  { name: "บจก. ทีพีวี เทคโนโลยี", units: 7, revenue: 8077 },
  { name: "บจก. ทีโอเอ เพอฟอร์มมานซ์", units: 38, revenue: 6419 },
]

export function SalesOverview() {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">ยอดขายรวม</p>
                <h3 className="text-2xl font-bold mt-2">213,887</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">N/A</span>
                </div>
              </div>
              <div className="rounded-full bg-green-500/10 p-3">
                <DollarSign className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">จำนวน Invoice</p>
                <h3 className="text-2xl font-bold mt-2">2,714</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">N/A</span>
                </div>
              </div>
              <div className="rounded-full bg-blue-500/10 p-3">
                <ShoppingCart className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">จำนวนลูกค้า</p>
                <h3 className="text-2xl font-bold mt-2">758</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">N/A</span>
                </div>
              </div>
              <div className="rounded-full bg-purple-500/10 p-3">
                <Users className="h-6 w-6 text-purple-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">GP%</p>
                <h3 className="text-2xl font-bold mt-2">35.2%</h3>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">N/A</span>
                </div>
              </div>
              <div className="rounded-full bg-orange-500/10 p-3">
                <Package2 className="h-6 w-6 text-orange-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales Chart */}
      <Card>
        <CardHeader>
          <CardTitle>ยอดขายรายเดือน</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={monthlySalesData}>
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
              <Bar dataKey="sales" fill="hsl(var(--chart-1))" name="ยอดขาย (บาท)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top Products */}
      <Card>
        <CardHeader>
          <CardTitle>สินค้าขายดีอันดับ 1-5</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topProducts.map((product, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm">
                    {idx + 1}
                  </div>
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-muted-foreground">ขายได้ {product.units} ชิ้น</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold">฿{product.revenue.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
