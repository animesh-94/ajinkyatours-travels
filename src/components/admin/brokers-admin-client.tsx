"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  adjustBrokerWalletAction,
  recordBrokerPayoutAction,
  reviewBrokerWalletTopupAction,
  updateBrokerCommissionAction,
  updateBrokerStatusAction,
  updateGlobalCommissionRateAction,
} from "@/actions/admin";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatCommissionPctFromBps,
  formatInrFromPaise,
} from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export interface AdminBrokerRow {
  id: string;
  referralCode: string;
  agencyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstNumber: string | null;
  panNumber: string;
  address: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason: string | null;
  commissionRateBps: number | null;
  effectiveCommissionBps: number;
  walletBalancePaise?: number;
  createdAtIso: string;
  approvedAtIso: string | null;
  earnedPaise: number;
  reversedPaise: number;
  paidPaise: number;
  payablePaise: number;
  kycDocuments: Array<{
    id: string;
    docType: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAtIso: string;
  }>;
  walletTransactions?: Array<{
    id: string;
    txType: string;
    deltaPaise: number;
    balanceAfterPaise: number;
    reference: string | null;
    note: string;
    createdAtIso: string;
  }>;
  auditHistory: Array<{
    id: string;
    action: string;
    reason: string | null;
    actorName: string | null;
    createdAtIso: string;
    beforeState: Record<string, unknown> | null;
    afterState: Record<string, unknown> | null;
  }>;
}

export interface AdminPendingTopupRow {
  id: string;
  brokerId: string;
  agencyName: string;
  referralCode: string;
  amountPaise: number;
  paymentMethod: string;
  utrReference: string;
  note: string | null;
  createdAtIso: string;
}

interface BrokersAdminClientProps {
  initialDefaultBps: number;
  brokers: AdminBrokerRow[];
  pendingWalletTopups?: AdminPendingTopupRow[];
}

function statusTone(status: AdminBrokerRow["status"]) {
  switch (status) {
    case "APPROVED":
      return "emerald" as const;
    case "PENDING":
      return "amber" as const;
    case "REJECTED":
    case "SUSPENDED":
      return "rose" as const;
  }
}

