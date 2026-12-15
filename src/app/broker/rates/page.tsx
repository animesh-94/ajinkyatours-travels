import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Partner Rate &amp; Commission Sheet
        </h1>
        <p className="text-sm text-muted-foreground">
          Official tariffs for all 3 Mumbai Ashtavinayak yatra routes. Every
          booking receives a{" "}
          <span className="font-semibold text-foreground">
            5% instant discount
          </span>{" "}
          plus a fixed{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {formatInrFromPaise(
              SITE_CONFIG.bookingRules.fixedBrokerCommissionPaise,
            )}
          </span>{" "}
          commission settled immediately via Razorpay Route (no hold).
        </p>
      </div>

      {/* Official Three-Route Brochure Tariff Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {MUMBAI_YATRA_PACKAGES.map((pkg) => (
          <section
            key={pkg.slug}
            className="space-y-3 rounded-md border border-border bg-surface p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  {pkg.cardTitle}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {pkg.scheduleBadge} · Stay: {pkg.hotelStaySummary} ·{" "}
                  {pkg.pickupCorridorSummary}
                </p>
              </div>
              <Badge tone="emerald">{pkg.routeCode}</Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-1.5 pr-2 font-semibold">Option</th>
                    <th className="py-1.5 px-2 text-right font-semibold">
                      Per Adult
                    </th>
                    <th className="py-1.5 px-2 text-right font-semibold">
                      3rd Person
                    </th>
                    <th className="py-1.5 pl-2 text-right font-semibold">
                      Child (3–8y)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {pkg.tiers.map((tier) => (
                    <tr key={tier.id}>
                      <td className="py-2 pr-2 font-semibold text-foreground">
                        {tier.roomTypeLabel}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-foreground">
                        {formatInrFromPaise(tier.perAdultPaise)}
                      </td>
                      <td className="py-2 px-2 text-right text-text-secondary">
                        {typeof tier.thirdPersonPaise === "number"
                          ? formatInrFromPaise(tier.thirdPersonPaise)
                          : "—"}
                      </td>
                      <td className="py-2 pl-2 text-right text-text-secondary">
                        {typeof tier.child3To8Paise === "number"
                          ? formatInrFromPaise(tier.child3To8Paise)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pkg.extraPolicies.length > 0 ? (
              <div className="space-y-1 rounded-sm bg-surface-raised p-2.5 text-xs text-text-secondary">
                {pkg.extraPolicies.map((pol) => (
                  <div key={pol.label} className="flex justify-between gap-2">
                    <span>{pol.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {formatInrFromPaise(pol.amountPaise)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ))}
      </div>

      {/* Live Scheduled Departures Table */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          Live Upcoming Departures
        </h2>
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
    </div>
  );
}
