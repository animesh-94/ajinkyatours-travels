"use client";

import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/layout/locale-provider";
import { formatMessage } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstTime } from "@/lib/time";
import type { TripCardItem } from "./types";

interface PrivateCarTableProps {
  packages: TripCardItem[];
  onBookCar: (tripId: string) => void;
}

export function PrivateCarTable({ packages, onBookCar }: PrivateCarTableProps) {
  const { locale, messages } = useLocale();

  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface">
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-accent-gold/60 bg-surface-raised text-sm font-semibold text-text-secondary">
              <th className="px-4 py-3">{messages.trip.vehicleCol}</th>
              <th className="px-4 py-3">{messages.trip.typeCol}</th>
              <th className="px-4 py-3">{messages.trip.personCol}</th>
              <th className="px-4 py-3">{messages.trip.roomCol}</th>
              <th className="px-4 py-3">{messages.trip.costCol}</th>
              <th className="px-4 py-3 text-right">{messages.trip.bookingCol}</th>
            </tr>
          </thead>
          <tbody>
            {packages.map((pkg, idx) => {
              const soldOut = pkg.seatsAvailable < pkg.totalSeats;
              const routeName =
                locale === "mr" ? pkg.routeNameMr : pkg.routeNameEn;
              return (
                <tr
                  key={pkg.id}
                  className={
                    idx % 2 === 1
                      ? "border-b border-border bg-surface-raised/45 last:border-b-0"
                      : "border-b border-border last:border-b-0"
                  }
                >
                  <td className="px-4 py-3.5">
                    <p className="text-base font-semibold text-foreground">
                      {pkg.vehicleName}
                    </p>
                    <p className="text-sm tabular-nums text-muted-foreground">
                      {routeName} · {formatIstTime(pkg.departureTimeIso)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={pkg.acType === "AC" ? "emerald" : "neutral"}>
                      {pkg.acType === "AC"
                        ? messages.trip.ac
                        : messages.trip.nonAc}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-base tabular-nums text-foreground">
                    {pkg.packagePersonCount ?? pkg.totalSeats}
                  </td>
                  <td className="px-4 py-3.5 text-base tabular-nums text-foreground">
                    {pkg.includedRooms}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-base font-bold tabular-nums text-foreground">
                      {formatInrFromPaise(pkg.finalPriceInclusivePaise)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {messages.trip.fullCarPackage} ·{" "}
                      {messages.trip.gstInclusive}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      disabled={soldOut}
                      onClick={() => onBookCar(pkg.id)}
                    >
                      <span>
                        {soldOut ? messages.trip.soldOut : messages.trip.bookCar}
                      </span>
                      {!soldOut ? (
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
                          aria-hidden="true"
                        />
                      ) : null}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-border md:hidden">
        {packages.map((pkg) => {
          const soldOut = pkg.seatsAvailable < pkg.totalSeats;
          const routeName =
            locale === "mr" ? pkg.routeNameMr : pkg.routeNameEn;
          const personCount = pkg.packagePersonCount ?? pkg.totalSeats;
          return (
            <div key={pkg.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-foreground">
                    {pkg.vehicleName}
                  </p>
                  <p className="text-sm text-muted-foreground">{routeName}</p>
                </div>
                <Badge tone={pkg.acType === "AC" ? "emerald" : "neutral"}>
                  {pkg.acType === "AC"
                    ? messages.trip.ac
                    : messages.trip.nonAc}
                </Badge>
              </div>
              <p className="text-sm tabular-nums text-text-secondary">
                {formatMessage(messages.trip.personsLabel, {
                  count: personCount,
                })}{" "}
                ·{" "}
                {formatMessage(messages.trip.roomsLabel, {
                  count: pkg.includedRooms,
                })}{" "}
                · {formatIstTime(pkg.departureTimeIso)}
              </p>
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {formatInrFromPaise(pkg.finalPriceInclusivePaise)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {messages.trip.fullCarPackage} ·{" "}
                    {messages.trip.gstInclusive}
                  </p>
                </div>
                <Button disabled={soldOut} onClick={() => onBookCar(pkg.id)}>
                  <span>
                    {soldOut ? messages.trip.soldOut : messages.trip.bookCar}
                  </span>
                  {!soldOut ? (
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
                      aria-hidden="true"
                    />
                  ) : null}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
