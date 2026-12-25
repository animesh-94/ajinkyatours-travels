import { AdminBookClient } from "@/components/admin/admin-book-client";
import { getDb } from "@/db";
import { listAdminBookableTripsAndHolds } from "@/lib/admin/admin-booking";
import { requireAdminPage } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function AdminBookPage() {
  await requireAdminPage();
  const db = getDb();
  const { trips, activeHolds } = await listAdminBookableTripsAndHolds(db);

  return (
    <AdminBookClient
      initialTrips={trips}
      initialActiveHolds={activeHolds}
    />
  );
}
