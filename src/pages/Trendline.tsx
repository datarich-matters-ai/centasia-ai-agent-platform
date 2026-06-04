import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { HistoricalTrendline } from "@/components/dashboard/historical-trendline";

export default function TrendlinePage() {
  return (
    <DashboardLayout>
      <HistoricalTrendline />
    </DashboardLayout>
  );
}
