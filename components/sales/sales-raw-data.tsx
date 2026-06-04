"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Download, Filter } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const salesData = [
  {
    id: "INV-2025-001",
    date: "2025-01-15",
    customer: "บริษัท ABC จำกัด",
    product: "โน๊ตบุ๊ค Dell XPS 15",
    quantity: 5,
    unitPrice: 30000,
    total: 150000,
    status: "ชำระแล้ว",
  },
  {
    id: "INV-2025-002",
    date: "2025-01-15",
    customer: "ห้างหุ้นส่วน XYZ",
    product: "เครื่องปรับอากาศ LG",
    quantity: 3,
    unitPrice: 30000,
    total: 90000,
    status: "รอชำระ",
  },
  {
    id: "INV-2025-003",
    date: "2025-01-14",
    customer: "บริษัท Global Tech จำกัด",
    product: "ตู้เย็น Samsung",
    quantity: 8,
    unitPrice: 16000,
    total: 128000,
    status: "ชำระแล้ว",
  },
  {
    id: "INV-2025-004",
    date: "2025-01-14",
    customer: "บริษัท Best Shop จำกัด",
    product: "Smart TV 55 นิ้ว",
    quantity: 4,
    unitPrice: 25000,
    total: 100000,
    status: "ชำระแล้ว",
  },
  {
    id: "INV-2025-005",
    date: "2025-01-13",
    customer: "ห้างสรรพสินค้า Central",
    product: "เครื่องซักผ้า Electrolux",
    quantity: 6,
    unitPrice: 20000,
    total: 120000,
    status: "รอชำระ",
  },
  {
    id: "INV-2025-006",
    date: "2025-01-13",
    customer: "บริษัท Premium Store จำกัด",
    product: "ไมโครเวฟ Panasonic",
    quantity: 10,
    unitPrice: 5000,
    total: 50000,
    status: "ชำระแล้ว",
  },
  {
    id: "INV-2025-007",
    date: "2025-01-12",
    customer: "ร้าน IT Corner",
    product: "เมาส์ Logitech MX Master",
    quantity: 25,
    unitPrice: 3500,
    total: 87500,
    status: "ชำระแล้ว",
  },
  {
    id: "INV-2025-008",
    date: "2025-01-12",
    customer: "บริษัท Office Plus จำกัด",
    product: "เก้าอี้สำนักงาน Herman Miller",
    quantity: 12,
    unitPrice: 18000,
    total: 216000,
    status: "รอชำระ",
  },
]

export function SalesRawData() {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredData = salesData.filter(
    (item) =>
      item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.product.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>ข้อมูลยอดขายทั้งหมด</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                กรอง
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                ส่งออก Excel
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ค้นหาเลขที่ใบแจ้งหนี้, ลูกค้า, หรือสินค้า..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>เลขที่ใบแจ้งหนี้</TableHead>
                    <TableHead>วันที่</TableHead>
                    <TableHead>ลูกค้า</TableHead>
                    <TableHead>สินค้า</TableHead>
                    <TableHead className="text-right">จำนวน</TableHead>
                    <TableHead className="text-right">ราคา/หน่วย</TableHead>
                    <TableHead className="text-right">ยอดรวม</TableHead>
                    <TableHead>สถานะ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.id}</TableCell>
                      <TableCell>{new Date(item.date).toLocaleDateString("th-TH")}</TableCell>
                      <TableCell>{item.customer}</TableCell>
                      <TableCell>{item.product}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">฿{item.unitPrice.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">฿{item.total.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={item.status === "ชำระแล้ว" ? "default" : "secondary"}>{item.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Summary */}
            <div className="flex justify-between items-center p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">
                  แสดง {filteredData.length} รายการจากทั้งหมด {salesData.length} รายการ
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">ยอดรวมทั้งหมด</p>
                <p className="text-2xl font-bold">
                  ฿{filteredData.reduce((sum, item) => sum + item.total, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
