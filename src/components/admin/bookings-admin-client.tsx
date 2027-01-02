"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Download, Printer } from "lucide-react";
import { adminCancelBookingAction } from "@/actions/admin";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { calculateCancellationQuote } from "@/lib/booking/cancellation-policy";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, formatIstDateTime, toIstDateKey } from "@/lib/time";

export interface AdminBookingRow {
  id: string;
  pnr: string;
  tripId: string;
  channel: "GUEST_WEB" | "BROKER_PORTAL" | "ADMIN_DESK";
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  totalAmountPaise: number;
  gstPaise: number;
  status: string;
  brokerAgencyName: string | null;
  brokerCommissionPaise: number | null;
  departureTimeIso: string;
  routeCode: string;
  routeName: string;
  vehicleName: string;
  registrationNumber: string;
  boardingStopName: string;
  droppingStopName: string;
  paymentStatus: string;
  gatewayPaymentId: string | null;
  refundStatus: string | null;
  refundAmountPaise: number | null;
  createdAtIso: string;
  passengers: Array<{
    id: string;
    seatNumber: string;
    passengerName: string;
    passengerAge: number;
    passengerGender: string;
    farePaise: number;
    isActive: boolean;
  }>;
}

interface BookingsAdminClientProps {
  bookings: AdminBookingRow[];
}

function bookingStatusTone(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "emerald" as const;
    case "PENDING_PAYMENT":
      return "amber" as const;
    default:
      return "rose" as const;
  }
}

