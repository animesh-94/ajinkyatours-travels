"use client";

import { Check, Clock, Shield } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { SeatMapCell, SeatVisualStatus } from "./types";

interface SeatTileProps {
  seat: SeatMapCell;
  selected: boolean;
  isWindow: boolean;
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

const STYLE_BY_STATUS: Record<SeatVisualStatus, string> = {
  AVAILABLE:
    "border-solid border-[var(--seat-available-border)] bg-[var(--seat-available-bg)] text-foreground hover:border-saffron-text",
  SELECTED:
    "border-solid border-[var(--seat-selected-bg)] bg-[var(--seat-selected-bg)] text-[var(--seat-selected-fg)] font-bold",
  HELD:
    "border-dashed border-[var(--seat-held-border)] bg-[var(--seat-held-bg)] text-[var(--seat-held-fg)] cursor-not-allowed",
  BOOKED:
    "border-solid border-border bg-[var(--seat-booked-bg)] text-[var(--seat-booked-fg)] cursor-not-allowed",
  LADIES_ONLY:
    "border-solid border-[var(--seat-ladies-border)] bg-[var(--seat-ladies-bg)] text-[var(--seat-ladies-fg)] hover:border-saffron-text",
};

export function SeatTile({
  seat,
  selected,
  isWindow,
  onToggle,
}: SeatTileProps) {
  const reducedMotion = useReducedMotion();
  const visual = getSeatVisualStatus(seat, selected);
  const isBooked = visual === "BOOKED";
  const isHeld = visual === "HELD";
  const disabled = isBooked || isHeld;

  const deckLabel = seat.deck === "LOWER" ? "lower deck" : "upper deck";
  const posLabel = isWindow ? "window" : "aisle";
  const statusLabel =
    visual === "LADIES_ONLY"
      ? "ladies-only available"
      : visual === "HELD"
        ? "held by another traveller"
        : visual.toLowerCase();

  return (
    <motion.button
      type="button"
      disabled={disabled}
      tabIndex={isBooked ? -1 : 0}
      onClick={() => onToggle(seat)}
      aria-pressed={selected}
      aria-label={`Seat ${seat.seatNumber}, ${deckLabel}, ${posLabel}, ${statusLabel}`}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.94 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 500, damping: 30 }
      }
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-sm border-[1.5px] text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        seat.seatType === "SLEEPER"
          ? "min-h-[68px] min-w-[48px] flex-col gap-0.5 px-1.5 py-2"
          : "min-h-[44px] min-w-[44px] flex-col gap-0.5 px-1.5 py-1",
        STYLE_BY_STATUS[visual],
      )}
    >
      {isBooked ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        >
          <defs>
            <pattern
              id={`hatch-${seat.id}`}
              width="6"
              height="6"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#hatch-${seat.id})`} />
        </svg>
      ) : null}

      <span className="relative z-10">{seat.seatNumber}</span>

      {visual === "SELECTED" ? (
        <Check className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
      ) : isHeld ? (
        <Clock className="relative z-10 h-3 w-3" aria-hidden="true" />
      ) : visual === "LADIES_ONLY" ? (
        <Shield className="relative z-10 h-3 w-3" aria-hidden="true" />
      ) : null}
    </motion.button>
  );
}
