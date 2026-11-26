"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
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
  { id: "TERMS", label: "Terms & Conditions", labelMr: "अटी व शर्ती" },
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
  const shrines = isMr ? pkg.shrinesSubtitleMr : pkg.shrinesSubtitle;

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] pb-16">
      {/* Clean White Studio Header */}
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-[1040px] px-4 py-6 sm:py-7">
          <Link
            href="/#mumbai-packages"
            className="group/back inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 no-underline transition-colors hover:text-zinc-950"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover/back:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>
              {isMr ? "सर्व मुंबई यात्रा मार्ग" : "Back to Mumbai routes"}
            </span>
          </Link>

          <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                {shrines}
              </p>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
                <span className="font-medium text-zinc-700">
                  {pkg.vehicleLabel}
                </span>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <span>Stay: {pkg.hotelStaySummary}</span>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <span>{schedule}</span>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <span>{pkg.pickupCorridorSummary}</span>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <a
                href="#tour-cost"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-700 no-underline shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
              >
                {isMr ? "दर तक्ता" : "View Tariff"}
              </a>
              <Link
                href={primaryBookHref}
                className="group/cta inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#D84E55] px-6 text-sm font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[#C43C43]"
              >
                <span>{isMr ? "सीट निवडा" : "Select Seats"}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover/cta:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-[1040px] space-y-6 px-4 pt-6 sm:pt-8">
        {/* Clean Unobstructed Route Photograph */}
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs">
          <div className="aspect-[21/7] min-h-[190px] w-full overflow-hidden bg-zinc-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pkg.imageSrc}
              alt={pkg.imageAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Official Tour Cost Table */}
        <section
          id="tour-cost"
          aria-label="Official Tour Cost"
          className="space-y-4"
        >
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4">
              <h2 className="text-base font-bold tracking-tight text-zinc-950">
                {isMr ? "अधिकृत यात्रा दर (Tour Cost)" : "Tour Cost"}
              </h2>
              <span className="text-xs font-semibold text-emerald-700">
                {isMr
                  ? "ऑनलाइन बुकिंगवर ५% थेट सवलत लागू"
                  : "5% online discount applied at checkout"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70">
                    <th className="px-5 py-3 text-xs font-semibold text-zinc-500">
                      Bus &amp; Room Option
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-zinc-500">
                      Per Adult
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-zinc-500">
                      Third Person (Same Room)
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-zinc-500">
                      {pkg.tiers[0]?.childColumnHint ?? "Child (3–8 yrs)"}
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {pkg.tiers.map((tier) => (
                    <tr
                      key={tier.id}
                      className="transition-colors hover:bg-zinc-50/60"
                    >
                      <td className="px-5 py-4 align-middle">
                        <p className="font-semibold text-zinc-950">
                          {tier.name}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {tier.staySummary}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-middle tabular-nums">
                        <span className="text-base font-bold text-zinc-950">
                          {formatInrFromPaise(tier.perAdultPaise)}
                        </span>
                        <p className="text-[11px] font-medium text-emerald-700">
                          5% off online
                        </p>
                      </td>
                      <td className="px-5 py-4 align-middle font-medium tabular-nums text-zinc-700">
                        {formatInrFromPaise(tier.thirdPersonPaise)}
                      </td>
                      <td className="px-5 py-4 align-middle font-medium tabular-nums text-zinc-700">
                        {formatInrFromPaise(tier.child3To8Paise)}
                      </td>
                      <td className="px-5 py-4 text-right align-middle">
                        <Link
                          href={tierBookingHrefs[tier.id] ?? primaryBookHref}
                          className="inline-flex h-9 items-center justify-center rounded-lg bg-[#D84E55] px-4 text-xs font-semibold text-white no-underline shadow-2xs transition-colors hover:bg-[#C43C43]"
                        >
                          Select Seats
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Child & Single Occupancy Extra Policy Strip */}
            <div className="border-t border-zinc-100 bg-zinc-50/60 px-5 py-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {pkg.extraPolicies.map((policy) => (
                  <div
                    key={policy.label}
                    className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="text-zinc-600">{policy.label}</span>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-zinc-950">
                      {formatInrFromPaise(policy.amountPaise)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Accommodation & Coach Notes */}
          <ul className="space-y-2 rounded-xl border border-zinc-200 bg-white px-5 py-4 text-xs leading-relaxed text-zinc-600 shadow-2xs sm:text-sm">
            {pkg.accommodationNotes.map((note) => (
              <li key={note.tier} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400"
                />
                <span>
                  <strong className="font-semibold text-zinc-900">
                    {note.tier}:
                  </strong>{" "}
                  {note.detail}{" "}
                  {note.highlight ? (
                    <span className="font-semibold text-zinc-900">
                      {note.highlight}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Clean Tabbed Package Details */}
        <section aria-label="Package Information Tabs" className="space-y-5 pt-2">
          <div
            role="tablist"
            aria-label="Package details sections"
            className="flex flex-wrap items-center gap-1 border-b border-zinc-200 sm:gap-5"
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
                    "relative cursor-pointer px-3 py-3 text-sm font-semibold transition-colors",
                    active
                      ? "text-[#D84E55]"
                      : "text-zinc-500 hover:text-zinc-950",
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
                      className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#D84E55]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Itinerary */}
          {activeTab === "ITINERARY" ? (
            <div className="grid gap-4 md:grid-cols-2">
              {pkg.itinerary.map((day) => (
                <article
                  key={day.dayLabel}
                  className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#D84E55]">
                      {day.dayLabel}
                    </span>
                    <span className="text-xs font-medium text-zinc-500">
                      {day.title}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                    {day.description}
                  </p>
                </article>
              ))}
            </div>
          ) : null}

          {/* Inclusions / Exclusions */}
          {activeTab === "INCLUSIONS" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs">
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Tour Cost Includes</span>
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-zinc-600">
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

              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs">
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                  <XCircle
                    className="h-4 w-4 text-rose-500"
                    aria-hidden="true"
                  />
                  <span>Does Not Include</span>
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-zinc-600">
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

          {/* Pickup / Drop */}
          {activeTab === "PICKUP" ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-zinc-950">
                Mumbai Pickup &amp; Drop Points ({pkg.pickupCorridorSummary})
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                You will select your exact boarding and return drop point on the
                next screen.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {pkg.pickupPoints.map((pt) => (
                  <div
                    key={pt.stop}
                    className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3.5"
                  >
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>{pt.stop}</span>
                      </p>
                      <p className="text-xs text-zinc-500">{pt.landmark}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-zinc-700">
                      <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                      {pt.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Terms & Conditions */}
          {activeTab === "TERMS" ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-zinc-950">
                Booking Terms &amp; Guidelines
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
                {pkg.terms.map((term, i) => (
                  <li key={term} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 font-mono text-[11px] font-semibold text-zinc-700">
                      {i + 1}
                    </span>
                    <span>{term}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {/* Quiet Editorial Overview & Dadar Booking Desk Footer Card */}
        <section
          aria-label="About this Mumbai Yatra Package"
          className="rounded-xl border border-zinc-200 bg-white p-6 shadow-2xs"
        >
          <div className="space-y-3 text-sm leading-relaxed text-zinc-600">
            {pkg.editorialParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-6 flex flex-col justify-between gap-4 border-t border-zinc-100 pt-5 sm:flex-row sm:items-center">
            <div className="space-y-0.5 text-xs text-zinc-500">
              <p className="font-semibold text-zinc-900">
                {SITE_CONFIG.brandName} · Dadar Office
              </p>
              <p>{SITE_CONFIG.officeAddressEn}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold tabular-nums text-zinc-700 no-underline shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
              >
                <PhoneCall
                  className="h-3.5 w-3.5 text-zinc-500"
                  aria-hidden="true"
                />
                <span>{SITE_CONFIG.supportPhone}</span>
              </a>
              <Link
                href={primaryBookHref}
                className="group/cta inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D84E55] px-5 text-xs font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[#C43C43]"
              >
                <span>{isMr ? "आता सीट निवडा" : "Select Seats"}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover/cta:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
