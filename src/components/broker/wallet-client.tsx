"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { brokerRequestWalletTopupAction } from "@/actions/broker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  BrokerWalletTopupRow,
  BrokerWalletTxRow,
} from "@/lib/broker/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

interface BrokerWalletClientProps {
  walletBalancePaise: number;
  transactions: BrokerWalletTxRow[];
  topupRequests: BrokerWalletTopupRow[];
}

function topupStatusTone(status: BrokerWalletTopupRow["status"]) {
  switch (status) {
    case "APPROVED":
      return "emerald" as const;
    case "PENDING":
      return "amber" as const;
    case "REJECTED":
      return "rose" as const;
  }
}

export function BrokerWalletClient({
  walletBalancePaise,
  transactions,
  topupRequests,
}: BrokerWalletClientProps) {
  const router = useRouter();
  const [amountRupees, setAmountRupees] = React.useState("10000");
  const [paymentMethod, setPaymentMethod] = React.useState<
    "UPI" | "NEFT" | "IMPS" | "RTGS"
  >("UPI");
  const [utrReference, setUtrReference] = React.useState("");
  const [note, setNote] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmitTopup(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const rupees = Number(amountRupees);
    if (!Number.isFinite(rupees) || rupees < 100) {
      setFeedback({
        type: "err",
        text: "Enter a valid amount of at least Rs. 100.",
      });
      return;
    }

    startTransition(async () => {
      const res = await brokerRequestWalletTopupAction({
        amountPaise: Math.round(rupees * 100),
        paymentMethod,
        utrReference,
        note,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.message });
        return;
      }

      setUtrReference("");
      setNote("");
      setFeedback({
        type: "ok",
        text: "Top-up request submitted. Admin will verify the UTR and credit your wallet.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Available Prepaid Wallet Balance
          </p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-foreground">
            {formatInrFromPaise(walletBalancePaise)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Instant 1-click ticket issuance deducts net wholesale fare (Retail minus your commission) with zero payment gateway fees.
          </p>
        </div>
        <Link
          href="/broker/book"
          className="inline-flex min-h-[40px] items-center rounded-sm bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline hover:bg-primary/90"
        >
          Book with wallet
        </Link>
      </div>

      <form
        onSubmit={handleSubmitTopup}
        className="space-y-4 rounded-md border border-border bg-surface p-5"
      >
        <div>
          <h2 className="text-base font-bold text-foreground">
            Submit NEFT / UPI Wallet Top-Up
          </h2>
          <p className="text-xs text-muted-foreground">
            Transfer advance funds to the agency bank/UPI account and enter the UTR/transaction reference below for admin verification.
          </p>
        </div>

        {feedback ? (
          <div
            role="status"
            className={
              feedback.type === "ok"
                ? "rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
                : "rounded-sm border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900"
            }
          >
            {feedback.text}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="topup-amount"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Amount (Rs.)
            </label>
            <Input
              id="topup-amount"
              type="number"
              min={100}
              max={500000}
              step="1"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              required
            />
          </div>
          <div>
            <label
              htmlFor="topup-method"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Transfer Method
            </label>
            <select
              id="topup-method"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value as "UPI" | "NEFT" | "IMPS" | "RTGS",
                )
              }
              className="h-10 w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
            >
              <option value="UPI">UPI</option>
              <option value="NEFT">NEFT</option>
              <option value="IMPS">IMPS</option>
              <option value="RTGS">RTGS</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="topup-utr"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              UTR / Transaction Ref
            </label>
            <Input
              id="topup-utr"
              value={utrReference}
              onChange={(e) => setUtrReference(e.target.value)}
              placeholder="e.g. 432918273645"
              required
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (bank name / sender)"
            className="max-w-md"
          />
          <Button type="submit" disabled={isPending}>
            {isPending ? "Submitting..." : "Submit Top-Up Request"}
          </Button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Top-Up Requests</h2>
        {topupRequests.length === 0 ? (
          <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted-foreground">
            No wallet top-up requests submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-raised text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Date (IST)</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">UTR / Ref</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topupRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                      {formatIstDateTime(req.createdAtIso)}
                    </td>
                    <td className="px-4 py-2.5">{req.paymentMethod}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {req.utrReference}
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums">
                      {formatInrFromPaise(req.amountPaise)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={topupStatusTone(req.status)}>
                        {req.status}
                      </Badge>
                      {req.rejectionReason ? (
                        <span className="ml-2 text-xs text-danger">
                          {req.rejectionReason}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Wallet Passbook</h2>
        {transactions.length === 0 ? (
          <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted-foreground">
            No wallet transactions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-raised text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Date (IST)</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Ref</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((tx) => {
                  const isCredit = tx.deltaPaise > 0;
                  return (
                    <tr key={tx.id}>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        {formatIstDateTime(tx.createdAtIso)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {tx.txType}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {tx.reference ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary">
                        {tx.note}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                          isCredit ? "text-success" : "text-danger"
                        }`}
                      >
                        {isCredit ? "+" : "-"}
                        {formatInrFromPaise(Math.abs(tx.deltaPaise))}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {formatInrFromPaise(tx.balanceAfterPaise)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

