import { BrokerBookingsTable } from "@/components/broker/bookings-table";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { getBrokerBookings } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerBookingsPage() {
  const broker = await requireApprovedBrokerPage();
  const rows = await getBrokerBookings(getDb(), broker.brokerId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Broker Bookings</h1>
        <p className="text-sm text-muted-foreground">
          Portal bookings and customer bookings attributed with your referral code.
        </p>
      </div>
      <BrokerBookingsTable rows={rows} />
    </div>
  );
}

