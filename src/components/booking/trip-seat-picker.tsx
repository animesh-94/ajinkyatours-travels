"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, MapPin, Search, X } from "lucide-react";
import { holdSeatsAction } from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { SeatMap } from "@/components/shared/seat-map";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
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
  const [isPending, startTransition] = React.useTransition();

  const selectedSeats = React.useMemo(() => {
    const set = new Set(selectedSeatIds);
    return trip.seats.filter((s) => set.has(s.id));
  }, [trip.seats, selectedSeatIds]);

  const totalPaise = React.useMemo(() => {
    if (trip.bookingMode === "FULL_VEHICLE") {
      return selectedSeats.length > 0 ? trip.fullVehiclePricePaise : 0;
    }
    return selectedSeats.reduce((sum, s) => sum + s.fareInclusivePaise, 0);
  }, [trip.bookingMode, trip.fullVehiclePricePaise, selectedSeats]);

  const gstRateBps = SITE_CONFIG.bookingRules.gstRateBps;
  const subtotalPaise = Math.round(
    (totalPaise * 10000) / (10000 + gstRateBps),
  );
  const gstPaise = totalPaise - subtotalPaise;

  const availableCount = React.useMemo(
    () => trip.seats.filter((s) => s.status === "AVAILABLE").length,
    [trip.seats],
  );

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
          {/* Quiet single-line availability & pricing note */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs shadow-2xs">
            <div className="flex flex-wrap items-center gap-2 text-zinc-600">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-emerald-500"
              />
              <span className="font-semibold tabular-nums text-zinc-900">
                {availableCount} of {trip.seats.length}{" "}
                {locale === "mr" ? "जागा उपलब्ध" : "seats available"}
              </span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <span>
                {trip.bookingMode === "FULL_VEHICLE"
                  ? locale === "mr"
                    ? "पूर्ण वाहन पॅकेज"
                    : "Private full vehicle"
                  : locale === "mr"
                    ? "७-मिनिटे सीट लॉक"
                    : "7-min seat lock"}
              </span>
            </div>

            <span className="font-semibold text-emerald-700">
              {locale === "mr"
                ? "५% ऑनलाइन सवलत समाविष्ट"
                : "5% online discount included"}
            </span>
          </div>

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
                    "cursor-pointer border-b-2 pb-2.5 text-xs font-semibold transition-colors",
                    pointTab === "BOARDING"
                      ? "border-[#D84E55] text-[#D84E55]"
                      : "border-transparent text-zinc-500 hover:text-zinc-900",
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
                    "cursor-pointer border-b-2 pb-2.5 text-xs font-semibold transition-colors",
                    pointTab === "DROPPING"
                      ? "border-[#D84E55] text-[#D84E55]"
                      : "border-transparent text-zinc-500 hover:text-zinc-900",
                  )}
                >
                  {locale === "mr" ? "उतरण्याचे ठिकाण" : "Dropping Point"} (
                  {trip.droppingStops.length})
                </button>
              </div>

              {/* Instant Stop Search Filter for 24 Pickup Points */}
              <div className="relative mt-3">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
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
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50/70 pr-8 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#D84E55] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D84E55]/15"
                />
                {stopSearch ? (
                  <button
                    type="button"
                    onClick={() => setStopSearch("")}
                    aria-label="Clear stop search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="mt-2.5 max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                {visibleStops.length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">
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
                          "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                          selected
                            ? "border-[#D84E55] bg-[#FEF2F2]"
                            : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50",
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                              selected ? "border-[#D84E55]" : "border-zinc-300",
                            )}
                          >
                            {selected ? (
                              <span className="h-2 w-2 rounded-full bg-[#D84E55]" />
                            ) : null}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-zinc-900">
                              {parsed.name}
                            </p>
                            {stop.cityName ? (
                              <p className="text-[11px] text-zinc-500">
                                {stop.cityName}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {timeBadge ? (
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                              selected
                                ? "border-[#D84E55]/30 bg-white text-[#C43C43]"
                                : "border-zinc-200 bg-zinc-50 text-zinc-700",
                            )}
                          >
                            <Clock
                              className="h-2.5 w-2.5 opacity-70"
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

              <div className="mt-3 space-y-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-zinc-500">
                    <MapPin
                      className="h-3 w-3 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    Boarding
                  </span>
                  <span className="truncate font-semibold text-zinc-900">
                    {activeBoarding
                      ? locale === "mr"
                        ? activeBoarding.labelMr
                        : activeBoarding.labelEn
                      : "Select boarding"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-zinc-500">
                    <MapPin
                      className="h-3 w-3 shrink-0 text-[#D84E55]"
                      aria-hidden="true"
                    />
                    Return Drop
                  </span>
                  <span className="truncate font-medium text-zinc-700">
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
            <div className="border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-zinc-600">
                  {messages.seatMap.selectedSeatsLabel}
                </p>
                <span className="text-xs font-medium tabular-nums text-zinc-500">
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
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-emerald-800"
                    >
                      <span>{s.seatNumber}</span>
                      {trip.bookingMode === "PER_SEAT" ? (
                        <button
                          type="button"
                          onClick={() => removeSeat(s.id)}
                          aria-label={`Remove seat ${s.seatNumber}`}
                          className="cursor-pointer rounded-full p-0.5 text-emerald-700 hover:bg-emerald-100"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-zinc-500">
                  {messages.seatMap.noSeatsSelected}
                </p>
              )}
            </div>

            {/* Fare Breakdown */}
            <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>{messages.checkout.subtotal}</span>
                <span className="font-medium tabular-nums text-zinc-900">
                  {formatInrFromPaise(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>{messages.checkout.gst}</span>
                <span className="font-medium tabular-nums text-zinc-900">
                  {formatInrFromPaise(gstPaise)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-dashed border-zinc-200 pt-3">
                <span className="text-sm font-bold text-zinc-950">
                  {messages.checkout.totalPayable}
                </span>
                <span className="text-xl font-bold tracking-tight tabular-nums text-zinc-950">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
            </div>

            {previewNotice ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                No upcoming departure is currently open for online booking on
                this batch. Please contact{" "}
                <strong className="font-semibold">
                  {SITE_CONFIG.brandName}
                </strong>{" "}
                at{" "}
                <a
                  href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                  className="font-semibold underline"
                >
                  {SITE_CONFIG.supportPhone}
                </a>{" "}
                to reserve{" "}
                <strong className="font-semibold">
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
              className="group/cta hidden h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D84E55] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#C43C43] disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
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
          <p className="text-xs font-medium text-zinc-500">
            {selectedSeats.length > 0
              ? `Seats: ${selectedSeats.map((s) => s.seatNumber).join(", ")}`
              : messages.seatMap.noSeatsSelected}
          </p>
          <p className="text-lg font-bold tracking-tight tabular-nums text-zinc-950">
            {formatInrFromPaise(totalPaise)}
          </p>
        </div>
        <button
          type="button"
          disabled={selectedSeats.length === 0 || isPending}
          onClick={() => handleHold(selectedSeatIds)}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#D84E55] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#C43C43] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="tabular-nums">{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
