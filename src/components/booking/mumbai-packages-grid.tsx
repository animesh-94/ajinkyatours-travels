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
import { cn } from "@/lib/utils";

interface MumbaiPackagesGridProps {
  locale?: Locale;
  liveTrips: TripCardItem[];
}

const ROUTE_CARD_VISUALS: Record<
  MumbaiYatraPackage["routeCode"],
  Array<{ src: string; objectPosition: string }>
> = {
  "MUM-ASHTA-01": [
    { src: "/images/yatra/slide-2-coach.jpg", objectPosition: "50% 72%" },
    { src: "/images/yatra/slide-5-theur.jpg", objectPosition: "50% 52%" },
    { src: "/images/yatra/slide-4-lenyadri.jpg", objectPosition: "50% 45%" },
    { src: "/images/yatra/slide-6-pali.jpg", objectPosition: "50% 50%" },
  ],
  "MUM-PANDH-01": [
    { src: "/images/yatra/slide-3-siddhatek.jpg", objectPosition: "50% 45%" },
    { src: "/images/yatra/slide-6-pali.jpg", objectPosition: "50% 50%" },
    { src: "/images/yatra/slide-2-coach.jpg", objectPosition: "50% 72%" },
    { src: "/images/yatra/slide-5-theur.jpg", objectPosition: "50% 52%" },
  ],
};

function getSimpleCardTitle(
  pkg: MumbaiYatraPackage,
  tierIndex: number,
  tripName?: string,
): { title: string; durationTag: string } {
  const isAshta = pkg.routeCode === "MUM-ASHTA-01";
  const durationTag = isAshta ? "(2N / 3D)" : "(1N / 3D)";
  const lower = (tripName ?? "").toLowerCase();
  const isAcRoom =
    lower.includes("(ac room") ||
    lower.includes("+ ac room") ||
    (!lower.includes("non-ac") && tierIndex === 1);

  if (isAshta) {
    return {
      title: isAcRoom
        ? "Ashtavinayak Yatra by AC Bus — AC Room"
        : "Ashtavinayak Yatra by AC Bus — Non-AC Room",
      durationTag,
    };
  }

  return {
    title: isAcRoom
      ? "Pandharpur – Akkalkot Yatra by AC Bus — AC Room"
      : "Pandharpur – Akkalkot Yatra by AC Bus — Non-AC Room",
    durationTag,
  };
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
        const visuals = ROUTE_CARD_VISUALS[pkg.routeCode];

        const cards: Array<{
          key: string;
          href: string;
          imageSrc: string;
          objectPosition: string;
          imageAlt: string;
          title: string;
          durationTag: string;
        }> =
          routeTrips.length > 0
            ? routeTrips.map((trip, idx) => {
                const visual = visuals[idx % visuals.length] ?? {
                  src: pkg.imageSrc,
                  objectPosition: "50% 50%",
                };
                const simple = getSimpleCardTitle(pkg, idx, trip.vehicleName);

                return {
                  key: trip.id,
                  href: `/packages/${pkg.slug}?tripId=${encodeURIComponent(trip.id)}`,
                  imageSrc:
                    trip.vehicleType === "PRIVATE_CAR"
                      ? "/images/yatra/slide-7-family-car.jpg"
                      : visual.src,
                  objectPosition:
                    trip.vehicleType === "PRIVATE_CAR"
                      ? "50% 55%"
                      : visual.objectPosition,
                  imageAlt: `${simple.title} ${simple.durationTag}`,
                  title: simple.title,
                  durationTag: simple.durationTag,
                };
              })
            : pkg.tiers.map((tier, idx) => {
                const visual = visuals[idx % visuals.length] ?? {
                  src: pkg.imageSrc,
                  objectPosition: "50% 50%",
                };
                const simple = getSimpleCardTitle(pkg, idx, tier.name);
                return {
                  key: `${pkg.slug}-${tier.id}`,
                  href: `/packages/${pkg.slug}?tier=${encodeURIComponent(tier.id)}`,
                  imageSrc: visual.src,
                  objectPosition: visual.objectPosition,
                  imageAlt: `${simple.title} ${simple.durationTag}`,
                  title: simple.title,
                  durationTag: simple.durationTag,
                };
              });

        const isWhiteSection = sectionIdx % 2 === 1;

        return (
          <section
            key={pkg.slug}
            id={`route-${pkg.slug}`}
            aria-label={title}
            className={cn(
              "border-b border-zinc-200 py-10 sm:py-16",
              isWhiteSection ? "bg-white" : "bg-[#F5F5F7]",
            )}
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
              {/* High-Contrast Section Header — Centered on Mobile, Split on Desktop */}
              <div className="flex flex-col items-center justify-between gap-3 border-b border-zinc-300 pb-5 text-center md:flex-row md:items-end md:gap-4 md:text-left">
                <div className="max-w-3xl space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-800 sm:text-sm">
                    <span className="font-bold text-[#9A0606]">
                      {isMr ? `मार्ग ${sectionNumber}` : `Route ${sectionNumber}`}
                    </span>{" "}
                    · {schedule} · {pkg.hotelStaySummary}
                  </p>
                  <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                    {title}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-800 sm:text-base">
                    {shrines}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-1 md:items-end md:gap-1.5">
                  <span className="text-xs font-medium text-zinc-800 sm:text-sm">
                    {pkg.pickupCorridorSummary}
                  </span>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="group/all inline-flex items-center gap-1.5 text-sm font-bold text-[#9A0606] no-underline transition-colors hover:text-[#7D0505]"
                  >
                    <span>
                      {isMr
                        ? "संपूर्ण दर व प्रवासक्रम पहा"
                        : "View Full Itinerary & Tariff"}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover/all:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>

              {/* Clean Centered Bus Cards — Image, Title & Book Now Only */}
              <div className="mt-6 flex flex-wrap justify-center gap-5 sm:mt-8 sm:gap-6">
                {cards.map((card, cardIdx) => (
                  <motion.div
                    key={card.key}
                    className="w-full max-w-[340px] sm:w-[335px]"
                    initial={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                    }
                    whileInView={
                      reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                    }
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.25,
                      delay: reducedMotion ? 0 : Math.min(cardIdx * 0.05, 0.2),
                    }}
                  >
                    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm transition-all duration-200 hover:border-[#9A0606]/50 hover:shadow-md">
                      {/* Bright Unobstructed Visual */}
                      <Link
                        href={card.href}
                        className="block aspect-[16/10] w-full overflow-hidden bg-zinc-900"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.imageSrc}
                          alt={card.imageAlt}
                          style={{ objectPosition: card.objectPosition }}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </Link>

                      {/* Minimal Centered Card Body: Title + Book Now Only */}
                      <div className="flex flex-1 flex-col items-center justify-between gap-4 p-5 text-center">
                        <h3 className="text-base font-bold leading-snug tracking-tight text-zinc-950">
                          {card.title}{" "}
                          <span className="whitespace-nowrap text-[#9A0606]">
                            {card.durationTag}
                          </span>
                        </h3>

                        <Link
                          href={card.href}
                          className="inline-flex h-10 min-w-[156px] items-center justify-center rounded-lg bg-[#9A0606] px-6 text-sm font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505]"
                        >
                          {isMr ? "आता बुक करा" : "Book Now"}
                        </Link>
                      </div>
                    </article>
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
