"use client"

import { useState, useEffect, useMemo } from "react"
import useSWR from "swr"
import { fetchTopCustomers, getAvailableYears } from "@/lib/api"
import { formatValue, formatBaht } from "@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Download, TrendingUp, TrendingDown, BarChart3, Activity, PieChart, Users, ChevronRight, ChevronDown, ArrowLeft } from "lucide-react"
import { exportSalesData } from "@/lib/excel-export"
import { useLanguage } from "@/contexts/language-context"
import { CustomerConcentration } from "@/components/sales/customer-concentration"
import { TopProductsTab } from "@/components/sales/top-products-tab"
import { ProductGroupTab } from "@/components/sales/product-group-tab"
import { SalespersonsTab } from "@/components/sales/salespersons-tab"
import { loadSalespersonCSV, getSalespersonsByBU, type SalespersonMonthlyRecord } from "@/lib/salesperson-parser"
import { loadProductGroupCSV, type ProductGroupRecord } from "@/lib/product-group-parser"
import {
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  BarChart,
} from "recharts"

// ===================== DATA =====================

// Empty monthly template for fallback
const emptyMonthlyData = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(month => ({
  month, sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0,
}))

// Team Summary
const teamSummary: Record<string, { name: string; ytd: number; budget: number; y2024: number; varY: string; varB: string; color: string; salesPeople: string[]; products: string[] }> = {
  PPA: { name: "PPA", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#3b82f6", salesPeople: ["Kanokwan", "Montida", "Korapin", "Kornvipa"], products: ["PACKAGING", "AUTOMATION", "TAPE & LABEL", "OTHER"] },
  IIE: { name: "IIE", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#8b5cf6", salesPeople: ["Thitiga", "Wichai", "Ratchadaporn"], products: ["KONICA MINOLTA", "FP INTERNATIONAL", "INSTRUMENT SYSTEMS", "OTHER"] },
  IIS: { name: "IIS", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#06b6d4", salesPeople: ["Somchai", "Prasert", "Wanida"], products: ["INSTRUMENTATION", "SERVICE", "OTHER"] },
  CPC: { name: "CPC", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#f59e0b", salesPeople: ["Pornthip", "Narong"], products: ["CHEMICAL", "PACKAGING", "OTHER"] },
  LCA: { name: "LCA", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#10b981", salesPeople: [], products: ["LCA PRODUCTS", "OTHER"] },
  Other: { name: "Other", ytd: 0, budget: 0, y2024: 0, varY: "N/A", varB: "N/A", color: "#6b7280", salesPeople: [], products: ["OTHER"] },
}

// Sales Person Monthly Data per Team
const salesPersonData: Record<string, Record<string, Array<{ month: string; y2024: number; budget: number; y2025: number; variance: number }>>> = {
  IIE: {
    "Thitiga": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Wichai": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Ratchadaporn": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
  PPA: {
    "Kanokwan": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Montida": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Korapin": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Kornvipa": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
  IIS: {
    "Somchai": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Prasert": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Wanida": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
  CPC: {
    "Pornthip": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "Narong": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },
      { month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
}

// Product Data per Team
const productData: Record<string, Record<string, Array<{ month: string; y2024: number; budget: number; y2025: number; variance: number }>>> = {
  IIE: {
    "KONICA MINOLTA": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "FP INTERNATIONAL": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "INSTRUMENT SYSTEMS": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "OTHER": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
  PPA: {
    "PACKAGING": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "AUTOMATION": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "TAPE & LABEL": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
    "OTHER": [
      { month: "Jan", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Feb", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Mar", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Apr", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "May", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jun", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Jul", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Aug", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Sep", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Oct", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Nov", y2024: 0, budget: 0, y2025: 0, variance: 0 },{ month: "Dec", y2024: 0, budget: 0, y2025: 0, variance: 0 },
    ],
  },
}

// BU color config
const buColorMap: Record<string, string> = {
  PPA: "#3b82f6", IIE: "#8b5cf6", IIS: "#06b6d4", CPC: "#f59e0b", LCA: "#10b981", Other: "#6b7280"
}
const buNames = ["PPA", "IIE", "IIS", "CPC", "LCA", "Other"]

// Top Customers by Team - fetched from API via SWR (see component below)
// UI team key -> API BU key (consistent naming)
const teamToBUKey: Record<string, string> = {
  PPA: "PPA",
  IIE: "IIE",
  IIS: "IIS",
  CPC: "CPC",
  LCA: "LCA",
  Other: "Other",
}

// Top Products Data by Team (with Product Group drill-down)
const topProductsByTeam: Record<string, { groups: Array<{ name: string; ytdSales: number; ytd2024: number; variance: number; products: Array<{ name: string; ytdSales: number; ytd2024: number; variance: number; unitsSold: number }> }> }> = {
  PPA: { groups: [
    { name: "PACKAGING", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Strapping Band PP", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Stretch Film", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Carton Sealer Machine", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Packaging Tape", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "AUTOMATION", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Auto Strapping Machine", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Shrink Wrapping Machine", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Pallet Wrapper", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "TAPE & LABEL", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "OPP Tape", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Kraft Tape", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Label Sticker", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
  ]},
  IIE: { groups: [
    { name: "KONICA MINOLTA", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Bizhub C450i", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Bizhub C360i", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "AccurioPress C3080", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Toner & Parts", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "FP INTERNATIONAL", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Mini Pak'r Machine", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Air Pillow Film", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "OTHER", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Service & Maintenance", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Spare Parts", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
  ]},
  IIS: { groups: [
    { name: "INSTRUMENTATION", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Gas Analyzer", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Flow Meter", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Level Transmitter", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "SERVICE", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Calibration Service", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Annual Maintenance", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
  ]},
  CPC: { groups: [
    { name: "CHEMICAL", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Industrial Solvent", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Cleaning Agent", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Surface Treatment", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
    { name: "PACKAGING", ytdSales: 0, ytd2024: 0, variance: 0, products: [
      { name: "Chemical Containers", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
      { name: "Drums & IBC", ytdSales: 0, ytd2024: 0, variance: 0, unitsSold: 0 },
    ]},
  ]},
}

// Team Summary Tables - By Sales Person (December + YTD)
const teamBySalesData: Record<string, Array<{ name: string; decActual: number; decBudget: number; decVar: number; dec2024: number; dec2024Var: number; budget2025: number; ytdActual: number; ytdBudget: number; ytdVar: number; ytd2024: number; ytd2024Var: number }>> = {
  IIE: [
    { name: "RATCHADAPORN", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "THITIGA", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "WICHAI", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  PPA: [
    { name: "KANOKWAN", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "MONTIDA", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "KORAPIN", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "KORNVIPA", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  IIS: [
    { name: "SOMCHAI", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "PRASERT", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "WANIDA", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  CPC: [
    { name: "PORNTHIP", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "NARONG", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
}

// Team Totals for Summary Tables
const teamTotals: Record<string, { decActual: number; decBudget: number; decVar: number; dec2024: number; dec2024Var: number; budget2025: number; ytdActual: number; ytdBudget: number; ytdVar: number; ytd2024: number; ytd2024Var: number }> = {
  IIE: { decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  PPA: { decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  IIS: { decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  CPC: { decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
}

// Team Summary Tables - By Product Group
const teamByProductData: Record<string, Array<{ name: string; decActual: number; decBudget: number; decVar: number; dec2024: number; dec2024Var: number; budget2025: number; ytdActual: number; ytdBudget: number; ytdVar: number; ytd2024: number; ytd2024Var: number }>> = {
  IIE: [
    { name: "KONICA MINOLTA", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "FP INTERNATIONAL - MINIPAKR", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "INSTRUMENT SYSTEMS", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "OTHER", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  PPA: [
    { name: "PACKAGING", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "AUTOMATION", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "TAPE & LABEL", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "OTHER", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  IIS: [
    { name: "INSTRUMENTATION", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "SERVICE", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "OTHER", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
  CPC: [
    { name: "CHEMICAL", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "PACKAGING", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
    { name: "OTHER", decActual: 0, decBudget: 0, decVar: 0, dec2024: 0, dec2024Var: 0, budget2025: 0, ytdActual: 0, ytdBudget: 0, ytdVar: 0, ytd2024: 0, ytd2024Var: 0 },
  ],
}

// Supplier Data per Team
const suppliersByTeam: Record<string, Array<{ rank: number; name: string; ytdPurchase: number; ytd2024: number; variance: number; leadTime: number; paymentTerm: number; lastPO: string }>> = {
  PPA: [
    { rank: 1, name: "3M THAILAND", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 14, paymentTerm: 60, lastPO: "-" },
    { rank: 2, name: "SIGNODE INDUSTRIAL", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 21, paymentTerm: 45, lastPO: "-" },
    { rank: 3, name: "FROMM PACKAGING", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 30, paymentTerm: 60, lastPO: "-" },
  ],
  IIE: [
    { rank: 1, name: "KONICA MINOLTA INC", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 45, paymentTerm: 60, lastPO: "-" },
    { rank: 2, name: "KONICA MINOLTA SENSING", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 30, paymentTerm: 45, lastPO: "-" },
    { rank: 3, name: "FP INTERNATIONAL", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 42, paymentTerm: 60, lastPO: "-" },
  ],
  IIS: [
    { rank: 1, name: "EMERSON ELECTRIC", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 42, paymentTerm: 60, lastPO: "-" },
    { rank: 2, name: "ENDRESS+HAUSER", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 35, paymentTerm: 45, lastPO: "-" },
    { rank: 3, name: "YOKOGAWA ELECTRIC", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 30, paymentTerm: 45, lastPO: "-" },
  ],
  CPC: [
    { rank: 1, name: "DOW CHEMICAL", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 21, paymentTerm: 45, lastPO: "-" },
    { rank: 2, name: "BASF SE", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 28, paymentTerm: 45, lastPO: "-" },
    { rank: 3, name: "EVONIK INDUSTRIES", ytdPurchase: 0, ytd2024: 0, variance: 0, leadTime: 35, paymentTerm: 30, lastPO: "-" },
  ],
}

// Product hierarchy removed - now using real CSV data via TopProductsTab component

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"]

// fetcher removed - using fetchTopCustomers directly

type APICustomer = { rank: number; name: string; ytdSales: number; pctOfTeam: number }
type MonthlyAPI = { monthEN: string; monthTH: string; revenue: number; cost: number; profit: number; revenue2024: number; cost2024: number; profit2024: number }
type BUMonthly = { monthEN: string; revenue: number; cost: number; profit: number }
type Y2024API = {
  totalRevenue: number; totalCost: number; totalProfit: number; gpPercent: number
  revenueByBU: Array<{ name: string; value: number; percentage: number }>
  monthly: Array<{ revenue: number; cost: number; profit: number }>
  monthlyByBU: Record<string, BUMonthly[]>
  topCustomersByBU: Record<string, APICustomer[]>
}
type APIResponse = {
  topCustomersByBU: Record<string, APICustomer[]>
  top20: Array<{ name: string; amount: number; pct: number; teams: { team: string; pct: number }[] }>
  totalRevenue: number; totalCost: number; totalProfit: number; gpPercent: number
  revenueByBU: Array<{ name: string; value: number; percentage: number }>
  monthly: MonthlyAPI[]
  monthlyByBU: Record<string, BUMonthly[]>
  yCompare: Y2024API | null; yoyGrowth: number | null
}

export function SalesModule() {
  const { t, language } = useLanguage()
  const [selectedTeam, setSelectedTeam] = useState("consolidated")
  const [drillDownView, setDrillDownView] = useState<"none" | "person" | "product" | "supplier" | "customer">("none")
  const [selectedPerson, setSelectedPerson] = useState("")
  const [selectedProduct, setSelectedProduct] = useState("")
  const [customerTypeFilter, setCustomerTypeFilter] = useState<"all" | "key" | "regular">("all")
  const [expandedProductType, setExpandedProductType] = useState<string | null>(null)
  const [expandedProductGroup, setExpandedProductGroup] = useState<string | null>(null)
  const [timePeriod, setTimePeriod] = useState<"year" | "quarter" | "month">("year")
  const [selectedQuarter, setSelectedQuarter] = useState<number>(4)
  const [selectedMonth, setSelectedMonth] = useState<number>(12)
  const [selectedYear, setSelectedYear] = useState(2025)
  const [compareYear, setCompareYear] = useState<number | null>(2024)
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [salespersonRecords, setSalespersonRecords] = useState<SalespersonMonthlyRecord[]>([])
  const [productGroupRecords, setProductGroupRecords] = useState<ProductGroupRecord[]>([])

  useEffect(() => {
    getAvailableYears().then(years => setAvailableYears(years))
    loadSalespersonCSV().then(setSalespersonRecords).catch(err => console.error("Failed to load salesperson CSV", err))
    loadProductGroupCSV().then(setProductGroupRecords).catch(err => console.error("Failed to load product group CSV", err))
  }, [])

  // ===== Per-team Top Suppliers & Product Groups (real data from ProductGroupSales CSV) =====
  const teamSuppliersData = useMemo(() => {
    if (!productGroupRecords.length || selectedTeam === "consolidated") return []
    const buKey = selectedTeam
    const sums = new Map<string, { name: string; current: number; previous: number }>()
    for (const r of productGroupRecords) {
      if (r.bu !== buKey) continue
      const name = r.vendorNameEN || r.vendorNameTH || r.vendorNo
      if (!name) continue
      const entry = sums.get(name) || { name, current: 0, previous: 0 }
      if (r.year === selectedYear) entry.current += r.salesAmount
      else if (compareYear && r.year === compareYear) entry.previous += r.salesAmount
      sums.set(name, entry)
    }
    return [...sums.values()]
      .sort((a, b) => b.current - a.current)
      .slice(0, 5)
  }, [productGroupRecords, selectedTeam, selectedYear, compareYear])

  const teamProductGroupsData = useMemo(() => {
    if (!productGroupRecords.length || selectedTeam === "consolidated") return []
    const buKey = selectedTeam
    const sums = new Map<string, { name: string; current: number; previous: number }>()
    for (const r of productGroupRecords) {
      if (r.bu !== buKey) continue
      const name = r.productGroupName || r.productGroupCode
      if (!name) continue
      const entry = sums.get(name) || { name, current: 0, previous: 0 }
      if (r.year === selectedYear) entry.current += r.salesAmount
      else if (compareYear && r.year === compareYear) entry.previous += r.salesAmount
      sums.set(name, entry)
    }
    return [...sums.values()]
      .sort((a, b) => b.current - a.current)
      .slice(0, 6)
  }, [productGroupRecords, selectedTeam, selectedYear, compareYear])

  // ===== Dynamic Salesperson Data (replaces hardcoded zeros) =====
  const monthLabels = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

  // Per-BU monthly breakdown for the SELECTED year and COMPARE year
  const dynamicSalesPersonData = useMemo(() => {
    const out: Record<string, Record<string, Array<{ month: string; y2024: number; budget: number; y2025: number; variance: number }>>> = {}
    if (!salespersonRecords.length) return out
    const bus = ["PPA", "IIE", "IIS", "CPC", "LCA", "Other"]
    for (const bu of bus) {
      const current = getSalespersonsByBU(salespersonRecords, bu, selectedYear)
      const compare = compareYear ? getSalespersonsByBU(salespersonRecords, bu, compareYear) : []
      const compareMap = new Map(compare.map(p => [p.code, p]))
      const buMap: Record<string, Array<{ month: string; y2024: number; budget: number; y2025: number; variance: number }>> = {}
      for (const p of current) {
        const cmp = compareMap.get(p.code)
        const displayName = (p.name || "").split(" ")[0] || p.code
        buMap[displayName] = monthLabels.map((m, i) => {
          const y2025 = Math.round(p.monthlySales[i])
          const y2024 = Math.round(cmp?.monthlySales[i] || 0)
          const variance = y2024 > 0 ? +(((y2025 - y2024) / y2024) * 100).toFixed(1) : 0
          return { month: m, y2024, budget: 0, y2025, variance }
        })
      }
      // Also include compare-only persons (left team) so they show as zero current
      for (const p of compare) {
        const displayName = (p.name || "").split(" ")[0] || p.code
        if (buMap[displayName]) continue
        buMap[displayName] = monthLabels.map((m, i) => {
          const y2024 = Math.round(p.monthlySales[i])
          return { month: m, y2024, budget: 0, y2025: 0, variance: y2024 > 0 ? -100 : 0 }
        })
      }
      if (Object.keys(buMap).length) out[bu] = buMap
    }
    return out
  }, [salespersonRecords, selectedYear, compareYear])

  // Per-BU summary rows for "By Sales" table
  const dynamicTeamBySalesData = useMemo(() => {
    const out: Record<string, Array<{ name: string; decActual: number; decBudget: number; decVar: number; dec2024: number; dec2024Var: number; budget2025: number; ytdActual: number; ytdBudget: number; ytdVar: number; ytd2024: number; ytd2024Var: number; grossProfit: number; marginPct: number }>> = {}
    if (!salespersonRecords.length) return out
    const bus = ["PPA", "IIE", "IIS", "CPC", "LCA", "Other"]
    for (const bu of bus) {
      const current = getSalespersonsByBU(salespersonRecords, bu, selectedYear)
      const compare = compareYear ? getSalespersonsByBU(salespersonRecords, bu, compareYear) : []
      const compareMap = new Map(compare.map(p => [p.code, p]))
      if (!current.length && !compare.length) continue
      const allCodes = new Set([...current.map(p => p.code), ...compare.map(p => p.code)])
      out[bu] = Array.from(allCodes).map(code => {
        const p = current.find(x => x.code === code)
        const cmp = compareMap.get(code)
        const decIdx = 11 // December
        const decActual = Math.round(p?.monthlySales[decIdx] || 0)
        const dec2024 = Math.round(cmp?.monthlySales[decIdx] || 0)
        const ytdActual = Math.round(p?.ytdSales || 0)
        const ytd2024 = Math.round(cmp?.ytdSales || 0)
        const name = ((p?.name || cmp?.name || code).split(" ")[0] || code).toUpperCase()
        return {
          name,
          decActual, decBudget: 0,
          decVar: dec2024 > 0 ? +(((decActual - dec2024) / dec2024) * 100).toFixed(1) : 0,
          dec2024,
          dec2024Var: dec2024 > 0 ? +(((decActual - dec2024) / dec2024) * 100).toFixed(1) : 0,
          budget2025: 0,
          ytdActual, ytdBudget: 0,
          ytdVar: ytd2024 > 0 ? +(((ytdActual - ytd2024) / ytd2024) * 100).toFixed(1) : 0,
          ytd2024,
          ytd2024Var: ytd2024 > 0 ? +(((ytdActual - ytd2024) / ytd2024) * 100).toFixed(1) : 0,
          grossProfit: Math.round(p?.ytdGrossProfit || 0),
          marginPct: p?.marginPct || 0,
        }
      }).sort((a, b) => b.ytdActual - a.ytdActual)
    }
    return out
  }, [salespersonRecords, selectedYear, compareYear])

  const dynamicTeamTotals = useMemo(() => {
    const out: Record<string, { decActual: number; decBudget: number; decVar: number; dec2024: number; dec2024Var: number; budget2025: number; ytdActual: number; ytdBudget: number; ytdVar: number; ytd2024: number; ytd2024Var: number }> = {}
    for (const [bu, rows] of Object.entries(dynamicTeamBySalesData)) {
      const decActual = rows.reduce((s, r) => s + r.decActual, 0)
      const dec2024 = rows.reduce((s, r) => s + r.dec2024, 0)
      const ytdActual = rows.reduce((s, r) => s + r.ytdActual, 0)
      const ytd2024 = rows.reduce((s, r) => s + r.ytd2024, 0)
      out[bu] = {
        decActual, decBudget: 0,
        decVar: dec2024 > 0 ? +(((decActual - dec2024) / dec2024) * 100).toFixed(1) : 0,
        dec2024,
        dec2024Var: dec2024 > 0 ? +(((decActual - dec2024) / dec2024) * 100).toFixed(1) : 0,
        budget2025: 0,
        ytdActual, ytdBudget: 0,
        ytdVar: ytd2024 > 0 ? +(((ytdActual - ytd2024) / ytd2024) * 100).toFixed(1) : 0,
        ytd2024,
        ytd2024Var: ytd2024 > 0 ? +(((ytdActual - ytd2024) / ytd2024) * 100).toFixed(1) : 0,
      }
    }
    return out
  }, [dynamicTeamBySalesData])

  // Dynamic salesPeople per team (overrides hardcoded teamSummary[bu].salesPeople)
  const dynamicSalesPeople = useMemo(() => {
    const out: Record<string, string[]> = {}
    for (const [bu, persons] of Object.entries(dynamicSalesPersonData)) {
      out[bu] = Object.keys(persons)
    }
    return out
  }, [dynamicSalesPersonData])


  // Compute month range from period selectors
  const monthRange = useMemo(() => {
    if (timePeriod === "year") return { from: 1, to: 12 }
    if (timePeriod === "quarter") {
      const start = (selectedQuarter - 1) * 3 + 1
      return { from: start, to: start + 2 }
    }
    return { from: selectedMonth, to: selectedMonth }
  }, [timePeriod, selectedQuarter, selectedMonth])

  // Fetch real customer data from master CSV with month range filtering
  const { data: apiData } = useSWR<APIResponse>(
    `sales-${selectedYear}-${compareYear}-${monthRange.from}-${monthRange.to}`,
    () => fetchTopCustomers(selectedYear, compareYear || undefined, monthRange.from, monthRange.to) as unknown as Promise<APIResponse>
  )

  // Compute business unit summary from API data per selected year
  const businessUnitSummary = buNames.map(name => {
    const entryPrimary = apiData?.revenueByBU?.find(b => b.name === name)
    const entryCompare = apiData?.yCompare?.revenueByBU?.find((b: { name: string; value: number }) => b.name === name)
    const ytdPrimary = entryPrimary?.value || 0
    const ytdCompare = entryCompare?.value || 0
    const varianceY = ytdCompare > 0 ? +((( ytdPrimary - ytdCompare) / ytdCompare) * 100).toFixed(1) : 0
    return { name, ytd2025: ytdPrimary, budget: 0, ytd2024: ytdCompare, varianceY, varianceB: 0, color: buColorMap[name] || "#6b7280" }
  })

  // Build topCustomersByTeam from API data
  const topCustomersByTeam: Record<string, Array<{ name: string; ytdSales: number; ytd2024: number; variance: number; isKeyAccount: boolean; creditTerm: number; lastOrder: string; pctOfTeam: number }>> = {}
  if (apiData?.topCustomersByBU) {
    // API returns: topCustomersByBU: { PPA: [...], IIE: [...], IIS: [...], CPC: [...], LCA: [...], Other: [...] }
    const buToTeamKeys: Record<string, string[]> = {
      PPA: ["PPA"],
      IIE: ["IIE"],
      IIS: ["IIS"],
      CPC: ["CPC"],
      LCA: ["LCA"],
      Other: ["Other"],
    }

    // Build a lookup for compare year customer sales per BU
    const custCompareByBU: Record<string, Record<string, number>> = {}
    if (apiData.yCompare?.topCustomersByBU) {
      for (const [bu, customers] of Object.entries(apiData.yCompare.topCustomersByBU)) {
        custCompareByBU[bu] = {}
        for (const c of (customers as Array<{ name: string; ytdSales: number }>)) {
          custCompareByBU[bu][c.name] = c.ytdSales
        }
      }
    }

    // Map each BU to the team key(s) used in the UI
    for (const [bu, customers] of Object.entries(apiData.topCustomersByBU)) {
      const teamKeys = buToTeamKeys[bu] || [bu]
      const mapped = customers.map(c => {
        const salesCompare = custCompareByBU[bu]?.[c.name] || 0
        const variance = salesCompare > 0 ? +(((c.ytdSales - salesCompare) / salesCompare) * 100).toFixed(1) : 0
        return {
          name: c.name,
          ytdSales: c.ytdSales,
          ytd2024: salesCompare,
          variance,
          isKeyAccount: c.pctOfTeam >= 10,
          creditTerm: 30,
          lastOrder: "Dec 2025",
          pctOfTeam: c.pctOfTeam,
        }
      })
      for (const key of teamKeys) {
        topCustomersByTeam[key] = mapped
      }
    }
    // Build consolidated = all customers merged from both years, sorted by ytdSales
    const allCustomers2025: Record<string, number> = {}
    const allCustomersCompare: Record<string, number> = {}
    for (const customers of Object.values(apiData.topCustomersByBU)) {
      for (const c of customers) {
        allCustomers2025[c.name] = (allCustomers2025[c.name] || 0) + c.ytdSales
      }
    }
    if (apiData.yCompare?.topCustomersByBU) {
      for (const customers of Object.values(apiData.yCompare.topCustomersByBU)) {
        for (const c of (customers as Array<{ name: string; ytdSales: number }>)) {
          allCustomersCompare[c.name] = (allCustomersCompare[c.name] || 0) + c.ytdSales
        }
      }
    }
    const totalRev = apiData.totalRevenue || 1
    topCustomersByTeam["consolidated"] = Object.entries(allCustomers2025)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, ytdSales]) => {
        const salesCompare = allCustomersCompare[name] || 0
        const variance = salesCompare > 0 ? +(((ytdSales - salesCompare) / salesCompare) * 100).toFixed(1) : 0
        return {
          name,
          ytdSales,
          ytd2024: salesCompare,
          variance,
          isKeyAccount: (ytdSales / totalRev * 100) >= 5,
          creditTerm: 30,
          lastOrder: "Dec 2025",
          pctOfTeam: +((ytdSales / totalRev) * 100).toFixed(1),
        }
      })
  }

  // Map UI team key -> API BU name (now 1:1 since keys are consistent)
  const teamToBU: Record<string, string> = {
    PPA: "PPA", IIE: "IIE", IIS: "IIS", CPC: "CPC", LCA: "LCA", Other: "Other"
  }

  const monthNamesEN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

  // Build monthly data from API (monthlyByBU for per-team, monthly for consolidated)
  const getTeamData = () => {
    const buKey = teamToBU[selectedTeam] || "Other"

    // Build 2025 monthly per BU from API's monthlyByBU
    const api2025 = selectedTeam === "consolidated"
      ? apiData?.monthly
      : apiData?.monthlyByBU?.[buKey]

    // Build compare year monthly
    const apiCompare = selectedTeam === "consolidated"
      ? apiData?.yCompare?.monthly
      : apiData?.yCompare?.monthlyByBU?.[buKey]

    // If API data available, build from it
    if (api2025 && api2025.length === 12) {
      return monthNamesEN.map((name, idx) => {
        const revPrimary = selectedTeam === "consolidated"
          ? (apiData?.monthly?.[idx]?.revenue || 0)
          : (api2025[idx]?.revenue || 0)
        const revCompare = selectedTeam === "consolidated"
          ? ((apiData?.monthly?.[idx] as any)?.revenueCompare || apiCompare?.[idx]?.revenue || 0)
          : (apiCompare?.[idx]?.revenue || 0)
        return {
          month: name,
          sales2025: revPrimary,
          sales2024: revCompare,
          budget2025: 0,
          varianceY: 0,
          varianceB: 0,
        }
      })
    }

    // Fallback to empty
    return emptyMonthlyData
  }

  // Get team summary with real YTD from API, respecting selectedYear
  const getTeamSummary = () => {
    const revPrimary = apiData?.totalRevenue || 0
    const revCompare = apiData?.yCompare?.totalRevenue || 0

    if (selectedTeam === "consolidated") {
      const varY = revCompare > 0 ? `${(((revPrimary - revCompare) / revCompare) * 100).toFixed(1)}%` : "N/A"
      return { name: "Consolidated", ytd: revPrimary, budget: 0, y2024: revCompare, varY, varB: "N/A", color: "#6366f1" }
    }

    const base = teamSummary[selectedTeam] || teamSummary["PPA"]
    const buKey = teamToBU[selectedTeam] || "Other"

    const buEntryPrimary = apiData?.revenueByBU?.find(b => b.name === buKey)
    const buEntryCompare = apiData?.yCompare?.revenueByBU?.find((b: { name: string; value: number }) => b.name === buKey)
    const valPrimary = buEntryPrimary?.value || 0
    const valCompare = buEntryCompare?.value || 0

    const varY = valCompare > 0 ? `${(((valPrimary - valCompare) / valCompare) * 100).toFixed(1)}%` : "N/A"
    return { ...base, ytd: valPrimary, y2024: valCompare, varY }
  }

  // Get month indices based on time period
  const getMonthRange = (): [number, number] => {
    if (timePeriod === "year") return [0, 11] // Jan-Dec
    if (timePeriod === "quarter") {
      const start = (selectedQuarter - 1) * 3
      return [start, start + 2] // e.g. Q1=[0,2], Q2=[3,5], Q3=[6,8], Q4=[9,11]
    }
    return [selectedMonth - 1, selectedMonth - 1] // single month
  }

  // Filter team data by time period
  const getFilteredTeamData = () => {
    const allData = getTeamData()
    const [start, end] = getMonthRange()
    return allData.slice(start, end + 1)
  }

  // Recalculate summary for filtered period
  const getFilteredSummary = () => {
    const base = getTeamSummary()
    const filtered = getFilteredTeamData()
    const periodSales = filtered.reduce((sum, m) => sum + m.sales2025, 0)
    const periodSales2024 = filtered.reduce((sum, m) => sum + (m.sales2024 || 0), 0)

    // Build period label
    let periodLabel = ""
    if (timePeriod === "year") {
      periodLabel = `Full Year ${selectedYear}`
    } else if (timePeriod === "quarter") {
      periodLabel = `Q${selectedQuarter}/${selectedYear}`
    } else {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
      periodLabel = `${monthNames[selectedMonth - 1]} ${selectedYear}`
    }

    const varY = periodSales2024 > 0 ? `${(((periodSales - periodSales2024) / periodSales2024) * 100).toFixed(1)}%` : "N/A"

    return { ...base, ytd: periodSales, y2024: periodSales2024, varY, periodLabel }
  }

  // Recalculate cumulative for filtered period (both 2025 and 2024)
  const getFilteredTeamDataWithCumulative = () => {
    const filtered = getFilteredTeamData()
    let cum2025 = 0
    let cum2024 = 0
    return filtered.map(m => {
      cum2025 += m.sales2025
      cum2024 += m.sales2024 || 0
      return { ...m, cumulative2025: cum2025, cumulative2024: cum2024 }
    })
  }

  // Get person chart data
  const getPersonChartData = () => {
    const dynBU = dynamicSalesPersonData[selectedTeam]
    if (selectedPerson && dynBU && dynBU[selectedPerson]) return dynBU[selectedPerson]
    if (!selectedPerson || !salesPersonData[selectedTeam]) return []
    return salesPersonData[selectedTeam][selectedPerson] || []
  }

  // Get product chart data
  const getProductChartData = () => {
    if (!selectedProduct || !productData[selectedTeam]) return []
    return productData[selectedTeam][selectedProduct] || []
  }

  // Get filtered customers - uses team key directly (consolidated has its own merged list)
  const getFilteredCustomers = () => {
    const customers = topCustomersByTeam[selectedTeam] || []
    if (customerTypeFilter === "key") return customers.filter(c => c.isKeyAccount)
    if (customerTypeFilter === "regular") return customers.filter(c => !c.isKeyAccount)
    return customers
  }

  // Reset drill-down when team changes
  const handleTeamChange = (team: string) => {
    setSelectedTeam(team)
    setDrillDownView("none")
    setSelectedPerson("")
    setSelectedProduct("")
    setCustomerTypeFilter("all")
  }

  // Resolve data sources: prefer dynamic CSV-backed data, fall back to static placeholders
  const activeSalesPeople: string[] =
    dynamicSalesPeople[selectedTeam] && dynamicSalesPeople[selectedTeam].length
      ? dynamicSalesPeople[selectedTeam]
      : (teamSummary[selectedTeam]?.salesPeople || [])
  const activeSalesPersonData = dynamicSalesPersonData[selectedTeam] || salesPersonData[selectedTeam] || {}
  const activeTeamBySalesData = dynamicTeamBySalesData[selectedTeam] || teamBySalesData[selectedTeam]
  const activeTeamTotals = dynamicTeamTotals[selectedTeam] || teamTotals[selectedTeam]

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{t("sales.title")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("sales.subtitle")} {selectedYear}{compareYear ? ` vs ${compareYear}` : ""}</p>
          </div>
          <Button variant="outline" size="sm" className="bg-transparent" onClick={() => {
            const summary = getFilteredSummary()
            const monthlyDataExport = getTeamData()
            exportSalesData({
              selectedYear,
              compareYear,
              teamName: selectedTeam === "consolidated" ? "Consolidated" : selectedTeam,
              summary: { ytd: summary.ytd, y2024: summary.y2024, varY: summary.varY },
              monthlyData: monthlyDataExport,
              customers: getFilteredCustomers(),
              buSummary: businessUnitSummary,
            })
          }}>
            <Download className="h-4 w-4 mr-2" />
            {t("common.export_excel")}
          </Button>
        </div>

        {/* Main 4 Tabs (Consolidate merged into Monitoring) */}
        <Tabs defaultValue="monitoring" className="space-y-6">
          <TabsList className="grid w-full max-w-5xl grid-cols-6">
            <TabsTrigger value="monitoring" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              {t("sales.monitoring")}
            </TabsTrigger>
            <TabsTrigger value="revenue" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              {t("sales.by_team")}
            </TabsTrigger>
            <TabsTrigger value="salespersons" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              {language === "th" ? "พนักงานขาย" : "Salespersons"}
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              {t("sales.top_customers")}
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              {t("sales.top_products")}
            </TabsTrigger>
            <TabsTrigger value="product-group" className="flex items-center gap-2">
              <PieChart className="h-4 w-4" />
              {language === "th" ? "กลุ่มสินค้า" : "Product Group"}
            </TabsTrigger>
          </TabsList>

          {/* ===================== TAB 1: MONITORING ===================== */}
          <TabsContent value="monitoring" className="space-y-6">
            {/* Team Selector + Time Period Filter */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">{t("sales.select_team")}:</span>
                <Select value={selectedTeam} onValueChange={handleTeamChange}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                  <SelectItem value="consolidated">Consolidated ({t("common.all")})</SelectItem>
                  <SelectItem value="PPA">PPA {t("common.team")}</SelectItem>
                  <SelectItem value="IIE">IIE {t("common.team")}</SelectItem>
                  <SelectItem value="IIS">IIS {t("common.team")}</SelectItem>
                  <SelectItem value="CPC">CPC {t("common.team")}</SelectItem>
                  <SelectItem value="LCA">LCA {t("common.team")}</SelectItem>
                  </SelectContent>
                </Select>
                {/* Year Filter: Base (old) → Current (new) */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Base:</span>
                  <Select value={compareYear?.toString() || "none"} onValueChange={(v) => setCompareYear(v === "none" ? null : parseInt(v))}>
                    <SelectTrigger size="sm" className="w-[80px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {[...availableYears].reverse().filter(y => y !== selectedYear).map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {compareYear && <span className="text-xs text-muted-foreground">→</span>}
                  <span className="text-xs text-muted-foreground">{compareYear ? "" : "Year:"}</span>
                  <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                    <SelectTrigger size="sm" className="w-[80px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[...availableYears].reverse().map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Time Period Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-muted-foreground">{language === "th" ? "ช่วงเวลา:" : "Period:"}</span>
                <div className="flex gap-1 rounded-lg border bg-muted/40 p-1">
                  <Button
                    variant={timePeriod === "year" ? "default" : "ghost"}
                    size="sm"
                    className={`h-7 text-xs ${timePeriod !== "year" ? "bg-transparent" : ""}`}
                    onClick={() => setTimePeriod("year")}
                  >
                    {language === "th" ? "ทั้งปี" : "Full Year"}
                  </Button>
                  <Button
                    variant={timePeriod === "quarter" ? "default" : "ghost"}
                    size="sm"
                    className={`h-7 text-xs ${timePeriod !== "quarter" ? "bg-transparent" : ""}`}
                    onClick={() => setTimePeriod("quarter")}
                  >
                    {language === "th" ? "รายไตรมาส" : "Quarterly"}
                  </Button>
                  <Button
                    variant={timePeriod === "month" ? "default" : "ghost"}
                    size="sm"
                    className={`h-7 text-xs ${timePeriod !== "month" ? "bg-transparent" : ""}`}
                    onClick={() => setTimePeriod("month")}
                  >
                    {language === "th" ? "รายเดือน" : "Monthly"}
                  </Button>
                </div>

                {/* Quarter selector */}
                {timePeriod === "quarter" && (
                  <div className="flex gap-1 rounded-lg border bg-muted/40 p-1">
                    {[1, 2, 3, 4].map(q => (
                      <Button
                        key={q}
                        variant={selectedQuarter === q ? "default" : "ghost"}
                        size="sm"
                        className={`h-7 text-xs px-3 ${selectedQuarter !== q ? "bg-transparent" : ""}`}
                        onClick={() => setSelectedQuarter(q)}
                      >
                        Q{q}
                      </Button>
                    ))}
                  </div>
                )}

                {/* Month selector */}
                {timePeriod === "month" && (
                  <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        { v: 1, en: "January", th: "มกราคม" },
                        { v: 2, en: "February", th: "กุมภาพันธ์" },
                        { v: 3, en: "March", th: "มีนาคม" },
                        { v: 4, en: "April", th: "เมษายน" },
                        { v: 5, en: "May", th: "พฤษภาคม" },
                        { v: 6, en: "June", th: "มิถุนายน" },
                        { v: 7, en: "July", th: "กรกฎาคม" },
                        { v: 8, en: "August", th: "สิงหาคม" },
                        { v: 9, en: "September", th: "กันยายน" },
                        { v: 10, en: "October", th: "ตุลาคม" },
                        { v: 11, en: "November", th: "พฤศจิกายน" },
                        { v: 12, en: "December", th: "ธันวาคม" },
                      ].map(m => (
                        <SelectItem key={m.v} value={m.v.toString()}>{language === "th" ? m.th : m.en}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              {/* Sales 2025 */}
              <Card className="border-l-4 border-l-emerald-500">
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? `ยอดขาย ${selectedYear}` : `Sales ${selectedYear}`} - {getFilteredSummary().periodLabel}</CardDescription>
                  <CardTitle className="text-2xl">{formatValue(getFilteredSummary().ytd)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{t("common.thousand_baht")}</p>
                </CardContent>
              </Card>
              {/* Sales 2024 (same period) */}
              <Card className="border-l-4 border-l-slate-400">
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? `ยอดขาย ${compareYear || selectedYear - 1}` : `Sales ${compareYear || selectedYear - 1}`} ({language === "th" ? "ช่วงเดียวกัน" : "same period"})</CardDescription>
                  <CardTitle className="text-2xl">{formatValue(getFilteredSummary().y2024)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{t("common.thousand_baht")}</p>
                </CardContent>
              </Card>
              {/* YoY Growth */}
              <Card className="border-l-4 border-l-blue-500">
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? "เติบโต YoY" : "YoY Growth"}</CardDescription>
                  <CardTitle className="text-2xl">
                    {(() => {
                      const s = getFilteredSummary()
                      if (s.y2024 > 0) {
                        const diff = s.ytd - s.y2024
                        const pct = ((diff / s.y2024) * 100).toFixed(1)
                        return (
                          <span className={diff >= 0 ? "text-green-600" : "text-red-600"}>
                            {diff >= 0 ? "+" : ""}{pct}%
                          </span>
                        )
                      }
                      return <span className="text-muted-foreground">N/A</span>
                    })()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {language === "th" ? "เทียบปีก่อน" : "vs previous year"} | {formatValue(getFilteredSummary().ytd - getFilteredSummary().y2024)} {language === "th" ? "ผลต่าง" : "diff"}
                  </p>
                </CardContent>
              </Card>
              {/* Avg/Month */}
              <Card className="border-l-4 border-l-amber-500">
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? "ค่าเฉลี่ย/เดือน" : "Avg/Month"}</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatValue(Math.round(getFilteredSummary().ytd / Math.max(getFilteredTeamData().length, 1)))}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {getFilteredTeamData().length} {language === "th" ? "เดือน" : "months"} |
                    {compareYear || selectedYear - 1}: {formatValue(Math.round(getFilteredSummary().y2024 / Math.max(getFilteredTeamData().length, 1)))}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Main Chart */}
            <Card>
              <CardHeader>
                <CardTitle>{getFilteredSummary().name} Sales Review - {getFilteredSummary().periodLabel}</CardTitle>
                <CardDescription>{language === "th" ? `เปรียบเทียบยอดขาย ${selectedYear} vs ${compareYear || selectedYear - 1} รายเดือน (แท่ง) และยอดสะสม (เส้น)` : `${selectedYear} vs ${compareYear || selectedYear - 1} Monthly sales (bar) and cumulative revenue (line)`}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={getFilteredTeamDataWithCumulative()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                      formatter={(value: number) => formatValue(value)}
                    />
                    <Legend />
                    <Bar yAxisId="left" dataKey="sales2024" fill="#94a3b8" name={`Sales ${compareYear || selectedYear - 1}`} />
                    <Bar yAxisId="left" dataKey="budget2025" fill="#3b82f6" name={`Budget ${selectedYear}`} />
                    <Bar yAxisId="left" dataKey="sales2025" fill="#10b981" name={`Sales ${selectedYear}`} />
                    <Line yAxisId="right" type="monotone" dataKey="cumulative2024" stroke="#64748b" strokeWidth={2} name={`Cum. ${compareYear || selectedYear - 1}`} dot={{ r: 3 }} />
                    <Line yAxisId="right" type="monotone" dataKey="cumulative2025" stroke="#059669" strokeWidth={3} name={`Cum. ${selectedYear}`} dot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* All Team Breakdown - shown when consolidated */}
            {selectedTeam === "consolidated" && (
              <div className="grid gap-4 md:grid-cols-4">
                {businessUnitSummary.map((unit) => (
                  <Card key={unit.name} className="cursor-pointer hover:ring-2 hover:ring-primary transition-all" onClick={() => handleTeamChange(unit.name)}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardDescription>{unit.name} Team</CardDescription>
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: unit.color }} />
                      </div>
                      <CardTitle className="text-2xl">{formatValue(unit.ytd2025)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget:</span>
                          <span>{formatValue(unit.budget)}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div className="h-2 rounded-full" style={{ width: `${Math.min((unit.ytd2025 / unit.budget) * 100, 100)}%`, backgroundColor: unit.color }} />
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <Badge variant={unit.varianceY >= 0 ? "default" : "destructive"} className="text-xs">
                              {unit.varianceY >= 0 ? "+" : ""}{unit.varianceY}% vs {compareYear || selectedYear - 1}
                          </Badge>
                          <Badge variant={unit.varianceB >= 0 ? "default" : "destructive"} className="text-xs">
                            {unit.varianceB >= 0 ? "+" : ""}{unit.varianceB}% vs Budget
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Consolidated: Revenue by Business Unit Donut */}
            {selectedTeam === "consolidated" && (
              <Card>
                <CardHeader>
                  <CardTitle>Revenue by Business Unit</CardTitle>
                  <CardDescription>{language === "th" ? `สัดส่วนรายได้ตามหน่วยธุรกิจ ปี ${selectedYear}` : `Revenue share by business unit ${selectedYear}`}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={businessUnitSummary.filter(b => b.ytd2025 > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="ytd2025"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {businessUnitSummary.filter(b => b.ytd2025 > 0).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`${formatValue(value)}`, `Revenue ${selectedYear}`]} />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Per-Team: 4 breakdown charts (Customer / Supplier / Product / Sale Person) */}
            {selectedTeam !== "consolidated" && (
              <div className="grid gap-4 md:grid-cols-2">
                {/* Top Customers Chart */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {language === "th" ? "ลูกค้า" : "Top Customers"}
                    </CardTitle>
                    <CardDescription className="text-xs">YTD {selectedYear}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart
                        data={(topCustomersByTeam[selectedTeam] || []).slice(0, 5).map(c => ({ name: c.name.length > 12 ? `${c.name.slice(0, 12)}...` : c.name, sales: c.ytdSales, pct: c.pctOfTeam }))}
                        layout="vertical"
                        margin={{ left: 5, right: 10, top: 5, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => formatValue(v)} />
                        <YAxis dataKey="name" type="category" width={95} tick={{ fontSize: 9 }} />
                        <Tooltip formatter={(value: number, name: string) => [name === "pct" ? `${value}%` : formatValue(value), name === "pct" ? "% Team" : `YTD ${selectedYear}`]} />
                        <Bar dataKey="sales" fill="#3b82f6" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Top Suppliers Chart */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      {language === "th" ? "ซัพพลายเออร์" : "Top Suppliers"}
                    </CardTitle>
                    <CardDescription className="text-xs">YTD {selectedYear}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {teamSuppliersData.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-12">{language === "th" ? "ไม่มีข้อมูล" : "No data"}</p>
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                          data={teamSuppliersData.map(s => ({ name: s.name.length > 14 ? `${s.name.slice(0, 14)}...` : s.name, current: s.current, previous: s.previous }))}
                          layout="vertical"
                          margin={{ left: 5, right: 10, top: 5, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => formatValue(v / 1000)} />
                          <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 9 }} />
                          <Tooltip formatter={(value: number) => formatValue(value / 1000)} />
                          <Bar dataKey="current" fill="#10b981" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                          {compareYear && <Bar dataKey="previous" fill="#cbd5e1" name={`YTD ${compareYear}`} radius={[0, 4, 4, 0]} />}
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                {/* Products - real product group data */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <PieChart className="h-4 w-4" />
                      {language === "th" ? "สินค้า (กลุ่มสินค้า)" : "Products (Product Group)"}
                    </CardTitle>
                    <CardDescription className="text-xs">YTD {selectedYear}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {teamProductGroupsData.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-12">{language === "th" ? "ไม่มีข้อมูล" : "No data"}</p>
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                          data={teamProductGroupsData.map(g => ({ name: g.name.length > 14 ? `${g.name.slice(0, 14)}...` : g.name, current: g.current, previous: g.previous }))}
                          layout="vertical"
                          margin={{ left: 5, right: 10, top: 5, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => formatValue(v / 1000)} />
                          <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 9 }} />
                          <Tooltip formatter={(value: number) => formatValue(value / 1000)} />
                          <Bar dataKey="current" fill="#8b5cf6" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                          {compareYear && <Bar dataKey="previous" fill="#cbd5e1" name={`YTD ${compareYear}`} radius={[0, 4, 4, 0]} />}
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                {/* Sales Person Chart */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {language === "th" ? "พนักงานขาย" : "Sales Persons"}
                    </CardTitle>
                    <CardDescription className="text-xs">YTD {selectedYear}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart
                        data={activeSalesPeople.map(person => {
                          const personMonths = activeSalesPersonData[person] || []
                          const ytd2025 = personMonths.reduce((s, m) => s + m.y2025, 0)
                          const ytd2024 = personMonths.reduce((s, m) => s + m.y2024, 0)
                          return { name: person.length > 10 ? `${person.slice(0, 10)}...` : person, sales: ytd2025, prev: ytd2024 }
                        })}
                        layout="vertical"
                        margin={{ left: 5, right: 10, top: 5, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(value: number) => formatValue(value)} />
                        <Bar dataKey="sales" fill="#f59e0b" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                        <Bar dataKey="prev" fill="#cbd5e1" name={`YTD ${compareYear || selectedYear - 1}`} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Variance Table - 2025 vs 2024 */}
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? `ตารางเปรียบเทียบยอดขาย ${selectedYear} vs ${compareYear || selectedYear - 1}` : `Sales Comparison ${selectedYear} vs ${compareYear || selectedYear - 1}`} - {getFilteredSummary().periodLabel}</CardTitle>
                <CardDescription>{language === "th" ? "วิเคราะห์ส่วนต่างรายเดือน เทียบปีก่อน" : "Monthly variance analysis vs previous year"}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40">
                        <th className="text-left py-2.5 px-3 font-semibold">{language === "th" ? "เดือน" : "Month"}</th>
                        <th className="text-right py-2.5 px-3 font-semibold text-slate-500">{compareYear || selectedYear - 1}</th>
                        <th className="text-right py-2.5 px-3 font-semibold text-emerald-600">{selectedYear}</th>
                        <th className="text-right py-2.5 px-3 font-semibold">{language === "th" ? "ผลต่าง" : "Diff"}</th>
                        <th className="text-right py-2.5 px-3 font-semibold">% YoY</th>
                        <th className="text-right py-2.5 px-3 font-semibold text-slate-500">{language === "th" ? `สะสม ${compareYear || selectedYear - 1}` : `Cum. ${compareYear || selectedYear - 1}`}</th>
                        <th className="text-right py-2.5 px-3 font-semibold text-emerald-600">{language === "th" ? `สะสม ${selectedYear}` : `Cum. ${selectedYear}`}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredTeamDataWithCumulative().map((row, idx) => {
                        const diff = row.sales2025 - (row.sales2024 || 0)
                        const yoyPct = row.sales2024 > 0 ? ((diff / row.sales2024) * 100).toFixed(1) : "-"
                        return (
                          <tr key={row.month} className={idx % 2 === 0 ? "bg-muted/20" : ""}>
                            <td className="py-2 px-3 font-medium">{row.month}</td>
                            <td className="text-right py-2 px-3 text-slate-500">{formatValue(row.sales2024 || 0)}</td>
                            <td className="text-right py-2 px-3 font-semibold">{formatValue(row.sales2025)}</td>
                            <td className={`text-right py-2 px-3 font-medium ${diff >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {diff >= 0 ? "+" : ""}{formatValue(diff)}
                            </td>
                            <td className="text-right py-2 px-3">
                              {yoyPct !== "-" ? (
                                <span className={`font-semibold ${parseFloat(yoyPct) >= 0 ? "text-green-600" : "text-red-600"}`}>
                                  {parseFloat(yoyPct) >= 0 ? "+" : ""}{yoyPct}%
                                </span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="text-right py-2 px-3 text-slate-400">{formatValue(row.cumulative2024 || 0)}</td>
                            <td className="text-right py-2 px-3 text-muted-foreground">{formatValue(row.cumulative2025)}</td>
                          </tr>
                        )
                      })}
                      {/* Total row */}
                      {getFilteredTeamDataWithCumulative().length > 1 && (() => {
                        const s = getFilteredSummary()
                        const totalDiff = s.ytd - s.y2024
                        const totalPct = s.y2024 > 0 ? ((totalDiff / s.y2024) * 100).toFixed(1) : "-"
                        return (
                          <tr className="border-t-2 font-bold bg-muted/50">
                            <td className="py-2.5 px-3">{language === "th" ? "รวม" : "Total"}</td>
                            <td className="text-right py-2.5 px-3 text-slate-500">{formatValue(s.y2024)}</td>
                            <td className="text-right py-2.5 px-3">{formatValue(s.ytd)}</td>
                            <td className={`text-right py-2.5 px-3 ${totalDiff >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {totalDiff >= 0 ? "+" : ""}{formatValue(totalDiff)}
                            </td>
                            <td className="text-right py-2.5 px-3">
                              {totalPct !== "-" ? (
                                <span className={parseFloat(totalPct) >= 0 ? "text-green-600" : "text-red-600"}>
                                  {parseFloat(totalPct) >= 0 ? "+" : ""}{totalPct}%
                                </span>
                              ) : "-"}
                            </td>
                            <td className="text-right py-2.5 px-3" />
                            <td className="text-right py-2.5 px-3" />
                          </tr>
                        )
                      })()}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===================== TAB 2: BY TEAM (DRILL-DOWN) ===================== */}
          <TabsContent value="revenue" className="space-y-6">
            {/* Back Button when in drill-down mode */}
            {drillDownView !== "none" && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  setDrillDownView("none")
                  setSelectedPerson("")
                  setSelectedProduct("")
                }}
                className="bg-transparent"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {language === "th" ? "กลับไปเลือกทีม" : "Back to Team"}
              </Button>
            )}

            {/* Step 1: Team Overview */}
            {drillDownView === "none" && (
              <>
                {/* Team Summary Cards - Clickable */}
                <div className="grid gap-4 md:grid-cols-4">
                  {businessUnitSummary.map((unit) => (
                    <Card 
                      key={unit.name} 
                      className={`cursor-pointer transition-all hover:ring-2 hover:ring-primary ${selectedTeam === unit.name ? "ring-2 ring-primary" : ""}`}
                      onClick={() => setSelectedTeam(unit.name)}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardDescription>{unit.name} Team</CardDescription>
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: unit.color }} />
                        </div>
                        <CardTitle className="text-2xl">{formatValue(unit.ytd2025)}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Budget:</span>
                            <span>{formatValue(unit.budget)}</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="h-2 rounded-full"
                              style={{
                                width: `${Math.min((unit.ytd2025 / unit.budget) * 100, 100)}%`,
                                backgroundColor: unit.color
                              }}
                            />
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            <Badge variant={unit.varianceY >= 0 ? "default" : "destructive"} className="text-xs">
                              {unit.varianceY >= 0 ? "+" : ""}{unit.varianceY}% vs {compareYear || selectedYear - 1}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Selected Team Actions */}
                {selectedTeam !== "consolidated" && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        {selectedTeam} Team - Drill Down
                      </CardTitle>
                      <CardDescription>{language === "th" ? "เลือกดูรายละเอียดตาม Customer / Supplier / Product / Sale Person" : "Select to view details by Customer / Supplier / Product / Sale Person"}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {/* 1. Customer */}
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col gap-2 bg-transparent"
                          onClick={() => {
                            setDrillDownView("customer")
                            setCustomerTypeFilter("all")
                          }}
                        >
                          <Users className="h-8 w-8 text-cyan-600" />
                          <span>{language === "th" ? "Customer" : "Customer"}</span>
                          <span className="text-xs text-muted-foreground">
                            ({topCustomersByTeam[selectedTeam]?.length || 0} {language === "th" ? "ราย" : "customers"})
                          </span>
                        </Button>
                        {/* 2. Supplier */}
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col gap-2 bg-transparent"
                          onClick={() => setDrillDownView("supplier")}
                        >
                          <BarChart3 className="h-8 w-8 text-orange-600" />
                          <span>{language === "th" ? "Supplier" : "Supplier"}</span>
                          <span className="text-xs text-muted-foreground">
                            ({suppliersByTeam[selectedTeam]?.length || 0} {language === "th" ? "ราย" : "suppliers"})
                          </span>
                        </Button>
                        {/* 3. Product */}
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col gap-2 bg-transparent"
                          onClick={() => {
                            setDrillDownView("product")
                            const products = teamSummary[selectedTeam]?.products || []
                            if (products.length > 0) setSelectedProduct(products[0])
                          }}
                        >
                          <PieChart className="h-8 w-8 text-green-600" />
                          <span>{language === "th" ? "Product" : "Product"}</span>
                          <span className="text-xs text-muted-foreground">
                            ({teamSummary[selectedTeam]?.products?.length || 0} {language === "th" ? "กลุ่ม" : "groups"})
                          </span>
                        </Button>
                        {/* 4. Sale Person */}
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col gap-2 bg-transparent"
                          onClick={() => {
                            setDrillDownView("person")
                            const people = activeSalesPeople
                            if (people.length > 0) setSelectedPerson(people[0])
                          }}
                        >
                          <Users className="h-8 w-8 text-blue-600" />
                          <span>{language === "th" ? "Sale Person" : "Sale Person"}</span>
                          <span className="text-xs text-muted-foreground">
                            ({activeSalesPeople.length} {language === "th" ? "คน" : "people"})
                          </span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

              </>
            )}

            {/* Step 2: By Sales Person */}
            {drillDownView === "person" && (
              <>
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
<CardTitle>{selectedTeam} Team - {t("sales.by_person")}</CardTitle>
                      <CardDescription>{language === "th" ? "เลือกพนักงานเพื่อดูกราฟยอดขายรายเดือน" : "Select person to view monthly sales chart"}</CardDescription>
                      </div>
                      <Select value={selectedPerson} onValueChange={setSelectedPerson}>
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder={language === "th" ? "เลือกพนักงาน" : "Select Person"} />
                        </SelectTrigger>
                        <SelectContent>
                          {activeSalesPeople.map((person) => (
                            <SelectItem key={person} value={person}>{person}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Sales Person List */}
                    <div className="grid gap-2 md:grid-cols-4 mb-6">
                      {activeSalesPeople.map((person) => {
                        const personData = activeSalesPersonData[person] || []
                        const total = personData.reduce((sum, d) => sum + d.y2025, 0)
                        return (
                          <Button
                            key={person}
                            variant={selectedPerson === person ? "default" : "outline"}
                            className={`flex flex-col h-auto py-3 ${selectedPerson !== person ? "bg-transparent" : ""}`}
                            onClick={() => setSelectedPerson(person)}
                          >
                            <span className="font-medium">{person}</span>
                            <span className="text-xs opacity-80">{formatBaht(total)}</span>
                          </Button>
                        )
                      })}
                    </div>

                    {/* Person Chart */}
                    {selectedPerson && getPersonChartData().length > 0 && (
                      <>
                        <h4 className="font-semibold mb-4 text-center text-lg">{selectedPerson.toUpperCase()}</h4>
                        <ResponsiveContainer width="100%" height={350}>
                          <BarChart data={getPersonChartData()}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatBaht(v)} />
                            <Tooltip
                              contentStyle={{ backgroundColor: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                              formatter={(value: number) => formatBaht(value)}
                            />
                            <Legend />
                            <Bar dataKey="y2024" fill="#c2410c" name={`${compareYear || selectedYear - 1}`} />
                            <Bar dataKey="budget" fill="#fb923c" name="BUDGET" />
                            <Bar dataKey="y2025" fill="#fed7aa" name={`${selectedYear}`} />
                          </BarChart>
                        </ResponsiveContainer>
                        {/* Variance Row with Arrows */}
                        <div className="flex justify-around mt-2 text-xs">
                          {getPersonChartData().map((item) => (
                            <div key={item.month} className="text-center flex flex-col items-center">
                              {item.variance >= 0 ? (
                                <TrendingUp className="h-4 w-4 text-green-600" />
                              ) : (
                                <TrendingDown className="h-4 w-4 text-red-600" />
                              )}
                              <span className={`font-bold ${item.variance >= 0 ? "text-green-600" : "text-red-600"}`}>
                                {item.variance > 0 ? "+" : ""}{item.variance}%
                              </span>
                            </div>
                          ))}
                        </div>
                        
                        {/* Data Table Below Chart - Like the image */}
                        <div className="mt-4 overflow-x-auto border rounded-lg">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-muted/50 border-b">
                                <th className="text-left py-2 px-3 font-semibold w-24"></th>
                                {getPersonChartData().map((item) => (
                                  <th key={item.month} className="text-right py-2 px-2 font-semibold">{item.month}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b">
                                <td className="py-2 px-3 font-medium flex items-center gap-2">
                                  <span className="w-3 h-3 rounded" style={{ backgroundColor: "#c2410c" }}></span>
                                  {compareYear || selectedYear - 1}
                                </td>
                                {getPersonChartData().map((item) => (
                                  <td key={item.month} className="text-right py-2 px-2">{formatBaht(item.y2024)}</td>
                                ))}
                              </tr>
                              <tr className="border-b">
                                <td className="py-2 px-3 font-medium flex items-center gap-2">
                                  <span className="w-3 h-3 rounded" style={{ backgroundColor: "#fb923c" }}></span>
                                  BUDGET
                                </td>
                                {getPersonChartData().map((item) => (
                                  <td key={item.month} className="text-right py-2 px-2">{formatBaht(item.budget)}</td>
                                ))}
                              </tr>
                              <tr>
                                <td className="py-2 px-3 font-medium flex items-center gap-2">
                                  <span className="w-3 h-3 rounded" style={{ backgroundColor: "#fed7aa" }}></span>
                                  {selectedYear}
                                </td>
                                {getPersonChartData().map((item) => (
                                  <td key={item.month} className="text-right py-2 px-2">{formatBaht(item.y2025)}</td>
                                ))}
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Team Summary Table - By Sales (Dynamic for all teams) */}
                {activeTeamBySalesData && (
                  <Card>
                    <CardHeader>
                      <CardTitle>{selectedTeam} TEAM - {t("sales.summary_by_sales")}</CardTitle>
                      <CardDescription>{language === "th" ? `ยอดขายแยกตามพนักงานและ YTD ${selectedYear}` : `Sales by person and YTD ${selectedYear}`}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border">
                          <thead>
                            <tr className="bg-yellow-100">
                              <th rowSpan={2} className="text-left py-2 px-3 font-semibold border">Name</th>
                              <th colSpan={5} className="text-center py-2 px-2 font-semibold border bg-yellow-200">MONTHLY</th>
                              <th rowSpan={2} className="text-center py-2 px-2 font-semibold border bg-green-200">Budget<br/>{selectedYear}</th>
                              <th colSpan={7} className="text-center py-2 px-2 font-semibold border bg-yellow-200">YTD</th>
                            </tr>
                            <tr className="bg-yellow-100">
                              <th className="text-right py-1 px-2 border bg-yellow-50">Actual</th>
                              <th className="text-right py-1 px-2 border bg-yellow-50">Budget</th>
                              <th className="text-right py-1 px-2 border bg-green-50">ΔE</th>
                              <th className="text-right py-1 px-2 border bg-yellow-50">{compareYear || selectedYear - 1}</th>
                              <th className="text-right py-1 px-2 border bg-green-50">ΔE</th>
                              <th className="text-right py-1 px-2 border bg-yellow-50">Actual</th>
                              <th className="text-right py-1 px-2 border bg-yellow-50">Budget</th>
                              <th className="text-right py-1 px-2 border bg-green-50">ΔE</th>
                              <th className="text-right py-1 px-2 border bg-yellow-50">{compareYear || selectedYear - 1}</th>
                              <th className="text-right py-1 px-2 border bg-green-50">ΔE</th>
                              <th className="text-right py-1 px-2 border bg-emerald-50">{language === "th" ? "กำไรขั้นต้น" : "Gross Profit"}</th>
                              <th className="text-right py-1 px-2 border bg-emerald-50">Margin%</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="bg-blue-50">
                              <td colSpan={14} className="py-1 px-3 font-semibold text-blue-700 border">BY SALES</td>
                            </tr>
                            {activeTeamBySalesData.map((person, idx) => {
                              const gp = (person as { grossProfit?: number }).grossProfit ?? 0
                              const mp = (person as { marginPct?: number }).marginPct ?? 0
                              return (
                                <tr key={person.name} className={idx % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-gray-50 hover:bg-gray-100"}>
                                  <td className="py-2 px-3 font-medium border">{person.name}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.decActual)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.decBudget)}</td>
                                  <td className={`text-right py-2 px-2 border ${person.decVar > 0 ? "text-green-600" : "text-red-600"}`}>{Math.abs(person.decVar)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.dec2024)}</td>
                                  <td className={`text-right py-2 px-2 border ${person.dec2024Var > 0 ? "text-green-600" : "text-red-600"}`}>{Math.abs(person.dec2024Var)}</td>
                                  <td className="text-right py-2 px-2 border bg-green-50 font-semibold">{formatValue(person.budget2025)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.ytdActual)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.ytdBudget)}</td>
                                  <td className={`text-right py-2 px-2 border ${person.ytdVar > 0 ? "text-green-600" : "text-red-600"}`}>{Math.abs(person.ytdVar)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(person.ytd2024)}</td>
                                  <td className={`text-right py-2 px-2 border ${person.ytd2024Var > 0 ? "text-green-600" : "text-red-600"}`}>{Math.abs(person.ytd2024Var)}</td>
                                  <td className="text-right py-2 px-2 border bg-emerald-50">{formatValue(gp)}</td>
                                  <td className="text-right py-2 px-2 border bg-emerald-50 font-medium">{mp.toFixed(1)}%</td>
                                </tr>
                              )
                            })}
                            {activeTeamTotals && (() => {
                              const totalGP = activeTeamBySalesData.reduce((s, p) => s + ((p as { grossProfit?: number }).grossProfit ?? 0), 0)
                              const totalMargin = activeTeamTotals.ytdActual > 0 ? (totalGP / activeTeamTotals.ytdActual) * 100 : 0
                              return (
                                <tr className="bg-yellow-100 font-bold">
                                  <td className="py-2 px-3 border">Total {selectedTeam}</td>
                                  <td className="text-right py-2 px-2 border text-red-700">{formatValue(activeTeamTotals.decActual)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(activeTeamTotals.decBudget)}</td>
                                  <td className="text-right py-2 px-2 border">{Math.abs(activeTeamTotals.decVar)}</td>
                                  <td className="text-right py-2 px-2 border">{formatValue(activeTeamTotals.dec2024)}</td>
                                  <td className="text-right py-2 px-2 border">{Math.abs(activeTeamTotals.dec2024Var)}</td>
                                  <td className="text-right py-2 px-2 border bg-green-200">{formatValue(activeTeamTotals.budget2025)}</td>
                                  <td className="text-right py-2 px-2 border text-red-700">{formatValue(activeTeamTotals.ytdActual)}</td>
                                  <td className="text-right py-2 px-2 border text-red-700">{formatValue(activeTeamTotals.ytdBudget)}</td>
                                  <td className="text-right py-2 px-2 border text-red-700">{Math.abs(activeTeamTotals.ytdVar)}</td>
                                  <td className="text-right py-2 px-2 border text-blue-700">{formatValue(activeTeamTotals.ytd2024)}</td>
                                  <td className="text-right py-2 px-2 border text-red-600">{Math.abs(activeTeamTotals.ytd2024Var)}</td>
                                  <td className="text-right py-2 px-2 border bg-emerald-100 text-emerald-800">{formatValue(totalGP)}</td>
                                  <td className="text-right py-2 px-2 border bg-emerald-100 text-emerald-800">{totalMargin.toFixed(1)}%</td>
                                </tr>
                              )
                            })()}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {/* Step 2: By Product - redirect to Top Products tab */}
            {drillDownView === "product" && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PieChart className="h-5 w-5" />
                      {selectedTeam} Team - {t("sales.by_product")}
                    </CardTitle>
                    <CardDescription>{language === "th" ? "ดูรายละเอียดสินค้าขายดีที่แท็บ Top Products" : "See Top Products tab for detailed product analysis"}</CardDescription>
                  </CardHeader>
                  <CardContent>
<TopProductsTab selectedTeam={selectedTeam} />
                  </CardContent>
                </Card>
              </>
            )}

            {/* Step 2: By Supplier */}
            {drillDownView === "supplier" && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      {selectedTeam} Team - {language === "th" ? "Supplier" : "Suppliers"}
                    </CardTitle>
                    <CardDescription>{language === "th" ? "รายชื่อ Supplier หลักและยอดซื้อ YTD" : "Key suppliers and YTD purchase volume"}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border">
                        <thead>
                          <tr className="bg-muted/50">
                            <th className="text-center py-3 px-2 font-semibold border w-12">#</th>
                            <th className="text-left py-3 px-3 font-semibold border">{language === "th" ? "ชื่อ Supplier" : "Supplier Name"}</th>
                            <th className="text-right py-3 px-3 font-semibold border w-28">YTD {selectedYear}</th>
                            <th className="text-right py-3 px-3 font-semibold border w-28">YTD {compareYear || selectedYear - 1}</th>
                            <th className="text-right py-3 px-2 font-semibold border w-20">%Var</th>
                            <th className="text-center py-3 px-2 font-semibold border w-24">Lead Time</th>
                            <th className="text-center py-3 px-2 font-semibold border w-24">Payment</th>
                            <th className="text-center py-3 px-3 font-semibold border w-28">Last PO</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(suppliersByTeam[selectedTeam] || []).map((supplier, idx) => (
                            <tr key={supplier.name} className={idx % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-gray-50 hover:bg-gray-100"}>
                              <td className="text-center py-3 px-2 border font-medium">{supplier.rank}</td>
                              <td className="py-3 px-3 border font-medium">{supplier.name}</td>
                              <td className="text-right py-3 px-3 border font-semibold">{formatValue(supplier.ytdPurchase)}</td>
                              <td className="text-right py-3 px-3 border text-muted-foreground">{formatValue(supplier.ytd2024)}</td>
                              <td className={`text-right py-3 px-2 border font-semibold ${supplier.variance >= 0 ? "text-green-600" : "text-red-600"}`}>
                                {supplier.variance >= 0 ? "+" : ""}{supplier.variance}%
                              </td>
                              <td className="text-center py-3 px-2 border">{supplier.leadTime} {language === "th" ? "วัน" : "days"}</td>
                              <td className="text-center py-3 px-2 border">{supplier.paymentTerm} {language === "th" ? "วัน" : "days"}</td>
                              <td className="text-center py-3 px-3 border text-muted-foreground text-xs">{supplier.lastPO}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Supplier Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>{language === "th" ? "เปรียบเทียบยอดซื้อ Supplier" : "Supplier Purchase Comparison"}</CardTitle>
                    <CardDescription>YTD {selectedYear} vs YTD {compareYear || selectedYear - 1}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart
                        data={suppliersByTeam[selectedTeam]?.slice(0, 10)}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={110} />
                        <Tooltip formatter={(value: number) => formatValue(value)} />
                        <Legend />
                        <Bar dataKey="ytdPurchase" fill="#f59e0b" name={`YTD ${selectedYear}`} />
                        <Bar dataKey="ytd2024" fill="#94a3b8" name={`YTD ${compareYear || selectedYear - 1}`} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Step 2: By Customer */}
            {drillDownView === "customer" && (
              <>
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          {selectedTeam} Team - {language === "th" ? "Customer" : "Customers"}
                        </CardTitle>
                        <CardDescription>{language === "th" ? "รายชื่อลูกค้าและยอดขาย YTD - กรองตามประเภทลูกค้า" : "Customer list and YTD sales - filter by customer type"}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">{language === "th" ? "ประเภท:" : "Type:"}</span>
                        <div className="flex gap-1">
                          <Button
                            variant={customerTypeFilter === "all" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCustomerTypeFilter("all")}
                            className={customerTypeFilter !== "all" ? "bg-transparent" : ""}
                          >
                            {language === "th" ? "ทั้งหมด" : "All"}
                          </Button>
                          <Button
                            variant={customerTypeFilter === "key" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCustomerTypeFilter("key")}
                            className={customerTypeFilter !== "key" ? "bg-transparent" : ""}
                          >
                            Key Account
                          </Button>
                          <Button
                            variant={customerTypeFilter === "regular" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCustomerTypeFilter("regular")}
                            className={customerTypeFilter !== "regular" ? "bg-transparent" : ""}
                          >
                            Regular
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border">
                        <thead>
                          <tr className="bg-muted/50">
                            <th className="text-center py-3 px-2 font-semibold border w-10">#</th>
                            <th className="text-left py-3 px-3 font-semibold border">{language === "th" ? "ชื่อลูกค้า" : "Customer Name"}</th>
                            <th className="text-right py-3 px-3 font-semibold border w-28">YTD {selectedYear}</th>
                            <th className="text-right py-3 px-2 font-semibold border w-20">% {language === "th" ? "ทีม" : "Team"}</th>
                            <th className="text-center py-3 px-2 font-semibold border w-20">{language === "th" ? "ประเภท" : "Type"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getFilteredCustomers().slice(0, 10).map((customer, idx) => (
                            <tr key={customer.name} className={idx % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-gray-50 hover:bg-gray-100"}>
                              <td className="text-center py-2.5 px-2 border font-medium text-muted-foreground">{idx + 1}</td>
                              <td className="py-2.5 px-3 border font-medium text-xs leading-tight" title={customer.name}>
                                {customer.name.length > 35 ? `${customer.name.slice(0, 35)}...` : customer.name}
                              </td>
                              <td className="text-right py-2.5 px-3 border font-semibold">{formatValue(customer.ytdSales)}</td>
                              <td className="text-right py-2.5 px-2 border">
                                <div className="flex items-center justify-end gap-1.5">
                                  <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(customer.pctOfTeam, 100)}%` }} />
                                  </div>
                                  <span className="text-xs font-semibold w-10 text-right">{customer.pctOfTeam}%</span>
                                </div>
                              </td>
                              <td className="text-center py-2.5 px-2 border">
                                {customer.isKeyAccount ? (
                                  <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-[10px] px-1.5">Key</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-gray-500 text-[10px] px-1.5">Regular</Badge>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {getFilteredCustomers().length === 0 && (
                      <p className="text-center text-muted-foreground py-8">{language === "th" ? "ไม่พบข้อมูลลูกค้าประเภทนี้" : "No customers found for this type"}</p>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>{language === "th" ? "Top 10 ลูกค้า - ยอดขาย" : "Top 10 Customers - Revenue"}</CardTitle>
                    <CardDescription>{selectedTeam === "consolidated" ? "All Teams" : `${selectedTeam} Team`} - YTD {selectedYear} ({language === "th" ? "หน่วย: พันบาท" : "'000 Baht"})</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart
                        data={getFilteredCustomers().slice(0, 10).map(c => ({
                          name: c.name.length > 18 ? `${c.name.slice(0, 18)}...` : c.name,
                          ytdSales: c.ytdSales,
                          pctOfTeam: c.pctOfTeam,
                        }))}
                        layout="vertical"
                        margin={{ top: 5, right: 60, left: 140, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => formatValue(v)} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={130} />
                        <Tooltip formatter={(value: number, name: string) => [name === "pctOfTeam" ? `${value}%` : formatValue(value), name === "pctOfTeam" ? "% of Team" : `YTD ${selectedYear}`]} />
                        <Bar dataKey="ytdSales" fill="#06b6d4" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* ===================== TAB 4: TOP CUSTOMERS ===================== */}
          <TabsContent value="customers" className="space-y-6">
            {/* Team Selector */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{language === "th" ? "เลือกทีม:" : "Select Team:"}</span>
                <Select value={selectedTeam} onValueChange={handleTeamChange}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                <SelectItem value="consolidated">All Teams (Consolidated)</SelectItem>
                <SelectItem value="PPA">PPA Team</SelectItem>
                <SelectItem value="IIE">IIE Team</SelectItem>
                <SelectItem value="IIS">IIS Team</SelectItem>
                <SelectItem value="CPC">CPC Team</SelectItem>
                <SelectItem value="LCA">LCA Team</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Customer Concentration Analysis */}
            {selectedTeam === "consolidated" && apiData?.top20 && (
              <CustomerConcentration
                customers={apiData.top20}
                totalRevenue={apiData.totalRevenue || 0}
                selectedYear={selectedYear}
              />
            )}

            {/* Summary KPIs */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? "จำนวนลูกค้า Top 10" : "Top 10 Customers"}</CardDescription>
                  <CardTitle className="text-2xl">{(topCustomersByTeam[selectedTeam] || []).length}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{selectedTeam === "consolidated" ? "All Teams" : `${selectedTeam} Team`}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>{language === "th" ? "ยอดขาย Top 10" : "Top 10 Revenue"}</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatValue((topCustomersByTeam[selectedTeam] || []).reduce((sum, c) => sum + c.ytdSales, 0))}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">YTD {selectedYear} ({language === "th" ? "พันบาท" : "'000 Baht"})</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Key Accounts</CardDescription>
                  <CardTitle className="text-2xl text-blue-600">
                    {(topCustomersByTeam[selectedTeam] || []).filter(c => c.isKeyAccount).length}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{language === "th" ? "ลูกค้าที่มียอดขาย >= 10% ของทีม" : ">= 10% of team revenue"}</p>
                </CardContent>
              </Card>
            </div>

            {/* Top Customers Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Top 10 Customers - {selectedTeam === "consolidated" ? "All Teams" : `${selectedTeam} Team`}
                </CardTitle>
                <CardDescription>{language === "th" ? "ข้อมูลจาก CSV - Bill-to Name x Shortcut Dimension 1 Code" : "From CSV - Bill-to Name x Shortcut Dimension 1 Code"}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-center py-3 px-2 font-semibold border w-10">#</th>
                        <th className="text-left py-3 px-3 font-semibold border">{language === "th" ? "ชื่อลูกค้า" : "Customer Name"}</th>
                        <th className="text-right py-3 px-3 font-semibold border w-28">YTD {selectedYear}</th>
                        <th className="text-right py-3 px-2 font-semibold border w-24">% {language === "th" ? "ของทีม" : "of Team"}</th>
                        <th className="text-center py-3 px-2 font-semibold border w-20">{language === "th" ? "ประเภท" : "Type"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(topCustomersByTeam[selectedTeam] || []).slice(0, 10).map((customer, idx) => (
                        <tr key={customer.name} className={idx % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-gray-50 hover:bg-gray-100"}>
                          <td className="text-center py-2.5 px-2 border font-medium text-muted-foreground">{idx + 1}</td>
                          <td className="py-2.5 px-3 border font-medium text-xs leading-tight" title={customer.name}>
                            {customer.name.length > 40 ? `${customer.name.slice(0, 40)}...` : customer.name}
                          </td>
                          <td className="text-right py-2.5 px-3 border font-semibold">{formatValue(customer.ytdSales)}</td>
                          <td className="text-right py-2.5 px-2 border">
                            <div className="flex items-center justify-end gap-1.5">
                              <div className="w-14 h-2 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(customer.pctOfTeam, 100)}%` }} />
                              </div>
                              <span className="text-xs font-semibold w-12 text-right">{customer.pctOfTeam}%</span>
                            </div>
                          </td>
                          <td className="text-center py-2.5 px-2 border">
                            {customer.isKeyAccount ? (
                              <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-[10px] px-1.5">Key</Badge>
                            ) : (
                              <Badge variant="outline" className="text-gray-500 text-[10px] px-1.5">Regular</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {(!topCustomersByTeam[selectedTeam] || topCustomersByTeam[selectedTeam].length === 0) && (
                  <p className="text-center text-muted-foreground py-8">{language === "th" ? "กำลังโหลดข้อมูล..." : "Loading data..."}</p>
                )}
              </CardContent>
            </Card>

            {/* Customer Performance Chart */}
            <Card>
              <CardHeader>
                <CardTitle>{language === "th" ? "Top 10 ลูกค้า - ยอดขาย" : "Top 10 Customers - Revenue"}</CardTitle>
                <CardDescription>{selectedTeam === "consolidated" ? "All Teams" : `${selectedTeam} Team`} - YTD {selectedYear}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={(topCustomersByTeam[selectedTeam] || []).slice(0, 10).map(c => ({
                      name: c.name.length > 18 ? `${c.name.slice(0, 18)}...` : c.name,
                      ytdSales: c.ytdSales,
                      pctOfTeam: c.pctOfTeam,
                    }))}
                    layout="vertical"
                    margin={{ top: 5, right: 60, left: 140, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => formatValue(v)} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={130} />
                    <Tooltip formatter={(value: number) => formatValue(value)} />
                    <Bar dataKey="ytdSales" fill="#3b82f6" name={`YTD ${selectedYear}`} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===================== TAB: SALESPERSONS ===================== */}
          <TabsContent value="salespersons" className="space-y-6">
            <SalespersonsTab />
          </TabsContent>

          {/* ===================== TAB 5: TOP PRODUCTS ===================== */}
          <TabsContent value="products" className="space-y-6">
            <TopProductsTab selectedTeam={selectedTeam} />
          </TabsContent>

          {/* ===================== TAB 6: PRODUCT GROUP ===================== */}
          <TabsContent value="product-group" className="space-y-6">
            <ProductGroupTab />
          </TabsContent>
        </Tabs>
      </div>
  )
}
