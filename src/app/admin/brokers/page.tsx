import { BrokersAdminClient } from "@/components/admin/brokers-admin-client";
import { getAdminBrokersData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminBrokersPage() {
  const data = await getAdminBrokersData();

  return (
    <BrokersAdminClient
      initialDefaultBps={data.defaultCommissionBps}
      brokers={data.brokers}
    />
  );
}
