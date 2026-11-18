import { BrokersAdminClient } from "@/components/admin/brokers-admin-client";
import { getAdminBrokersData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminBrokersPage() {
  const data = await getAdminBrokersData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Brokers & KYC Verification
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect partner KYC documents, approve or suspend accounts with
          reasons, set commission overrides, and record payouts.
        </p>
      </div>

      <BrokersAdminClient
        initialDefaultBps={data.defaultCommissionBps}
        brokers={data.brokers}
        pendingWalletTopups={data.pendingWalletTopups}
      />
    </div>
  );
}

