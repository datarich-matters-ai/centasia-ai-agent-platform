import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { BalanceSheetModule } from "@/components/balance-sheet/balance-sheet-module";

export default function BalanceSheetPage() {
  return (
    <DashboardLayout>
      <BalanceSheetModule />
    </DashboardLayout>
  );
}
