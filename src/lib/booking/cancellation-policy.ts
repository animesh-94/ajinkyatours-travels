import { SITE_CONFIG } from "@/config/site";

export interface CancellationQuoteInput {
  departureTime: Date | string;
  totalPaidPaise: number;
  now?: Date;
  mode?: "STANDARD" | "OPERATOR";
}

export interface CancellationQuote {
  hoursUntilDeparture: number;
  cutoffHours: number;
  isWithinCutoff: boolean;
  feePct: number;
  refundPct: number;
  feePaise: number;
  refundPaise: number;
  eligibleForRefund: boolean;
  policyLabel: string;
}

/**
 * Official Ajinkya Tours cancellation policy calculator:
 * - Operator cancellation: 0% fee (100% full refund)
 * - >= 72 hours before departure: 20% cancellation fee (80% Razorpay refund)
 * - < 72 hours before departure / no-show: Non-refundable (100% fee, ₹0 refund)
 */
export function calculateCancellationQuote(
  input: CancellationQuoteInput,
): CancellationQuote {
  const cutoffHours = SITE_CONFIG.bookingRules.cancellationCutoffHours;
  const departureMs =
    typeof input.departureTime === "string"
      ? new Date(input.departureTime).getTime()
      : input.departureTime.getTime();
  const nowMs = (input.now ?? new Date()).getTime();
  const hoursUntilDeparture = (departureMs - nowMs) / (3600 * 1000);
  const safePaidPaise = Math.max(0, Math.round(input.totalPaidPaise));
  const isWithinCutoff = hoursUntilDeparture < cutoffHours;

  if (input.mode === "OPERATOR") {
    return {
      hoursUntilDeparture,
      cutoffHours,
      isWithinCutoff,
      feePct: 0,
      refundPct: 100,
      feePaise: 0,
      refundPaise: safePaidPaise,
      eligibleForRefund: safePaidPaise > 0,
      policyLabel: "Operator cancellation — 100% full refund",
    };
  }

  if (isWithinCutoff) {
    return {
      hoursUntilDeparture,
      cutoffHours,
      isWithinCutoff: true,
      feePct: 100,
      refundPct: 0,
      feePaise: safePaidPaise,
      refundPaise: 0,
      eligibleForRefund: false,
      policyLabel: `Within ${cutoffHours} hours of departure — non-refundable (no refund)`,
    };
  }

  const refundPctBps = SITE_CONFIG.bookingRules.cancellationRefundPctBps;
  const refundPaise = Math.round((safePaidPaise * refundPctBps) / 10000);
  const feePaise = safePaidPaise - refundPaise;
  const refundPct = Math.round(refundPctBps / 100);
  const feePct = 100 - refundPct;

  return {
    hoursUntilDeparture,
    cutoffHours,
    isWithinCutoff: false,
    feePct,
    refundPct,
    feePaise,
    refundPaise,
    eligibleForRefund: refundPaise > 0,
    policyLabel: `More than ${cutoffHours} hours before departure — ${feePct}% cancellation fee (${refundPct}% refund)`,
  };
}

export function maskEmailAddress(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}
