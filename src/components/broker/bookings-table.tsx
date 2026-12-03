"use client";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import type { BrokerBookingRow } from "@/lib/broker/queries";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export function BrokerBookingsTable({ rows }: { rows: BrokerBookingRow[] }) {
  const columns: DataTableColumn<BrokerBookingRow>[] = [
    {
      key: "seats",
      header: "Booked Seats",
      sortValue: (r) => r.seats.join(", "),
      render: (r) => (
        <div>
          <p className="font-mono text-sm font-bold tabular-nums text-foreground">
            {r.seats.length > 0 ? r.seats.join(", ") : "Package"}
          </p>
          <p className="text-xs text-muted-foreground">
            {r.channel === "BROKER_PORTAL" ? "Portal booking" : "Referral code"}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (r) => (
        <div>
          <p className="font-medium text-foreground">{r.customerName}</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {r.customerPhone}
          </p>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Route & Departure",
      sortValue: (r) => r.departureTimeIso,
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-foreground">{r.routeNameEn}</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {formatIstDateTime(r.departureTimeIso)}
          </p>
        </div>
      ),
    },
    {
      key: "commission",
      header: "Commission",
      align: "right",
      sortValue: (r) => r.commissionPaise,
      render: (r) => (
        <div className="text-right tabular-nums">
          <p className="font-semibold text-foreground">
            {formatInrFromPaise(r.commissionPaise)}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatCommissionPctFromBps(r.commissionRateBps)} snapshot
          </p>
        </div>
      ),
    },
    {
      key: "total",
      header: "Booking Total",
      align: "right",
      sortValue: (r) => r.totalAmountPaise,
      render: (r) => (
        <span className="font-bold tabular-nums text-foreground">
          {formatInrFromPaise(r.totalAmountPaise)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge
          tone={
            r.status === "CONFIRMED"
              ? "emerald"
              : r.status.includes("CANCEL") || r.status.includes("FAILED")
                ? "rose"
                : "amber"
          }
        >
          {r.status}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowId={(r) => r.id}
      searchPlaceholder="Search seats, customer, phone..."
      matchesSearch={(r, q) =>
        r.seats.join(" ").toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.includes(q)
      }
      filterOptions={[
        { value: "ALL", label: "All" },
        { value: "CONFIRMED", label: "Confirmed" },
        { value: "PENDING_PAYMENT", label: "Pending" },
        { value: "CANCELLED_BY_USER", label: "Cancelled" },
      ]}
      matchesFilter={(r, f) => r.status === f}
      emptyTitle="No attributed bookings yet"
      emptyDescription="Create a booking from Book for Customer or share your referral code."
    />
  );
}

