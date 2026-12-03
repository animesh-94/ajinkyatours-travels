"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  createStaffUserAction,
  toggleUserActiveAction,
} from "@/actions/admin";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export interface AdminStaffUserRow {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: "ADMIN" | "BROKER";
  isActive: boolean;
  createdAtIso: string;
}

export interface AdminCustomerRow {
  phone: string;
  name: string;
  email: string;
  totalBookings: number;
  confirmedBookings: number;
  totalSpentPaise: number;
  lastBookingIso: string;
  history: Array<{
    pnr: string;
    routeName: string;
    status: string;
    amountPaise: number;
    createdAtIso: string;
  }>;
}

interface UsersAdminClientProps {
  staffUsers: AdminStaffUserRow[];
  customers: AdminCustomerRow[];
}

export function UsersAdminClient({
  staffUsers,
  customers,
}: UsersAdminClientProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"STAFF" | "CUSTOMERS">("STAFF");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedCustomer, setSelectedCustomer] =
    React.useState<AdminCustomerRow | null>(null);

  const [newName, setNewName] = React.useState("");
  const [newEmail, setNewEmail] = React.useState("");
  const [newPhone, setNewPhone] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createStaffUserAction({
        name: newName,
        email: newEmail,
        phone: newPhone,
        password: newPassword,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({ type: "ok", text: "Staff admin account created." });
        setCreateOpen(false);
        setNewName("");
        setNewEmail("");
        setNewPhone("");
        setNewPassword("");
        router.refresh();
      }
    });
  }

  function handleToggleActive(user: AdminStaffUserRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleUserActiveAction({
        userId: user.id,
        isActive: !user.isActive,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        router.refresh();
      }
    });
  }

  const staffColumns: DataTableColumn<AdminStaffUserRow>[] = [
    {
      key: "name",
      header: "Account",
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-foreground">{r.name}</p>
          <p className="text-xs text-muted-foreground">
            {r.email} · {r.phone}
          </p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortValue: (r) => r.role,
      render: (r) => (
        <Badge tone={r.role === "ADMIN" ? "neutral" : "amber"}>{r.role}</Badge>
      ),
    },
    {
      key: "status",
      header: "Access",
      render: (r) => (
        <Badge tone={r.isActive ? "emerald" : "rose"}>
          {r.isActive ? "Active" : "Suspended"}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Control",
      align: "right",
      render: (r) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={isPending}
          onClick={() => handleToggleActive(r)}
        >
          {r.isActive ? "Suspend" : "Activate"}
        </Button>
      ),
    },
  ];

  const customerColumns: DataTableColumn<AdminCustomerRow>[] = [
    {
      key: "name",
      header: "Pilgrim / Customer",
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-foreground">{r.name}</p>
          <p className="text-xs text-muted-foreground">
            {r.phone} · {r.email}
          </p>
        </div>
      ),
    },
    {
      key: "bookings",
      header: "Bookings",
      align: "right",
      sortValue: (r) => r.confirmedBookings,
      render: (r) => (
        <span className="text-xs tabular-nums text-foreground">
          {r.confirmedBookings} confirmed ({r.totalBookings} total)
        </span>
      ),
    },
    {
      key: "spent",
      header: "Lifetime Spend",
      align: "right",
      sortValue: (r) => r.totalSpentPaise,
      render: (r) => (
        <span className="text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(r.totalSpentPaise)}
        </span>
      ),
    },
    {
      key: "last",
      header: "Last Activity (IST)",
      align: "right",
      sortValue: (r) => r.lastBookingIso,
      render: (r) => (
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatIstDateTime(r.lastBookingIso)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={tab === "STAFF" ? "primary" : "secondary"}
            onClick={() => setTab("STAFF")}
          >
            Staff & Accounts ({staffUsers.length})
          </Button>
          <Button
            type="button"
            variant={tab === "CUSTOMERS" ? "primary" : "secondary"}
            onClick={() => setTab("CUSTOMERS")}
          >
            Customer Directory ({customers.length})
          </Button>
        </div>

        {tab === "STAFF" ? (
          <Button
            type="button"
            onClick={() => {
              setFeedback(null);
              setCreateOpen(true);
            }}
          >
            Add Operations Staff
          </Button>
        ) : null}
      </div>

      {feedback && !createOpen ? (
        <div
          className={
            feedback.type === "ok"
              ? "rounded-sm border border-emerald-700/35 bg-[var(--success-bg)] px-3 py-2 text-xs font-medium text-success"
              : "rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-danger"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {tab === "STAFF" ? (
        <DataTable
          rows={staffUsers}
          columns={staffColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search staff name, email, or phone..."
          matchesSearch={(row, q) =>
            [row.name, row.email, row.phone, row.role]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          filterOptions={[
            { value: "ADMIN", label: "Admin / Staff" },
            { value: "BROKER", label: "Broker Users" },
          ]}
          matchesFilter={(row, role) => row.role === role}
          emptyTitle="No staff accounts found"
          emptyDescription="Add operations staff or review partner login accounts here."
        />
      ) : (
        <DataTable
          rows={customers}
          columns={customerColumns}
          getRowId={(r) => r.phone}
          searchPlaceholder="Search customer name, phone, or email..."
          matchesSearch={(row, q) =>
            [row.name, row.phone, row.email].join(" ").toLowerCase().includes(q)
          }
          onRowClick={(row) => setSelectedCustomer(row)}
          emptyTitle="No customers yet"
          emptyDescription="Pilgrim customer profiles automatically aggregate here from confirmed and attempted bookings."
        />
      )}

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Operations Staff Account"
        subtitle="Grants Admin Console login access with audit logging."
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          {feedback ? (
            <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs text-danger">
              {feedback.text}
            </p>
          ) : null}
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Full Name
            </label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Sneha Kulkarni (Counter Desk)"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Work Email
            </label>
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="ops@ajinkyatours.com"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Phone Number
            </label>
            <Input
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="9822011223"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Initial Password (min 8 chars)
            </label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Creating..." : "Create staff account"}
          </Button>
        </form>
      </Drawer>

      <Drawer
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name ?? "Customer History"}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.phone} · ${selectedCustomer.email}`
            : undefined
        }
      >
        {selectedCustomer ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-sm border border-border bg-surface-raised p-3">
              <div>
                <p className="text-muted-foreground">Confirmed Bookings</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {selectedCustomer.confirmedBookings}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Lifetime Spend</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {formatInrFromPaise(selectedCustomer.totalSpentPaise)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wide text-muted-foreground">
                Booking History
              </h3>
              <ul className="space-y-2">
                {selectedCustomer.history.map((h) => (
                  <li
                    key={h.pnr}
                    className="flex items-center justify-between gap-2 rounded-sm border border-border p-3"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {h.pnr} · {h.routeName}
                      </p>
                      <p className="text-muted-foreground">
                        {formatIstDateTime(h.createdAtIso)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-foreground">
                        {formatInrFromPaise(h.amountPaise)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {h.status}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

