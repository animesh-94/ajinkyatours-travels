"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, RotateCcw } from "lucide-react";
import { PaymentApprovedRingCard } from "@/components/booking/payment-confirmed-overlay";
import { PosReceiptPrinter } from "@/components/ui/pos-receipt-printer";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";

type Phase = "verifying" | "confirmed" | "receipt";

const SAMPLE_PASSENGERS = [
  {
    seatNumber: "A",
    passengerName: "Rajesh Kulkarni",
    passengerAge: 42,
    passengerGender: "MALE",
  },
  {
    seatNumber: "B",
    passengerName: "Sunita Kulkarni",
    passengerAge: 39,
    passengerGender: "FEMALE",
  },
];

export function PaymentSuccessAnimationDemo() {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = React.useState<Phase>("verifying");
  const [autoTransition, setAutoTransition] = React.useState(true);
  const [runId, setRunId] = React.useState(1);

  React.useEffect(() => {
    setPhase("verifying");

    const t1 = window.setTimeout(() => {
      setPhase("confirmed");
    }, 800);

    const t2 = autoTransition
      ? window.setTimeout(() => {
          setPhase("receipt");
        }, 2350)
      : null;

    return () => {
      window.clearTimeout(t1);
      if (t2) window.clearTimeout(t2);
    };
  }, [runId, autoTransition]);

  function replay() {
    setRunId((n) => n + 1);
  }

  return (
    <div className="mx-auto max-w-[900px] space-y-6">
      {/* Clean Demo Control Bar */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-[#D84E55]">
              Option B · Selected Post-Razorpay Flow Demo
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-zinc-950">
              Ring Morph Animation &amp; Redesigned POS Receipt
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Fixed concentric ring alignment (zero gap) + spacious 2-column
              boarding receipt with PNR removed.
            </p>
          </div>

          <button
            type="button"
            onClick={replay}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D84E55] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#C43C43]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Full Flow</span>
          </button>
        </div>

        {/* Stage Switcher + Auto-Transition Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "verifying", label: "1. Verifying" },
                { id: "confirmed", label: "2. Ring Approved" },
                { id: "receipt", label: "3. POS Receipt" },
              ] as const
            ).map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  setAutoTransition(false);
                  setPhase(step.id);
                }}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                  phase === step.id
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200",
                )}
              >
                {step.label}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-zinc-700">
            <input
              type="checkbox"
              checked={autoTransition}
              onChange={(e) => {
                setAutoTransition(e.target.checked);
                if (e.target.checked) setRunId((n) => n + 1);
              }}
              className="h-4 w-4 rounded border-zinc-300 accent-[#D84E55]"
            />
            <span>Auto-transition to POS receipt</span>
          </label>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="relative flex min-h-[580px] flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-[#F5F5F7] px-4 py-10">
        <AnimatePresence mode="wait">
          {phase !== "receipt" ? (
            <motion.div
              key={`ring-${runId}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: reducedMotion ? 0 : 0.28, ease: "easeOut" }}
              className="w-full max-w-[400px]"
            >
              <PaymentApprovedRingCard
                phase={phase}
                amountPaise={1296750}
                seatNumbers={["A", "B"]}
                reducedMotion={Boolean(reducedMotion)}
              />

              {!autoTransition && phase === "confirmed" ? (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setPhase("receipt")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 shadow-2xs hover:bg-zinc-50"
                  >
                    <span>Inspect POS Receipt →</span>
                  </button>
                </div>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key={`receipt-${runId}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex w-full max-w-[440px] flex-col items-center"
            >
              <div className="mb-5 flex flex-col items-center text-center">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                  <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                </span>
                <h2 className="mt-2.5 text-lg font-bold tracking-tight text-zinc-950">
                  Payment Successful
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  E-ticket sent to rajesh.kulkarni@example.com
                </p>
              </div>

              <PosReceiptPrinter
                merchantName={SITE_CONFIG.brandName}
                merchantAddress={SITE_CONFIG.officeAddressEn}
                merchantPhone={SITE_CONFIG.supportPhone}
                merchantGst={SITE_CONFIG.gstNumber}
                status="CONFIRMED"
                routeName="Ashtavinayak – Jejuri – Prati Balaji (3 Days)"
                vehicleSummary="Ajinkya 2x2 AC Luxury Bus (AC Room Package) · MH12AT2002 (AC)"
                departureLabel="28 Nov 2026, 4:45 am IST"
                arrivalLabel="30 Nov 2026, 9:00 pm IST"
                boardingPoint="Dadar – Veer Kotwal Udyan · 5:45 AM"
                droppingPoint="Dadar – Veer Kotwal Udyan (Drop)"
                customerEmail="rajesh.kulkarni@example.com"
                customerPhone="9822045123"
                passengers={SAMPLE_PASSENGERS}
                subtotalPaise={1235000}
                gstPaise={61750}
                totalPaise={1296750}
                printTrigger={runId}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
