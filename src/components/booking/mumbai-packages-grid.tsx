"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { TripCardItem } from "@/components/shared/types";
import {
  MUMBAI_YATRA_PACKAGES,
  type MumbaiYatraPackage,
} from "@/config/mumbai-packages";
import type { Locale } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

interface MumbaiPackagesGridProps {
  locale?: Locale;
  liveTrips: TripCardItem[];
}

function getVehicleCardImage(
  trip: TripCardItem,
  pkg: MumbaiYatraPackage,
): string {
  if (trip.vehicleType === "PRIVATE_CAR") {
    return "/images/yatra/slide-7-family-car.jpg";
  }
  return pkg.routeCode === "MUM-PANDH-01"
    ? "/images/yatra/slide-2-coach.jpg"
    : "/images/yatra/slide-1-morgaon.jpg";
}

function formatCompactDepartureIst(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Scheduled";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
}

export function MumbaiPackagesGrid({
  locale = "en",
  liveTrips,
}: MumbaiPackagesGridProps) {
  const isMr = locale === "mr";
  const reducedMotion = useReducedMotion();

  return (
    <div id="mumbai-packages">
      {MUMBAI_YATRA_PACKAGES.map((pkg, sectionIdx) => {
        const title = isMr ? pkg.cardTitleMr : pkg.cardTitle;
        const schedule = isMr ? pkg.scheduleBadgeMr : pkg.scheduleBadge;
        const shrines = isMr ? pkg.shrinesSubtitleMr : pkg.shrinesSubtitle;
        const sectionNumber = String(sectionIdx + 1).padStart(2, "0");

        const routeTrips = liveTrips.filter(
          (t) => t.routeCode === pkg.routeCode,
        );

        const cards: Array<{
          key: string;
          href: string;
          imageSrc: string;
          imageAlt: string;
          vehicleKindLabel: string;
          title: string;
          metaLine: string;
          pricePaise: number;
          priceUnit: string;
        }> =
          routeTrips.length > 0
            ? routeTrips.map((trip) => {
                const isCar = trip.vehicleType === "PRIVATE_CAR";
                const vehicleKind = isCar
                  ? `Private ${trip.acType === "AC" ? "AC" : "Non-AC"} Car · ${trip.packagePersonCount ?? trip.totalSeats} Pax`
                  : `${trip.acType === "AC" ? "AC" : "Non-AC"} Luxury Bus · ${trip.totalSeats} Seats`;
                const seatsText = isCar
                  ? `${trip.includedRooms} hotel room${trip.includedRooms === 1 ? "" : "s"} incl.`
                  : `${trip.seatsAvailable} seats left`;

                return {
                  key: trip.id,
                  href: `/packages/${pkg.slug}?tripId=${encodeURIComponent(trip.id)}`,
                  imageSrc: getVehicleCardImage(trip, pkg),
                  imageAlt: `${trip.vehicleName} — ${pkg.cardTitle}`,
                  vehicleKindLabel: vehicleKind,
                  title: trip.vehicleName,
                  metaLine: `${formatCompactDepartureIst(trip.departureTimeIso)} · ${seatsText}`,
                  pricePaise: trip.finalPriceInclusivePaise,
                  priceUnit: isCar ? "/car" : "/seat",
                };
              })
            : pkg.tiers.map((tier) => ({
                key: `${pkg.slug}-${tier.id}`,
                href: `/packages/${pkg.slug}?tier=${encodeURIComponent(tier.id)}`,
                imageSrc: pkg.imageSrc,
                imageAlt: `${tier.name} — ${pkg.cardTitle}`,
                vehicleKindLabel: pkg.vehicleLabel,
                title: tier.name,
                metaLine: `${schedule} · Stay: ${pkg.hotelStaySummary}`,
                pricePaise: tier.perAdultPaise,
                priceUnit: "/adult",
              }));

        const isWhiteSection = sectionIdx % 2 === 1;

        return (
          <section
            key={pkg.slug}
            id={`route-${pkg.slug}`}
            aria-label={title}
            className={cn(
              "border-b border-zinc-200 py-14 sm:py-16",
              isWhiteSection ? "bg-white" : "bg-[#F5F5F7]",
            )}
          >
            <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
              {/* Clean Studio Section Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 md:flex-row md:items-end">
                <div className="max-w-2xl space-y-1">
                  <p className="text-xs font-medium text-zinc-500">
                    <span className="font-semibold text-[#D84E55]">
                      {isMr ? `मार्ग ${sectionNumber}` : `Route ${sectionNumber}`}
                    </span>{" "}
                    · {schedule} · {pkg.hotelStaySummary}
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                    {title}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-600">
                    {shrines}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-1 md:items-end">
                  <span className="text-xs text-zinc-500">
                    Pickups: {pkg.pickupCorridorSummary}
                  </span>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="group/all inline-flex items-center gap-1.5 text-xs font-semibold text-[#D84E55] no-underline transition-colors hover:text-[#C43C43]"
                  >
                    <span>
                      {isMr
                        ? "संपूर्ण दर व प्रवासक्रम पहा"
                        : "Full itinerary & tariff"}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover/all:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>

              {/* Compact 4-Column Bus / Car Card Grid */}
              <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card, cardIdx) => (
                  <motion.div
                    key={card.key}
                    initial={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                    }
                    whileInView={
                      reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                    }
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.25,
                      delay: reducedMotion ? 0 : Math.min(cardIdx * 0.04, 0.2),
                    }}
                  >
                    <Link
                      href={card.href}
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white no-underline shadow-2xs transition-all duration-200 hover:border-zinc-300 hover:shadow-sm"
                    >
                      {/* Clean Unobstructed Vehicle Thumbnail */}
                      <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.imageSrc}
                          alt={card.imageAlt}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </div>

                      {/* Compact Card Body */}
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="text-[11px] font-medium text-zinc-500">
                            {card.vehicleKindLabel}
                          </p>
                          <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug tracking-tight text-zinc-950 transition-colors group-hover:text-[#D84E55]">
                            {card.title}
                          </h3>
                          <p className="mt-1.5 text-xs tabular-nums text-zinc-500">
                            {card.metaLine}
                          </p>
                        </div>

                        <div className="mt-4 flex items-baseline justify-between border-t border-zinc-100 pt-3">
                          <div className="tabular-nums">
                            <span className="text-base font-bold tracking-tight text-zinc-950">
                              {formatInrFromPaise(card.pricePaise)}
                            </span>
                            <span className="ml-0.5 text-[11px] text-zinc-500">
                              {card.priceUnit}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 transition-colors group-hover:text-[#D84E55]">
                            <span>{isMr ? "पहा" : "Details"}</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
