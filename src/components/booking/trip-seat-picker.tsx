"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, MapPin, Minus, Plus, Search, Users, X } from "lucide-react";
import { holdSeatsAction } from "@/actions/booking";
import { triggerBusRouteLoader } from "@/components/layout/bus-route-loader";
import { useLocale } from "@/components/layout/locale-provider";
import { SeatMap } from "@/components/shared/seat-map";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import {
  computePassengerFareBreakdown,
  resolvePassengerTariff,
} from "@/lib/booking/passenger-pricing";
import type { RouteStopOption, TripDetailData } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

function stripTimingSuffix(label: string): { name: string; timing?: string } {
  const parts = label.split(" · ");
  if (parts.length > 1) {
    return {
      name: parts.slice(0, -1).join(" · "),
      timing: parts[parts.length - 1],
    };
  }
  return { name: label };
}

function normalizeStopBaseName(label: string): string {
  return stripTimingSuffix(label)
    .name.replace(/\s*\(Drop\)$/i, "")
    .replace(/\s*\(उतार\)$/i, "")
    .trim()
    .toLowerCase();
}

export function TripSeatPicker({
  trip,
  isPreview = false,
}: {
  trip: TripDetailData;
  isPreview?: boolean;
}) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const [selectedSeatIds, setSelectedSeatIds] = React.useState<string[]>(() => {
    if (
      trip.bookingMode === "FULL_VEHICLE" &&
      trip.seats.every((s) => s.status === "AVAILABLE")
    ) {
      return trip.seats.map((s) => s.id);
    }
    return [];
  });
  const [boardingStopId, setBoardingStopId] = React.useState(
    trip.boardingStops[0]?.id ?? "",
  );
  const [droppingStopId, setDroppingStopId] = React.useState(() => {
    const firstBoarding = trip.boardingStops[0];
    if (firstBoarding) {
      const targetBase = normalizeStopBaseName(firstBoarding.labelEn);
      const matchedDrop = trip.droppingStops.find(
        (d) => normalizeStopBaseName(d.labelEn) === targetBase,
      );
      if (matchedDrop) return matchedDrop.id;
    }
    return trip.droppingStops[trip.droppingStops.length - 1]?.id ?? "";
  });
  const [customDropSelected, setCustomDropSelected] = React.useState(false);
  const [pointTab, setPointTab] = React.useState<"BOARDING" | "DROPPING">(
    "BOARDING",
  );
  const [stopSearch, setStopSearch] = React.useState("");
  const [previewNotice, setPreviewNotice] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [childWithSeatCount, setChildWithSeatCount] = React.useState(0);
  const [childWithoutSeatCount, setChildWithoutSeatCount] = React.useState(0);
  const [isPending, startTransition] = React.useTransition();

  // Keep seat availability synced with DB when passenger returns to an open tab
  React.useEffect(() => {
    if (isPreview) return;
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [isPreview, router]);

  // If a previously selected seat becomes Booked/Held in DB, deselect it cleanly
  React.useEffect(() => {
    const availableIds = new Set(
      trip.seats.filter((s) => s.status === "AVAILABLE").map((s) => s.id),
    );
    setSelectedSeatIds((prev) => {
      const next = prev.filter((id) => availableIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [trip.seats]);

  const selectedSeats = React.useMemo(() => {
    const set = new Set(selectedSeatIds);
    return trip.seats.filter((s) => set.has(s.id));
  }, [trip.seats, selectedSeatIds]);

  const fallbackAdultBase = React.useMemo(() => {
    if (typeof trip.baseFarePaise === "number" && trip.baseFarePaise > 0) {
      return trip.baseFarePaise;
    }
    const firstSeatInclusive = trip.seats[0]?.fareInclusivePaise ?? 650000;
    const gstBps = SITE_CONFIG.bookingRules.gstRateBps;
    const discBps = SITE_CONFIG.bookingRules.universalDiscountBps;
    const beforeGst = (firstSeatInclusive * 10000) / (10000 + gstBps);
    return Math.round((beforeGst * 10000) / (10000 - discBps));
  }, [trip.baseFarePaise, trip.seats]);

  const tariff = React.useMemo(
    () =>
      resolvePassengerTariff(
        trip.routeCode,
        trip.vehicleName,
        fallbackAdultBase,
      ),
    [trip.routeCode, trip.vehicleName, fallbackAdultBase],
  );

  // Keep Child (with seat) bounded so at least 1 Adult is always assigned to selected seats
  const maxChildWithSeat =
    trip.bookingMode === "PER_SEAT" && tariff.childWithSeatBasePaise !== null
      ? Math.max(0, selectedSeats.length - 1)
      : 0;
  const effectiveChildWithSeat = Math.min(childWithSeatCount, maxChildWithSeat);
  const adultCount = Math.max(0, selectedSeats.length - effectiveChildWithSeat);
  const effectiveChildWithoutSeat =
    trip.bookingMode === "PER_SEAT" &&
    tariff.childWithoutSeatBasePaise !== null &&
    selectedSeats.length > 0
      ? childWithoutSeatCount
      : 0;

  React.useEffect(() => {
    if (childWithSeatCount > maxChildWithSeat) {
      setChildWithSeatCount(maxChildWithSeat);
    }
  }, [childWithSeatCount, maxChildWithSeat]);

  const fareBreakdown = React.useMemo(() => {
    if (trip.bookingMode === "FULL_VEHICLE") {
      const total = selectedSeats.length > 0 ? trip.fullVehiclePricePaise : 0;
      const gstRateBps = SITE_CONFIG.bookingRules.gstRateBps;
      const sub = Math.round((total * 10000) / (10000 + gstRateBps));
      return {
        adultCount: selectedSeats.length,
        childWithSeatCount: 0,
        childWithoutSeatCount: 0,
        adultBaseSubtotalPaise: sub,
        childWithSeatBaseSubtotalPaise: 0,
        childWithoutSeatBaseSubtotalPaise: 0,
        baseTotalPaise: sub,
        discountPaise: 0,
        subtotalAfterDiscountPaise: sub,
        gstPaise: total - sub,
        totalPayablePaise: total,
        summaryLabel: `${selectedSeats.length} Seats`,
      };
    }

    return computePassengerFareBreakdown({
      adultCount,
      childWithSeatCount: effectiveChildWithSeat,
      childWithoutSeatCount: effectiveChildWithoutSeat,
      adultUnitBasePaise: tariff.adultBasePaise,
      childWithSeatUnitBasePaise: tariff.childWithSeatBasePaise,
      childWithoutSeatUnitBasePaise: tariff.childWithoutSeatBasePaise,
    });
  }, [
    trip.bookingMode,
    trip.fullVehiclePricePaise,
    selectedSeats.length,
    adultCount,
    effectiveChildWithSeat,
    effectiveChildWithoutSeat,
    tariff,
  ]);

  const totalPaise = fareBreakdown.totalPayablePaise;
  const subtotalPaise = fareBreakdown.subtotalAfterDiscountPaise;
  const gstPaise = fareBreakdown.gstPaise;

  function handleSelectBoarding(stop: RouteStopOption) {
    setBoardingStopId(stop.id);
    if (!customDropSelected) {
      const targetBase = normalizeStopBaseName(stop.labelEn);
      const matchedDrop = trip.droppingStops.find(
        (d) => normalizeStopBaseName(d.labelEn) === targetBase,
      );
      if (matchedDrop) {
        setDroppingStopId(matchedDrop.id);
      }
    }
  }

  function handleSelectDropping(stop: RouteStopOption) {
    setCustomDropSelected(true);
    setDroppingStopId(stop.id);
  }

  const normalizedQuery = stopSearch.trim().toLowerCase();
  const visibleStops = React.useMemo(() => {
    const list =
      pointTab === "BOARDING" ? trip.boardingStops : trip.droppingStops;
    if (!normalizedQuery) return list;
    return list.filter((stop) => {
      const haystack =
        `${stop.labelEn} ${stop.labelMr} ${stop.cityName ?? ""} ${stop.timing ?? ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [pointTab, trip.boardingStops, trip.droppingStops, normalizedQuery]);

  function removeSeat(seatId: string) {
    if (trip.bookingMode === "FULL_VEHICLE") return;
    setSelectedSeatIds((prev) => prev.filter((id) => id !== seatId));
  }

  function handleHold(seatIds: string[]) {
    setErrorMsg(null);
    if (isPreview) {
      setPreviewNotice(true);
      return;
    }

    startTransition(async () => {
      const res = await holdSeatsAction({
        tripId: trip.tripId,
        seatIds,
        boardingStopId,
        droppingStopId,
        quotedTotalPaise: totalPaise,
        adultCount: Math.max(1, adultCount),
        childWithSeatCount: effectiveChildWithSeat,
        childWithoutSeatCount: effectiveChildWithoutSeat,
      });

      if (!res.ok) {
        if (res.code === "PRICE_CHANGED" && res.newTotalPaise !== undefined) {
          setErrorMsg(
            `${res.message} Updated total: ${formatInrFromPaise(res.newTotalPaise)}.`,
          );
          router.refresh();
          return;
        }
        setErrorMsg(res.message);
        router.refresh();
        return;
      }

      triggerBusRouteLoader();
      router.push(`/checkout/${res.holdToken}`);
    });
  }

  const ctaLabel =
    trip.bookingMode === "FULL_VEHICLE"
      ? formatMessage(messages.seatMap.holdCarCta, {
          total: formatInrFromPaise(totalPaise),
        })
      : locale === "mr"
        ? formatMessage(messages.seatMap.holdSeatsCta, {
            total: formatInrFromPaise(totalPaise),
          })
        : `${selectedSeats.length > 1 ? "Book Seats" : "Book Seat"} (${formatInrFromPaise(totalPaise)})`;

  const activeBoarding = trip.boardingStops.find(
    (s) => s.id === boardingStopId,
  );
  const activeDropping = trip.droppingStops.find(
    (s) => s.id === droppingStopId,
  );

  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      {errorMsg ? (
        <ErrorState
          title="Could not hold seats"
          description={errorMsg}
          retryLabel={messages.states.retry}
          onRetry={() => {
            setErrorMsg(null);
            router.refresh();
          }}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Interactive Seat Map Workspace */}
        <div className="space-y-4 lg:col-span-7">
          <SeatMap
            seats={trip.seats}
            rows={trip.rows}
            cols={trip.cols}
            aisleAfterCol={trip.aisleAfterCol}
            hasUpperDeck={trip.hasUpperDeck}
            bookingMode={trip.bookingMode}
            fullVehiclePricePaise={trip.fullVehiclePricePaise}
            selectedSeatIds={selectedSeatIds}
            onSelectionChange={(next) => {
              setPreviewNotice(false);
              setSelectedSeatIds(next);
            }}
            onHoldConfirm={handleHold}
            isSubmitting={isPending}
            hideBottomBar={true}
          />
        </div>

        {/* Right Sticky Boarding & Fare Summary Card */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs">
            {/* Boarding / Dropping Point Tabs + Quick Search */}
            <div>
              <div
                role="tablist"
                aria-label="Select boarding or dropping point"
                className="grid grid-cols-2 border-b border-zinc-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pointTab === "BOARDING"}
                  onClick={() => {
                    setPointTab("BOARDING");
                    setStopSearch("");
                  }}
                  className={cn(
                    "cursor-pointer border-b-2 pb-3 text-sm font-bold transition-colors sm:text-base",
                    pointTab === "BOARDING"
                      ? "border-[#9A0606] text-[#9A0606]"
                      : "border-transparent text-zinc-800 hover:text-zinc-950",
                  )}
                >
                  {locale === "mr" ? "बोर्डिंग ठिकाण" : "Boarding Point"} (
                  {trip.boardingStops.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pointTab === "DROPPING"}
                  onClick={() => {
                    setPointTab("DROPPING");
                    setStopSearch("");
                  }}
                  className={cn(
                    "cursor-pointer border-b-2 pb-3 text-sm font-bold transition-colors sm:text-base",
                    pointTab === "DROPPING"
                      ? "border-[#9A0606] text-[#9A0606]"
                      : "border-transparent text-zinc-800 hover:text-zinc-950",
                  )}
                >
                  {locale === "mr" ? "उतरण्याचे ठिकाण" : "Dropping Point"} (
                  {trip.droppingStops.length})
                </button>
              </div>

              {/* Instant Stop Search Filter for 24 Pickup Points */}
              <div className="relative mt-3.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-700"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={stopSearch}
                  onChange={(e) => setStopSearch(e.target.value)}
                  placeholder={
                    pointTab === "BOARDING"
                      ? locale === "mr"
                        ? "बोर्डिंग ठिकाण शोधा (उदा. बोरिवली, दादर, ठाणे)..."
                        : "Search pickup point (e.g. Borivali, Dadar, Thane, Nerul)..."
                      : locale === "mr"
                        ? "उतरण्याचे ठिकाण शोधा..."
                        : "Search return drop point..."
                  }
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white pr-9 pl-9 text-sm font-medium text-zinc-950 placeholder:text-zinc-600 focus:border-[#9A0606] focus:outline-none focus:ring-2 focus:ring-[#9A0606]/15"
                />
                {stopSearch ? (
                  <button
                    type="button"
                    onClick={() => setStopSearch("")}
                    aria-label="Clear stop search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-zinc-700 hover:text-zinc-950"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="light-scrollbar mt-3 max-h-[275px] space-y-2 overflow-y-auto pr-1.5">
                {visibleStops.length === 0 ? (
                  <p className="py-6 text-center text-sm font-medium text-zinc-700">
                    No matching pickup point found for &ldquo;{stopSearch}&rdquo;.
                  </p>
                ) : (
                  visibleStops.map((stop) => {
                    const isBoardingTab = pointTab === "BOARDING";
                    const selected = isBoardingTab
                      ? stop.id === boardingStopId
                      : stop.id === droppingStopId;
                    const rawLabel =
                      locale === "mr" ? stop.labelMr : stop.labelEn;
                    const parsed = stripTimingSuffix(rawLabel);
                    const timeBadge = stop.timing ?? parsed.timing;

                    return (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() =>
                          isBoardingTab
                            ? handleSelectBoarding(stop)
                            : handleSelectDropping(stop)
                        }
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3.5 py-3 text-left transition-colors",
                          selected
                            ? "border-[#9A0606] bg-[#FEF2F2]"
                            : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50",
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                              selected ? "border-[#9A0606]" : "border-zinc-400",
                            )}
                          >
                            {selected ? (
                              <span className="h-2 w-2 rounded-full bg-[#9A0606]" />
                            ) : null}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-zinc-950">
                              {parsed.name}
                            </p>
                            {stop.cityName ? (
                              <p className="text-xs font-semibold text-zinc-700">
                                {stop.cityName}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {timeBadge ? (
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs font-bold tabular-nums",
                              selected
                                ? "border-[#9A0606]/35 bg-white text-[#9A0606]"
                                : "border-zinc-300 bg-zinc-50 text-zinc-900",
                            )}
                          >
                            <Clock
                              className="h-3 w-3 opacity-80"
                              aria-hidden="true"
                            />
                            {timeBadge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="mt-3.5 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    Boarding
                  </span>
                  <span className="truncate font-bold text-zinc-950">
                    {activeBoarding
                      ? locale === "mr"
                        ? activeBoarding.labelMr
                        : activeBoarding.labelEn
                      : "Select boarding"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#9A0606]"
                      aria-hidden="true"
                    />
                    Return Drop
                  </span>
                  <span className="truncate font-bold text-zinc-950">
                    {activeDropping
                      ? locale === "mr"
                        ? activeDropping.labelMr
                        : activeDropping.labelEn
                      : "Select drop"}
                  </span>
                </div>
              </div>
            </div>

            {/* Selected Seats */}
            <div className="border-t border-zinc-200 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-zinc-950">
                  {messages.seatMap.selectedSeatsLabel}
                </p>
                <span className="text-sm font-bold tabular-nums text-zinc-800">
                  {selectedSeats.length} /{" "}
                  {trip.bookingMode === "FULL_VEHICLE"
                    ? trip.seats.length
                    : SITE_CONFIG.bookingRules.maxSeatsPerBooking}
                </span>
              </div>

              {selectedSeats.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selectedSeats.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-emerald-900"
                    >
                      <span>{s.seatNumber}</span>
                      {trip.bookingMode === "PER_SEAT" ? (
                        <button
                          type="button"
                          onClick={() => removeSeat(s.id)}
                          aria-label={`Remove seat ${s.seatNumber}`}
                          className="cursor-pointer rounded-full p-0.5 text-emerald-800 hover:bg-emerald-100"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm font-medium text-zinc-700">
                  {messages.seatMap.noSeatsSelected}
                </p>
              )}
            </div>

            {/* Adult & Child Passenger Breakdown (Matches Official Price Chart) */}
            {trip.bookingMode === "PER_SEAT" &&
            (tariff.childWithSeatBasePaise !== null ||
              tariff.childWithoutSeatBasePaise !== null) ? (
              <div className="space-y-3 border-t border-zinc-200 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-bold text-zinc-950">
                    <Users
                      className="h-4 w-4 text-[#9A0606]"
                      aria-hidden="true"
                    />
                    <span>Passenger Count (Adult / Child)</span>
                  </p>
                  <span className="text-[11px] font-semibold text-zinc-600">
                    Broker coupon applied at checkout
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {/* Adult Count (Auto-synced with selected seats minus child-with-seat) */}
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-950">
                        Adult <span className="text-[#9A0606]">*</span>
                      </p>
                      <p className="text-[11px] font-medium tabular-nums text-zinc-600">
                        {formatInrFromPaise(tariff.adultBasePaise)} / seat
                      </p>
                    </div>
                    <span className="inline-flex h-8 min-w-[44px] items-center justify-center rounded-md border border-zinc-300 bg-white px-2.5 text-sm font-extrabold tabular-nums text-zinc-950">
                      {adultCount}
                    </span>
                  </div>

                  {/* Child with Bus Seat */}
                  {tariff.childWithSeatBasePaise !== null ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-950">
                          {tariff.childWithSeatLabel}
                        </p>
                        <p className="text-[11px] font-medium tabular-nums text-zinc-600">
                          {formatInrFromPaise(tariff.childWithSeatBasePaise)} / seat
                          {selectedSeats.length < 2
                            ? " · select 2+ seats to assign"
                            : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease child with seat"
                          disabled={effectiveChildWithSeat <= 0}
                          onClick={() =>
                            setChildWithSeatCount((c) => Math.max(0, c - 1))
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold tabular-nums text-zinc-950">
                          {effectiveChildWithSeat}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase child with seat"
                          disabled={effectiveChildWithSeat >= maxChildWithSeat}
                          onClick={() =>
                            setChildWithSeatCount((c) =>
                              Math.min(maxChildWithSeat, c + 1),
                            )
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Child without Bus Seat & Bed */}
                  {tariff.childWithoutSeatBasePaise !== null ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-950">
                          {tariff.childWithoutSeatLabel}
                        </p>
                        <p className="text-[11px] font-medium tabular-nums text-zinc-600">
                          {formatInrFromPaise(tariff.childWithoutSeatBasePaise)} · no bus seat needed
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease child without seat"
                          disabled={effectiveChildWithoutSeat <= 0}
                          onClick={() =>
                            setChildWithoutSeatCount((c) => Math.max(0, c - 1))
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold tabular-nums text-zinc-950">
                          {effectiveChildWithoutSeat}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase child without seat"
                          disabled={
                            selectedSeats.length === 0 ||
                            effectiveChildWithoutSeat >= 4
                          }
                          onClick={() =>
                            setChildWithoutSeatCount((c) => Math.min(4, c + 1))
                          }
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Fare Breakdown */}
            <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm">
              {selectedSeats.length > 0 && trip.bookingMode === "PER_SEAT" ? (
                <>
                  <div className="flex justify-between font-medium text-zinc-800">
                    <span>
                      Adults ({adultCount} ×{" "}
                      {formatInrFromPaise(tariff.adultBasePaise)})
                    </span>
                    <span className="font-bold tabular-nums text-zinc-950">
                      {formatInrFromPaise(fareBreakdown.adultBaseSubtotalPaise)}
                    </span>
                  </div>
                  {effectiveChildWithSeat > 0 &&
                  tariff.childWithSeatBasePaise !== null ? (
                    <div className="flex justify-between font-medium text-zinc-800">
                      <span>
                        Child with seat ({effectiveChildWithSeat} ×{" "}
                        {formatInrFromPaise(tariff.childWithSeatBasePaise)})
                      </span>
                      <span className="font-bold tabular-nums text-zinc-950">
                        {formatInrFromPaise(
                          fareBreakdown.childWithSeatBaseSubtotalPaise,
                        )}
                      </span>
                    </div>
                  ) : null}
                  {effectiveChildWithoutSeat > 0 &&
                  tariff.childWithoutSeatBasePaise !== null ? (
                    <div className="flex justify-between font-medium text-zinc-800">
                      <span>
                        Child without seat ({effectiveChildWithoutSeat} ×{" "}
                        {formatInrFromPaise(tariff.childWithoutSeatBasePaise)})
                      </span>
                      <span className="font-bold tabular-nums text-zinc-950">
                        {formatInrFromPaise(
                          fareBreakdown.childWithoutSeatBaseSubtotalPaise,
                        )}
                      </span>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="flex justify-between font-medium text-zinc-800">
                  <span>{messages.checkout.subtotal}</span>
                  <span className="font-bold tabular-nums text-zinc-950">
                    {formatInrFromPaise(subtotalPaise)}
                  </span>
                </div>
              )}
              {gstPaise > 0 ? (
                <div className="flex justify-between font-medium text-zinc-800">
                  <span>{messages.checkout.gst}</span>
                  <span className="font-bold tabular-nums text-zinc-950">
                    {formatInrFromPaise(gstPaise)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between border-t border-dashed border-zinc-300 pt-3">
                <span className="text-base font-bold text-zinc-950">
                  {messages.checkout.totalPayable}
                </span>
                <span className="text-2xl font-extrabold tracking-tight tabular-nums text-zinc-950">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
              {SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise > 0 ? (
                <p className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800">
                  Instant{" "}
                  {formatInrFromPaise(
                    SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise,
                  )}{" "}
                  discount applied automatically on checkout
                </p>
              ) : null}
            </div>

            {previewNotice ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm leading-relaxed font-medium text-amber-950">
                No upcoming departure is currently open for online booking on
                this batch. Please contact{" "}
                <strong className="font-bold">
                  {SITE_CONFIG.brandName}
                </strong>{" "}
                at{" "}
                <a
                  href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                  className="font-bold underline"
                >
                  {SITE_CONFIG.supportPhone}
                </a>{" "}
                to reserve{" "}
                <strong className="font-bold">
                  Seat{selectedSeats.length > 1 ? "s" : ""}{" "}
                  {selectedSeats.map((s) => s.seatNumber).join(", ")}
                </strong>
                .
              </div>
            ) : null}

            <button
              type="button"
              disabled={selectedSeats.length === 0 || isPending}
              onClick={() => handleHold(selectedSeatIds)}
              className="group/cta hidden h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#9A0606] px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-[#7D0505] disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
            >
              <span className="tabular-nums">
                {isPending ? "Reserving..." : ctaLabel}
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover/cta:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </aside>
      </div>

      {/* Sticky mobile action bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between gap-3 border-t border-zinc-200 bg-white px-4 py-3 shadow-lg lg:hidden">
        <div>
          <p className="text-sm font-semibold text-zinc-800">
            {selectedSeats.length > 0
              ? `Seats: ${selectedSeats.map((s) => s.seatNumber).join(", ")}`
              : messages.seatMap.noSeatsSelected}
          </p>
          <p className="text-xl font-extrabold tracking-tight tabular-nums text-zinc-950">
            {formatInrFromPaise(totalPaise)}
          </p>
        </div>
        <button
          type="button"
          disabled={selectedSeats.length === 0 || isPending}
          onClick={() => handleHold(selectedSeatIds)}
          className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#9A0606] px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-[#7D0505] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="tabular-nums">{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
