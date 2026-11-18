"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  confirmDecommissionAction,
  previewDecommissionAction,
  retryRefundAction,
} from "@/actions/admin";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  DecommissionPreviewResult,
  ExecuteDecommissionResult,
} from "@/lib/admin/decommission";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export interface DecommissionVehicleOption {
  id: string;
  registrationNumber: string;
  name: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  status: "ACTIVE" | "DECOMMISSIONED";
  scheduledTripsCount: number;
  decommissionedAtIso: string | null;
}

export interface AdminRefundRow {
  id: string;
  bookingId: string;
  pnr: string;
  customerName: string;
  customerPhone: string;
  amountPaise: number;
  reason: string;
  status: "FLAGGED" | "REFUND_INITIATED" | "REFUNDED" | "REFUND_FAILED";
  gatewayRefundId: string | null;
  attemptCount: number;
  lastError: string | null;
  routeName: string;
  registrationNumber: string;
  createdAtIso: string;
  completedAtIso: string | null;
}

interface DecommissionWizardProps {
  vehicles: DecommissionVehicleOption[];
  refunds: AdminRefundRow[];
}

function refundTone(status: AdminRefundRow["status"]) {
  switch (status) {
    case "REFUNDED":
      return "emerald" as const;
    case "REFUND_INITIATED":
      return "amber" as const;
    case "FLAGGED":
    case "REFUND_FAILED":
      return "rose" as const;
  }
}

