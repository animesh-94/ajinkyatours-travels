"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  provisionBrokerRouteAccountAction,
  recordBrokerPayoutAction,
  updateBrokerCommissionAction,
  updateBrokerRouteAccountAction,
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
  aadhaarNumber?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  address: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason: string | null;
  commissionRateBps: number | null;
  effectiveCommissionBps: number;
  walletBalancePaise?: number;
  razorpayAccountId?: string | null;
  bankAccountHolder?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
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

interface BrokersAdminClientProps {
  initialDefaultBps: number;
  brokers: AdminBrokerRow[];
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

  // Razorpay Route Linked Account state
  const [routeAccountId, setRouteAccountId] = React.useState("");
  const [bankHolder, setBankHolder] = React.useState("");
  const [bankNumber, setBankNumber] = React.useState("");
  const [bankIfsc, setBankIfsc] = React.useState("");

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
    setRouteAccountId(selected.razorpayAccountId ?? "");
    setBankHolder(selected.bankAccountHolder ?? selected.agencyName);
    setBankNumber(selected.bankAccountNumber ?? "");
    setBankIfsc(selected.bankIfsc ?? "");
    setFeedback(null);
  }, [selected]);

  const columns: DataTableColumn<AdminBrokerRow>[] = [
    {
      key: "agency",
      header: "Agency & 5-Char Code",
      sortValue: (row) => row.agencyName,
      render: (row) => (
        <div>
          <p className="font-semibold text-foreground">{row.agencyName}</p>
          <p className="font-mono text-xs font-semibold tabular-nums text-muted-foreground">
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
      key: "routeAccount",
      header: "Razorpay Route",
      sortValue: (row) => (row.razorpayAccountId ? 1 : 0),
      render: (row) =>
        row.razorpayAccountId ? (
          <div className="text-xs">
            <Badge tone="emerald">Instant ₹500</Badge>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {row.razorpayAccountId}
            </p>
          </div>
        ) : (
          <Badge tone="amber">Not Linked</Badge>
        ),
    },
    {
      key: "commission",
      header: "Commission",
      align: "right",
      render: () => (
        <div className="text-right font-mono text-xs tabular-nums">
          <span className="font-semibold text-foreground">₹500</span>
          <div className="text-[11px] text-muted-foreground">Fixed · No Hold</div>
        </div>
      ),
    },
    {
      key: "payable",
      header: "Manual Payable",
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
      setFeedback({
        type: "err",
        text: "Enter a valid basis points integer (e.g. 500 for 5%).",
      });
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
          text: `Global reference rate updated to ${formatCommissionPctFromBps(res.defaultCommissionBps)}.`,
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

  function handleSaveRouteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateBrokerRouteAccountAction({
        brokerId: selected.id,
        razorpayAccountId: routeAccountId.trim(),
        bankAccountHolder: bankHolder.trim(),
        bankAccountNumber: bankNumber.trim(),
        bankIfsc: bankIfsc.trim().toUpperCase(),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: res.razorpayAccountId
            ? `Linked Razorpay Route account ${res.razorpayAccountId}. Fixed ₹500 splits will settle immediately with no hold.`
            : "Unlinked Razorpay Route account for this broker.",
        });
        router.refresh();
      }
    });
  }

  function handleProvisionRouteAccount() {
    if (!selected) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await provisionBrokerRouteAccountAction({
        brokerId: selected.id,
        bankAccountHolder: bankHolder.trim(),
        bankAccountNumber: bankNumber.trim(),
        bankIfsc: bankIfsc.trim().toUpperCase(),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setRouteAccountId(res.razorpayAccountId);
        setFeedback({
          type: "ok",
          text: `Provisioned Razorpay Route Linked Account ${res.razorpayAccountId} (${res.status}).`,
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
              ? "Reverted broker to global default reference rate."
              : `Broker reference tier set to ${formatCommissionPctFromBps(res.commissionRateBps)}.`,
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
      setFeedback({
        type: "err",
        text: "Enter payout amount of at least Rs. 1.",
      });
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
          text: `Recorded manual payout of ${formatInrFromPaise(res.amountPaise)}.`,
        });
        setPayoutNote("");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-emerald-700/30 bg-emerald-50/70 p-4 text-sm text-emerald-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
              Razorpay Route Active — Fixed ₹500 Instant Split (No Settlement
              Hold)
            </h2>
            <p className="mt-0.5 text-xs text-emerald-900/90">
              Whenever a customer applies a broker&apos;s 5-character code or a
              broker books directly, ₹500 is automatically split to the
              broker&apos;s Razorpay Linked Account (<code>acc_...</code>) on
              payment capture with <code>on_hold: false</code>.
            </p>
          </div>
          <Badge tone="emerald">5% Universal Discount + ₹500 Split</Badge>
        </div>
      </section>

      <section className="rounded-md border border-border bg-surface p-4">
        <form
          onSubmit={handleSaveGlobalRate}
          className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
              Reference Discount / Tier Rate (bps)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Commission is fixed at ₹500 per broker-attributed booking via
              Razorpay Route; this reference rate is logged on booking snapshots.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {[500, 800, 1000].map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={
                    globalBpsInput === String(preset) ? "primary" : "secondary"
                  }
                  size="sm"
                  onClick={() => setGlobalBpsInput(String(preset))}
                >
                  {formatCommissionPctFromBps(preset)}
                </Button>
              ))}
            </div>
            <Input
              aria-label="Global reference rate in basis points"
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
        searchPlaceholder="Search agency, 5-char code, phone, PAN, or acc_ ID..."
        matchesSearch={(row, q) =>
          [
            row.agencyName,
            row.referralCode,
            row.contactPerson,
            row.phone,
            row.email,
            row.panNumber,
            row.razorpayAccountId ?? "",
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
            ? `Code: ${selected.referralCode} • Applied ${formatIstDateTime(selected.createdAtIso)}`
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
                  <dt className="text-muted-foreground">Aadhaar Number</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {selected.aadhaarNumber
                      ? selected.aadhaarNumber.replace(
                          /(\d{4})(\d{4})(\d{4})/,
                          "$1 $2 $3",
                        )
                      : "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Bank Account &amp; IFSC</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {selected.bankAccountNumber
                      ? `${selected.bankAccountNumber} (${selected.bankIfsc ?? "—"})`
                      : "Not provided"}
                  </dd>
                </div>
              </dl>
              <div className="pt-1">
                <span className="text-muted-foreground">Address: </span>
                <span className="text-foreground">{selected.address}</span>
              </div>
            </section>

            {/* Razorpay Route Linked Account Management */}
            <section className="space-y-3 rounded-sm border border-emerald-700/30 bg-emerald-50/40 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-emerald-950">
                  Razorpay Route Linked Account (No Hold)
                </span>
                {selected.razorpayAccountId ? (
                  <Badge tone="emerald">Active</Badge>
                ) : (
                  <Badge tone="amber">Pending Link</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Paste an existing Razorpay Linked Account ID (<code>acc_...</code>)
                or auto-provision one via Razorpay Route v2 API using the
                broker&apos;s bank details. ₹500 splits settle immediately on
                capture.
              </p>
              <form onSubmit={handleSaveRouteAccount} className="space-y-2.5">
                <div>
                  <label
                    htmlFor="broker-route-acc-id"
                    className="mb-1 block text-xs font-medium text-foreground"
                  >
                    Razorpay Linked Account ID (acc_...)
                  </label>
                  <Input
                    id="broker-route-acc-id"
                    value={routeAccountId}
                    onChange={(e) => setRouteAccountId(e.target.value)}
                    placeholder="acc_N9x8K2pL4mQ1wR"
                    className="font-mono"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Input
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value)}
                    placeholder="Account Holder Name"
                  />
                  <Input
                    value={bankNumber}
                    onChange={(e) => setBankNumber(e.target.value)}
                    placeholder="Bank Account No."
                    className="font-mono"
                  />
                  <Input
                    value={bankIfsc}
                    onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                    placeholder="IFSC (e.g. HDFC0001234)"
                    className="font-mono uppercase"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" disabled={isPending}>
                    Save Linked Account
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isPending}
                    onClick={handleProvisionRouteAccount}
                  >
                    Auto-Provision via Razorpay API
                  </Button>
                </div>
              </form>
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
                          {doc.fileName} (
                          {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB)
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
                  placeholder="e.g. Verified Aadhaar card & bank details, or IFSC mismatch"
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
                Reference Tier Override (Optional)
              </h3>
              <form onSubmit={handleCommissionOverride} className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      value: "DEFAULT",
                      label: `Default (${formatCommissionPctFromBps(initialDefaultBps)})`,
                    },
                    { value: "500", label: "5%" },
                    { value: "800", label: "8%" },
                    { value: "1000", label: "10%" },
                    { value: "CUSTOM", label: "Custom bps" },
                  ].map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={
                        overrideMode === opt.value ? "primary" : "secondary"
                      }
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
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  disabled={isPending}
                >
                  Save reference tier
                </Button>
              </form>
            </section>

            <section className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Commission &amp; Route Settlement Ledger
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  Unsettled: {formatInrFromPaise(selected.payablePaise)}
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
                  <div className="text-[11px] text-muted-foreground">
                    Reversed
                  </div>
                  <div className="font-semibold text-danger">
                    {formatInrFromPaise(selected.reversedPaise)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">
                    Settled (Route/Manual)
                  </div>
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
                    placeholder="Manual UTR / fallback payout note"
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  disabled={isPending}
                >
                  Record manual fallback payout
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
