import { DecommissionWizard } from "@/components/admin/decommission-wizard";
import { getAdminDecommissionAndRefundsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminDecommissionPage() {
  const data = await getAdminDecommissionAndRefundsData();

  return <DecommissionWizard vehicles={data.vehicles} refunds={data.refunds} />;
}