export function DecommissionWizard({
  vehicles,
  refunds,
}: DecommissionWizardProps) {
  const router = useRouter();
  const activeVehicles = React.useMemo(
    () => vehicles.filter((v) => v.status === "ACTIVE"),
    [vehicles],
  );

  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [vehicleId, setVehicleId] = React.useState(activeVehicles[0]?.id ?? "");
  const [effectiveIst, setEffectiveIst] = React.useState("2026-11-20T00:00");
  const [preview, setPreview] = React.useState<DecommissionPreviewResult | null>(
    null,
  );
  const [confirmationReg, setConfirmationReg] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [executionResult, setExecutionResult] =
    React.useState<ExecuteDecommissionResult | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleRunPreview(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setExecutionResult(null);
    const effectiveIso = new Date(`${effectiveIst}:00+05:30`).toISOString();

    startTransition(async () => {
      const res = await previewDecommissionAction({
        vehicleId,
        effectiveDateIso: effectiveIso,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setPreview(res.preview);
        setStep(2);
      }
    });
  }

  function handleConfirmDecommission(e: React.FormEvent) {
    e.preventDefault();
    if (!preview) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await confirmDecommissionAction({
        vehicleId: preview.vehicleId,
        effectiveDateIso: preview.effectiveDateIso,
        confirmationRegNumber: confirmationReg,
        reason,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setExecutionResult(res.result);
        setFeedback({
          type: "ok",
          text: `Vehicle ${res.result.registrationNumber} decommissioned. ${res.result.cancelledTripsCount} trip(s) cancelled and ${res.result.flaggedBookingsCount} booking(s) queued for refund.`,
        });
        setStep(1);
        setPreview(null);
        setConfirmationReg("");
        setReason("");
        router.refresh();
      }
    });
  }

  function handleRetryRefund(refundId: string) {
    setFeedback(null);
    setRetryingId(refundId);
    startTransition(async () => {
      const res = await retryRefundAction({ refundId });
      setRetryingId(null);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: res.result.status === "REFUNDED" ? "ok" : "err",
          text:
            res.result.status === "REFUNDED"
              ? `Refund processed cleanly (${res.result.gatewayRefundId ?? "settled"}).`
              : `Refund status: ${res.result.status}${res.result.error ? ` — ${res.result.error}` : ""}`,
        });
        router.refresh();
      }
    });
  }

  const refundColumns: DataTableColumn<AdminRefundRow>[] = [
    {
      key: "pnr",
      header: "PNR & Customer",
      sortValue: (row) => row.pnr,
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-bold text-foreground">
            {row.pnr}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.customerName} • {row.customerPhone}
          </p>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Trip / Reason",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-foreground">
            {row.registrationNumber} • {row.routeName}
          </p>
          <p className="text-muted-foreground">
            {row.reason.replace(/_/g, " ")} • Attempts: {row.attemptCount}
          </p>
          {row.lastError ? (
            <p className="mt-0.5 text-[11px] text-danger">{row.lastError}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Refund Amount",
      align: "right",
      sortValue: (row) => row.amountPaise,
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(row.amountPaise)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (row) => row.status,
      render: (row) => (
        <div className="space-y-1">
          <Badge tone={refundTone(row.status)}>{row.status}</Badge>
          {row.gatewayRefundId ? (
            <p className="font-mono text-[11px] text-muted-foreground">
              {row.gatewayRefundId}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (row) =>
        row.status !== "REFUNDED" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isPending && retryingId === row.id}
            onClick={() => handleRetryRefund(row.id)}
          >
            {isPending && retryingId === row.id ? "Retrying..." : "Retry refund"}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Settled</span>
        ),
    },
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-5 rounded-md border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              3-Step Vehicle Decommission Wizard
            </h2>
            <p className="text-xs text-muted-foreground">
              Trips departing before the effective timestamp remain untouched.
              Affected trips cancel atomically with full refund & commission
              reversal.
            </p>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs">
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                className={
                  step === num
                    ? "rounded-sm bg-primary px-2.5 py-1 font-bold text-primary-foreground"
                    : "rounded-sm border border-border bg-surface-raised px-2.5 py-1 text-muted-foreground"
                }
              >
                Step {num}
              </span>
            ))}
          </div>
        </div>

        {feedback ? (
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

        {executionResult ? (
          <div className="rounded-sm border border-border bg-surface-raised p-4 text-xs">
            <p className="font-semibold text-foreground">
              Decommission Committed for {executionResult.registrationNumber}
            </p>
            <p className="mt-1 text-text-secondary tabular-nums">
              Cancelled trips: {executionResult.cancelledTripsCount} • Flagged
              bookings: {executionResult.flaggedBookingsCount} • Gateway refund
              calls attempted: {executionResult.refundResults.length}
            </p>
          </div>
        ) : null}

        {step === 1 ? (
          <form onSubmit={handleRunPreview} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="decomm-vehicle"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Step 1a: Select Active Vehicle
                </label>
                <select
                  id="decomm-vehicle"
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
                  disabled={activeVehicles.length === 0}
                >
                  {activeVehicles.length === 0 ? (
                    <option value="">No active vehicles available</option>
                  ) : (
                    activeVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registrationNumber} — {v.name} (
                        {v.scheduledTripsCount} scheduled trips)
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label
                  htmlFor="decomm-date"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Step 1b: Effective Cutoff Timestamp (IST)
                </label>
                <Input
                  id="decomm-date"
                  type="datetime-local"
                  value={effectiveIst}
                  onChange={(e) => setEffectiveIst(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isPending || !vehicleId}
            >
              {isPending ? "Calculating impact..." : "Run dry-run impact preview"}
            </Button>
          </form>
        ) : null}

        {step === 2 && preview ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-sm border border-border bg-surface-raised p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Trips to Cancel
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-danger">
                  {preview.affectedTripsCount}
                </p>
              </div>
              <div className="rounded-sm border border-border bg-surface-raised p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Earlier Trips Kept
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-success">
                  {preview.untouchedScheduledTripsCount}
                </p>
              </div>
              <div className="rounded-sm border border-border bg-surface-raised p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Confirmed Bookings
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                  {preview.affectedConfirmedBookingsCount}
                </p>
              </div>
              <div className="rounded-sm border border-border bg-surface-raised p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Total Refund Outflow
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                  {formatInrFromPaise(preview.totalRefundPaise)}
                </p>
                {preview.totalCommissionReversalPaise > 0 ? (
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Reverses{" "}
                    {formatInrFromPaise(preview.totalCommissionReversalPaise)}{" "}
                    broker commission
                  </p>
                ) : null}
              </div>
            </div>

            {preview.affectedBookings.length > 0 ? (
              <div className="max-h-60 overflow-y-auto rounded-sm border border-border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-surface-raised text-muted-foreground">
                    <tr>
                      <th className="p-2">PNR</th>
                      <th className="p-2">Customer</th>
                      <th className="p-2">Trip (IST)</th>
                      <th className="p-2 text-right">Refund</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.affectedBookings.map((b) => (
                      <tr key={b.bookingId}>
                        <td className="p-2 font-mono font-bold text-foreground">
                          {b.pnr}
                        </td>
                        <td className="p-2 text-text-secondary">
                          {b.customerName} ({b.customerPhone})
                        </td>
                        <td className="p-2 font-mono tabular-nums text-muted-foreground">
                          {formatIstDateTime(b.departureTimeIso)}
                        </td>
                        <td className="p-2 text-right font-mono font-semibold tabular-nums text-foreground">
                          {formatInrFromPaise(b.totalAmountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-sm border border-border bg-surface-raised p-3 text-xs text-text-secondary">
                No confirmed bookings fall on or after{" "}
                {formatIstDateTime(preview.effectiveDateIso)}. Decommissioning
                will still mark the vehicle as DECOMMISSIONED and cancel{" "}
                {preview.affectedTripsCount} scheduled trip(s).
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(1)}
              >
                Back to Step 1
              </Button>
              <Button
                type="button"
                onClick={() => setStep(3)}
              >
                Proceed to confirmation (Step 3)
              </Button>
            </div>
          </div>
        ) : null}

        {step === 3 && preview ? (
          <form onSubmit={handleConfirmDecommission} className="space-y-4">
            <div className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] p-3 text-xs text-danger">
              Permanent action for{" "}
              <strong className="font-mono">{preview.registrationNumber}</strong>{" "}
              ({preview.vehicleName}) effective{" "}
              <strong className="font-mono">
                {formatIstDateTime(preview.effectiveDateIso)}
              </strong>
              . This cancels {preview.affectedTripsCount} trip(s), reverses
              broker commissions, and initiates{" "}
              {formatInrFromPaise(preview.totalRefundPaise)} in passenger
              refunds.
            </div>

            <div>
              <label
                htmlFor="decomm-reason"
                className="mb-1 block text-xs font-semibold text-foreground"
              >
                Decommission Reason (audited & sent to impacted pilgrims)
              </label>
              <Input
                id="decomm-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Scheduled RTO fitness inspection & suspension overhaul"
                required
              />
            </div>

            <div>
              <label
                htmlFor="decomm-confirm-reg"
                className="mb-1 block text-xs font-semibold text-foreground"
              >
                Type registration number{" "}
                <span className="font-semibold text-foreground">
                  {preview.registrationNumber}
                </span>{" "}
                to confirm
              </label>
              <Input
                id="decomm-confirm-reg"
                value={confirmationReg}
                onChange={(e) => setConfirmationReg(e.target.value)}
                placeholder={preview.registrationNumber}
                className="font-mono uppercase"
                required
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(2)}
              >
                Back to Step 2
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isPending}
              >
                {isPending
                  ? "Committing & refunding..."
                  : "Confirm permanent decommission"}
              </Button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Refund Queue & Idempotent Retries
          </h2>
          <p className="text-xs text-muted-foreground">
            Tracks FLAGGED -&gt; REFUND_INITIATED -&gt; REFUNDED / REFUND_FAILED
            state transitions. Failed or flagged refunds can be retried safely.
          </p>
        </div>

        <DataTable
          rows={refunds}
          columns={refundColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search PNR, customer, or vehicle..."
          matchesSearch={(row, q) =>
            [
              row.pnr,
              row.customerName,
              row.customerPhone,
              row.registrationNumber,
              row.gatewayRefundId ?? "",
            ]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          filterOptions={[
            { value: "FLAGGED", label: "Flagged" },
            { value: "REFUND_INITIATED", label: "Initiated" },
            { value: "REFUND_FAILED", label: "Failed" },
            { value: "REFUNDED", label: "Refunded" },
          ]}
          matchesFilter={(row, status) => row.status === status}
          emptyTitle="No refund records"
          emptyDescription="Decommission refunds and expired-hold auto-refunds will appear here with retry controls."
        />
      </section>
    </div>
  );
}

