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
import { OFFICIAL_MUMBAI_DROPPING_POINTS } from "@/config/pickup-points";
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
      {/* Compact Breadcrumb + Direct Desk Phone Bar */}
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-3 px-4 py-3.5">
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

          <a
            href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-zinc-900 no-underline transition-colors hover:text-[#9A0606]"
          >
            <PhoneCall
              className="h-4 w-4 text-[#9A0606]"
              aria-hidden="true"
            />
            <span>{SITE_CONFIG.supportPhone}</span>
          </a>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-[1080px] space-y-6 px-4 pt-6 sm:space-y-7 sm:pt-7">
        {/* Card 1 (Top): Route Overview Banner */}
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
              <h1 className="text-2xl font-bold leading-snug tracking-tight text-zinc-950 sm:text-3xl">
                {title}
              </h1>
              <p className="text-sm leading-relaxed text-zinc-800 sm:text-base">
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

        {/* Card 2 (Second from Top): Official Tour Cost Table */}
        <section id="tour-cost" aria-label="Official Tour Cost">
          <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm">
            {/* Crimson Tab Header Bar */}
            <div className="flex flex-col items-start justify-between gap-2 border-b-2 border-[#9A0606] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 sm:pt-4 sm:pb-3">
              <span className="inline-flex rounded-md bg-[#9A0606] px-4 py-1.5 text-sm font-bold text-white sm:text-base">
                {isMr ? "यात्रा दर (Tour Cost)" : "Tour Cost"}
              </span>
              <span className="text-xs font-bold text-zinc-700 sm:text-base">
                {isMr
                  ? "अधिकृत यात्रा दर · सर्वसमावेशक"
                  : "Official Tour Tariff · Transparent Pricing"}
              </span>
            </div>

            {/* MOBILE VIEW (<768px): Stacked Vertical Package Cards */}
            <div className="space-y-4 p-4 md:hidden">
              {pkg.tiers.map((tier) => (
                <div
                  key={tier.id}
                  className="overflow-hidden rounded-xl border border-zinc-300 bg-white"
                >
                  <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3">
                    <h2 className="text-base font-bold text-zinc-950">
                      {tier.name}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-zinc-700">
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
                      {isMr ? "तारीख व सीट निवडा" : "Book Now"}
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
        </section>

        {/* Card 3: Tabbed Details */}
        <section
          aria-label="Package Information Tabs"
          className="space-y-5 pt-1 sm:space-y-6 sm:pt-2"
        >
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
                    "relative cursor-pointer rounded-lg border px-3 py-2.5 text-center text-xs font-bold transition-colors sm:rounded-none sm:border-0 sm:px-1 sm:py-3 sm:text-base",
                    active
                      ? "border-[#9A0606] bg-[#9A0606] text-white sm:bg-transparent sm:text-[#9A0606]"
                      : "border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 hover:text-zinc-950 sm:bg-transparent sm:text-zinc-800",
                  )}
                >
                  {isMr ? tab.labelMr : tab.label}
                  {active ? (
                    <span className="absolute right-0 bottom-[-2px] left-0 hidden h-[3px] bg-[#9A0606] sm:block" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <motion.div
            key={activeTab}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-zinc-300 bg-white p-4 shadow-sm sm:p-7"
          >
            {activeTab === "ITINERARY" ? (
              <div className="space-y-5 sm:space-y-6">
                {pkg.itinerary.map((day, idx) => (
                  <div
                    key={day.dayLabel}
                    className={cn(
                      "flex flex-col gap-2 sm:flex-row sm:gap-5",
                      idx > 0 && "border-t border-zinc-200 pt-5 sm:pt-6",
                    )}
                  >
                    <div className="shrink-0 sm:w-24">
                      <span className="inline-flex rounded-md bg-[#9A0606] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white sm:text-sm">
                        {day.dayLabel}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="text-base font-bold text-zinc-950 sm:text-lg">
                        {day.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-zinc-900 sm:text-base">
                        {day.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {activeTab === "INCLUSIONS" ? (
              <div className="grid gap-6 md:grid-cols-2 md:gap-8">
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950 sm:text-lg">
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{isMr ? "यात्रेत समाविष्ट" : "Included in Package"}</span>
                  </h3>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-900 sm:text-base">
                    {pkg.inclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-700"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 border-t border-zinc-200 pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
                  <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950 sm:text-lg">
                    <XCircle
                      className="h-5 w-5 text-red-700"
                      aria-hidden="true"
                    />
                    <span>{isMr ? "वगळलेल्या बाबी" : "Exclusions"}</span>
                  </h3>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-900 sm:text-base">
                    {pkg.exclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-700"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {activeTab === "PICKUP" ? (
              <div className="space-y-6">
                <div className="space-y-4">
                  <p className="text-sm font-medium text-zinc-900 sm:text-base">
                    {isMr
                      ? "मुंबई, ठाणे आणि नवी मुंबईतील अधिकृत पिकअप ठिकाणे. कृपया दिलेल्या वेळेपूर्वी १५ मिनिटे आधी पोहोचा."
                      : "Official Mumbai, Thane & Navi Mumbai pickup points. Please arrive 15 minutes prior to your boarding timing."}
                  </p>

                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {pkg.pickupPoints.map((point) => (
                      <div
                        key={point.stop}
                        className="flex items-start justify-between gap-3 rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-sm font-bold text-zinc-950">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-[#9A0606]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{point.stop}</span>
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-zinc-700">
                            {point.landmark}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#9A0606]/25 bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-[#9A0606]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {point.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-zinc-200 pt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-950">
                    {isMr ? "परतीचे ड्रॉपिंग पॉईंट्स" : "Return Dropping Points"}
                  </h3>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {OFFICIAL_MUMBAI_DROPPING_POINTS.map((drop) => (
                      <div
                        key={drop.id}
                        className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-950"
                      >
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{isMr ? drop.stopNameMr : drop.stopNameEn}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === "TERMS" ? (
              <div className="space-y-4">
                <ul className="space-y-3 text-sm leading-relaxed text-zinc-900 sm:text-base">
                  {pkg.terms.map((term, idx) => (
                    <li key={term} className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs font-bold tabular-nums text-zinc-950">
                        {idx + 1}
                      </span>
                      <span>{term}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9A0606]/25 bg-[#FEF2F2] px-4 py-3 text-sm">
                  <p className="font-semibold text-zinc-900">
                    {isMr
                      ? "संपूर्ण रद्द व परतावा नियम पाहण्यासाठी आमचे अधिकृत रद्द धोरण वाचा."
                      : "Read our complete refund slabs and cancellation rules."}
                  </p>
                  <Link
                    href="/cancellation-policy"
                    className="font-bold text-[#9A0606] underline underline-offset-4 hover:text-[#7D0505]"
                  >
                    {isMr ? "रद्द धोरण पहा →" : "Full Cancellation Policy →"}
                  </Link>
                </div>
              </div>
            ) : null}
          </motion.div>
        </section>
      </div>
    </div>
  );
}
