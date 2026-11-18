"use client";

import * as React from "react";
import type SeatchartInstance from "seatchart";
import type { Options, SeatIndex } from "seatchart";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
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

/**
 * Client-only bridge over the `seatchart` library rendering interactive
 * seater/sleeper bus & car decks while keeping selection state in React.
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
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<SeatchartInstance | null>(null);
  const selectedIdsRef = React.useRef(selectedSeatIds);
  const onSelectionChangeRef = React.useRef(onSelectionChange);
  const onLimitNoticeRef = React.useRef(onLimitNotice);
  const isSyncingRef = React.useRef(false);

  selectedIdsRef.current = selectedSeatIds;
  onSelectionChangeRef.current = onSelectionChange;
  onLimitNoticeRef.current = onLimitNotice;

  const rowMapping = React.useMemo(() => {
    const uniqueRows = Array.from(
      new Set(deckSeats.map((s) => s.rowIndex)),
    ).sort((a, b) => a - b);
    const toLocalRow = new Map<number, number>();
    uniqueRows.forEach((rawRow, idx) => {
      toLocalRow.set(rawRow, idx);
    });

    const coordToSeat = new Map<string, SeatMapCell>();
    const seatIdToCoord = new Map<string, SeatIndex>();

    for (const seat of deckSeats) {
      const r = toLocalRow.get(seat.rowIndex) ?? 0;
      const c = seat.colIndex;
      coordToSeat.set(`${r},${c}`, seat);
      seatIdToCoord.set(seat.id, { row: r, col: c });
    }

    return {
      rowCount: Math.max(uniqueRows.length, 1),
      coordToSeat,
      seatIdToCoord,
    };
  }, [deckSeats]);

  const deckKey = React.useMemo(
    () =>
      deckSeats
        .map(
          (s) =>
            `${s.id}:${s.status}:${s.fareInclusivePaise}:${s.seatType}:${s.isLadiesOnly ? 1 : 0}`,
        )
        .join("|") + `::pf=${priceFilterPaise}::sp=${showPrice ? 1 : 0}`,
    [deckSeats, priceFilterPaise, showPrice],
  );

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    el.innerHTML = "";
    instanceRef.current = null;

    async function mountSeatchart() {
      const mod = await import("seatchart");
      if (cancelled || !containerRef.current) return;

      const Seatchart = mod.default;
      const currentSelected = new Set(selectedIdsRef.current);

      const disabledSeats: SeatIndex[] = [];
      const reservedSeats: SeatIndex[] = [];
      const initialSelectedSeats: SeatIndex[] = [];

      const ladiesCoords: SeatIndex[] = [];
      const sleeperCoords: SeatIndex[] = [];
      const ladiesSleeperCoords: SeatIndex[] = [];
      const heldCoords: SeatIndex[] = [];
      const heldSleeperCoords: SeatIndex[] = [];
      const bookedSleeperCoords: SeatIndex[] = [];
      const dimmedCoords: SeatIndex[] = [];
      const dimmedSleeperCoords: SeatIndex[] = [];

      for (let r = 0; r < rowMapping.rowCount; r++) {
        for (let c = 0; c < cols; c++) {
          const seat = rowMapping.coordToSeat.get(`${r},${c}`);
          const coord: SeatIndex = { row: r, col: c };
          if (!seat) {
            disabledSeats.push(coord);
            continue;
          }

          const isSleeper = seat.seatType === "SLEEPER";
          const isHeld = seat.status === "HELD";
          const isReserved =
            seat.status === "BOOKED" ||
            seat.status === "HELD" ||
            seat.status === "BLOCKED";
          const isDimmed =
            priceFilterPaise !== "ALL" &&
            seat.status === "AVAILABLE" &&
            seat.fareInclusivePaise !== priceFilterPaise;

          if (isReserved) {
            reservedSeats.push(coord);
            if (isHeld) {
              if (isSleeper) heldSleeperCoords.push(coord);
              else heldCoords.push(coord);
            } else if (isSleeper) {
              bookedSleeperCoords.push(coord);
            }
          } else {
            if (currentSelected.has(seat.id)) {
              initialSelectedSeats.push(coord);
            }
            if (isDimmed) {
              if (isSleeper) dimmedSleeperCoords.push(coord);
              else dimmedCoords.push(coord);
            } else if (seat.isLadiesOnly) {
              if (isSleeper) ladiesSleeperCoords.push(coord);
              else ladiesCoords.push(coord);
            } else if (isSleeper) {
              sleeperCoords.push(coord);
            }
          }
        }
      }

      const options: Options = {
        map: {
          rows: rowMapping.rowCount,
          columns: cols,
          columnSpacers:
            aisleAfterCol !== null && aisleAfterCol < cols - 1
              ? [aisleAfterCol]
              : [],
          frontVisible: false,
          indexerRows: { visible: false },
          indexerColumns: { visible: false },
          disabledSeats,
          reservedSeats,
          selectedSeats: initialSelectedSeats,
          seatLabel: (idx) => {
            const seat = rowMapping.coordToSeat.get(`${idx.row},${idx.col}`);
            if (!seat) return "";
            if (showPrice && seat.status === "AVAILABLE") {
              const rs = Math.round(seat.fareInclusivePaise / 100);
              return `${seat.seatNumber}\n₹${rs}`;
            }
            return seat.seatNumber;
          },
          seatTypes: {
            default: {
              label: "Available",
              price: 0,
              cssClass: "ajk-sc-seater",
            },
            sleeper: {
              label: "Sleeper Berth",
              price: 0,
              cssClass: "ajk-sc-sleeper",
              seats: sleeperCoords,
            },
            ladies: {
              label: "Ladies Only",
              price: 0,
              cssClass: "ajk-sc-ladies",
              seats: ladiesCoords,
            },
            ladies_sleeper: {
              label: "Ladies Sleeper",
              price: 0,
              cssClass: "ajk-sc-sleeper ajk-sc-ladies",
              seats: ladiesSleeperCoords,
            },
            held: {
              label: "Held",
              price: 0,
              cssClass: "ajk-sc-held",
              seats: heldCoords,
            },
            held_sleeper: {
              label: "Held Sleeper",
              price: 0,
              cssClass: "ajk-sc-sleeper ajk-sc-held",
              seats: heldSleeperCoords,
            },
            booked_sleeper: {
              label: "Booked Sleeper",
              price: 0,
              cssClass: "ajk-sc-sleeper",
              seats: bookedSleeperCoords,
            },
            dimmed: {
              label: "Other Price",
              price: 0,
              cssClass: "ajk-sc-seater ajk-sc-dimmed",
              seats: dimmedCoords,
            },
            dimmed_sleeper: {
              label: "Other Price Sleeper",
              price: 0,
              cssClass: "ajk-sc-sleeper ajk-sc-dimmed",
              seats: dimmedSleeperCoords,
            },
          },
        },
        cart: { visible: false },
        legendVisible: false,
      };

      const target = containerRef.current;
      if (!target) return;
      target.innerHTML = "";
      const sc = new Seatchart(target, options);
      instanceRef.current = sc;

      // Apply descriptive tooltips to every rendered seat tile
      const seatEls = target.querySelectorAll<HTMLElement>(".sc-seat-row");
      seatEls.forEach((rowEl, rIdx) => {
        const tiles = rowEl.querySelectorAll<HTMLElement>(".sc-seat");
        tiles.forEach((tileEl, cIdx) => {
          const seat = rowMapping.coordToSeat.get(`${rIdx},${cIdx}`);
          if (!seat) return;
          const parts = [
            seat.seatNumber,
            seat.seatType === "SLEEPER" ? "Sleeper" : "Seater",
            seat.status,
            formatInrFromPaise(seat.fareInclusivePaise),
            seat.isLadiesOnly ? "Ladies Only" : null,
          ].filter(Boolean);
          tileEl.title = parts.join(" · ");
          tileEl.setAttribute("aria-label", parts.join(", "));
        });
      });

      sc.addEventListener("seatchange", (e) => {
        if (isSyncingRef.current) return;

        const clickedSeat = rowMapping.coordToSeat.get(
          `${e.current.index.row},${e.current.index.col}`,
        );
        if (!clickedSeat) return;

        if (bookingMode === "FULL_VEHICLE") {
          const allAvailable = deckSeats.every(
            (s) => s.status === "AVAILABLE",
          );
          if (!allAvailable) {
            isSyncingRef.current = true;
            sc.setSeat(e.current.index, { state: e.previous.state });
            isSyncingRef.current = false;
            return;
          }

          const shouldSelectAll = e.current.state === "selected";
          isSyncingRef.current = true;
          for (const seat of deckSeats) {
            const coord = rowMapping.seatIdToCoord.get(seat.id);
            if (coord) {
              sc.setSeat(coord, {
                state: shouldSelectAll ? "selected" : "available",
              });
            }
          }
          isSyncingRef.current = false;
          onLimitNoticeRef.current?.(null);
          onSelectionChangeRef.current(
            shouldSelectAll ? deckSeats.map((s) => s.id) : [],
          );
          return;
        }

        const prevSelected = selectedIdsRef.current;
        if (e.current.state === "selected") {
          if (prevSelected.includes(clickedSeat.id)) return;
          if (
            prevSelected.length >= SITE_CONFIG.bookingRules.maxSeatsPerBooking
          ) {
            isSyncingRef.current = true;
            sc.setSeat(e.current.index, { state: "available" });
            isSyncingRef.current = false;
            onLimitNoticeRef.current?.(
              `Maximum ${SITE_CONFIG.bookingRules.maxSeatsPerBooking} seats can be booked together.`,
            );
            return;
          }
          onLimitNoticeRef.current?.(null);
          onSelectionChangeRef.current([...prevSelected, clickedSeat.id]);
        } else if (e.current.state === "available") {
          if (!prevSelected.includes(clickedSeat.id)) return;
          onLimitNoticeRef.current?.(null);
          onSelectionChangeRef.current(
            prevSelected.filter((id) => id !== clickedSeat.id),
          );
        }
      });
    }

    void mountSeatchart();

    return () => {
      cancelled = true;
      instanceRef.current = null;
    };
  }, [
    aisleAfterCol,
    bookingMode,
    cols,
    deckKey,
    deckSeats,
    priceFilterPaise,
    rowMapping,
    showPrice,
  ]);

  // Sync external selection updates (e.g., removing a seat chip from summary)
  React.useEffect(() => {
    const sc = instanceRef.current;
    if (!sc) return;

    const selectedSet = new Set(selectedSeatIds);
    isSyncingRef.current = true;
    for (const seat of deckSeats) {
      if (seat.status !== "AVAILABLE") continue;
      const coord = rowMapping.seatIdToCoord.get(seat.id);
      if (!coord) continue;
      const current = sc.getSeat(coord);
      const targetState = selectedSet.has(seat.id) ? "selected" : "available";
      if (current.state !== targetState) {
        sc.setSeat(coord, { state: targetState });
      }
    }
    isSyncingRef.current = false;
  }, [deckSeats, rowMapping, selectedSeatIds]);

  return (
    <div
      ref={containerRef}
      className="ajk-seatchart-host flex justify-center overflow-x-auto py-1"
    />
  );
}

