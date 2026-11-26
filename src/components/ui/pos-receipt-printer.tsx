"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface PosReceiptPassenger {
  seatNumber: string;
  passengerName: string;
  passengerAge: number;
  passengerGender: string;
}

export interface PosReceiptPrinterProps {
  merchantName: string;
  merchantAddress: string;
  merchantPhone: string;
  merchantGst?: string;
  pnr: string;
  status: string;
  routeName: string;
  vehicleSummary: string;
  departureLabel: string;
  arrivalLabel: string;
  boardingPoint: string;
  droppingPoint: string;
  customerEmail: string;
  customerPhone: string;
  passengers: PosReceiptPassenger[];
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  paymentLabel?: string;
  printTrigger?: number;
  autoPlay?: boolean;
  className?: string;
}

function ReceiptBarcode({ value }: { value: string }) {
  const bars = React.useMemo(() => {
    const out: number[] = [];
    const src = value.toUpperCase();
    for (let i = 0; i < 46; i++) {
      const code = src.charCodeAt(i % src.length) + i * 19;
      out.push((code % 3) + 1);
    }
    return out;
  }, [value]);

  return (
    <div className="flex flex-col items-center gap-1.5 pt-1">
      <div
        aria-hidden="true"
        className="flex h-9 items-stretch justify-center gap-[1.5px]"
      >
        {bars.map((w, idx) => (
          <span
            key={idx}
            className="bg-zinc-900"
            style={{ width: `${w === 3 ? 2.5 : w === 2 ? 1.6 : 1}px` }}
          />
        ))}
      </div>
      <span className="font-mono text-[10px] tracking-[0.26em] text-zinc-500">
        {value}
      </span>
    </div>
  );
}

/**
 * Exportable POS Thermal Receipt Printer React component.
 * Renders a sleek physical card-terminal printer slot with realistic paper
 * extrusion physics, subtle roller shadow, and serrated torn thermal edge.
 */
