import { BookingsAdminClient } from "@/components/admin/bookings-admin-client";
import { getAdminBookingsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const data = await getAdminBookingsData();

  return <BookingsAdminClient bookings={data.bookings} />;
}
