"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  PhoneCall,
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
  {
    id: "TERMS",
    label: "Terms & Cancellation",
    labelMr: "अटी व रद्द धोरण",
  },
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

  const title = isMr ? pkg.cardTitleMr : pkg.cardTitle;
  const schedule = isMr ? pkg.scheduleBadgeMr : pkg.scheduleBadge;
  const shrines = isMr ? pkg.shrinesSubtitleMr : pkg.shrinesSubtitle;
  const hasThirdPersonPricing = pkg.tiers.some(
    (t) => typeof t.thirdPersonPaise === "number",
  );
  const hasChildPricing = pkg.tiers.some(
    (t) => typeof t.child3To8Paise === "number",
  );
  const childSubLabel =
    pkg.routeCode === "MUM-SHASTROKTA-01" ? "(Without Bed)" : "(With Bus Seat)";

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] pb-14 text-zinc-950 sm:pb-16">
      {/* Simple Centered Header — Mobile-First */}
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-[1080px] px-4 py-5 sm:py-9">
          <Link
            href="/#mumbai-packages"
            className="group/back inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-800 no-underline transition-colors hover:text-[#9A0606]"
          >
            <ArrowLeft
              className="h-4 w-4 transition-transform duration-150 group-hover/back:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>
              {isMr ? "सर्व मुंबई यात्रा मार्ग" : "Back to Mumbai Packages"}
            </span>
          </Link>

          <div className="mt-4 flex flex-col items-center text-center">
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#9A0606] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm font-bold text-zinc-950 sm:text-base">
              {schedule} · {pkg.durationLabel} · {pkg.vehicleLabel}
            </p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-800 sm:text-base">
              {shrines}
            </p>

            <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
              <Link
                href={primaryBookHref}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#9A0606] px-8 text-base font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505] sm:h-12 sm:w-auto sm:min-w-[180px]"
              >
                {isMr ? "आता बुक करा" : "Book Now"}
              </Link>
              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 text-sm font-bold tabular-nums text-zinc-900 no-underline transition-colors hover:border-zinc-500 hover:bg-zinc-50 sm:h-12 sm:w-auto sm:text-base"
              >
                <PhoneCall
                  className="h-4 w-4 text-[#9A0606]"
                  aria-hidden="true"
                />
                <span>{SITE_CONFIG.supportPhone}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-[1080px] space-y-6 px-4 pt-6 sm:space-y-8 sm:pt-8">
        {/* Route Overview Banner */}
        <section
          aria-label="About This Route"
          className="overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900 md:col-span-5 md:aspect-auto md:min-h-[220px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pkg.imageSrc}
                alt={pkg.imageAlt}
                className="h-full w-full object-cover"
              />
              <span className="absolute top-3 left-3 rounded-md bg-[#9A0606] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
                {isMr ? `मार्ग ${pkg.routeNumber}` : `Route ${pkg.routeNumber}`}
              </span>
            </div>

            <div className="flex flex-col justify-center space-y-3 p-5 sm:p-6 md:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A0606]">
                {schedule} · {pkg.durationLabel}
              </p>
              <h2 className="text-xl font-bold leading-snug text-zinc-950 sm:text-2xl">
                {title}
              </h2>
              <p className="text-sm leading-relaxed text-zinc-900 sm:text-base">
                {shrines}
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold text-zinc-900 sm:text-sm">
                <span className="rounded-md border border-zinc-300 bg-zinc-50 px-3 py-1">
                  {pkg.vehicleLabel}
                </span>
                <span className="rounded-md border border-zinc-300 bg-zinc-50 px-3 py-1">
                  Stay: {pkg.hotelStaySummary}
                </span>
                <span className="rounded-md border border-zinc-300 bg-zinc-50 px-3 py-1">
                  {pkg.pickupCorridorSummary}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Tour Cost Section */}
        <section
          id="tour-cost"
          aria-label="Official Tour Cost"
          className="space-y-4 sm:space-y-5"
        >
          <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm">
            {/* Crimson Tab Header Bar */}
            <div className="flex flex-col items-start justify-between gap-2 border-b-2 border-[#9A0606] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 sm:pt-4 sm:pb-3">
              <span className="inline-flex rounded-md bg-[#9A0606] px-4 py-1.5 text-sm font-bold text-white sm:text-base">
                {isMr ? "यात्रा दर (Tour Cost)" : "Tour Cost"}
              </span>
              <span className="text-xs font-bold text-emerald-800 sm:text-base">
                {isMr
                  ? "ऑनलाइन बुकिंगवर ५% थेट सवलत लागू"
                  : "5% Instant Online Discount Applied at Checkout"}
              </span>
            </div>

            {/* MOBILE VIEW (<768px): Stacked Vertical Package Cards — Zero Horizontal Scroll */}
            <div className="space-y-4 p-4 md:hidden">
              {pkg.tiers.map((tier) => (
                <div
                  key={tier.id}
                  className="overflow-hidden rounded-xl border border-zinc-300 bg-white"
                >
                  <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3">
                    <h3 className="text-base font-bold text-zinc-950">
                      {tier.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-zinc-800">
                      {tier.staySummary}
                    </p>
                  </div>

                  <div className="divide-y divide-zinc-200 px-4">
                    <div className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-bold text-zinc-950">
                          Per Adult
                        </p>
                        <p className="text-xs font-medium text-zinc-700">
                          Twin Sharing
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-lg font-bold text-zinc-950">
                          {formatInrFromPaise(tier.perAdultPaise)}
                        </p>
                        <p className="text-xs font-semibold text-emerald-800">
                          5% off online
                        </p>
                      </div>
                    </div>

                    {typeof tier.thirdPersonPaise === "number" ? (
                      <div className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-bold text-zinc-950">
                            Third Person
                          </p>
                          <p className="text-xs font-medium text-zinc-700">
                            Same Room
                          </p>
                        </div>
                        <p className="text-base font-bold tabular-nums text-zinc-950">
                          {formatInrFromPaise(tier.thirdPersonPaise)}
                        </p>
                      </div>
                    ) : null}

                    {typeof tier.child3To8Paise === "number" ? (
                      <div className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-bold text-zinc-950">
                            Child (3 to 8 yrs)
                          </p>
                          <p className="text-xs font-medium text-zinc-700">
                            {childSubLabel.replace(/[()]/g, "")}
                          </p>
                        </div>
                        <p className="text-base font-bold tabular-nums text-zinc-950">
                          {formatInrFromPaise(tier.child3To8Paise)}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="border-t border-zinc-200 bg-zinc-50 p-3.5">
                    <Link
                      href={tierBookingHrefs[tier.id] ?? primaryBookHref}
                      className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#9A0606] px-6 text-sm font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505]"
                    >
                      {isMr ? "आता बुक करा" : "Book Now"}
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP VIEW (>=768px): Clean Column-Aligned Pricing Matrix */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-base">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-50">
                    <th className="px-6 py-4 text-base font-bold text-[#9A0606]">
                      Package Type
                    </th>
                    {pkg.tiers.map((tier) => (
                      <th
                        key={tier.id}
                        className="px-6 py-4 text-center text-base font-bold text-zinc-950"
                      >
                        {tier.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  <tr>
                    <td className="px-6 py-4 font-bold text-zinc-950">
                      Per Adult
                      <span className="block text-sm font-medium text-zinc-800">
                        (Twin Sharing)
                      </span>
                    </td>
                    {pkg.tiers.map((tier) => (
                      <td
                        key={tier.id}
                        className="px-6 py-4 text-center tabular-nums"
                      >
                        <span className="text-xl font-bold text-zinc-950">
                          {formatInrFromPaise(tier.perAdultPaise)}
                        </span>
                        <span className="block text-sm font-semibold text-emerald-800">
                          5% off online
                        </span>
                      </td>
                    ))}
                  </tr>

                  {hasThirdPersonPricing ? (
                    <tr className="bg-zinc-50/80">
                      <td className="px-6 py-4 font-bold text-zinc-950">
                        Third Person
                        <span className="block text-sm font-medium text-zinc-800">
                          (Same Room)
                        </span>
                      </td>
                      {pkg.tiers.map((tier) => (
                        <td
                          key={tier.id}
                          className="px-6 py-4 text-center text-lg font-bold tabular-nums text-zinc-950"
                        >
                          {typeof tier.thirdPersonPaise === "number"
                            ? formatInrFromPaise(tier.thirdPersonPaise)
                            : "—"}
                        </td>
                      ))}
                    </tr>
                  ) : null}

                  {hasChildPricing ? (
                    <tr>
                      <td className="px-6 py-4 font-bold text-zinc-950">
                        Child (3 to 8 yrs)
                        <span className="block text-sm font-medium text-zinc-800">
                          {childSubLabel}
                        </span>
                      </td>
                      {pkg.tiers.map((tier) => (
                        <td
                          key={tier.id}
                          className="px-6 py-4 text-center text-lg font-bold tabular-nums text-zinc-950"
                        >
                          {typeof tier.child3To8Paise === "number"
                            ? formatInrFromPaise(tier.child3To8Paise)
                            : "—"}
                        </td>
                      ))}
                    </tr>
                  ) : null}

                  <tr className="bg-zinc-50/80">
                    <td className="px-6 py-4 font-bold text-zinc-950">
                      Booking
                    </td>
                    {pkg.tiers.map((tier) => (
                      <td key={tier.id} className="px-6 py-4 text-center">
                        <Link
                          href={tierBookingHrefs[tier.id] ?? primaryBookHref}
                          className="inline-flex h-11 min-w-[140px] items-center justify-center rounded-lg bg-[#9A0606] px-6 text-base font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505]"
                        >
                          {isMr ? "बुक करा" : "Book Now"}
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Child & Single Room Extra Strip */}
            {pkg.extraPolicies.length > 0 ? (
              <div className="border-t border-zinc-200 bg-zinc-50 px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                  {pkg.extraPolicies.map((policy) => (
                    <div
                      key={policy.label}
                      className="flex items-center justify-between gap-3 rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm sm:px-4 sm:py-3 sm:text-base"
                    >
                      <span className="font-semibold text-zinc-900">
                        {policy.label}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-zinc-950">
                        {formatInrFromPaise(policy.amountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Simple High-Contrast Package Tier & Pickup Bullets */}
          <ul className="space-y-2.5 rounded-xl border border-zinc-300 bg-white px-4 py-4 text-sm leading-relaxed text-zinc-900 shadow-sm sm:px-6 sm:py-5 sm:text-base">
            {pkg.tiers.map((tier) => (
              <li key={tier.id} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#9A0606]"
                />
                <span>
                  <strong className="font-bold text-zinc-950">
                    {tier.name}:
                  </strong>{" "}
                  {tier.staySummary} —{" "}
                  <strong className="font-bold text-[#9A0606]">
                    {formatInrFromPaise(tier.perAdultPaise)} / adult
                  </strong>
                </span>
              </li>
            ))}
            {pkg.accommodationNotes.map((note) => (
              <li key={note.tier} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rounded-full bg-zinc-800"
                />
                <span>
                  <strong className="font-bold text-zinc-950">
                    {note.tier}:
                  </strong>{" "}
                  {note.detail}{" "}
                  {note.highlight ? (
                    <strong className="font-bold text-zinc-950">
                      {note.highlight}
                    </strong>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Responsive Tabbed Details — 2x2 Pill Grid on Mobile, Centered Underline Tabs on Desktop */}
        <section aria-label="Package Information Tabs" className="space-y-5 pt-1 sm:space-y-6 sm:pt-2">
          <div
            role="tablist"
            aria-label="Package details sections"
            className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-8 sm:border-b-2 sm:border-zinc-300"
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
                    "relative cursor-pointer rounded-lg border px-3 py-2.5 text-center text-xs font-bold transition-colors sm:rounded-none sm:border-0 sm:bg-transparent sm:px-3 sm:py-3.5 sm:text-base",
                    active
                      ? "border-[#9A0606] bg-[#9A0606] text-white sm:bg-transparent sm:text-[#9A0606]"
                      : "border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 sm:hover:text-[#9A0606]",
                  )}
                >
                  <span>{isMr ? tab.labelMr : tab.label}</span>
                  {active ? (
                    <motion.span
                      layoutId="pkg-tab-underline"
                      transition={{
                        duration: reducedMotion ? 0 : 0.2,
                        ease: "easeOut",
                      }}
                      className="hidden sm:block sm:absolute sm:right-0 sm:-bottom-[2px] sm:left-0 sm:h-[3px] sm:bg-[#9A0606]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Itinerary: Clean Crimson-Header Day Cards */}
          {activeTab === "ITINERARY" ? (
            <div className="grid gap-4 md:grid-cols-2 md:gap-5">
              {pkg.itinerary.map((day) => (
                <article
                  key={day.dayLabel}
                  className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6"
                >
                  <div className="rounded-md bg-[#9A0606] px-3.5 py-2 text-sm font-bold text-white sm:px-4 sm:text-base">
                    {day.dayLabel}
                  </div>
                  <h3 className="mt-3.5 text-base font-bold leading-snug text-zinc-950 sm:mt-4 sm:text-lg">
                    {day.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-900 sm:mt-2.5 sm:text-base">
                    {day.description}
                  </p>
                </article>
              ))}
            </div>
          ) : null}

          {/* Inclusions / Exclusions */}
          {activeTab === "INCLUSIONS" ? (
            <div className="grid gap-4 md:grid-cols-2 md:gap-5">
              <div className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6">
                <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950 sm:text-lg">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>Tour Cost Includes</span>
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-zinc-900 sm:mt-4 sm:space-y-3 sm:text-base">
                  {pkg.inclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6">
                <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950 sm:text-lg">
                  <XCircle
                    className="h-5 w-5 shrink-0 text-[#9A0606]"
                    aria-hidden="true"
                  />
                  <span>Does Not Include</span>
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-zinc-900 sm:mt-4 sm:space-y-3 sm:text-base">
                  {pkg.exclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#9A0606]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {/* Pickup / Drop */}
          {activeTab === "PICKUP" ? (
            <div className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-base font-bold text-zinc-950 sm:text-lg">
                24 Official Mumbai → Thane → Navi Mumbai Pickup &amp; Drop Points
              </h3>
              <p className="mt-1 text-sm text-zinc-800 sm:text-base">
                Select your exact boarding stop and matching return drop point
                on the seat selection screen.
              </p>
              <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2">
                {pkg.pickupPoints.map((pt) => (
                  <div
                    key={pt.stop}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3.5 sm:flex-nowrap sm:gap-3 sm:p-4"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="flex items-start gap-1.5 text-sm font-bold text-zinc-950 sm:text-base">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#9A0606]"
                          aria-hidden="true"
                        />
                        <span>{pt.stop}</span>
                      </p>
                      <p className="pl-5 text-xs font-medium text-zinc-800 sm:text-sm">
                        {pt.landmark}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-zinc-950 sm:text-sm">
                      <Clock
                        className="h-3.5 w-3.5 text-zinc-700"
                        aria-hidden="true"
                      />
                      {pt.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Terms & Cancellation Policy */}
          {activeTab === "TERMS" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6">
                <h3 className="text-base font-bold text-zinc-950 sm:text-lg">
                  Booking Terms &amp; Guidelines
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-zinc-900 sm:mt-4 sm:space-y-3 sm:text-base">
                  {pkg.terms.map((term, i) => (
                    <li
                      key={term}
                      className="flex items-start gap-2.5 sm:gap-3"
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9A0606] font-mono text-[11px] font-bold text-white sm:h-6 sm:w-6 sm:text-xs">
                        {i + 1}
                      </span>
                      <span>{term}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#9A0606]/30 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#9A0606] sm:text-lg">
                    Cancellation &amp; Refund Policy
                  </h3>
                  <Link
                    href="/cancellation-policy"
                    className="text-sm font-bold text-[#9A0606] underline hover:text-[#7D0505]"
                  >
                    Read Full Policy →
                  </Link>
                </div>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-900 sm:text-base">
                  <li>
                    <strong className="font-bold text-zinc-950">
                      24+ hours before departure:
                    </strong>{" "}
                    Eligible for refund back to your original Razorpay payment
                    method within 5–7 business days.
                  </li>
                  <li>
                    <strong className="font-bold text-zinc-950">
                      Within 24 hours / No-show:
                    </strong>{" "}
                    Non-refundable once coach seating and hotel rooms are locked
                    for your departure batch.
                  </li>
                  <li>
                    <strong className="font-bold text-zinc-950">
                      Date Transfer (48+ hours prior):
                    </strong>{" "}
                    Call {SITE_CONFIG.supportPhone} to shift your booking to the
                    next available batch subject to seat availability.
                  </li>
                </ul>
              </div>
            </div>
          ) : null}
        </section>

        {/* Simple Dadar Booking Desk Footer Card */}
        <section
          aria-label="Booking Desk"
          className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1 text-sm text-zinc-900 sm:text-base">
              <p className="text-base font-bold text-zinc-950 sm:text-lg">
                {SITE_CONFIG.brandName} · Dadar Head Office
              </p>
              <p>{SITE_CONFIG.officeAddressEn}</p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 text-sm font-bold tabular-nums text-zinc-950 no-underline transition-colors hover:border-zinc-500 hover:bg-zinc-50 sm:w-auto sm:text-base"
              >
                <PhoneCall
                  className="h-4 w-4 text-[#9A0606]"
                  aria-hidden="true"
                />
                <span>{SITE_CONFIG.supportPhone}</span>
              </a>
              <Link
                href={primaryBookHref}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#9A0606] px-7 text-sm font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505] sm:w-auto sm:text-base"
              >
                {isMr ? "आता बुक करा" : "Book Now"}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
