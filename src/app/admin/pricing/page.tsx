import { PricingAdminClient } from "@/components/admin/pricing-admin-client";
import { getAdminPricingData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const data = await getAdminPricingData();

  return (
    <PricingAdminClient
      initialMaxSurgeBps={data.maxSurgeMultiplierBps}
      gstRateBps={data.gstRateBps}
      routes={data.routes}
      rules={data.rules}
    />
  );
}
