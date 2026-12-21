import { UsersAdminClient } from "@/components/admin/users-admin-client";
import { getAdminUsersAndCustomersData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const data = await getAdminUsersAndCustomersData();

  return (
    <UsersAdminClient
      staffUsers={data.staffUsers}
      customers={data.customers}
    />
  );
}
