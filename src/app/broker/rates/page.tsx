import { EmptyState } from "@/components/ui/empty-state";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import {
  getBrokerEffectiveRateBps,
  getBrokerWholesaleRates,
} from "@/lib/broker/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function BrokerRatesPage() {
  const broker = await requireApprovedBrokerPage();
  const db = getDb();
  const effectiveRateBps = await getBrokerEffectiveRateBps(
    db,
    broker.commissionRateBps,
  );
  const rows = await getBrokerWholesaleRates(db, effectiveRateBps);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Partner Rate &amp; Commission Sheet
        </h1>
        <p className="text-sm text-muted-foreground">
          Every Mumbai Ashtavinayak booking includes a{" "}
          <span className="font-semibold text-foreground">
            5% instant discount
          </span>{" "}
          for the customer plus a fixed{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {formatInrFromPaise(
              SITE_CONFIG.bookingRules.fixedBrokerCommissionPaise,
            )}
          </span>{" "}
          broker commission settled immediately via Razorpay Route (no hold).
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No upcoming scheduled trips"
          description="Upcoming departures published by operations appear here with fixed ₹500 Razorpay Route commission splits."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-surface">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-accent-gold/50 bg-surface-raised text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Departure &amp; Route</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3 text-right">
                  Customer Fare (5% Off + GST)
                </th>
                <th className="px-4 py-3 text-right">
                  Fixed Route Split (No Hold)
                </th>
                <th className="px-4 py-3 text-right">Net Operator Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-base">
              {rows.map((r) => (
                <tr key={r.tripId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">
                      {r.routeNameEn}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {formatIstDateTime(r.departureTimeIso)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-secondary">
                    {r.vehicleName} ({r.acType})
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-foreground">
                    {formatInrFromPaise(r.retailInclusivePaise)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-success">
                    {formatInrFromPaise(r.commissionPaise)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                    {formatInrFromPaise(r.wholesaleNetPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
