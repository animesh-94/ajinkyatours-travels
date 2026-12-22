"use client";

import * as React from "react";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { SeatMapCell } from "./types";

interface SeatchartDeckProps {
  deckSeats: SeatMapCell[];
  cols: number;
  aisleAfterCol: number | null;
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  selectedSeatIds: string[];
  priceFilterPaise: number | "ALL";
  showPrice: boolean;
  onSelectionChange: (nextSeatIds: string[]) => void;
  onLimitNotice?: (msg: string | null) => void;
}

export type RedBusSeatVisualTone =
  | "available"
  | "selected"
  | "ladies"
  | "held"
  | "booked";

const SEAT_PALETTE: Record<
  RedBusSeatVisualTone,
  {
    fill: string;
    armFill: string;
    stroke: string;
    text: string;
  }
> = {
  available: {
    fill: "#FFFFFF",
    armFill: "#F8FAFC",
    stroke: "#16A34A",
    text: "#09090B",
  },
  selected: {
    fill: "#16A34A",
    armFill: "#15803D",
    stroke: "#15803D",
    text: "#FFFFFF",
  },
  ladies: {
    fill: "#FDF2F8",
    armFill: "#FCE7F3",
    stroke: "#EC4899",
    text: "#9D174D",
  },
  held: {
    fill: "#FEF3C7",
    armFill: "#FDE68A",
    stroke: "#D97706",
    text: "#92400E",
  },
  booked: {
    fill: "#E4E4E7",
    armFill: "#D4D4D8",
    stroke: "#A1A1AA",
    text: "#71717A",
  },
};

/**
 * Authentic RedBus-style sculpted push-back bus chair SVG icon
 * (curved headrest/backrest, side armrests, and clean seat label centered inside).
 */
