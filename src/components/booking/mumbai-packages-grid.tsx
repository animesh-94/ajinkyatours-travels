"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Bus, Calendar, Car, Percent, Sparkles } from "lucide-react";
import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import type { Locale } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";

export function MumbaiPackagesGrid({ locale = "en" }: { locale?: Locale }) {
  const isMr = locale === "mr";
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="mumbai-packages"
      aria-label={
        isMr ? "मुंबई अष्टविनायक यात्रा पॅकेजेस" : "Ashtavinayak Packages from Mumbai"
      }
      className="border-b border-[#E7E0D2] bg-[#FBF7EE] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1200px] px-4">
        {/* Clean Centered Section Heading ("From Mumbai") */}
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD9C4] bg-[#FFF5EC] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B83214]">
            <Percent className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isMr
                ? "प्रत्येक बुकिंगवर ५% थेट सवलत"
                : "5% Instant Discount on Every Booking"}
            </span>
          </div>

          <h2 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl">
            {isMr ? "मुंबई येथून अष्टविनायक यात्रा" : "From Mumbai"}
          </h2>
          <div
            aria-hidden="true"
            className="mt-2.5 h-[3px] w-20 rounded-full bg-[#E84C1C]"
          />
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57453A] sm:text-base">
            {isMr
              ? "मुंबईतून दर शुक्रवारी, शनिवारी व दररोज सुटणाऱ्या अधिकृत लक्झरी बस व खाजगी कार पॅकेजेस निवडा."
              : "Choose your preferred Ashtavinayak Darshan coach or private family car package departing directly from Mumbai."}
          </p>
        </div>

        {/* 4 Modern Elevated Package Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MUMBAI_YATRA_PACKAGES.map((pkg, idx) => {
            const title = isMr ? pkg.cardTitleMr : pkg.cardTitle;
            const schedule = isMr ? pkg.scheduleBadgeMr : pkg.scheduleBadge;
            const isCar = pkg.vehicleType === "PRIVATE_CAR";

            return (
              <motion.article
                key={pkg.slug}
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
                }
                whileInView={
                  reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                }
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.38,
                  delay: reducedMotion ? 0 : idx * 0.06,
                }}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E7E0D2] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#E84C1C]/40 hover:shadow-[0_20px_40px_-20px_rgba(184,50,20,0.3)]"
              >
                {/* Clean High-Resolution Package Image */}
                <Link
                  href={`/packages/${pkg.slug}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-[#181412]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pkg.imageSrc}
                    alt={pkg.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                  />

                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1C1917] shadow-xs">
                    {isCar ? (
                      <Car className="h-3.5 w-3.5 text-[#E84C1C]" aria-hidden="true" />
                    ) : (
                      <Bus className="h-3.5 w-3.5 text-[#E84C1C]" aria-hidden="true" />
                    )}
                    <span>{pkg.durationLabel}</span>
                  </span>

                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-[#E84C1C] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    5% OFF
                  </span>

                  <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between text-[11px] font-semibold text-white">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[#FFD23F]" aria-hidden="true" />
                      {schedule}
                    </span>
                  </div>
                </Link>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-serif text-lg font-bold leading-snug text-[#1C1917] transition-colors group-hover:text-[#B83214]">
                      <Link
                        href={`/packages/${pkg.slug}`}
                        className="text-inherit no-underline"
                      >
                        {title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-xs text-[#6E5D53]">
                      {pkg.tiers.map((t) => t.name.split(" (")[0]).join(" · ")}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-[#F4EDE0] pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5D53]">
                        {isMr ? "सुरुवातीचा दर" : "Starts from"}
                      </span>
                      <span className="font-serif text-xl font-bold tabular-nums text-[#B83214]">
                        {formatInrFromPaise(pkg.startingPricePaise)}
                        <span className="ml-0.5 font-sans text-[11px] font-medium text-[#6E5D53]">
                          {isCar ? "/car" : "/pax"}
                        </span>
                      </span>
                    </div>

                    <Link
                      href={`/packages/${pkg.slug}`}
                      className="btn-shimmer group/cta inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#B81D13] px-4 text-sm font-bold text-white no-underline shadow-xs hover:bg-[#99150C]"
                    >
                      <span>{isMr ? "बुक करा" : "Book Now"}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

