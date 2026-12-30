"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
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
  pnr?: string;
  status: string;
  routeName: string;
  vehicleSummary: string;
  departureLabel: string;
  arrivalLabel?: string;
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

/**
 * Parses a boarding/dropping point string cleanly so the stop name and optional
 * pickup clock time never collide or duplicate.
 */
function parseStopLabel(raw: string): { place: string; clock?: string } {
  const cleaned = raw.replace(/\s*\(Drop\)$/i, "").replace(/\s*\(उतार\)$/i, "").trim();
  const parts = cleaned.split(" · ");
  if (parts.length > 1) {
    const last = parts[parts.length - 1]?.trim();
    if (last && /\d{1,2}:\d{2}\s*(AM|PM)/i.test(last)) {
      return {
        place: parts.slice(0, -1).join(" · ").trim(),
        clock: last,
      };
    }
  }
  return { place: cleaned };
}

/**
 * Extracts a crisp date label (e.g. "28 Nov 2026") from a formatted IST timestamp,
 * and falls back to the full string if needed.
 */
function formatCompactDateLine(
  dateTimeLabel: string,
  overrideClock?: string,
): string {
  const commaIdx = dateTimeLabel.indexOf(",");
  if (commaIdx === -1) return dateTimeLabel;
  const datePart = dateTimeLabel.slice(0, commaIdx).trim();
  const timePart = dateTimeLabel
    .slice(commaIdx + 1)
    .replace(/\s*IST$/i, "")
    .trim();
  const clock = overrideClock ?? timePart;
  return clock ? `${datePart} · ${clock}` : datePart;
}

/**
 * Keeps the vehicle line concise on a single row without registration numbers
 * or dangling "(AC)" wraps (buses may be reassigned operationally).
 */
function formatCleanCoachSummary(raw: string): string {
  return raw
    .replace(/\s*[·\-–]\s*[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4}/gi, "")
    .replace(/\s*\([A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4}[^)]*\)/gi, "")
    .replace(/\s*\((AC|NON_AC)\)\s*$/i, "")
    .replace(/\s*\(AC Room Package\)/i, " · AC Room")
    .replace(/\s*\(Non-AC Room Package\)/i, " · Non-AC Room")
    .trim();
}

/**
 * Exportable POS Thermal Receipt Printer React component.
 * Renders a physical card-terminal printer slot with realistic paper extrusion
 * physics, subtle roller shadow, spacious Swiss-grid boarding details, and
 * serrated torn thermal edge.
 */
export function PosReceiptPrinter({
  merchantName,
  merchantAddress,
  merchantPhone,
  merchantGst,
  status,
  routeName,
  vehicleSummary,
  departureLabel,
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

  const isConfirmed = status === "CONFIRMED";
  const parsedBoarding = parseStopLabel(boardingPoint);
  const parsedDropping = parseStopLabel(droppingPoint);
  const boardingSchedule = formatCompactDateLine(
    departureLabel,
    parsedBoarding.clock,
  );
  const coachLine = formatCleanCoachSummary(vehicleSummary);

  return (
    <div className={cn("mx-auto w-full max-w-[424px]", className)}>
      {/* Sleek Hardware Printer Slot Bar */}
      <motion.div
        key={`head-${printTrigger}`}
        animate={
          isPrinting && !reducedMotion
            ? { x: [0, -0.5, 0.5, -0.35, 0.35, 0] }
            : { x: 0 }
        }
        transition={{
          duration: 0.24,
          repeat: isPrinting && !reducedMotion ? 6 : 0,
          ease: "linear",
        }}
        className="relative z-20 rounded-[18px] border border-zinc-700/70 bg-gradient-to-b from-[#2B2C31] via-[#1C1D21] to-[#131417] px-5 pt-4 pb-3.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.16)]"
      >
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
          {/* Cast shadow from printer slot onto paper */}
          <div
            aria-hidden="true"
            className="h-5 w-full bg-gradient-to-b from-black/22 via-black/6 to-transparent"
          />

          <div className="px-6 pt-1 pb-7 font-sans">
            {/* 1. Merchant Identity */}
            <div className="border-b border-dashed border-zinc-200 pb-5 text-center">
              <p className="text-[13px] font-bold tracking-[0.08em] text-zinc-950 uppercase">
                {merchantName}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                {merchantAddress}
              </p>
              <p className="mt-1 font-mono text-[10px] tabular-nums text-zinc-400">
                {merchantPhone}
                {merchantGst ? ` · GSTIN ${merchantGst}` : ""}
              </p>
            </div>

            {/* 2. Booked Seats + Confirmation Badge */}
            <div className="flex items-center justify-between gap-3 border-b border-dashed border-zinc-200 py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                  Booked Seats
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {passengers.map((p) => (
                    <span
                      key={p.seatNumber}
                      className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 px-2 font-mono text-xs font-bold text-emerald-800"
                    >
                      {p.seatNumber}
                    </span>
                  ))}
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold",
                  isConfirmed
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
                )}
              >
                {isConfirmed ? "Paid & Confirmed" : status}
              </span>
            </div>

            {/* 3. Spacious Journey Block (Clean 2-Column Boarding / Return Grid) */}
            <div className="border-b border-dashed border-zinc-200 py-5">
              <p className="text-[15px] font-bold leading-snug tracking-tight text-zinc-950">
                {routeName}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{coachLine}</p>

              <div className="mt-5 grid grid-cols-2 gap-4">
                {/* Boarding Column */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-600"
                    />
                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                      Boarding
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold leading-snug text-zinc-900">
                    {parsedBoarding.place}
                  </p>
                  <p className="text-[11px] tabular-nums text-zinc-500">
                    {boardingSchedule}
                  </p>
                </div>

                {/* Return Drop Column */}
                <div className="space-y-1 border-l border-zinc-100 pl-4">
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#D84E55]"
                    />
                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                      Return Drop
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold leading-snug text-zinc-900">
                    {parsedDropping.place}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[11px] text-zinc-400">
                Please report 15 minutes before pickup time.
              </p>
            </div>

            {/* 4. Passengers & Seats Manifest */}
            <div className="space-y-3 border-b border-dashed border-zinc-200 py-5 text-xs">
              <div className="flex justify-between text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                <span>Travellers ({passengers.length})</span>
                <span>Age / Sex</span>
              </div>
              <div className="space-y-2.5">
                {passengers.map((p) => (
                  <div
                    key={p.seatNumber}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded bg-zinc-100 px-1.5 font-mono text-[11px] font-bold text-zinc-900">
                        {p.seatNumber}
                      </span>
                      <span className="truncate text-[13px] font-medium text-zinc-900">
                        {p.passengerName}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-500">
                      {p.passengerAge} · {p.passengerGender.charAt(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Itemized Fare Summary */}
            <div className="space-y-2 pt-5 text-xs tabular-nums">
              <div className="flex justify-between text-zinc-500">
                <span>Tour Fare</span>
                <span className="font-medium text-zinc-800">
                  {formatInrFromPaise(subtotalPaise)}
                </span>
              </div>
              {gstPaise > 0 ? (
                <div className="flex justify-between text-zinc-500">
                  <span>GST</span>
                  <span className="font-medium text-zinc-800">
                    {formatInrFromPaise(gstPaise)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between pt-3 text-zinc-950">
                <span className="text-sm font-bold">Total Paid</span>
                <span className="font-mono text-lg font-bold tracking-tight">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-[11px] text-zinc-400">
                <span>{paymentLabel}</span>
                <span>+91 {customerPhone}</span>
              </div>
            </div>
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
