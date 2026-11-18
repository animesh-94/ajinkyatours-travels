import { BrokerPendingStatus } from "@/components/broker/broker-pending-status";
import { LedgerTable } from "@/components/broker/ledger-table";
import { getDb } from "@/db";
import { requireBrokerPage } from "@/lib/auth/guards";
import { getBrokerDashboardData } from "@/lib/broker/queries";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function BrokerDashboardPage() {
  const broker = await requireBrokerPage();

  if (broker.status !== "APPROVED") {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8">
        <BrokerPendingStatus broker={broker} />
      </div>
    );
  }

  const data = await getBrokerDashboardData(
    getDb(),
    broker.brokerId,
    broker.commissionRateBps,
  );

  const kpis = [
    {
      label: "Commission This Month",
      value: formatInrFromPaise(data.earnedThisMonthPaise),
    },
    {
      label: "Confirmed Bookings",
      value: String(data.confirmedBookingsCount),
    },
    {
      label: "Unpaid Commission",
      value: formatInrFromPaise(data.unpaidBalancePaise),
    },
    {
      label: "Assigned Rate",
      value: formatCommissionPctFromBps(data.effectiveRateBps),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Broker Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Commission earned, net payable balance, and recent ledger entries.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-md border border-border bg-surface p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {kpi.label}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          Recent Commission Ledger
        </h2>
        <LedgerTable rows={data.recentLedger} />
      </section>
    </div>
  );
}

