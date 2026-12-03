"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

export type PaymentOverlayPhase = "verifying" | "confirmed";

/**
 * Option B — Calibrated concentric ring + emerald checkmark confirmation card.
 * Both neutral track and animated emerald arc share exact SVG viewBox center
 * (38, 38) so there is zero ring drift on any browser or zoom level.
 */
export function PaymentApprovedRingCard({
  phase,
  amountPaise,
  seatNumbers,
  reducedMotion = false,
}: {
  phase: PaymentOverlayPhase;
  amountPaise: number;
  seatNumbers: string[];
  reducedMotion?: boolean;
}) {
  const isConfirmed = phase === "confirmed";
  const radius = 32;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-8 py-10 text-center shadow-lg">
      <div className="relative mx-auto flex h-[76px] w-[76px] items-center justify-center">
        {isConfirmed && !reducedMotion ? (
          <motion.span
            initial={{ scale: 0.9, opacity: 0.45 }}
            animate={{ scale: 1.38, opacity: 0 }}
            transition={{ duration: 0.75, ease: "easeOut" }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full border-2 border-emerald-500/60"
          />
        ) : null}

        {/* Base Neutral Track + Confirmed Emerald Ring (exact center 38,38) */}
        <svg
          width="76"
          height="76"
          viewBox="0 0 76 76"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        >
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke="#E4E4E7"
            strokeWidth="3.5"
          />

          {isConfirmed ? (
            <>
              <g transform="rotate(-90 38 38)">
                <motion.circle
                  cx="38"
                  cy="38"
                  r={radius}
                  stroke="#16A34A"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{
                    strokeDashoffset: reducedMotion ? 0 : circumference * 0.72,
                  }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.46,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </g>
              <motion.path
                d="M25.5 39L34 47.5L51 30"
                stroke="#16A34A"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reducedMotion ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.34,
                  delay: reducedMotion ? 0 : 0.16,
                  ease: "easeOut",
                }}
              />
            </>
          ) : null}
        </svg>

        {/* Verifying Spinner Arc on its own 76x76 SVG (HTML 50% 50% center = exact 38,38) */}
        {!isConfirmed ? (
          <svg
            width="76"
            height="76"
            viewBox="0 0 76 76"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full animate-spin"
            style={{ animationDuration: "0.85s" }}
          >
            <g transform="rotate(-90 38 38)">
              <circle
                cx="38"
                cy="38"
                r={radius}
                stroke="#18181B"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={`${circumference * 0.28} ${circumference}`}
              />
            </g>
          </svg>
        ) : null}
      </div>

      <motion.div
        key={phase}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.22 }}
        className="mt-6 space-y-1.5"
      >
        <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-zinc-950">
          {formatInrFromPaise(amountPaise)}
        </p>
        <p
          className={cn(
            "text-xs font-semibold",
            isConfirmed ? "text-emerald-700" : "text-zinc-500",
          )}
        >
          {isConfirmed
            ? "Payment Approved via Razorpay"
            : "Verifying Razorpay payment..."}
        </p>
        <p className="pt-2 text-xs text-zinc-400">
          {isConfirmed
            ? `Seats ${seatNumbers.join(", ")} confirmed · Preparing receipt...`
            : `${SITE_CONFIG.brandName} · Mumbai`}
        </p>
      </motion.div>
    </div>
  );
}

/**
 * Full-screen confirmation overlay triggered immediately when Razorpay returns
 * a successful payment callback, bridging cleanly into the POS thermal receipt.
 */
export function PaymentConfirmationOverlay({
  phase,
  amountPaise,
  seatNumbers,
}: {
  phase: PaymentOverlayPhase | null;
  amountPaise: number;
  seatNumbers: string[];
}) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {phase ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Payment confirmation status"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#F5F5F7]/92 px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.25, ease: "easeOut" }}
            className="w-full max-w-[390px]"
          >
            <PaymentApprovedRingCard
              phase={phase}
              amountPaise={amountPaise}
              seatNumbers={seatNumbers}
              reducedMotion={Boolean(reducedMotion)}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
