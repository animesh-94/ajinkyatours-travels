import { PricingAdminClient } from "@/components/admin/pricing-admin-client";
import { getAdminPricingData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const data = await getAdminPricingData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Dynamic Pricing Rules
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure low-inventory surges, festive multipliers, weekend
          surcharges, priority ordering, global surge cap, and preview live
          fares.
        </p>
      </div>

      <PricingAdminClient
        initialMaxSurgeBps={data.maxSurgeMultiplierBps}
        gstRateBps={data.gstRateBps}
        routes={data.routes}
        rules={data.rules}
      />
    </div>
  );
}