export function BrokersAdminClient({
  initialDefaultBps,
  brokers,
  pendingWalletTopups = [],
}: BrokersAdminClientProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [globalBpsInput, setGlobalBpsInput] = React.useState(
    String(initialDefaultBps),
  );
  const [statusReason, setStatusReason] = React.useState("");
  const [overrideMode, setOverrideMode] = React.useState<string>("DEFAULT");
  const [customBpsInput, setCustomBpsInput] = React.useState("800");
  const [overrideReason, setOverrideReason] = React.useState("");
  const [payoutRupees, setPayoutRupees] = React.useState("");
  const [payoutNote, setPayoutNote] = React.useState("");
  const [walletDirection, setWalletDirection] = React.useState<
    "CREDIT" | "DEBIT"
  >("CREDIT");
  const [walletRupees, setWalletRupees] = React.useState("");
  const [walletRef, setWalletRef] = React.useState("");
  const [walletNote, setWalletNote] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selected = React.useMemo(
    () => brokers.find((b) => b.id === selectedId) ?? null,
    [brokers, selectedId],
  );

  React.useEffect(() => {
    if (!selected) return;
    setStatusReason(selected.rejectionReason ?? "");
    if (selected.commissionRateBps === null) {
      setOverrideMode("DEFAULT");
    } else if ([500, 800, 1000].includes(selected.commissionRateBps)) {
      setOverrideMode(String(selected.commissionRateBps));
    } else {
      setOverrideMode("CUSTOM");
      setCustomBpsInput(String(selected.commissionRateBps));
    }
    setOverrideReason("");
    setPayoutRupees(
      selected.payablePaise >= 100
        ? String(Math.floor(selected.payablePaise / 100))
        : "",
    );
    setPayoutNote("");
    setFeedback(null);
  }, [selected]);

  const columns: DataTableColumn<AdminBrokerRow>[] = [
    {
      key: "agency",
      header: "Agency & Code",
      sortValue: (row) => row.agencyName,
      render: (row) => (
        <div>
          <p className="font-semibold text-foreground">{row.agencyName}</p>
          <p className="text-xs font-medium tabular-nums text-muted-foreground">
            {row.referralCode}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-foreground">{row.contactPerson}</p>
          <p className="text-muted-foreground tabular-nums">{row.phone}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (row) => row.status,
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge>,
    },
    {
      key: "commission",
      header: "Rate",
      align: "right",
      sortValue: (row) => row.effectiveCommissionBps,
      render: (row) => (
        <div className="text-right font-mono text-xs tabular-nums">
          <span className="font-semibold text-foreground">
            {formatCommissionPctFromBps(row.effectiveCommissionBps)}
          </span>
          <div className="text-[11px] text-muted-foreground">
            {row.commissionRateBps !== null ? "Override" : "Global"}
          </div>
        </div>
      ),
    },
    {
      key: "wallet",
      header: "Wallet",
      align: "right",
      sortValue: (row) => row.walletBalancePaise ?? 0,
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(row.walletBalancePaise ?? 0)}
        </span>
      ),
    },
    {
      key: "payable",
      header: "Payable",
      align: "right",
      sortValue: (row) => row.payablePaise,
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(row.payablePaise)}
        </span>
      ),
    },
    {
      key: "docs",
      header: "KYC Docs",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {row.kycDocuments.length} files
        </span>
      ),
    },
  ];

  function handleSaveGlobalRate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const parsedBps = Number.parseInt(globalBpsInput, 10);
    if (Number.isNaN(parsedBps)) {
      setFeedback({ type: "err", text: "Enter a valid basis points integer (e.g. 500 for 5%)." });
      return;
    }
    startTransition(async () => {
      const res = await updateGlobalCommissionRateAction({
        defaultCommissionBps: parsedBps,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Global default commission updated to ${formatCommissionPctFromBps(res.defaultCommissionBps)}.`,
        });
        router.refresh();
      }
    });
  }

  function handleStatusChange(action: "APPROVE" | "REJECT" | "SUSPEND") {
    if (!selected) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateBrokerStatusAction({
        brokerId: selected.id,
        action,
        reason: statusReason,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Broker marked ${res.status}. Audit log updated.`,
        });
        router.refresh();
      }
    });
  }

  function handleCommissionOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    const bps =
      overrideMode === "DEFAULT"
        ? null
        : overrideMode === "CUSTOM"
          ? Number.parseInt(customBpsInput, 10)
          : Number.parseInt(overrideMode, 10);

    if (bps !== null && Number.isNaN(bps)) {
      setFeedback({ type: "err", text: "Enter a valid integer bps value." });
      return;
    }

    startTransition(async () => {
      const res = await updateBrokerCommissionAction({
        brokerId: selected.id,
        commissionRateBps: bps,
        reason: overrideReason || "Commission tier adjusted by admin",
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text:
            res.commissionRateBps === null
              ? "Reverted broker to global default commission rate."
              : `Broker override set to ${formatCommissionPctFromBps(res.commissionRateBps)}.`,
        });
        router.refresh();
      }
    });
  }

  function handleRecordPayout(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    const rupees = Number.parseFloat(payoutRupees);
    if (Number.isNaN(rupees) || rupees < 1) {
      setFeedback({ type: "err", text: "Enter payout amount of at least Rs. 1." });
      return;
    }
    const amountPaise = Math.round(rupees * 100);

    startTransition(async () => {
      const res = await recordBrokerPayoutAction({
        brokerId: selected.id,
        amountPaise,
        note: payoutNote,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Recorded payout of ${formatInrFromPaise(res.amountPaise)}.`,
        });
        setPayoutNote("");
        router.refresh();
      }
    });
  }

  function handleReviewTopup(
    requestId: string,
    action: "APPROVE" | "REJECT",
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewBrokerWalletTopupAction({
        requestId,
        action,
        reason:
          action === "REJECT" ? "UTR not matched in bank statement" : undefined,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text:
            action === "APPROVE"
              ? `Top-up approved. New wallet balance: ${formatInrFromPaise(res.newBalancePaise)}.`
              : "Top-up request rejected.",
        });
        router.refresh();
      }
    });
  }

  function handleAdjustWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    const rupees = Number.parseFloat(walletRupees);
    if (Number.isNaN(rupees) || rupees < 1) {
      setFeedback({ type: "err", text: "Enter amount of at least Rs. 1." });
      return;
    }

    startTransition(async () => {
      const res = await adjustBrokerWalletAction({
        brokerId: selected.id,
        direction: walletDirection,
        amountPaise: Math.round(rupees * 100),
        reference: walletRef,
        note: walletNote,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Wallet updated. New balance: ${formatInrFromPaise(res.newBalancePaise)}.`,
        });
        setWalletRupees("");
        setWalletRef("");
        setWalletNote("");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {pendingWalletTopups.length > 0 ? (
        <section className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-950">
                Pending Wallet Top-Up Requests ({pendingWalletTopups.length})
              </h2>
              <p className="text-xs text-amber-900">
                Verify UTR against bank/UPI statement before crediting the agency wallet.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {pendingWalletTopups.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-amber-200 bg-white px-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-foreground">
                    {req.agencyName}{" "}
                    <span className="font-mono text-muted-foreground">
                      ({req.referralCode})
                    </span>{" "}
                    — {formatInrFromPaise(req.amountPaise)}
                  </p>
                  <p className="text-muted-foreground">
                    {req.paymentMethod} · UTR:{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {req.utrReference}
                    </span>
                    {req.note ? ` · ${req.note}` : ""} ·{" "}
                    {formatIstDateTime(req.createdAtIso)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleReviewTopup(req.id, "APPROVE")}
                  >
                    Approve & Credit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => handleReviewTopup(req.id, "REJECT")}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <section className="rounded-md border border-border bg-surface p-4">
        <form
          onSubmit={handleSaveGlobalRate}
          className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
              Global Default Broker Commission
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Applied to all brokers without a per-partner tier override (100 bps
              = 1%, 500 bps = 5%).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {[500, 800, 1000].map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={globalBpsInput === String(preset) ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setGlobalBpsInput(String(preset))}
                >
                  {formatCommissionPctFromBps(preset)}
                </Button>
              ))}
            </div>
            <Input
              aria-label="Global default commission in basis points"
              type="number"
              min={0}
              max={5000}
              value={globalBpsInput}
              onChange={(e) => setGlobalBpsInput(e.target.value)}
              className="w-28 font-mono tabular-nums"
            />
            <Button type="submit" disabled={isPending}>
              Save default
            </Button>
          </div>
        </form>
        {feedback && !selected ? (
          <p
            className={
              feedback.type === "ok"
                ? "mt-2 text-xs font-medium text-success"
                : "mt-2 text-xs font-medium text-danger"
            }
          >
            {feedback.text}
          </p>
        ) : null}
      </section>

      <DataTable
        rows={brokers}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search agency, code, phone, or PAN..."
        matchesSearch={(row, q) =>
          [
            row.agencyName,
            row.referralCode,
            row.contactPerson,
            row.phone,
            row.email,
            row.panNumber,
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)
        }
        filterOptions={[
          { value: "PENDING", label: "Pending" },
          { value: "APPROVED", label: "Approved" },
          { value: "REJECTED", label: "Rejected" },
          { value: "SUSPENDED", label: "Suspended" },
        ]}
        matchesFilter={(row, status) => row.status === status}
        onRowClick={(row) => setSelectedId(row.id)}
        emptyTitle="No broker applications found"
        emptyDescription="New travel agency applications submitted from /broker/register will appear here for KYC review."
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.agencyName ?? "Broker Review"}
        subtitle={
          selected
            ? `${selected.referralCode} • Applied ${formatIstDateTime(selected.createdAtIso)}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-6">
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

            <section className="space-y-2 rounded-sm border border-border bg-surface-raised p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Agency Details
                </span>
                <Badge tone={statusTone(selected.status)}>
                  {selected.status}
                </Badge>
              </div>
              <dl className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <dt className="text-muted-foreground">Contact</dt>
                  <dd className="font-semibold text-foreground">
                    {selected.contactPerson}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {selected.phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">PAN</dt>
                  <dd className="font-mono text-foreground">
                    {selected.panNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">GSTIN</dt>
                  <dd className="font-mono text-foreground">
                    {selected.gstNumber ?? "Not provided"}
                  </dd>
                </div>
              </dl>
              <div className="pt-1">
                <span className="text-muted-foreground">Address: </span>
                <span className="text-foreground">{selected.address}</span>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                KYC Documents
              </h3>
              {selected.kycDocuments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No KYC documents uploaded.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selected.kycDocuments.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {doc.docType.replace(/_/g, " ")}
                        </p>
                        <p className="truncate text-muted-foreground">
                          {doc.fileName} ({Math.max(1, Math.round(doc.sizeBytes / 1024))} KB)
                        </p>
                      </div>
                      <a
                        href={`/api/kyc/${doc.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[36px] shrink-0 items-center rounded-sm border border-border bg-surface-raised px-2.5 font-semibold text-foreground hover:bg-surface"
                      >
                        View document
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3 border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Verification Decision
              </h3>
              <div>
                <label
                  htmlFor="broker-status-reason"
                  className="mb-1 block text-xs font-medium text-foreground"
                >
                  Decision Note / Rejection Reason (required for Reject or
                  Suspend)
                </label>
                <Input
                  id="broker-status-reason"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Verified PAN & GST certificate, or PAN mismatch"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={isPending || selected.status === "APPROVED"}
                  onClick={() => handleStatusChange("APPROVE")}
                >
                  Approve Broker
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleStatusChange("REJECT")}
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isPending || selected.status === "SUSPENDED"}
                  onClick={() => handleStatusChange("SUSPEND")}
                >
                  Suspend
                </Button>
              </div>
            </section>

            <section className="space-y-3 border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Commission Override Tier
              </h3>
              <form onSubmit={handleCommissionOverride} className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { value: "DEFAULT", label: `Default (${formatCommissionPctFromBps(initialDefaultBps)})` },
                    { value: "500", label: "5%" },
                    { value: "800", label: "8%" },
                    { value: "1000", label: "10%" },
                    { value: "CUSTOM", label: "Custom bps" },
                  ].map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={overrideMode === opt.value ? "primary" : "secondary"}
                      onClick={() => setOverrideMode(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
                {overrideMode === "CUSTOM" ? (
                  <Input
                    type="number"
                    min={0}
                    max={5000}
                    value={customBpsInput}
                    onChange={(e) => setCustomBpsInput(e.target.value)}
                    placeholder="Basis points (e.g. 750 for 7.5%)"
                  />
                ) : null}
                <Input
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Audit note for tier change (min 3 chars)"
                />
                <Button type="submit" size="sm" variant="secondary" disabled={isPending}>
                  Save commission tier
                </Button>
              </form>
            </section>

            <section className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Prepaid Wallet
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  Balance: {formatInrFromPaise(selected.walletBalancePaise ?? 0)}
                </span>
              </div>
              <form onSubmit={handleAdjustWallet} className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Wallet adjustment direction"
                    value={walletDirection}
                    onChange={(e) =>
                      setWalletDirection(e.target.value as "CREDIT" | "DEBIT")
                    }
                    className="h-9 rounded-sm border border-border bg-surface px-2 text-xs text-foreground"
                  >
                    <option value="CREDIT">Credit (+)</option>
                    <option value="DEBIT">Debit (-)</option>
                  </select>
                  <Input
                    type="number"
                    min={1}
                    step="1"
                    value={walletRupees}
                    onChange={(e) => setWalletRupees(e.target.value)}
                    placeholder="Amount (Rs.)"
                  />
                  <Input
                    value={walletRef}
                    onChange={(e) => setWalletRef(e.target.value)}
                    placeholder="UTR / Ref (optional)"
                  />
                </div>
                <div className="flex gap-2">
                  <Input
                    value={walletNote}
                    onChange={(e) => setWalletNote(e.target.value)}
                    placeholder="Reason / NEFT receipt note (required)"
                  />
                  <Button type="submit" size="sm" disabled={isPending}>
                    Apply
                  </Button>
                </div>
              </form>
              {selected.walletTransactions &&
              selected.walletTransactions.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {selected.walletTransactions.slice(0, 6).map((wtx) => (
                    <li
                      key={wtx.id}
                      className="flex items-center justify-between rounded-sm border border-border bg-surface-raised px-2.5 py-1.5"
                    >
                      <span className="truncate pr-2 text-text-secondary">
                        <span className="font-mono font-semibold text-foreground">
                          {wtx.txType}
                        </span>{" "}
                        · {wtx.note}
                      </span>
                      <span
                        className={`shrink-0 font-mono font-semibold tabular-nums ${
                          wtx.deltaPaise > 0 ? "text-success" : "text-danger"
                        }`}
                      >
                        {wtx.deltaPaise > 0 ? "+" : "-"}
                        {formatInrFromPaise(Math.abs(wtx.deltaPaise))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Commission Balance
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  Payable: {formatInrFromPaise(selected.payablePaise)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-sm border border-border bg-surface-raised p-2 text-center font-mono text-xs tabular-nums">
                <div>
                  <div className="text-[11px] text-muted-foreground">Earned</div>
                  <div className="font-semibold text-foreground">
                    {formatInrFromPaise(selected.earnedPaise)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Reversed</div>
                  <div className="font-semibold text-danger">
                    {formatInrFromPaise(selected.reversedPaise)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Paid</div>
                  <div className="font-semibold text-success">
                    {formatInrFromPaise(selected.paidPaise)}
                  </div>
                </div>
              </div>
              <form onSubmit={handleRecordPayout} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={1}
                    step="1"
                    value={payoutRupees}
                    onChange={(e) => setPayoutRupees(e.target.value)}
                    placeholder="Amount (Rs.)"
                  />
                  <Input
                    value={payoutNote}
                    onChange={(e) => setPayoutNote(e.target.value)}
                    placeholder="UTR / Payout reference"
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary" disabled={isPending}>
                  Record payout entry
                </Button>
              </form>
            </section>

            <section className="space-y-2 border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Broker Audit Trail
              </h3>
              {selected.auditHistory.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No audit events recorded for this broker yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selected.auditHistory.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-sm border border-border bg-surface-raised p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {item.action}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          {formatIstDateTime(item.createdAtIso)}
                        </span>
                      </div>
                      <p className="mt-1 text-text-secondary">
                        By {item.actorName ?? "Admin"}: {item.reason ?? "—"}
                      </p>
                      {item.beforeState || item.afterState ? (
                        <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                          {item.beforeState
                            ? `Before: ${JSON.stringify(item.beforeState)}`
                            : ""}
                          {item.beforeState && item.afterState ? " -> " : ""}
                          {item.afterState
                            ? `After: ${JSON.stringify(item.afterState)}`
                            : ""}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

