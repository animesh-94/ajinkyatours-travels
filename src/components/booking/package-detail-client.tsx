"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  PhoneCall,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { MumbaiYatraPackage } from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";
import { formatInrFromPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

type DetailTab = "ITINERARY" | "INCLUSIONS" | "PICKUP" | "TERMS";

interface PackageDetailClientProps {
  pkg: MumbaiYatraPackage;
  tierBookingHrefs: Record<string, string>;
  primaryBookHref: string;
  locale?: Locale;
}

const TABS: Array<{ id: DetailTab; label: string; labelMr: string }> = [
  { id: "ITINERARY", label: "Itinerary", labelMr: "प्रवासक्रम" },
  {
    id: "INCLUSIONS",
    label: "Inclusions / Exclusions",
    labelMr: "समाविष्ट / वगळलेले",
  },
  { id: "PICKUP", label: "Pickup / Drop", labelMr: "पिकअप / ड्रॉप" },
  { id: "TERMS", label: "Terms & conditions", labelMr: "अटी व शर्ती" },
];

export function PackageDetailClient({
  pkg,
  tierBookingHrefs,
  primaryBookHref,
  locale = "en",
}: PackageDetailClientProps) {
  const isMr = locale === "mr";
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = React.useState<DetailTab>("ITINERARY");

  const title = isMr ? pkg.detailTitleMr : pkg.detailTitle;
  const schedule = isMr ? pkg.scheduleBadgeMr : pkg.scheduleBadge;
  const isCar = pkg.vehicleType === "PRIVATE_CAR";

  return (
    <div className="bg-[#FBF7EE] pb-16">
      {/* Subtle Top Breadcrumb + Hero Header matching Picture 2 */}
      <div className="border-b border-[#E7E0D2] bg-white">
        <div className="mx-auto max-w-[1120px] px-4 pt-6 pb-8 sm:pt-8 sm:pb-10">
          <Link
            href="/#mumbai-packages"
            className="btn-tactile group/back inline-flex items-center gap-1.5 text-xs font-semibold text-[#B81D13] no-underline hover:text-[#1C1917]"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover/back:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>
              {isMr ? "सर्व मुंबई पॅकेजेसकडे परत" : "Back to Mumbai Packages"}
            </span>
          </Link>

          <div className="mt-5 flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD9C4] bg-[#FFF5EC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B81D13]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isMr
                  ? "मुंबई प्रस्थान · प्रत्येक व्यवहारावर ५% सवलत"
                  : "From Mumbai · 5% Instant Discount Included"}
              </span>
            </span>

            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#B81D13] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-1.5 text-sm font-semibold text-[#3F3A36]">
              {schedule} · {pkg.durationLabel}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={primaryBookHref}
                className="btn-shimmer group/cta inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#B81D13] px-7 text-sm font-bold text-white no-underline shadow-xs hover:bg-[#99150C]"
              >
                <span>{isMr ? "आता बुक करा" : "Book Now"}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#tour-cost"
                className="btn-tactile inline-flex min-h-[44px] items-center rounded-md border border-[#E7E0D2] bg-white px-5 text-sm font-semibold text-[#1C1917] no-underline hover:bg-[#FAF6EE]"
              >
                {isMr ? "दर तक्ता पहा" : "Compare Tiers"}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1120px] space-y-10 px-4 pt-8 sm:pt-10">
        {/* Clean Package Banner Showcase */}
        <div className="relative overflow-hidden rounded-xl border border-[#E7E0D2] bg-[#181412] shadow-sm">
          <div className="relative aspect-[21/7] min-h-[200px] w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pkg.imageSrc}
              alt={pkg.imageAlt}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
            />
            <div className="absolute right-5 bottom-4 left-5 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD23F]">
                  {pkg.vehicleLabel} · {pkg.durationLabel}
                </p>
                <p className="mt-0.5 font-serif text-xl font-bold sm:text-2xl">
                  {pkg.cardTitle}
                </p>
              </div>
              <span className="rounded-md bg-[#E84C1C] px-3 py-1.5 text-xs font-bold text-white shadow-xs">
                5% OFF Applied on Checkout
              </span>
            </div>
          </div>
        </div>

        {/* Section 1: Tour Cost Table (Pictures 2 & 3) */}
        <section
          id="tour-cost"
          aria-label="Tour Cost Comparison"
          className="space-y-4"
        >
          <div className="overflow-hidden rounded-xl border border-[#B81D13]/35 bg-white shadow-sm">
            {/* Top Crimson Ribbon Tab ("Tour Cost") */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EDE0] bg-[#FFFDF9] px-5 py-3">
              <span className="inline-flex items-center rounded-sm bg-[#B81D13] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                {isMr ? "यात्रा दर (Tour Cost)" : "Tour Cost"}
              </span>
              <span className="text-xs font-semibold text-[#6E5D53]">
                {isCar
                  ? "Full vehicle rate · 5% discount applies at checkout"
                  : "Rates per person · 5% discount applied on every transaction"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#B81D13]">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#B81D13]">
                      Package Type
                    </th>
                    {pkg.tiers.map((tier) => (
                      <th
                        key={tier.id}
                        className="px-6 py-4 text-sm font-bold text-[#B81D13]"
                      >
                        {tier.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {/* Row 1: Per Person / Full Car Price */}
                  <tr className="bg-white">
                    <td className="px-6 py-5 align-top">
                      <p className="font-semibold text-[#1C1917]">
                        {isCar ? "Full Vehicle Package" : "Per Person"}
                      </p>
                      <p className="text-xs text-[#6E5D53]">
                        {isCar ? "(with hotel rooms)" : "(twin sharing)"}
                      </p>
                    </td>
                    {pkg.tiers.map((tier) => (
                      <td
                        key={tier.id}
                        className="px-6 py-5 align-top tabular-nums"
                      >
                        <div className="flex flex-wrap items-baseline gap-2">
                          {tier.mrpPaise > tier.discountedPaise ? (
                            <span className="text-xs text-zinc-400 line-through">
                              {formatInrFromPaise(tier.mrpPaise)}/-
                            </span>
                          ) : null}
                          <span className="text-base font-bold text-[#1C1917]">
                            {formatInrFromPaise(tier.discountedPaise)}/-
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                          Extra 5% off at checkout
                        </p>
                      </td>
                    ))}
                  </tr>

                  {/* Row 2: Child Rate (for bus packages) or Capacity (for car) */}
                  <tr className="bg-[#FAF8F4]">
                    <td className="px-6 py-5 align-top">
                      <p className="font-semibold text-[#1C1917]">
                        {isCar ? "Accommodation" : "Child"}
                      </p>
                      <p className="text-xs text-[#6E5D53]">
                        {isCar
                          ? "(included stay tier)"
                          : "(3–8 yrs without mattress)"}
                      </p>
                    </td>
                    {pkg.tiers.map((tier) => (
                      <td
                        key={tier.id}
                        className="px-6 py-5 align-top text-sm font-semibold tabular-nums text-[#3F3A36]"
                      >
                        {isCar
                          ? tier.staySummary
                          : `${formatInrFromPaise(tier.childPaise)}/-`}
                      </td>
                    ))}
                  </tr>

                  {/* Row 3: Booking CTA buttons */}
                  <tr className="bg-white">
                    <td className="px-6 py-5 font-semibold text-[#1C1917]">
                      Booking
                    </td>
                    {pkg.tiers.map((tier) => (
                      <td key={tier.id} className="px-6 py-5">
                        <Link
                          href={tierBookingHrefs[tier.id] ?? primaryBookHref}
                          className="btn-shimmer inline-flex min-h-[40px] items-center justify-center rounded-md bg-[#B81D13] px-5 text-xs font-bold uppercase tracking-wider text-white no-underline shadow-xs hover:bg-[#99150C]"
                        >
                          Book Now
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Accommodation Bullet Summary directly below Tour Cost Table (Picture 3) */}
          <ul className="space-y-2 rounded-xl border border-[#E7E0D2] bg-white px-6 py-4 text-sm text-[#3F3A36]">
            {pkg.accommodationNotes.map((note) => (
              <li key={note.tier} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B81D13]"
                />
                <span>
                  <strong className="font-bold text-[#1C1917]">
                    {note.tier} :
                  </strong>{" "}
                  {note.detail}{" "}
                  {note.highlight ? (
                    <span className="font-semibold text-[#B81D13]">
                      {note.highlight}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 2: 4-Tab Bar (Itinerary, Inclusions/Exclusions, Pickup/Drop, Terms) — Pictures 3 & 4 */}
        <section aria-label="Package Information Tabs" className="space-y-6">
          <div
            role="tablist"
            aria-label="Package details sections"
            className="flex flex-wrap items-center justify-center gap-2 border-b border-[#E7E0D2] pb-1 sm:gap-6"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative cursor-pointer px-3 py-3 text-sm font-bold transition-colors",
                    active
                      ? "text-[#B81D13]"
                      : "text-[#57453A] hover:text-[#1C1917]",
                  )}
                >
                  <span>{isMr ? tab.labelMr : tab.label}</span>
                  {active ? (
                    <motion.span
                      layoutId="pkg-tab-underline"
                      transition={{
                        duration: reducedMotion ? 0 : 0.22,
                        ease: "easeOut",
                      }}
                      className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-[#B81D13]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Tab Panel: Itinerary (Day 01 / Day 02 / Day 03 cards matching Pictures 3 & 4) */}
          {activeTab === "ITINERARY" ? (
            <div className="grid gap-6 md:grid-cols-2">
              {pkg.itinerary.map((day) => (
                <article
                  key={day.dayLabel}
                  className="overflow-hidden rounded-xl border border-[#B81D13]/30 bg-white shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EDE0] px-5 pt-4 pb-3">
                    <span className="inline-flex items-center rounded-sm bg-[#B81D13] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                      {day.dayLabel}
                    </span>
                    <span className="text-xs font-bold text-[#6E5D53]">
                      {day.title}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-sm leading-relaxed text-[#3F3A36]">
                      {day.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {/* Tab Panel: Inclusions / Exclusions */}
          {activeTab === "INCLUSIONS" ? (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-emerald-900">
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Inclusions</span>
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[#3F3A36]">
                  {pkg.inclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-xs">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-rose-900">
                  <XCircle
                    className="h-5 w-5 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>Exclusions</span>
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[#3F3A36]">
                  {pkg.exclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-rose-500"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {/* Tab Panel: Mumbai Pickup / Drop Bays */}
          {activeTab === "PICKUP" ? (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 shadow-xs">
              <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                Mumbai Verified Pickup &amp; Drop Points
              </h3>
              <p className="mt-1 text-xs text-[#6E5D53]">
                Exact pickup bay selection is confirmed right on the seat selection screen.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {pkg.pickupPoints.map((pt) => (
                  <div
                    key={pt.stop}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#EFE8DC] bg-[#FAF8F4] p-4"
                  >
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C1917]">
                        <MapPin
                          className="h-4 w-4 shrink-0 text-[#B81D13]"
                          aria-hidden="true"
                        />
                        <span>{pt.stop}</span>
                      </p>
                      <p className="text-xs text-[#6E5D53]">{pt.landmark}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#FFF2E6] px-2 py-1 font-mono text-xs font-bold tabular-nums text-[#B81D13]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {pt.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Tab Panel: Terms & Conditions */}
          {activeTab === "TERMS" ? (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-6 shadow-xs">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#1C1917]">
                <FileText
                  className="h-5 w-5 text-[#B81D13]"
                  aria-hidden="true"
                />
                <span>Booking Terms &amp; Guidelines</span>
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#3F3A36]">
                {pkg.terms.map((term, i) => (
                  <li key={term} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFF2E6] font-mono text-[11px] font-bold text-[#B81D13]">
                      {i + 1}
                    </span>
                    <span>{term}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {/* Section 3: Editorial Description & Bottom Book Now CTA (Picture 5) */}
        <section
          aria-label="About this Mumbai Yatra Package"
          className="rounded-xl border border-[#E7E0D2] bg-white p-6 shadow-xs sm:p-10"
        >
          <div className="mx-auto max-w-4xl space-y-4 text-sm leading-7 text-[#3F3A36] sm:text-[15px]">
            {pkg.editorialParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}

            <p className="pt-1 font-semibold text-[#1C1917]">
              Need assistance or custom family seating? Call our Mumbai helpline
              at{" "}
              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="font-bold text-[#B81D13] underline"
              >
                {SITE_CONFIG.supportPhone}
              </a>{" "}
              — we would love to serve you.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryBookHref}
              className="btn-shimmer group/cta inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#B81D13] px-8 text-sm font-bold text-white no-underline shadow-xs hover:bg-[#99150C]"
            >
              <span>{isMr ? "आता सीट निवडा" : "Book Now"}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-md border border-[#E7E0D2] bg-[#FAF8F4] px-5 text-sm font-semibold tabular-nums text-[#1C1917] no-underline hover:bg-[#F4EDE0]"
            >
              <PhoneCall
                className="h-4 w-4 text-[#B81D13]"
                aria-hidden="true"
              />
              <span>{SITE_CONFIG.supportPhone}</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