export function PosReceiptPrinter({
  merchantName,
  merchantAddress,
  merchantPhone,
  merchantGst,
  pnr,
  status,
  routeName,
  vehicleSummary,
  departureLabel,
  arrivalLabel,
  boardingPoint,
  droppingPoint,
  customerPhone,
  passengers,
  subtotalPaise,
  gstPaise,
  totalPaise,
  paymentLabel = "Razorpay · Paid",
  printTrigger = 0,
  autoPlay = true,
  className,
}: PosReceiptPrinterProps) {
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = React.useState(false);
  const [isPrinting, setIsPrinting] = React.useState(
    !reducedMotion && autoPlay,
  );

  React.useEffect(() => {
    if (reducedMotion || !autoPlay) {
      setIsPrinting(false);
      return;
    }
    setIsPrinting(true);
    const t = window.setTimeout(() => setIsPrinting(false), 1850);
    return () => window.clearTimeout(t);
  }, [printTrigger, reducedMotion, autoPlay]);

  async function handleCopyPnr() {
    try {
      await navigator.clipboard.writeText(pnr);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  const isConfirmed = status === "CONFIRMED";

  return (
    <div className={cn("mx-auto w-full max-w-[420px]", className)}>
      {/* Sleek Hardware Printer Slot Bar (Apple/Square/Stripe industrial finish) */}
      <motion.div
        key={`head-${printTrigger}`}
        animate={
          isPrinting && !reducedMotion
            ? { x: [0, -0.6, 0.6, -0.4, 0.4, 0] }
            : { x: 0 }
        }
        transition={{
          duration: 0.24,
          repeat: isPrinting && !reducedMotion ? 6 : 0,
          ease: "linear",
        }}
        className="relative z-20 rounded-[18px] border border-zinc-700/70 bg-gradient-to-b from-[#2B2C31] via-[#1C1D21] to-[#131417] px-5 pt-4 pb-3.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.16)]"
      >
        {/* Minimal hardware indicator row */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2 w-2 rounded-full transition-colors",
                isPrinting
                  ? "animate-pulse bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                  : isConfirmed
                    ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                    : "bg-amber-400",
              )}
            />
            <span className="font-sans text-[11px] font-medium tracking-wide text-zinc-400">
              {isPrinting
                ? "Printing receipt..."
                : isConfirmed
                  ? "Receipt ready"
                  : status}
            </span>
          </div>

          <span className="font-mono text-[10px] tracking-widest text-zinc-500">
            TERMINAL 01
          </span>
        </div>

        {/* Deep Recessed Paper Output Slit */}
        <div className="relative h-3.5 w-full rounded-full bg-[#070709] shadow-[inset_0_5px_9px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.08)]">
          <div
            aria-hidden="true"
            className="absolute inset-x-3 top-1/2 h-[1px] -translate-y-1/2 bg-white/10"
          />
        </div>
      </motion.div>

      {/* Thermal Receipt Paper Extruding Downward */}
      <div className="relative z-10 -mt-2.5 overflow-hidden px-4 pb-5">
        <motion.div
          key={`paper-${printTrigger}`}
          initial={reducedMotion ? { y: 0 } : { y: "-98%" }}
          animate={{ y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  duration: 1.85,
                  ease: [0.22, 0.88, 0.36, 1],
                }
          }
          className="relative mx-auto w-full bg-white text-zinc-900 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.05)]"
        >
          {/* Realistic cast shadow from the printer slot onto the emerging paper */}
          <div
            aria-hidden="true"
            className="h-5 w-full bg-gradient-to-b from-black/22 via-black/6 to-transparent"
          />

          <div className="space-y-4 px-5 pt-1 pb-6 font-sans">
            {/* Merchant Header */}
            <div className="border-b border-dashed border-zinc-200 pb-4 text-center">
              <p className="text-sm font-bold tracking-wide text-zinc-950 uppercase">
                {merchantName}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                {merchantAddress}
              </p>
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-zinc-400">
                {merchantPhone}
                {merchantGst ? ` · GSTIN ${merchantGst}` : ""}
              </p>
            </div>

            {/* PNR + Status Row */}
            <div className="flex items-center justify-between border-b border-dashed border-zinc-200 pb-3.5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  PNR Number
                </p>
                <button
                  type="button"
                  onClick={handleCopyPnr}
                  className="mt-0.5 inline-flex cursor-pointer items-center gap-1.5 font-mono text-base font-bold tracking-wider text-zinc-950 hover:text-[#D84E55]"
                >
                  <span>{pnr}</span>
                  {copied ? (
                    <Check
                      className="h-3.5 w-3.5 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy
                      className="h-3.5 w-3.5 text-zinc-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  isConfirmed
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
                )}
              >
                {isConfirmed ? "Paid & Confirmed" : status}
              </span>
            </div>

            {/* Route & Bus Details */}
            <div className="space-y-3 border-b border-dashed border-zinc-200 pb-4">
              <div>
                <p className="text-sm font-bold text-zinc-950">{routeName}</p>
                <p className="mt-0.5 text-xs text-zinc-500">{vehicleSummary}</p>
              </div>

              {/* Boarding -> Dropping clean timeline */}
              <div className="relative space-y-2.5 pl-4 text-xs">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-[4px] w-[1px] border-l border-dashed border-zinc-300"
                />
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-4 h-2 w-2 rounded-full bg-emerald-600"
                  />
                  <p className="font-semibold text-zinc-900">{boardingPoint}</p>
                  <p className="tabular-nums text-[11px] text-zinc-500">
                    Departs {departureLabel} · Report 15 min prior
                  </p>
                </div>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-4 h-2 w-2 rounded-full bg-[#D84E55]"
                  />
                  <p className="font-semibold text-zinc-900">{droppingPoint}</p>
                  <p className="tabular-nums text-[11px] text-zinc-500">
                    Arrives {arrivalLabel}
                  </p>
                </div>
              </div>
            </div>

            {/* Passengers & Seats */}
            <div className="space-y-2 border-b border-dashed border-zinc-200 pb-4 text-xs">
              <div className="flex justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                <span>Passenger &amp; Seat</span>
                <span>Age / Sex</span>
              </div>
              {passengers.map((p) => (
                <div
                  key={p.seatNumber}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded bg-zinc-100 px-1.5 font-mono text-[11px] font-bold text-zinc-900">
                      {p.seatNumber}
                    </span>
                    <span className="truncate font-medium text-zinc-900">
                      {p.passengerName}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-500">
                    {p.passengerAge}
                    {p.passengerGender.charAt(0)}
                  </span>
                </div>
              ))}
            </div>

            {/* Itemized Fare Summary */}
            <div className="space-y-1.5 border-b border-dashed border-zinc-200 pb-4 text-xs tabular-nums">
              <div className="flex justify-between text-zinc-500">
                <span>Fare (5% online discount applied)</span>
                <span className="font-medium text-zinc-800">
                  {formatInrFromPaise(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>GST (5%)</span>
                <span className="font-medium text-zinc-800">
                  {formatInrFromPaise(gstPaise)}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-2 text-zinc-950">
                <span className="text-sm font-bold">Total Paid</span>
                <span className="font-mono text-lg font-bold">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
              <div className="flex justify-between pt-0.5 text-[11px] text-zinc-400">
                <span>{paymentLabel}</span>
                <span>+91 {customerPhone}</span>
              </div>
            </div>

            {/* Scannable Barcode */}
            <ReceiptBarcode value={pnr} />
          </div>

          {/* Crisp Triangular Torn Thermal Paper Bottom Edge */}
          <div
            aria-hidden="true"
            className="h-3 w-full"
            style={{
              backgroundImage:
                "linear-gradient(135deg, #ffffff 50%, transparent 50%), linear-gradient(225deg, #ffffff 50%, transparent 50%)",
              backgroundSize: "12px 12px",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "bottom left",
              filter: "drop-shadow(0 2px 1px rgba(0,0,0,0.06))",
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
