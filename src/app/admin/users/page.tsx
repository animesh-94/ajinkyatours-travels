import { UsersAdminClient } from "@/components/admin/users-admin-client";
import { getAdminUsersAndCustomersData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const data = await getAdminUsersAndCustomersData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Staff, Partners & Customer Directory
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage internal admin/operator accounts and review pilgrim customer
          booking histories.
        </p>
      </div>

      <UsersAdminClient
        staffUsers={data.staffUsers}
        customers={data.customers}
      />
    </div>
  );
}

