import { OnDemandBusClient } from "@/components/admin/on-demand-bus-client";
import { getDb } from "@/db";
import { getAdminOnDemandCatalog } from "@/lib/admin/admin-booking";
import { requireAdminPage } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function AdminOnDemandPage() {
  await requireAdminPage();
  const db = getDb();
  const catalog = await getAdminOnDemandCatalog(db);

  return (
    <OnDemandBusClient
      routes={catalog.routes}
      vehicles={catalog.vehicles}
      upcomingTrips={catalog.upcomingTrips}
    />
  );
}
