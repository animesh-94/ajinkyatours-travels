"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Lock, MapPin, ShieldCheck, X } from "lucide-react";
import { holdSeatsAction } from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { SeatMap } from "@/components/shared/seat-map";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import type { TripDetailData } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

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
  const [droppingStopId, setDroppingStopId] = React.useState(
    trip.droppingStops[trip.droppingStops.length - 1]?.id ?? "",
  );
  const [pointTab, setPointTab] = React.useState<"BOARDING" | "DROPPING">(
    "BOARDING",
  );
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

  const ctaLabel = formatMessage(
    trip.bookingMode === "FULL_VEHICLE"
      ? messages.seatMap.holdCarCta
      : messages.seatMap.holdSeatsCta,
    { total: formatInrFromPaise(totalPaise) },
  );

  const activeBoarding = trip.boardingStops.find(
    (s) => s.id === boardingStopId,
  );
  const activeDropping = trip.droppingStops.find(
    (s) => s.id === droppingStopId,
  );

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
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
        {/* Left Interactive Seatchart Canvas + Coach Info Strip */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E0D2] bg-white px-4 py-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#57453A]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-700"
                  aria-hidden="true"
                />
                {trip.bookingMode === "FULL_VEHICLE"
                  ? locale === "mr"
                    ? "पूर्ण वाहन पॅकेज"
                    : "Full Family Vehicle"
                  : locale === "mr"
                    ? "७-मिनिटे सीट लॉक संरक्षण"
                    : "7-Minute Atomic Seat Lock"}
              </span>
              <span className="hidden text-zinc-300 sm:inline">|</span>
              <span className="tabular-nums">
                {trip.seats.filter((s) => s.status === "AVAILABLE").length} /{" "}
                {trip.seats.length}{" "}
                {locale === "mr" ? "जागा उपलब्ध" : "seats available"}
              </span>
            </div>

            <Link
              href="/routes"
              className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[#EAD9C4] bg-[#FFF8F0] px-3 py-1.5 text-xs font-semibold text-[#B83214] no-underline hover:bg-[#FFF2E6]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {locale === "mr"
                  ? "८ मंदिरांचा मार्ग पहा"
                  : "8-Temple Route & Map"}
              </span>
            </Link>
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

        {/* Right Sticky RedBus Boarding & Summary Card */}
        <aside className="lg:sticky lg:top-28 lg:col-span-5">
          <div className="space-y-5 rounded-xl border border-[#E7E0D2] bg-white p-5 shadow-sm">
            {/* Tabbed Boarding / Dropping Point Selector */}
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
                  onClick={() => setPointTab("BOARDING")}
                  className={cn(
                    "cursor-pointer border-b-2 pb-2.5 text-xs font-bold uppercase tracking-wider transition-colors",
                    pointTab === "BOARDING"
                      ? "border-[#E84C1C] text-[#E84C1C]"
                      : "border-transparent text-zinc-500 hover:text-zinc-900",
                  )}
                >
                  {locale === "mr" ? "बोर्डिंग ठिकाण" : "Boarding Point"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pointTab === "DROPPING"}
                  onClick={() => setPointTab("DROPPING")}
                  className={cn(
                    "cursor-pointer border-b-2 pb-2.5 text-xs font-bold uppercase tracking-wider transition-colors",
                    pointTab === "DROPPING"
                      ? "border-[#E84C1C] text-[#E84C1C]"
                      : "border-transparent text-zinc-500 hover:text-zinc-900",
                  )}
                >
                  {locale === "mr" ? "उतरण्याचे ठिकाण" : "Dropping Point"}
                </button>
              </div>

              <div className="mt-3 max-h-[195px] space-y-2 overflow-y-auto pr-1">
                {pointTab === "BOARDING"
                  ? trip.boardingStops.map((stop) => {
                      const selected = stop.id === boardingStopId;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => setBoardingStopId(stop.id)}
                          className={cn(
                            "btn-tactile flex w-full cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-left",
                            selected
                              ? "border-[#E84C1C] bg-[#FFF5EC]"
                              : "border-zinc-200 bg-white hover:bg-zinc-50",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                              selected
                                ? "border-[#E84C1C]"
                                : "border-zinc-300",
                            )}
                          >
                            {selected ? (
                              <span className="h-2 w-2 rounded-full bg-[#E84C1C]" />
                            ) : null}
                          </span>
                          <span className="text-xs font-semibold text-zinc-900">
                            {locale === "mr" ? stop.labelMr : stop.labelEn}
                          </span>
                        </button>
                      );
                    })
                  : trip.droppingStops.map((stop) => {
                      const selected = stop.id === droppingStopId;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => setDroppingStopId(stop.id)}
                          className={cn(
                            "btn-tactile flex w-full cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-left",
                            selected
                              ? "border-[#E84C1C] bg-[#FFF5EC]"
                              : "border-zinc-200 bg-white hover:bg-zinc-50",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                              selected
                                ? "border-[#E84C1C]"
                                : "border-zinc-300",
                            )}
                          >
                            {selected ? (
                              <span className="h-2 w-2 rounded-full bg-[#E84C1C]" />
                            ) : null}
                          </span>
                          <span className="text-xs font-semibold text-zinc-900">
                            {locale === "mr" ? stop.labelMr : stop.labelEn}
                          </span>
                        </button>
                      );
                    })}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md bg-zinc-50 px-3 py-1.5 text-[11px] text-zinc-600">
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin
                    className="h-3 w-3 shrink-0 text-[#E84C1C]"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {activeBoarding
                      ? (locale === "mr"
                          ? activeBoarding.labelMr
                          : activeBoarding.labelEn)
                      : "Select boarding"}
                  </span>
                </span>
                <span className="shrink-0 text-zinc-400">→</span>
                <span className="truncate text-right">
                  {activeDropping
                    ? (locale === "mr"
                        ? activeDropping.labelMr
                        : activeDropping.labelEn)
                    : "Drop"}
                </span>
              </div>
            </div>

            {/* Selected Seats Summary Chips */}
            <div className="border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {messages.seatMap.selectedSeatsLabel}
                </p>
                <span className="text-xs font-semibold tabular-nums text-zinc-500">
                  {selectedSeats.length}/
                  {trip.bookingMode === "FULL_VEHICLE"
                    ? trip.seats.length
                    : SITE_CONFIG.bookingRules.maxSeatsPerBooking}
                </span>
              </div>

              {selectedSeats.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedSeats.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E84C1C]/30 bg-[#FFF2E6] px-2.5 py-1 text-xs font-bold tabular-nums text-[#B83214]"
                    >
                      <span>{s.seatNumber}</span>
                      {trip.bookingMode === "PER_SEAT" ? (
                        <button
                          type="button"
                          onClick={() => removeSeat(s.id)}
                          aria-label={`Remove seat ${s.seatNumber}`}
                          className="cursor-pointer rounded-full p-0.5 hover:bg-[#E84C1C]/15"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-zinc-500">
                  {messages.seatMap.noSeatsSelected}
                </p>
              )}
            </div>

            {/* Fare Breakdown */}
            <div className="space-y-1.5 border-t border-zinc-100 pt-4 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>{messages.checkout.subtotal}</span>
                <span className="tabular-nums font-medium">
                  {formatInrFromPaise(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>{messages.checkout.gst}</span>
                <span className="tabular-nums font-medium">
                  {formatInrFromPaise(gstPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-base font-bold text-zinc-950">
                <span>{messages.checkout.totalPayable}</span>
                <span className="tabular-nums text-[#B83214]">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
            </div>

            {previewNotice ? (
              <div className="rounded-lg border border-amber-200 bg-[#FFF8EC] p-3 text-xs leading-relaxed text-amber-950">
                Selected{" "}
                <strong className="font-bold">
                  {selectedSeats.map((s) => s.seatNumber).join(", ")}
                </strong>{" "}
                ({formatInrFromPaise(totalPaise)}). Live checkout &amp; 7-minute
                atomic holds activate once{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  DATABASE_URL
                </code>{" "}
                is configured.
              </div>
            ) : null}

            <Button
              size="lg"
              disabled={selectedSeats.length === 0 || isPending}
              onClick={() => handleHold(selectedSeatIds)}
              className="hidden w-full tabular-nums lg:inline-flex"
            >
              <Lock className="h-4 w-4 opacity-85" aria-hidden="true" />
              <span>{ctaLabel}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
                aria-hidden="true"
              />
            </Button>
          </div>
        </aside>
      </div>

      {/* Sticky mobile action bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between gap-3 border-t border-zinc-200 bg-white px-4 py-3 shadow-lg lg:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            {selectedSeats.length > 0
              ? selectedSeats.map((s) => s.seatNumber).join(", ")
              : messages.seatMap.noSeatsSelected}
          </p>
          <p className="text-lg font-bold tabular-nums text-zinc-950">
            {formatInrFromPaise(totalPaise)}
          </p>
        </div>
        <Button
          disabled={selectedSeats.length === 0 || isPending}
          onClick={() => handleHold(selectedSeatIds)}
          className="shrink-0 tabular-nums"
        >
          <span>{ctaLabel}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
            aria-hidden="true"
          />
        </Button>
      </div>
    </div>
  );
}
