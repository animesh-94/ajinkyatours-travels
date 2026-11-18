import { BrokerWalletClient } from "@/components/broker/wallet-client";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import { getBrokerWalletData } from "@/lib/broker/queries";

export const dynamic = "force-dynamic";

export default async function BrokerWalletPage() {
  const broker = await requireApprovedBrokerPage();
  const data = await getBrokerWalletData(getDb(), broker.brokerId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Prepaid Wallet</h1>
        <p className="text-sm text-muted-foreground">
          Manage your advance balance, submit NEFT/UPI top-ups, and inspect every debit and refund.
        </p>
      </div>
      <BrokerWalletClient
        walletBalancePaise={data.walletBalancePaise}
        transactions={data.transactions}
        topupRequests={data.topupRequests}
      />
    </div>
  );
}

