import { FleetAdminClient } from "@/components/admin/fleet-admin-client";
import { getAdminFleetData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminFleetPage() {
  const data = await getAdminFleetData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Fleet, Routes & Schedules
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage Yatra circuit routes and stops, configure buses and private
          cars with validated seat layouts, and schedule trips.
        </p>
      </div>

      <FleetAdminClient
        routes={data.routes}
        vehicles={data.vehicles}
        trips={data.trips}
      />
    </div>
  );
}

