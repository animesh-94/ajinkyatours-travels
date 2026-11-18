import { LedgerTable } from "@/components/broker/ledger-table";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { getBrokerLedger } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerLedgerPage() {
  const broker = await requireApprovedBrokerPage();
  const rows = await getBrokerLedger(getDb(), broker.brokerId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Commission Ledger
        </h1>
        <p className="text-sm text-muted-foreground">
          Append-only record of earned commissions, cancellation reversals, and payouts.
        </p>
      </div>
      <LedgerTable rows={rows} />
    </div>
  );
}

