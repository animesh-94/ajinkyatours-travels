"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { holdSeatsAction } from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { SeatMap } from "@/components/shared/seat-map";
import { YatraRouteSpine } from "@/components/shared/yatra-route-spine";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import { formatMessage } from "@/i18n";
import type { TripDetailData } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";

export function TripSeatPicker({ trip }: { trip: TripDetailData }) {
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

  function handleHold(seatIds: string[]) {
    setErrorMsg(null);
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
        <div className="space-y-6 lg:col-span-7">
          <SeatMap
            seats={trip.seats}
            rows={trip.rows}
            cols={trip.cols}
            aisleAfterCol={trip.aisleAfterCol}
            hasUpperDeck={trip.hasUpperDeck}
            bookingMode={trip.bookingMode}
            fullVehiclePricePaise={trip.fullVehiclePricePaise}
            selectedSeatIds={selectedSeatIds}
            onSelectionChange={setSelectedSeatIds}
            onHoldConfirm={handleHold}
            isSubmitting={isPending}
            hideBottomBar={true}
          />

          <YatraRouteSpine stops={ASHTAVINAYAK_SPINE_STOPS} compact />
        </div>

        <aside className="lg:sticky lg:top-20 lg:col-span-5">
          <div className="space-y-5 rounded-md border border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-accent-gold/50 pb-3">
              <h2 className="text-lg font-bold text-foreground">
                {locale === "mr" ? "तुमचे आरक्षण" : "Booking Summary"}
              </h2>
              <span className="rounded-sm border border-border bg-surface-raised px-2.5 py-1 text-xs font-semibold tabular-nums text-text-secondary">
                7:00 {locale === "mr" ? "होल्ड" : "hold"}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="trip-boarding-stop"
                  className="mb-1.5 block text-sm font-semibold text-text-secondary"
                >
                  {messages.checkout.boardingStop}
                </label>
                <select
                  id="trip-boarding-stop"
                  value={boardingStopId}
                  onChange={(e) => setBoardingStopId(e.target.value)}
                  className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {trip.boardingStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {locale === "mr" ? s.labelMr : s.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="trip-dropping-stop"
                  className="mb-1.5 block text-sm font-semibold text-text-secondary"
                >
                  {messages.checkout.droppingStop}
                </label>
                <select
                  id="trip-dropping-stop"
                  value={droppingStopId}
                  onChange={(e) => setDroppingStopId(e.target.value)}
                  className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {trip.droppingStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {locale === "mr" ? s.labelMr : s.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {messages.seatMap.selectedSeatsLabel}
              </p>
              <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                {selectedSeats.length > 0
                  ? selectedSeats.map((s) => s.seatNumber).join(", ")
                  : messages.seatMap.noSeatsSelected}
              </p>
            </div>

            <div className="space-y-1.5 border-t border-border pt-3 text-base">
              <div className="flex justify-between text-text-secondary">
                <span>{messages.checkout.subtotal}</span>
                <span className="tabular-nums">
                  {formatInrFromPaise(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>{messages.checkout.gst}</span>
                <span className="tabular-nums">
                  {formatInrFromPaise(gstPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-bold text-foreground">
                <span>{messages.checkout.totalPayable}</span>
                <span className="tabular-nums">
                  {formatInrFromPaise(totalPaise)}
                </span>
              </div>
            </div>

            <Button
              disabled={selectedSeats.length === 0 || isPending}
              onClick={() => handleHold(selectedSeatIds)}
              className="hidden w-full tabular-nums lg:inline-flex"
            >
              {ctaLabel}
            </Button>
          </div>
        </aside>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 lg:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {selectedSeats.length > 0
              ? selectedSeats.map((s) => s.seatNumber).join(", ")
              : messages.seatMap.noSeatsSelected}
          </p>
          <p className="text-lg font-bold tabular-nums text-foreground">
            {formatInrFromPaise(totalPaise)}
          </p>
        </div>
        <Button
          disabled={selectedSeats.length === 0 || isPending}
          onClick={() => handleHold(selectedSeatIds)}
          className="shrink-0 tabular-nums"
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
