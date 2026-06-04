import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { ProfitLossModule } from "@/components/profit-loss/profit-loss-module";

export default function ProfitLossPage() {
  return (
    <DashboardLayout>
      <ProfitLossModule />
    </DashboardLayout>
  );
}
