import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { InventoryAgingModule } from "@/components/inventory-aging/inventory-aging-module";

export default function InventoryAgingPage() {
  return (
    <DashboardLayout>
      <InventoryAgingModule />
    </DashboardLayout>
  );
}
