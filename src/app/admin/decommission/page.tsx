import { DecommissionWizard } from "@/components/admin/decommission-wizard";
import { getAdminDecommissionAndRefundsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminDecommissionPage() {
  const data = await getAdminDecommissionAndRefundsData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Vehicle Decommission & Refunds
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Preview impact before decommissioning a coach or car, execute
          atomic cancellations, and retry failed gateway refunds idempotently.
        </p>
      </div>

      <DecommissionWizard vehicles={data.vehicles} refunds={data.refunds} />
    </div>
  );
}

