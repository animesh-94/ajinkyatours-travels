"use client";

import * as React from "react";
import { useLocale } from "@/components/layout/locale-provider";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { RedBusChairSvg, SeatchartDeck } from "./seatchart-deck";
import type { SeatMapCell } from "./types";

interface SeatMapProps {
  seats: SeatMapCell[];
  rows: number;
  cols: number;
  aisleAfterCol: number | null;
  hasUpperDeck: boolean;
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  fullVehiclePricePaise?: number;
  selectedSeatIds: string[];
  onSelectionChange: (nextSeatIds: string[]) => void;
  onHoldConfirm: (seatIds: string[]) => void;
  isSubmitting?: boolean;
  hideBottomBar?: boolean;
}

function SteeringWheelIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-zinc-500"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <path
        d="M3.5 12H9.5M14.5 12H20.5M12 14.5V20.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function SeatMap({
  seats,
  cols,
  aisleAfterCol,
  hasUpperDeck,
  bookingMode,
  fullVehiclePricePaise,
  selectedSeatIds,
  onSelectionChange,
  onHoldConfirm,
  isSubmitting = false,
  hideBottomBar = false,
}: SeatMapProps) {
  const { messages } = useLocale();
  const [activeMobileDeck, setActiveMobileDeck] = React.useState<
    "LOWER" | "UPPER"
  >("LOWER");
  const [priceFilterPaise, setPriceFilterPaise] = React.useState<
    number | "ALL"
  >("ALL");
  const [limitNotice, setLimitNotice] = React.useState<string | null>(null);

  const distinctPrices = React.useMemo(() => {
    if (bookingMode === "FULL_VEHICLE") return [];
    return Array.from(
      new Set(
        seats
          .filter((s) => s.status === "AVAILABLE")
          .map((s) => s.fareInclusivePaise),
      ),
    ).sort((a, b) => a - b);
  }, [seats, bookingMode]);

  const selectedSet = React.useMemo(
    () => new Set(selectedSeatIds),
    [selectedSeatIds],
  );

  const selectedSeats = React.useMemo(
    () => seats.filter((s) => selectedSet.has(s.id)),
    [seats, selectedSet],
  );

  const totalPaise =
    bookingMode === "FULL_VEHICLE" && fullVehiclePricePaise !== undefined
      ? selectedSeats.length > 0
        ? fullVehiclePricePaise
        : 0
      : selectedSeats.reduce((sum, s) => sum + s.fareInclusivePaise, 0);

  const hasLadiesSelected = selectedSeats.some((s) => s.isLadiesOnly);

  function renderDeckChassis(deck: "LOWER" | "UPPER", title: string) {
    const deckSeats = hasUpperDeck
      ? seats.filter((s) => s.deck === deck)
      : seats;
    const availableCount = deckSeats.filter(
      (s) => s.status === "AVAILABLE",
    ).length;

    return (
      <div className="rounded-[20px] border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
        {/* RedBus-style Bus Cabin Front Header (Right-Hand-Drive Steering Wheel) */}
        <div className="mb-3 flex items-center justify-between border-b border-dashed border-zinc-200 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              {title}
            </p>
            <p className="text-[11px] tabular-nums text-zinc-500">
              {availableCount} available · {deckSeats.length} total seats
            </p>
          </div>
          {deck === "LOWER" ? (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Front
              </span>
              <span
                title="Driver"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50"
              >
                <SteeringWheelIcon />
              </span>
            </div>
          ) : (
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Upper Berth
            </span>
          )}
        </div>

        <SeatchartDeck
          deckSeats={deckSeats}
          cols={cols}
          aisleAfterCol={aisleAfterCol}
          bookingMode={bookingMode}
          selectedSeatIds={selectedSeatIds}
          priceFilterPaise={priceFilterPaise}
          showPrice={bookingMode !== "FULL_VEHICLE"}
          onSelectionChange={onSelectionChange}
          onLimitNotice={setLimitNotice}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Seat Price Filter Bar */}
      {distinctPrices.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-2xs">
          <span className="mr-1 text-xs font-semibold text-zinc-500">
            Seat Price:
          </span>
          <button
            type="button"
            onClick={() => setPriceFilterPaise("ALL")}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              priceFilterPaise === "ALL"
                ? "border-[#D84E55] bg-[#FEF2F2] text-[#C43C43]"
                : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white",
            )}
          >
            All ({seats.filter((s) => s.status === "AVAILABLE").length})
          </button>
          {distinctPrices.map((price) => (
            <button
              key={price}
              type="button"
              onClick={() =>
                setPriceFilterPaise(priceFilterPaise === price ? "ALL" : price)
              }
              className={cn(
                "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors",
                priceFilterPaise === price
                  ? "border-[#D84E55] bg-[#FEF2F2] text-[#C43C43]"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white",
              )}
            >
              {formatInrFromPaise(price)}
            </button>
          ))}
        </div>
      ) : null}

      {bookingMode === "FULL_VEHICLE" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-950">
          <p className="font-semibold">{messages.seatMap.fullCarTitle}</p>
          <p className="mt-0.5 text-xs text-amber-900">
            {formatMessage(messages.seatMap.fullCarHint, {
              count: seats.length,
            })}
          </p>
        </div>
      ) : null}

      {/* Mobile Deck Tabs when bus has Upper & Lower decks */}
      {hasUpperDeck ? (
        <div className="flex md:hidden">
          <div
            role="tablist"
            aria-label="Deck selector"
            className="grid w-full grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-100 p-1"
          >
            {(["LOWER", "UPPER"] as const).map((deck) => (
              <button
                key={deck}
                type="button"
                role="tab"
                aria-selected={activeMobileDeck === deck}
                onClick={() => setActiveMobileDeck(deck)}
                className={cn(
                  "min-h-[40px] cursor-pointer rounded-lg px-4 text-xs font-semibold transition-colors",
                  activeMobileDeck === deck
                    ? "bg-white text-[#D84E55] shadow-xs"
                    : "text-zinc-600 hover:text-zinc-950",
                )}
              >
                {deck === "LOWER"
                  ? messages.seatMap.lowerDeck
                  : messages.seatMap.upperDeck}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Seatchart Bus Chassis Deck(s) */}
      {hasUpperDeck ? (
        <>
          <div className="hidden gap-4 md:grid md:grid-cols-2">
            {renderDeckChassis("LOWER", messages.seatMap.lowerDeck)}
            {renderDeckChassis("UPPER", messages.seatMap.upperDeck)}
          </div>
          <div className="md:hidden">
            {activeMobileDeck === "LOWER"
              ? renderDeckChassis("LOWER", messages.seatMap.lowerDeck)
              : renderDeckChassis("UPPER", messages.seatMap.upperDeck)}
          </div>
        </>
      ) : (
        <div className="mx-auto max-w-md">
          {renderDeckChassis(
            "LOWER",
            bookingMode === "FULL_VEHICLE"
              ? messages.seatMap.fullCarTitle
              : messages.seatMap.lowerDeck,
          )}
        </div>
      )}

      {/* RedBus-style Know Your Seat Status Legend */}
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          Know your seat status
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-zinc-700">
          <span className="inline-flex items-center gap-2">
            <RedBusChairSvg tone="available" size="sm" />
            {messages.seatMap.available}
          </span>
          <span className="inline-flex items-center gap-2">
            <RedBusChairSvg tone="selected" size="sm" />
            {messages.seatMap.selected}
          </span>
          <span className="inline-flex items-center gap-2">
            <RedBusChairSvg tone="ladies" size="sm" />
            {messages.seatMap.ladiesOnly}
          </span>
          <span className="inline-flex items-center gap-2">
            <RedBusChairSvg tone="held" size="sm" />
            {messages.seatMap.held}
          </span>
          <span className="inline-flex items-center gap-2">
            <RedBusChairSvg tone="booked" size="sm" />
            {messages.seatMap.booked}
          </span>
        </div>
      </div>

      {limitNotice ? (
        <p
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950"
        >
          {limitNotice}
        </p>
      ) : null}

      {hasLadiesSelected ? (
        <p className="rounded-lg border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-semibold text-pink-900">
          {messages.seatMap.ladiesWarning}
        </p>
      ) : null}

      {!hideBottomBar ? (
        <div className="sticky bottom-2 z-20 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-md sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {messages.seatMap.selectedSeatsLabel}
            </p>
            <p className="text-base font-bold tabular-nums text-zinc-950">
              {selectedSeats.length > 0
                ? selectedSeats.map((s) => s.seatNumber).join(", ")
                : messages.seatMap.noSeatsSelected}
            </p>
            {bookingMode === "PER_SEAT" ? (
              <p className="text-xs text-zinc-500">
                {formatMessage(messages.seatMap.maxSeatsNote, {
                  max: SITE_CONFIG.bookingRules.maxSeatsPerBooking,
                })}
              </p>
            ) : null}
          </div>

          <Button
            disabled={selectedSeats.length === 0 || isSubmitting}
            onClick={() => onHoldConfirm(selectedSeatIds)}
          >
            {bookingMode === "FULL_VEHICLE"
              ? formatMessage(messages.seatMap.holdCarCta, {
                  total: formatInrFromPaise(totalPaise),
                })
              : formatMessage(messages.seatMap.holdSeatsCta, {
                  total: formatInrFromPaise(totalPaise),
                })}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
