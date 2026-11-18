"use client";

import * as React from "react";
import { Check, Clock, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/layout/locale-provider";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { SeatTile } from "./seat-tile";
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

export function SeatMap({
  seats,
  rows,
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
  const [activeDeck, setActiveDeck] = React.useState<"LOWER" | "UPPER">("LOWER");

  const deckSeats = React.useMemo(
    () => (hasUpperDeck ? seats.filter((s) => s.deck === activeDeck) : seats),
    [seats, hasUpperDeck, activeDeck],
  );

  const rowNumbers = React.useMemo(() => {
    const presentRows = new Set(deckSeats.map((s) => s.rowIndex));
    return Array.from({ length: rows }, (_, idx) => idx).filter((idx) =>
      presentRows.has(idx),
    );
  }, [deckSeats, rows]);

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

  function handleToggle(seat: SeatMapCell) {
    if (bookingMode === "FULL_VEHICLE") {
      const allAvailable = seats.every((s) => s.status === "AVAILABLE");
      if (!allAvailable) return;
      onSelectionChange(
        selectedSeatIds.length === seats.length ? [] : seats.map((s) => s.id),
      );
      return;
    }

    if (selectedSet.has(seat.id)) {
      onSelectionChange(selectedSeatIds.filter((id) => id !== seat.id));
      return;
    }
    if (selectedSeatIds.length >= SITE_CONFIG.bookingRules.maxSeatsPerBooking) {
      return;
    }
    onSelectionChange([...selectedSeatIds, seat.id]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-surface p-3 text-xs font-medium text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-4 w-4 rounded-sm border-[1.5px] border-[var(--seat-available-border)] bg-[var(--seat-available-bg)]" />
          {messages.seatMap.available}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-[var(--seat-selected-bg)] bg-[var(--seat-selected-bg)] text-[var(--seat-selected-fg)]">
            <Check className="h-3 w-3" aria-hidden="true" />
          </span>
          {messages.seatMap.selected}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-dashed border-[var(--seat-held-border)] bg-[var(--seat-held-bg)] text-[var(--seat-held-fg)]">
            <Clock className="h-3 w-3" aria-hidden="true" />
          </span>
          {messages.seatMap.held}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="relative h-4 w-4 overflow-hidden rounded-sm border border-border bg-[var(--seat-booked-bg)]">
            <svg className="h-full w-full opacity-50" aria-hidden="true">
              <line x1="0" y1="16" x2="16" y2="0" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          {messages.seatMap.booked}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-[var(--seat-ladies-border)] bg-[var(--seat-ladies-bg)] text-[var(--seat-ladies-fg)]">
            <Shield className="h-3 w-3" aria-hidden="true" />
          </span>
          {messages.seatMap.ladiesOnly}
        </span>
      </div>

      {bookingMode === "FULL_VEHICLE" ? (
        <div className="rounded-md border border-border bg-surface-raised p-3 text-sm text-text-secondary">
          <p className="font-semibold text-foreground">
            {messages.seatMap.fullCarTitle}
          </p>
          <p className="mt-0.5">
            {formatMessage(messages.seatMap.fullCarHint, {
              count: seats.length,
            })}
          </p>
        </div>
      ) : null}

      {hasUpperDeck ? (
        <div
          role="tablist"
          aria-label="Deck selector"
          className="inline-flex rounded-sm border border-border bg-surface p-1"
        >
          {(["LOWER", "UPPER"] as const).map((deck) => (
            <button
              key={deck}
              type="button"
              role="tab"
              aria-selected={activeDeck === deck}
              onClick={() => setActiveDeck(deck)}
              className={cn(
                "min-h-[44px] cursor-pointer rounded-sm px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeDeck === deck
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:text-foreground",
              )}
            >
              {deck === "LOWER"
                ? messages.seatMap.lowerDeck
                : messages.seatMap.upperDeck}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mx-auto max-w-md rounded-md border border-border bg-surface p-4">
        <div className="mb-4 flex items-center justify-between border-b border-accent-gold/50 pb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <span>
            {hasUpperDeck
              ? activeDeck === "LOWER"
                ? messages.seatMap.lowerDeck
                : messages.seatMap.upperDeck
              : bookingMode === "FULL_VEHICLE"
                ? messages.seatMap.fullCarTitle
                : messages.seatMap.lowerDeck}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
              <path d="M3.5 12H9.5M14.5 12H20.5M12 14.5V20.5" stroke="currentColor" strokeWidth="1.75" />
            </svg>
            <span>{messages.seatMap.driverFront}</span>
          </span>
        </div>

        <div className="space-y-2.5">
          {rowNumbers.map((rowIdx) => (
            <div key={rowIdx} className="flex items-center justify-center gap-2">
              {Array.from({ length: cols }, (_, colIdx) => {
                const cell = deckSeats.find(
                  (s) => s.rowIndex === rowIdx && s.colIndex === colIdx,
                );
                const addAisle = aisleAfterCol !== null && colIdx === aisleAfterCol;
                const isWindow = colIdx === 0 || colIdx === cols - 1;
                return (
                  <React.Fragment key={colIdx}>
                    {cell ? (
                      <SeatTile
                        seat={cell}
                        selected={selectedSet.has(cell.id)}
                        isWindow={isWindow}
                        onToggle={handleToggle}
                      />
                    ) : (
                      <div className="min-h-[44px] min-w-[44px]" aria-hidden="true" />
                    )}
                    {addAisle ? <div className="w-5 shrink-0" aria-hidden="true" /> : null}
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {hasLadiesSelected ? (
        <p className="text-sm font-medium text-[var(--seat-ladies-fg)]">
          {messages.seatMap.ladiesWarning}
        </p>
      ) : null}

      {!hideBottomBar ? (
        <div className="sticky bottom-2 z-20 flex flex-col gap-3 rounded-md border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {messages.seatMap.selectedSeatsLabel}
            </p>
            <p className="text-base font-semibold tabular-nums text-foreground">
              {selectedSeats.length > 0
                ? selectedSeats.map((s) => s.seatNumber).join(", ")
                : messages.seatMap.noSeatsSelected}
            </p>
            {bookingMode === "PER_SEAT" ? (
              <p className="text-xs text-muted-foreground">
                {formatMessage(messages.seatMap.maxSeatsNote, {
                  max: SITE_CONFIG.bookingRules.maxSeatsPerBooking,
                })}
              </p>
            ) : null}
          </div>

          <Button
            disabled={selectedSeats.length === 0 || isSubmitting}
            onClick={() => onHoldConfirm(selectedSeatIds)}
            className="w-full tabular-nums sm:w-auto"
          >
            {formatMessage(
              bookingMode === "FULL_VEHICLE"
                ? messages.seatMap.holdCarCta
                : messages.seatMap.holdSeatsCta,
              { total: formatInrFromPaise(totalPaise) },
            )}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
