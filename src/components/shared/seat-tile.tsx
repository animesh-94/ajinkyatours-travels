"use client";

import { Check, Clock } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { SeatMapCell, SeatVisualStatus } from "./types";

interface SeatTileProps {
  seat: SeatMapCell;
  selected: boolean;
  isWindow: boolean;
  dimmed?: boolean;
  showPrice?: boolean;
  onToggle: (seat: SeatMapCell) => void;
}

export function getSeatVisualStatus(
  seat: SeatMapCell,
  selected: boolean,
): SeatVisualStatus {
  if (selected) return "SELECTED";
  if (seat.status === "HELD") return "HELD";
  if (seat.status === "BOOKED" || seat.status === "BLOCKED") return "BOOKED";
  if (seat.isLadiesOnly) return "LADIES_ONLY";
  return "AVAILABLE";
}

function formatCompactInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

export function SeatTile({
  seat,
  selected,
  isWindow,
  dimmed = false,
  showPrice = true,
  onToggle,
}: SeatTileProps) {
  const reducedMotion = useReducedMotion();
  const visual = getSeatVisualStatus(seat, selected);
  const isBooked = visual === "BOOKED";
  const isHeld = visual === "HELD";
  const isLadies = visual === "LADIES_ONLY";
  const disabled = isBooked || isHeld;

  const deckLabel = seat.deck === "LOWER" ? "lower deck" : "upper deck";
  const posLabel = isWindow ? "window" : "aisle";
  const statusLabel = isLadies
    ? "ladies-only available"
    : isHeld
      ? "held by another traveller"
      : visual.toLowerCase();

  const isSleeper = seat.seatType === "SLEEPER";

  // RedBus-inspired color states
  const frameClass =
    visual === "SELECTED"
      ? "border-[#E84C1C] bg-[#E84C1C] text-white shadow-[0_6px_16px_-6px_rgba(232,76,28,0.55)]"
      : visual === "BOOKED"
        ? "border-zinc-300 bg-zinc-200/80 text-zinc-400 cursor-not-allowed"
        : visual === "HELD"
          ? "border-dashed border-amber-500 bg-amber-50 text-amber-800 cursor-not-allowed"
          : visual === "LADIES_ONLY"
            ? "border-pink-500 bg-pink-50/75 text-pink-900 hover:bg-pink-100/80"
            : "border-emerald-600 bg-white text-zinc-900 hover:bg-emerald-50/60";

  const accentFill =
    visual === "SELECTED"
      ? "bg-white/25"
      : visual === "BOOKED"
        ? "bg-zinc-300"
        : visual === "HELD"
          ? "bg-amber-300/60"
          : visual === "LADIES_ONLY"
            ? "bg-pink-400/35"
            : "bg-emerald-500/25";

  const displayFarePaise = seat.baseFarePaise ?? seat.fareInclusivePaise;

  return (
    <motion.button
      type="button"
      disabled={disabled}
      tabIndex={isBooked ? -1 : 0}
      onClick={() => onToggle(seat)}
      aria-pressed={selected}
      aria-label={`Seat ${seat.seatNumber}, ${deckLabel}, ${posLabel}, ${statusLabel}, ${formatCompactInr(displayFarePaise)}`}
      whileHover={
        disabled || reducedMotion ? undefined : { y: -1.5, scale: 1.03 }
      }
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.94 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 520, damping: 32 }
      }
      className={cn(
        "group/seat relative flex cursor-pointer flex-col items-center justify-between overflow-hidden rounded-md border-[1.5px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C]",
        isSleeper
          ? "h-[82px] w-[48px] px-1 pt-2 pb-1.5"
          : "h-[48px] w-[46px] px-1 pt-1.5 pb-1",
        frameClass,
        dimmed && !selected && "opacity-35",
      )}
    >
      {isSleeper ? (
        <>
          {/* Sleeper pillow bolster */}
          <span
            aria-hidden="true"
            className={cn(
              "h-2.5 w-7 rounded-sm border",
              visual === "SELECTED"
                ? "border-white/40 bg-white/25"
                : visual === "BOOKED"
                  ? "border-zinc-300 bg-zinc-300"
                  : isLadies
                    ? "border-pink-400 bg-pink-200/70"
                    : "border-emerald-600/40 bg-emerald-50",
            )}
          />
          <span className="text-[11px] font-bold leading-none">
            {seat.seatNumber}
          </span>
          <span className="flex items-center gap-0.5 text-[9px] font-semibold leading-none opacity-85">
            {visual === "SELECTED" ? (
              <Check className="h-3 w-3" aria-hidden="true" />
            ) : isHeld ? (
              <Clock className="h-3 w-3" aria-hidden="true" />
            ) : isBooked ? (
              "Sold"
            ) : showPrice ? (
              formatCompactInr(displayFarePaise)
            ) : null}
          </span>
        </>
      ) : (
        <>
          {/* Contoured Seater headrest & cushion rim */}
          <span className="flex w-full items-center justify-between px-0.5">
            <span className={cn("h-2 w-0.5 rounded-full", accentFill)} />
            <span className="text-[11px] font-bold leading-none">
              {seat.seatNumber}
            </span>
            <span className={cn("h-2 w-0.5 rounded-full", accentFill)} />
          </span>

          {/* Lower seat base cushion indicator */}
          <span
            className={cn(
              "flex h-3.5 w-8 items-center justify-center rounded-sm text-[8.5px] font-bold leading-none",
              visual === "SELECTED"
                ? "bg-white/20 text-white"
                : visual === "BOOKED"
                  ? "bg-zinc-300/75 text-zinc-500"
                  : isHeld
                    ? "bg-amber-200/60 text-amber-900"
                    : isLadies
                      ? "bg-pink-200/70 text-pink-900"
                      : "bg-zinc-100 text-zinc-600",
            )}
          >
            {visual === "SELECTED" ? (
              <Check className="h-2.5 w-2.5" aria-hidden="true" />
            ) : isHeld ? (
              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
            ) : isBooked ? (
              "Sold"
            ) : showPrice ? (
              formatCompactInr(displayFarePaise)
            ) : null}
          </span>
        </>
      )}
    </motion.button>
  );
}
