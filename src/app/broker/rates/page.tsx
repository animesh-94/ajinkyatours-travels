import { EmptyState } from "@/components/ui/empty-state";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import {
  getBrokerEffectiveRateBps,
  getBrokerWholesaleRates,
} from "@/lib/broker/queries";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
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
          Wholesale Rate Sheet
        </h1>
        <p className="text-sm text-muted-foreground">
          Retail fare vs. your{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {formatCommissionPctFromBps(effectiveRateBps)}
          </span>{" "}
          commission and net wholesale equivalent on pre-GST fare.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No upcoming scheduled trips"
          description="Upcoming departures published by operations appear here with wholesale pricing."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-surface">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-accent-gold/50 bg-surface-raised text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Departure & Route</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3 text-right">Retail (Incl. GST)</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3 text-right">Wholesale Net</th>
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

