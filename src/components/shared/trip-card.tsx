"use client";

import * as React from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/layout/locale-provider";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { formatDurationMinutes, formatIstTime } from "@/lib/time";
import type { TripCardItem } from "./types";

interface TripCardProps {
  trip: TripCardItem;
  onSelect: (tripId: string) => void;
}

export function TripCard({ trip, onSelect }: TripCardProps) {
  const { locale, messages } = useLocale();
  const [showBreakup, setShowBreakup] = React.useState(false);

  const routeName = locale === "mr" ? trip.routeNameMr : trip.routeNameEn;
  const soldOut = trip.seatsAvailable === 0;

  const gstRateBps = SITE_CONFIG.bookingRules.gstRateBps;
  const subtotalBeforeGst = Math.round(
    (trip.finalPriceInclusivePaise * 10000) / (10000 + gstRateBps),
  );
  const gstPaise = trip.finalPriceInclusivePaise - subtotalBeforeGst;

  return (
    <article className="rounded-md border border-border bg-surface p-4 transition-colors hover:border-muted-foreground/60">
      <div className="grid gap-4 md:grid-cols-12 md:items-center">
        <div className="space-y-1 md:col-span-3 md:border-r md:border-border md:pr-4">
          <p className="text-xl font-bold tabular-nums text-foreground">
            {formatIstTime(trip.departureTimeIso)} →{" "}
            {formatIstTime(trip.arrivalTimeIso)}
          </p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {formatDurationMinutes(trip.durationMinutes)} ·{" "}
            {trip.acType === "AC" ? messages.trip.ac : messages.trip.nonAc}
          </p>
        </div>

        <div className="space-y-1.5 md:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl font-semibold leading-snug text-foreground">
              {routeName}
            </h3>
            <Badge tone={trip.acType === "AC" ? "emerald" : "neutral"}>
              {trip.acType === "AC" ? messages.trip.ac : messages.trip.nonAc}
            </Badge>
          </div>

          <p className="text-sm text-text-secondary">
            {trip.vehicleName}
          </p>

          <p className="text-sm text-muted-foreground">
            {messages.trip.boarding}: {trip.boardingPoint} ·{" "}
            {messages.trip.dropping}: {trip.droppingPoint}
          </p>

          {trip.amenities.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              {trip.amenities.slice(0, 4).join(" · ")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 md:col-span-3 md:flex-col md:items-end md:border-t-0 md:pt-0">
          <div className="md:text-right">
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {formatInrFromPaise(trip.finalPriceInclusivePaise)}
            </p>
            <p className="text-xs text-muted-foreground">
              {messages.trip.perSeat}
              {gstRateBps > 0 ? ` · ${messages.trip.gstInclusive}` : ""}
            </p>
            <p
              className={
                soldOut
                  ? "mt-1 text-sm font-semibold text-danger"
                  : trip.seatsAvailable <= 4
                    ? "mt-1 text-sm font-semibold tabular-nums text-warning"
                    : "mt-1 text-sm tabular-nums text-muted-foreground"
              }
            >
              {soldOut
                ? messages.trip.soldOut
                : formatMessage(messages.trip.seatsLeft, {
                    count: trip.seatsAvailable,
                    total: trip.totalSeats,
                  })}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <Button
              disabled={soldOut}
              onClick={() => onSelect(trip.id)}
              className="shrink-0"
            >
              <span>{messages.trip.selectSeats}</span>
              {!soldOut ? (
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
                  aria-hidden="true"
                />
              ) : null}
            </Button>
            <button
              type="button"
              onClick={() => setShowBreakup((v) => !v)}
              aria-expanded={showBreakup}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-saffron-text hover:underline cursor-pointer"
            >
              <span>{locale === "mr" ? "भाडे तपशील" : "Fare breakup"}</span>
              {showBreakup ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {showBreakup ? (
        <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between sm:block">
            <span className="text-muted-foreground">
              {messages.checkout.subtotal}:{" "}
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatInrFromPaise(subtotalBeforeGst)}
            </span>
          </div>
          {gstPaise > 0 ? (
            <div className="flex justify-between sm:block">
              <span className="text-muted-foreground">
                {messages.checkout.gst}:{" "}
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatInrFromPaise(gstPaise)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between sm:block sm:text-right">
            <span className="text-muted-foreground">
              {messages.checkout.totalPayable}:{" "}
            </span>
            <span className="font-bold tabular-nums text-foreground">
              {formatInrFromPaise(trip.finalPriceInclusivePaise)}
            </span>
          </div>
        </div>
      ) : null}
    </article>
  );
}