export function RedBusChairSvg({
  tone,
  label,
  size = "md",
}: {
  tone: RedBusSeatVisualTone;
  label?: string;
  size?: "sm" | "md";
}) {
  const p = SEAT_PALETTE[tone];
  const dims = size === "sm" ? "h-6 w-6" : "h-10 w-10";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn(dims, "shrink-0")}
    >
      {/* Main seat cushion */}
      <rect
        x="7"
        y="4"
        width="26"
        height="27"
        rx="5"
        fill={p.fill}
        stroke={p.stroke}
        strokeWidth="1.7"
      />
      {/* Left armrest */}
      <rect
        x="3.5"
        y="12"
        width="4.5"
        height="17"
        rx="2.2"
        fill={p.armFill}
        stroke={p.stroke}
        strokeWidth="1.5"
      />
      {/* Right armrest */}
      <rect
        x="32"
        y="12"
        width="4.5"
        height="17"
        rx="2.2"
        fill={p.armFill}
        stroke={p.stroke}
        strokeWidth="1.5"
      />
      {/* Bottom backrest lip (iconic RedBus push-back contour) */}
      <rect
        x="7"
        y="29.5"
        width="26"
        height="6"
        rx="3"
        fill={p.armFill}
        stroke={p.stroke}
        strokeWidth="1.6"
      />
      {label ? (
        <text
          x="20"
          y="20.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={p.text}
          fontSize={label.length > 2 ? "10" : "12"}
          fontWeight="800"
          fontFamily="var(--font-sans), system-ui, sans-serif"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

/**
 * Authentic RedBus-style vertical sleeper berth SVG icon with pillow bar.
 */
function RedBusSleeperSvg({
  tone,
  label,
}: {
  tone: RedBusSeatVisualTone;
  label?: string;
}) {
  const p = SEAT_PALETTE[tone];

  return (
    <svg viewBox="0 0 38 68" fill="none" aria-hidden="true" className="h-16 w-9 shrink-0">
      <rect
        x="3"
        y="3"
        width="32"
        height="62"
        rx="6"
        fill={p.fill}
        stroke={p.stroke}
        strokeWidth="1.7"
      />
      {/* Pillow cushion at bottom */}
      <rect
        x="8"
        y="51"
        width="22"
        height="8"
        rx="3"
        fill={p.armFill}
        stroke={p.stroke}
        strokeWidth="1.4"
      />
      {label ? (
        <text
          x="19"
          y="29"
          textAnchor="middle"
          dominantBaseline="central"
          fill={p.text}
          fontSize="10.5"
          fontWeight="700"
          fontFamily="var(--font-sans), system-ui, sans-serif"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

/**
 * Pixel-aligned RedBus Seat UI deck that faithfully renders any vehicle matrix
 * — including Ajinkya Tours' official 49-seat 2×2 layout (A–N & 1–35 with rear
 * 5-seat bench 31–35 aligned straight under all 5 columns).
 */
export function SeatchartDeck({
  deckSeats,
  cols,
  aisleAfterCol,
  bookingMode,
  selectedSeatIds,
  priceFilterPaise,
  showPrice,
  onSelectionChange,
  onLimitNotice,
}: SeatchartDeckProps) {
  const selectedSet = React.useMemo(
    () => new Set(selectedSeatIds),
    [selectedSeatIds],
  );

  const gridModel = React.useMemo(() => {
    const uniqueRows = Array.from(
      new Set(deckSeats.map((s) => s.rowIndex)),
    ).sort((a, b) => a - b);

    const coordToSeat = new Map<string, SeatMapCell>();
    for (const seat of deckSeats) {
      coordToSeat.set(`${seat.rowIndex},${seat.colIndex}`, seat);
    }

    return {
      rows: uniqueRows,
      coordToSeat,
    };
  }, [deckSeats]);

  const hasExplicitAisleSpacer =
    aisleAfterCol !== null && aisleAfterCol >= 0 && aisleAfterCol < cols - 1;

  const gridTemplateColumns = React.useMemo(() => {
    const tracks: string[] = [];
    for (let c = 0; c < cols; c++) {
      tracks.push("minmax(48px, 56px)");
      if (hasExplicitAisleSpacer && c === aisleAfterCol) {
        tracks.push("22px");
      }
    }
    return tracks.join(" ");
  }, [cols, aisleAfterCol, hasExplicitAisleSpacer]);

  function handleSeatClick(seat: SeatMapCell) {
    if (seat.status !== "AVAILABLE") return;

    if (bookingMode === "FULL_VEHICLE") {
      const allAvailable = deckSeats.every((s) => s.status === "AVAILABLE");
      if (!allAvailable) return;
      onLimitNotice?.(null);
      const isSelected = selectedSet.has(seat.id);
      onSelectionChange(isSelected ? [] : deckSeats.map((s) => s.id));
      return;
    }

    if (selectedSet.has(seat.id)) {
      onLimitNotice?.(null);
      onSelectionChange(selectedSeatIds.filter((id) => id !== seat.id));
      return;
    }

    if (selectedSeatIds.length >= SITE_CONFIG.bookingRules.maxSeatsPerBooking) {
      onLimitNotice?.(
        `Maximum ${SITE_CONFIG.bookingRules.maxSeatsPerBooking} seats can be booked together.`,
      );
      return;
    }

    onLimitNotice?.(null);
    onSelectionChange([...selectedSeatIds, seat.id]);
  }

  return (
    <div className="flex justify-center overflow-x-auto py-2">
      <div
        role="group"
        aria-label="Bus seat map"
        className="grid items-start gap-x-1.5 gap-y-3"
        style={{ gridTemplateColumns }}
      >
        {gridModel.rows.map((rowIdx) => {
          const cells: React.ReactNode[] = [];

          for (let c = 0; c < cols; c++) {
            const seat = gridModel.coordToSeat.get(`${rowIdx},${c}`);

            if (!seat) {
              cells.push(
                <div
                  key={`aisle-${rowIdx}-${c}`}
                  aria-hidden="true"
                  className="h-10 w-full"
                />,
              );
            } else {
              const isSelected = selectedSet.has(seat.id);
              const isReserved =
                seat.status === "BOOKED" ||
                seat.status === "HELD" ||
                seat.status === "BLOCKED";
              const isDimmed =
                priceFilterPaise !== "ALL" &&
                seat.status === "AVAILABLE" &&
                seat.fareInclusivePaise !== priceFilterPaise;

              const tone: RedBusSeatVisualTone = isSelected
                ? "selected"
                : seat.status === "HELD"
                  ? "held"
                  : isReserved
                    ? "booked"
                    : seat.isLadiesOnly
                      ? "ladies"
                      : "available";

              const displayFarePaise =
                seat.baseFarePaise ?? seat.fareInclusivePaise;
              const fareRs = Math.round(displayFarePaise / 100);
              const subCaption =
                seat.status === "BOOKED" || seat.status === "BLOCKED"
                  ? "Sold"
                  : seat.status === "HELD"
                    ? "Held"
                    : showPrice
                      ? `₹${fareRs.toLocaleString("en-IN")}`
                      : "";

              const ariaLabel = [
                `Seat ${seat.seatNumber}`,
                seat.seatType === "SLEEPER" ? "Sleeper" : "Seater",
                isSelected ? "Selected" : seat.status,
                formatInrFromPaise(displayFarePaise),
                seat.isLadiesOnly ? "Ladies Only" : null,
              ]
                .filter(Boolean)
                .join(", ");

              cells.push(
                <button
                  key={seat.id}
                  type="button"
                  aria-label={ariaLabel}
                  aria-pressed={isSelected}
                  disabled={isReserved}
                  title={ariaLabel}
                  onClick={() => handleSeatClick(seat)}
                  className={cn(
                    "group flex flex-col items-center justify-start rounded-md py-0.5 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]",
                    isReserved
                      ? "cursor-not-allowed opacity-85"
                      : "cursor-pointer hover:-translate-y-0.5",
                    isDimmed && !isSelected ? "opacity-30" : "opacity-100",
                  )}
                >
                  {seat.seatType === "SLEEPER" ? (
                    <RedBusSleeperSvg tone={tone} label={seat.seatNumber} />
                  ) : (
                    <RedBusChairSvg tone={tone} label={seat.seatNumber} />
                  )}

                  {subCaption ? (
                    <span
                      className={cn(
                        "mt-0.5 text-xs leading-tight font-bold tabular-nums",
                        isSelected
                          ? "text-[#15803D]"
                          : isReserved
                            ? "text-zinc-600"
                            : "text-zinc-900",
                      )}
                    >
                      {subCaption}
                    </span>
                  ) : null}
                </button>,
              );
            }

            if (hasExplicitAisleSpacer && c === aisleAfterCol) {
              cells.push(
                <div
                  key={`spacer-${rowIdx}-${c}`}
                  aria-hidden="true"
                  className="h-10 w-full"
                />,
              );
            }
          }

          return <React.Fragment key={rowIdx}>{cells}</React.Fragment>;
        })}
      </div>
    </div>
  );
}
