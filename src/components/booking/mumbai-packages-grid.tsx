"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { TripCardItem } from "@/components/shared/types";
import {
  MUMBAI_YATRA_PACKAGES,
  type MumbaiRouteCode,
} from "@/config/mumbai-packages";
import type { Locale } from "@/i18n";

interface MumbaiPackagesGridProps {
  locale?: Locale;
  liveTrips?: TripCardItem[];
}

const ROUTE_VISUALS: Record<
  MumbaiRouteCode,
  { src: string; objectPosition: string; durationTag: string }
> = {
  "MUM-ASHTA-01": {
    src: "/images/yatra/slide-2-coach.jpg",
    objectPosition: "50% 72%",
    durationTag: "(2N / 3D)",
  },
  "MUM-SHASTROKTA-01": {
    src: "/images/yatra/slide-1-morgaon.jpg",
    objectPosition: "50% 45%",
    durationTag: "(2N / 3D)",
  },
  "MUM-ASHTA-2D": {
    src: "/images/yatra/slide-4-lenyadri.jpg",
    objectPosition: "50% 42%",
    durationTag: "(1N / 2D)",
  },
};

export function MumbaiPackagesGrid({
  locale = "en",
}: MumbaiPackagesGridProps) {
  const isMr = locale === "mr";
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="mumbai-packages"
      aria-label={isMr ? "मुंबई यात्रा मार्ग" : "Mumbai Yatra Routes"}
      className="border-b border-zinc-200 bg-[#F5F5F7] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* All 3 Official Ashtavinayak Windows Side by Side */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-7">
          {MUMBAI_YATRA_PACKAGES.map((pkg, idx) => {
            const routeNumber = pkg.routeNumber;
            const routeLabel = isMr
              ? `मार्ग ${routeNumber}`
              : `Route ${routeNumber}`;
            const rawTitle = isMr ? pkg.cardTitleMr : pkg.cardTitle;
            const title = rawTitle.replace(
              /\s*\((2 Days|3 Days|२ दिवस|३ दिवस)\)\s*$/u,
              "",
            );
            const visual = ROUTE_VISUALS[pkg.routeCode] ?? {
              src: pkg.imageSrc,
              objectPosition: "50% 50%",
              durationTag: "",
            };

            return (
              <motion.div
                key={pkg.slug}
                className="mx-auto w-full max-w-[400px] md:max-w-none"
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                }
                whileInView={
                  reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                }
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.25,
                  delay: reducedMotion ? 0 : idx * 0.06,
                }}
              >
                <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm transition-all duration-200 hover:border-[#9A0606]/50 hover:shadow-md">
                  {/* Route Image */}
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-zinc-900"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={visual.src}
                      alt={`${routeLabel} — ${title}`}
                      style={{ objectPosition: visual.objectPosition }}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-[#9A0606] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
                      {routeLabel}
                    </span>
                  </Link>

                  {/* Clean Centered Body */}
                  <div className="flex flex-1 flex-col items-center justify-between gap-4 p-5 text-center sm:p-6">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#9A0606]">
                        {routeLabel}
                      </p>
                      <h2 className="text-lg font-bold leading-snug tracking-tight text-zinc-950">
                        {title}{" "}
                        {visual.durationTag ? (
                          <span className="whitespace-nowrap text-[#9A0606]">
                            {visual.durationTag}
                          </span>
                        ) : null}
                      </h2>
                    </div>

                    <Link
                      href={`/packages/${pkg.slug}`}
                      className="inline-flex h-11 min-w-[164px] items-center justify-center rounded-lg bg-[#9A0606] px-6 text-sm font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505]"
                    >
                      {isMr ? "आता बुक करा" : "Book Now"}
                    </Link>
                  </div>
                </article>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
