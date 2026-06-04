import { Routes, Route, Navigate } from "react-router-dom";
// Preload CSV data as early as possible
import "@/lib/data-preloader";
import LoginPage from "@/src/pages/Login";
import DashboardPage from "@/src/pages/Dashboard";
import SalesPage from "@/src/pages/Sales";
import BalanceSheetPage from "@/src/pages/BalanceSheet";
import ProfitLossPage from "@/src/pages/ProfitLoss";
import InventoryAgingPage from "@/src/pages/InventoryAging";
import ARAgingPage from "@/src/pages/ARAging";
import TrendlinePage from "@/src/pages/Trendline";
import ExportPage from "@/src/pages/Export";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/dashboard/trendline" element={<TrendlinePage />} />
      <Route path="/dashboard/sales" element={<SalesPage />} />
      <Route path="/dashboard/balance-sheet" element={<BalanceSheetPage />} />
      <Route path="/dashboard/profit-loss" element={<ProfitLossPage />} />
      <Route path="/dashboard/inventory-aging" element={<InventoryAgingPage />} />
      <Route path="/dashboard/ar-aging" element={<ARAgingPage />} />
      <Route path="/dashboard/export" element={<ExportPage />} />
    </Routes>
  );
}
