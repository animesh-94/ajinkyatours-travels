import { BrokerBookingsTable } from "@/components/broker/bookings-table";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { getBrokerBookings } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerBookingsPage() {
  const broker = await requireApprovedBrokerPage();
  const rows = await getBrokerBookings(getDb(), broker.brokerId);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
      <BrokerBookingsTable rows={rows} />
    </div>
  );
}
