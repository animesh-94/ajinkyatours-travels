import { LedgerTable } from "@/components/broker/ledger-table";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { getBrokerLedger } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerLedgerPage() {
  const broker = await requireApprovedBrokerPage();
  const rows = await getBrokerLedger(getDb(), broker.brokerId);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
      <LedgerTable rows={rows} />
    </div>
  );
}
