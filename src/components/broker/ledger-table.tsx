"use client";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import type { BrokerLedgerRow } from "@/lib/broker/queries";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export function LedgerTable({ rows }: { rows: BrokerLedgerRow[] }) {
  const columns: DataTableColumn<BrokerLedgerRow>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (r) => r.createdAtIso,
      render: (r) => (
        <span className="text-sm tabular-nums text-text-secondary">
          {formatIstDateTime(r.createdAtIso)}
        </span>
      ),
    },
    {
      key: "type",
      header: "Entry",
      render: (r) => (
        <Badge
          tone={
            r.entryType === "EARNED"
              ? "emerald"
              : r.entryType === "REVERSED"
                ? "rose"
                : "neutral"
          }
        >
          {r.entryType}
        </Badge>
      ),
    },
    {
      key: "note",
      header: "Note",
      render: (r) => (
        <div>
          <p className="text-sm text-foreground">{r.note}</p>
          {r.rateBpsSnapshot !== null ? (
            <p className="text-xs tabular-nums text-muted-foreground">
              Rate snapshot: {formatCommissionPctFromBps(r.rateBpsSnapshot)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortValue: (r) => r.amountPaise,
      render: (r) => (
        <span className="font-bold tabular-nums text-foreground">
          {r.entryType === "EARNED" ? "+" : "-"}
          {formatInrFromPaise(r.amountPaise)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowId={(r) => r.id}
      searchPlaceholder="Search ledger notes..."
      matchesSearch={(r, q) => r.note.toLowerCase().includes(q)}
      filterOptions={[
        { value: "ALL", label: "All" },
        { value: "EARNED", label: "Earned" },
        { value: "REVERSED", label: "Reversed" },
        { value: "PAID", label: "Paid" },
      ]}
      matchesFilter={(r, f) => r.entryType === f}
      emptyTitle="No commission entries yet"
      emptyDescription="Confirmed bookings booked by you or with your referral code appear here."
    />
  );
}

