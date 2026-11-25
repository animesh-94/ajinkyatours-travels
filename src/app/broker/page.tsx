import { BrokerPendingStatus } from "@/components/broker/broker-pending-status";
import { LedgerTable } from "@/components/broker/ledger-table";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { requireBrokerPage } from "@/lib/auth/guards";
import { getBrokerDashboardData } from "@/lib/broker/queries";
import { formatInrFromPaise } from "@/lib/money";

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
      label: "Fixed Commission",
      value: `${formatInrFromPaise(SITE_CONFIG.bookingRules.fixedBrokerCommissionPaise)} / booking`,
    },
    {
      label: "Razorpay Route",
      value: broker.razorpayAccountId ? "Instant Split" : "Setup Pending",
    },
    {
      label: "Commission This Month",
      value: formatInrFromPaise(data.earnedThisMonthPaise),
    },
    {
      label: "Confirmed Bookings",
      value: String(data.confirmedBookingsCount),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Broker Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Share your 5-character code{" "}
          <span className="font-mono font-bold text-foreground">
            {broker.referralCode}
          </span>{" "}
          or book directly for customers — fixed ₹500 commission settles
          immediately via Razorpay Route with no settlement hold.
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
          Recent Commission & Route Settlements
        </h2>
        <LedgerTable rows={data.recentLedger} />
      </section>
    </div>
  );
}