export function BookingsAdminClient({ bookings }: BookingsAdminClientProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dateFilter, setDateFilter] = React.useState<string>("ALL");
  const [manifestTripId, setManifestTripId] = React.useState<string>("ALL");
  const [cancelFeeRupees, setCancelFeeRupees] = React.useState("0");
  const [cancelReason, setCancelReason] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selected = React.useMemo(
    () => bookings.find((b) => b.id === selectedId) ?? null,
    [bookings, selectedId],
  );

  const selectedQuote = React.useMemo(() => {
    if (!selected) return null;
    return calculateCancellationQuote({
      departureTime: selected.departureTimeIso,
      totalPaidPaise: selected.totalAmountPaise,
    });
  }, [selected]);

  React.useEffect(() => {
    if (selected) {
      const q = calculateCancellationQuote({
        departureTime: selected.departureTimeIso,
        totalPaidPaise: selected.totalAmountPaise,
      });
      setCancelFeeRupees((q.feePaise / 100).toFixed(0));
      setCancelReason(
        q.isWithinCutoff
          ? "Customer cancellation within 72h — non-refundable as per policy"
          : "Customer cancellation (>72h before departure) — 20% fee, 80% Razorpay refund",
      );
    } else {
      setCancelFeeRupees("0");
      setCancelReason("");
    }
    setFeedback(null);
  }, [selected]);

  const dateOptions = React.useMemo(() => {
    const map = new Map<string, { dateKey: string; label: string; count: number }>();
    for (const b of bookings) {
      const dk = toIstDateKey(b.departureTimeIso);
      const existing = map.get(dk);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(dk, {
          dateKey: dk,
          label: formatIstDate(b.departureTimeIso),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey),
    );
  }, [bookings]);

  const dateFilteredBookings = React.useMemo(() => {
    if (dateFilter === "ALL") return bookings;
    return bookings.filter(
      (b) => toIstDateKey(b.departureTimeIso) === dateFilter,
    );
  }, [bookings, dateFilter]);

  const tripOptions = React.useMemo(() => {
    const map = new Map<string, { id: string; label: string }>();
    for (const b of dateFilteredBookings) {
      if (!map.has(b.tripId)) {
        map.set(b.tripId, {
          id: b.tripId,
          label: `${b.routeCode} · ${formatIstDateTime(b.departureTimeIso)}`,
        });
      }
    }
    return Array.from(map.values());
  }, [dateFilteredBookings]);

  const manifestBookings = React.useMemo(() => {
    const base =
      manifestTripId === "ALL"
        ? dateFilteredBookings
        : dateFilteredBookings.filter((b) => b.tripId === manifestTripId);
    return base.filter((b) => b.status === "CONFIRMED");
  }, [dateFilteredBookings, manifestTripId]);

  function handleDownloadManifestCsv() {
    const header = [
      "Seat",
      "Passenger Name",
      "Age",
      "Gender",
      "Phone",
      "Route",
      "Vehicle",
      "Departure (IST)",
      "Boarding",
      "Dropping",
      "Channel",
      "Total Paid (INR)",
      "Payment Ref",
    ];
    const lines = [header.join(",")];

    for (const b of manifestBookings) {
      const paxList =
        b.passengers.length > 0
          ? b.passengers
          : [
              {
                id: b.id,
                seatNumber: "PKG",
                passengerName: b.customerName,
                passengerAge: 0,
                passengerGender: "-",
                farePaise: b.totalAmountPaise,
                isActive: true,
              },
            ];
      for (const pax of paxList) {
        const row = [
          pax.seatNumber,
          pax.passengerName,
          String(pax.passengerAge || ""),
          pax.passengerGender,
          b.customerPhone,
          b.routeCode,
          b.registrationNumber,
          formatIstDateTime(b.departureTimeIso),
          b.boardingStopName,
          b.droppingStopName,
          b.channel,
          (b.totalAmountPaise / 100).toFixed(2),
          b.gatewayPaymentId ?? b.paymentStatus,
        ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`);
        lines.push(row.join(","));
      }
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      manifestTripId === "ALL"
        ? "ajinkya-conductor-manifest-all.csv"
        : `ajinkya-manifest-${manifestTripId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleAdminCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    const feeRupees = Number.parseFloat(cancelFeeRupees || "0");
    if (Number.isNaN(feeRupees) || feeRupees < 0) {
      setFeedback({ type: "err", text: "Cancellation fee cannot be negative." });
      return;
    }

    startTransition(async () => {
      const res = await adminCancelBookingAction({
        bookingId: selected.id,
        cancellationFeePaise: Math.round(feeRupees * 100),
        reason: cancelReason,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Booking cancelled. Refund of ${formatInrFromPaise(res.refundAmountPaise)} (${res.refundStatus ?? "settled"}).`,
        });
        router.refresh();
      }
    });
  }

  const columns: DataTableColumn<AdminBookingRow>[] = [
    {
      key: "customer",
      header: "Customer & Seats",
      sortValue: (row) => row.customerName,
      render: (row) => (
        <div>
          <p className="font-semibold text-foreground">
            {row.customerName}
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {row.customerPhone} · Seats:{" "}
            {row.passengers.map((p) => p.seatNumber).join(", ") || "Package"}
          </p>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Departure",
      sortValue: (row) => row.departureTimeIso,
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-foreground">{row.routeCode}</p>
          <p className="tabular-nums text-muted-foreground">
            {formatIstDateTime(row.departureTimeIso)}
          </p>
        </div>
      ),
    },
    {
      key: "seats",
      header: "Seats / Channel",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-foreground">
            {row.passengers.map((p) => p.seatNumber).join(", ") || "Package"}
          </p>
          <p className="text-muted-foreground">
            {row.channel === "BROKER_PORTAL"
              ? row.brokerAgencyName ?? "Broker Portal"
              : row.channel === "ADMIN_DESK"
                ? "Admin Desk"
                : "Direct Web"}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Total",
      align: "right",
      sortValue: (row) => row.totalAmountPaise,
      render: (row) => (
        <span className="text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(row.totalAmountPaise)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (row) => row.status,
      render: (row) => (
        <Badge
          tone={bookingStatusTone(row.status)}
          className="font-medium normal-case tracking-normal"
        >
          {row.status.replace(/_/g, " ").toLowerCase()}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full space-y-1 lg:max-w-xs">
            <label
              htmlFor="manifest-date-select"
              className="block text-xs font-semibold text-foreground"
            >
              Filter by Departure Date
            </label>
            <select
              id="manifest-date-select"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setManifestTripId("ALL");
              }}
              className="min-h-[42px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
            >
              <option value="ALL">
                All Departure Dates ({bookings.length} bookings)
              </option>
              {dateOptions.map((opt) => (
                <option key={opt.dateKey} value={opt.dateKey}>
                  {opt.label} ({opt.count} bookings)
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <label
              htmlFor="manifest-trip-select"
              className="block text-xs font-semibold text-foreground"
            >
              Conductor / Driver Passenger Manifest Export
            </label>
            <select
              id="manifest-trip-select"
              value={manifestTripId}
              onChange={(e) => setManifestTripId(e.target.value)}
              className="min-h-[42px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
            >
              <option value="ALL">
                All Confirmed Departures ({manifestBookings.length} bookings)
              </option>
              {tripOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/schedule"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-sm border border-border bg-surface-raised px-3 text-xs font-semibold text-foreground no-underline hover:border-foreground/40"
            >
              <CalendarDays className="h-4 w-4 text-[#9A0606]" aria-hidden="true" />
              <span>Calendar View</span>
            </Link>
            <Button
              type="button"
              variant="secondary"
              onClick={handleDownloadManifestCsv}
              disabled={manifestBookings.length === 0}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV Manifest</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print List</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <DataTable
        rows={dateFilteredBookings}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search seats, passenger name, phone, route, or broker..."
        matchesSearch={(row, q) =>
          [
            row.passengers.map((p) => p.seatNumber).join(" "),
            row.customerName,
            row.customerPhone,
            row.routeCode,
            row.routeName,
            row.registrationNumber,
            row.brokerAgencyName ?? "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)
        }
        filterOptions={[
          { value: "CONFIRMED", label: "Confirmed" },
          { value: "PENDING_PAYMENT", label: "Pending payment" },
          { value: "CANCELLED_BY_USER", label: "Cancelled" },
          { value: "CANCELLATION_FLAGGED", label: "Decomm flagged" },
          { value: "CANCELLED_DECOMMISSION", label: "Decomm refunded" },
        ]}
        matchesFilter={(row, status) => row.status === status}
        onRowClick={(row) => setSelectedId(row.id)}
        emptyTitle="No bookings recorded yet"
        emptyDescription="Confirmed and pending pilgrim reservations from web or broker portals appear here."
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={
          selected
            ? `Seats ${selected.passengers.map((p) => p.seatNumber).join(", ") || "Booked"} — ${selected.customerName}`
            : "Booking Details"
        }
        subtitle={
          selected
            ? `${selected.routeName} · ${formatIstDateTime(selected.departureTimeIso)}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5 text-xs">
            {feedback ? (
              <div
                className={
                  feedback.type === "ok"
                    ? "rounded-sm border border-emerald-700/35 bg-[var(--success-bg)] px-3 py-2 font-medium text-success"
                    : "rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 font-medium text-danger"
                }
              >
                {feedback.text}
              </div>
            ) : null}

            <section className="space-y-2 rounded-sm border border-border bg-surface-raised p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">
                  Reservation Summary
                </span>
                <Badge tone={bookingStatusTone(selected.status)}>
                  {selected.status}
                </Badge>
              </div>
              <dl className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <dt className="text-muted-foreground">Customer</dt>
                  <dd className="font-medium text-foreground">
                    {selected.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd className="tabular-nums text-foreground">
                    {selected.customerPhone}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Boarding</dt>
                  <dd className="text-foreground">{selected.boardingStopName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Dropping</dt>
                  <dd className="text-foreground">{selected.droppingStopName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Payment</dt>
                  <dd className="tabular-nums text-foreground">
                    {formatInrFromPaise(selected.totalAmountPaise)} (
                    {selected.paymentStatus})
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Channel</dt>
                  <dd className="text-foreground">
                    {selected.brokerAgencyName ?? selected.channel}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href={`/ticket/${selected.pnr}`}
                  target="_blank"
                  className="inline-flex min-h-[36px] items-center rounded-sm border border-border bg-surface px-3 font-semibold text-foreground hover:bg-surface-raised"
                >
                  Open E-Ticket
                </Link>
                <a
                  href={`/api/tickets/${selected.pnr}/pdf?phone=${encodeURIComponent(selected.customerPhone)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center rounded-sm border border-border bg-surface px-3 font-semibold text-foreground hover:bg-surface-raised"
                >
                  Download PDF
                </a>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wide text-muted-foreground">
                Passenger Manifest ({selected.passengers.length})
              </h3>
              <div className="overflow-x-auto rounded-sm border border-border">
                <table className="w-full border-collapse text-left">
                  <thead className="bg-surface-raised text-muted-foreground">
                    <tr>
                      <th className="p-2">Seat</th>
                      <th className="p-2">Passenger</th>
                      <th className="p-2">Age / Gender</th>
                      <th className="p-2 text-right">Fare</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selected.passengers.map((p) => (
                      <tr key={p.id}>
                        <td className="p-2 font-semibold text-foreground">
                          {p.seatNumber}
                        </td>
                        <td className="p-2 text-foreground">{p.passengerName}</td>
                        <td className="p-2 text-muted-foreground">
                          {p.passengerAge} · {p.passengerGender}
                        </td>
                        <td className="p-2 text-right tabular-nums text-foreground">
                          {formatInrFromPaise(p.farePaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {selected.status === "CONFIRMED" && selectedQuote ? (
              <section className="space-y-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold uppercase tracking-wide text-muted-foreground">
                    Admin Cancel &amp; Auto Razorpay Refund
                  </h3>
                  <Badge
                    tone={selectedQuote.isWithinCutoff ? "rose" : "emerald"}
                  >
                    {selectedQuote.hoursUntilDeparture >= 0
                      ? `${Math.floor(selectedQuote.hoursUntilDeparture)}h to departure`
                      : "Departure passed"}
                  </Badge>
                </div>

                {/* Live Policy Breakdown */}
                <div className="rounded-sm border border-border bg-surface-raised p-3 space-y-2">
                  <p className="font-semibold text-foreground">
                    {selectedQuote.policyLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCancelFeeRupees(
                          (selectedQuote.feePaise / 100).toFixed(0),
                        );
                        setCancelReason(
                          selectedQuote.isWithinCutoff
                            ? "Customer cancellation within 72h — non-refundable as per policy"
                            : "Customer cancellation (>72h before departure) — 20% fee, 80% Razorpay refund",
                        );
                      }}
                      className="cursor-pointer rounded border border-border bg-surface px-2 py-1 text-[11px] font-semibold text-foreground hover:border-[#9A0606]"
                    >
                      Standard 72h Policy (
                      {selectedQuote.isWithinCutoff
                        ? "₹0 refund"
                        : `80% = ${formatInrFromPaise(selectedQuote.refundPaise)}`}
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCancelFeeRupees("0");
                        setCancelReason(
                          "Operator cancellation / approved 100% full refund",
                        );
                      }}
                      className="cursor-pointer rounded border border-emerald-600/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                    >
                      100% Full Refund (₹0 fee)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCancelFeeRupees(
                          (selected.totalAmountPaise / 100).toFixed(0),
                        );
                        setCancelReason(
                          "No-show / last-minute cancellation — non-refundable",
                        );
                      }}
                      className="cursor-pointer rounded border border-rose-600/40 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
                    >
                      No Refund (100% fee)
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAdminCancel} className="space-y-3">
                  <div>
                    <label className="mb-1 block font-medium text-foreground">
                      Cancellation Fee (Rs.) — Auto Refund:{" "}
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {formatInrFromPaise(
                          Math.max(
                            0,
                            selected.totalAmountPaise -
                              Math.round(
                                (Number.parseFloat(cancelFeeRupees || "0") ||
                                  0) * 100,
                              ),
                          ),
                        )}
                      </span>
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={Math.floor(selected.totalAmountPaise / 100)}
                      value={cancelFeeRupees}
                      onChange={(e) => setCancelFeeRupees(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-foreground">
                      Cancellation Reason (audited &amp; emailed to passenger)
                    </label>
                    <Input
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g. Customer helpline request — 20% fee, 80% Razorpay refund"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={isPending}
                    className="w-full"
                  >
                    {isPending
                      ? "Cancelling & Triggering Razorpay Refund..."
                      : "Cancel Booking & Process Razorpay Refund"}
                  </Button>
                </form>
              </section>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

