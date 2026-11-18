import { BrokerBookClient } from "@/components/broker/broker-book-client";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { searchPublicTrips } from "@/lib/booking/queries";
import { getBrokerEffectiveRateBps } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerBookPage() {
  const broker = await requireApprovedBrokerPage();
  const db = getDb();
  const [trips, effectiveRateBps] = await Promise.all([
    searchPublicTrips(db, {
      city: "PUNE",
      vehicleType: "ALL",
      acType: "ALL",
    }),
    getBrokerEffectiveRateBps(db, broker.commissionRateBps),
  ]);

  return (
    <BrokerBookClient
      initialTrips={trips}
      effectiveRateBps={effectiveRateBps}
      walletBalancePaise={broker.walletBalancePaise}
    />
  );
}

