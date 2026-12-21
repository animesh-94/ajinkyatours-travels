import { FleetAdminClient } from "@/components/admin/fleet-admin-client";
import { getAdminFleetData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminFleetPage() {
  const data = await getAdminFleetData();

  return (
    <FleetAdminClient
      routes={data.routes}
      vehicles={data.vehicles}
      trips={data.trips}
    />
  );
}
