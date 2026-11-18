import { BookingsAdminClient } from "@/components/admin/bookings-admin-client";
import { getAdminBookingsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const data = await getAdminBookingsData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Bookings & Conductor Manifests
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect reservations and passenger manifests, export CSV trip sheets,
          or cancel bookings and issue refunds.
        </p>
      </div>

      <BookingsAdminClient bookings={data.bookings} />
    </div>
  );
}

