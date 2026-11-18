"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass, PhoneCall, Ticket } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";
import { AboutCurvedCarousel } from "./about-curved-carousel";
import { PilgrimReviewsSection } from "./pilgrim-reviews-section";

const STATS_EN = [
  {
    value: "48,500+",
    label: "Pilgrims Served",
    note: "Mumbai, Pune & Nashik batches",
  },
  {
    value: "1,420+",
    label: "Yatras Completed",
    note: "Scheduled 8-temple departures",
  },
  {
    value: "8 Temples",
    label: "Complete Circuit",
    note: "Morgaon to Pali in fixed hours",
  },
  {
    value: "99.2%",
    label: "On-Time Dispatch",
    note: "GPS-tracked coaches & cars",
  },
] as const;

const STATS_MR = [
  {
    value: "४८,५००+",
    label: "भाविकांना सेवा",
    note: "मुंबई, पुणे व नाशिक येथून प्रस्थान",
  },
  {
    value: "१,४२०+",
    label: "पूर्ण झालेल्या यात्रा",
    note: "नियमित ८ मंदिर दर्शन फेऱ्या",
  },
  {
    value: "८ मंदिरे",
    label: "संपूर्ण दर्शन मार्ग",
    note: "मोरगाव ते पाली निश्चित वेळेनुसार",
  },
  {
    value: "९९.२%",
    label: "वेळेवर प्रस्थान",
    note: "जीपीएस ट्रॅक्ड बस व खाजगी कार",
  },
] as const;

export function LandingSections({ locale = "en" }: { locale?: Locale }) {
  const reducedMotion = useReducedMotion();
  const [ctaSpotlight, setCtaSpotlight] = React.useState<{
    x: number;
    y: number;
  } | null>(null);

  const stats = locale === "mr" ? STATS_MR : STATS_EN;

  return (
    <div className="bg-[#FBF7EE]">
      {/* 1. Architectural Stats Band */}
      <section
        aria-label={locale === "mr" ? "सेवा आकडेवारी" : "Key service numbers"}
        className="border-b border-[#E7E0D2] bg-white"
      >
        <div className="mx-auto max-w-[1200px] px-4">
          <div className="grid grid-cols-2 divide-y divide-[#E7E0D2] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {stats.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
                }
                whileInView={
                  reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                }
                viewport={{ once: true, amount: 0.35 }}
                transition={{
                  duration: 0.35,
                  delay: reducedMotion ? 0 : idx * 0.06,
                }}
                className="px-4 py-7 sm:px-6 sm:py-9 lg:first:pl-2 lg:last:pr-2"
              >
                <p className="font-serif text-3xl font-bold tracking-tight tabular-nums text-[#CC3810] sm:text-4xl">
                  {item.value}
                </p>
                <p className="mt-1.5 text-sm font-bold text-[#1C1917]">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-[#6E5D53]">{item.note}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. About Section with 21st.dev Curved 3D Perspective Carousel */}
      <AboutCurvedCarousel locale={locale} />

      {/* 3. Pilgrim Reviews Infinite Marquee Section */}
      <PilgrimReviewsSection locale={locale} />

      {/* 5. Dark Obsidian + Vermilion Spotlight CTA Band */}
      <section
        aria-label={locale === "mr" ? "यात्रा आरक्षित करा" : "Book your yatra"}
        className="mx-auto max-w-[1200px] px-4 pb-16 sm:pb-20"
      >
        <div
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setCtaSpotlight({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
          }}
          onPointerLeave={() => setCtaSpotlight(null)}
          className="relative overflow-hidden rounded-xl border border-zinc-800 bg-[#181412] px-6 py-10 text-white shadow-lg sm:px-12 sm:py-14"
        >
          {/* Architectural grid lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          {/* Interactive warm spotlight glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: ctaSpotlight ? 1 : 0.65,
              background: ctaSpotlight
                ? `radial-gradient(520px circle at ${ctaSpotlight.x}px ${ctaSpotlight.y}px, rgba(232, 76, 28, 0.22), transparent 65%)`
                : "radial-gradient(540px circle at 82% 20%, rgba(232, 76, 28, 0.18), transparent 65%)",
            }}
          />

          <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF9933]">
                {locale === "mr"
                  ? "आजच जागा आरक्षित करा"
                  : "BOOK YOUR ASHTAVINAYAK DARSHAN"}
              </p>
              <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {locale === "mr"
                  ? "निश्चित वेळेसह सुखकर अष्टविनायक यात्रा सुरू करा."
                  : "Plan your family darshan or weekend yatra with confidence."}
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                {locale === "mr"
                  ? "मुंबई, पुणे किंवा नाशिक येथून उपलब्ध लक्झरी बस किंवा खाजगी कार तपासा."
                  : "Compare live coaches and family cars across Mumbai, Pune, and Nashik or check an existing PNR anytime."}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col lg:items-end xl:flex-row xl:items-center">
              <Link
                href="/search?city=PUNE"
                className="btn-shimmer group/cta inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#E84C1C] px-6 text-sm font-bold text-white no-underline shadow-xs hover:bg-[#CC3810] hover:shadow-[0_12px_28px_-8px_rgba(232,76,28,0.5)]"
              >
                <span>
                  {locale === "mr"
                    ? "उपलब्ध बस व कार पहा"
                    : "Explore Buses & Cars"}
                </span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/routes"
                className="btn-tactile inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white no-underline hover:border-white/35 hover:bg-white/10"
              >
                <Compass className="h-4 w-4 text-[#FF9933]" aria-hidden="true" />
                <span>
                  {locale === "mr" ? "यात्रा मार्ग पहा" : "8-Temple Route"}
                </span>
              </Link>

              <Link
                href="/track"
                className="btn-tactile inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white no-underline hover:border-white/35 hover:bg-white/10"
              >
                <Ticket className="h-4 w-4 text-[#FFD23F]" aria-hidden="true" />
                <span>
                  {locale === "mr" ? "पीएनआर तपासा" : "Track / Cancel PNR"}
                </span>
              </Link>

              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="btn-tactile inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/15 px-4 text-sm font-semibold tabular-nums text-zinc-200 no-underline hover:border-white/30 hover:text-white"
              >
                <PhoneCall
                  className="h-4 w-4 text-[#FF9933]"
                  aria-hidden="true"
                />
                <span>{SITE_CONFIG.supportPhone}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
