"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  ChevronDown,
  MapPin,
  X,
} from "lucide-react";
import { useLocale } from "@/components/layout/locale-provider";
import { YatraDateCalendar } from "@/components/booking/yatra-date-calendar";
import type {
  CityOption,
  SearchQueryValues,
} from "@/components/shared/search-bar";
import type { QuickDateOption } from "@/lib/time";
import { cn } from "@/lib/utils";

const BOARDING_CITIES: {
  value: CityOption;
  shortEn: string;
  shortMr: string;
  subEn: string;
  subMr: string;
}[] = [
  {
    value: "PUNE",
    shortEn: "Pune",
    shortMr: "पुणे",
    subEn: "Swargate / Shivajinagar",
    subMr: "स्वारगेट / शिवाजीनगर",
  },
  {
    value: "MUMBAI",
    shortEn: "Mumbai",
    shortMr: "मुंबई",
    subEn: "Dadar / Borivali / Thane",
    subMr: "दादर / बोरिवली / ठाणे",
  },
  {
    value: "NASHIK",
    shortEn: "Nashik",
    shortMr: "नाशिक",
    subEn: "CBS / Dwarka Circle",
    subMr: "सीबीएस / द्वारका सर्कल",
  },
];

function formatSelectedDateDisplay(iso: string, locale: "en" | "mr"): string {
  if (!iso) {
    return locale === "mr" ? "सर्व आगामी फेऱ्या" : "All Upcoming";
  }
  const parsed = new Date(`${iso}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function HeroSearchCard({
  initialValues,
  quickDates,
}: {
  initialValues: SearchQueryValues;
  quickDates: QuickDateOption[];
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const [city, setCity] = React.useState<CityOption>(initialValues.city);
  const [date, setDate] = React.useState<string>(initialValues.date);
  const [vehicleType, setVehicleType] = React.useState<
    SearchQueryValues["vehicleType"]
  >(initialValues.vehicleType);
  const [acType, setAcType] = React.useState<SearchQueryValues["acType"]>(
    initialValues.acType,
  );
  const [cityMenuOpen, setCityMenuOpen] = React.useState(false);
  const [calendarOpen, setCalendarOpen] = React.useState(false);

  const cityMenuRef = React.useRef<HTMLDivElement | null>(null);
  const calendarMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setCity(initialValues.city);
    setDate(initialValues.date);
    setVehicleType(initialValues.vehicleType);
    setAcType(initialValues.acType);
  }, [initialValues]);

  React.useEffect(() => {
    if (!cityMenuOpen && !calendarOpen) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (cityMenuRef.current && !cityMenuRef.current.contains(target)) {
        setCityMenuOpen(false);
      }
      if (calendarMenuRef.current && !calendarMenuRef.current.contains(target)) {
        setCalendarOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setCityMenuOpen(false);
        setCalendarOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [cityMenuOpen, calendarOpen]);

  const activeCity =
    BOARDING_CITIES.find((c) => c.value === city) ?? BOARDING_CITIES[0]!;

  function cycleCity() {
    const idx = BOARDING_CITIES.findIndex((c) => c.value === city);
    const next = BOARDING_CITIES[(idx + 1) % BOARDING_CITIES.length]!;
    setCity(next.value);
  }

  function submitSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    params.set("city", city);
    if (date) params.set("date", date);
    params.set("vehicleType", vehicleType);
    params.set("acType", acType);
    router.push(`/search?${params.toString()}`);
  }

  const vehicleOptions: {
    id: SearchQueryValues["vehicleType"];
    labelEn: string;
    labelMr: string;
  }[] = [
    { id: "ALL", labelEn: "All Vehicles", labelMr: "सर्व वाहने" },
    { id: "LUXURY_BUS", labelEn: "Luxury Bus", labelMr: "लक्झरी बस" },
    { id: "PRIVATE_CAR", labelEn: "Private Car", labelMr: "खाजगी कार" },
  ];

  const acOptions: {
    id: SearchQueryValues["acType"];
    labelEn: string;
    labelMr: string;
  }[] = [
    { id: "ALL", labelEn: "AC & Non-AC", labelMr: "सर्व" },
    { id: "AC", labelEn: "AC Only", labelMr: "फक्त AC" },
    { id: "NON_AC", labelEn: "Non-AC", labelMr: "Non-AC" },
  ];

  return (
    <form
      onSubmit={submitSearch}
      className="rounded-xl border border-[#E7E0D2] bg-white p-4 shadow-[0_20px_48px_-20px_rgba(120,40,10,0.22)] sm:p-5"
    >
      {/* Top radio mode bar: vehicle choice + climate chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3.5">
        <div
          role="radiogroup"
          aria-label={
            locale === "mr" ? "वाहन प्रकार निवडा" : "Select vehicle type"
          }
          className="flex flex-wrap items-center gap-4 sm:gap-6"
        >
          {vehicleOptions.map((opt) => {
            const selected = vehicleType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setVehicleType(opt.id)}
                className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C]"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors",
                    selected ? "border-[#E84C1C]" : "border-zinc-400",
                  )}
                >
                  {selected ? (
                    <span className="h-2 w-2 rounded-full bg-[#E84C1C]" />
                  ) : null}
                </span>
                <span className={selected ? "font-semibold text-zinc-950" : "text-zinc-600"}>
                  {locale === "mr" ? opt.labelMr : opt.labelEn}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-zinc-100 p-1">
          {acOptions.map((opt) => {
            const selected = acType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAcType(opt.id)}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  selected
                    ? "bg-white font-semibold text-zinc-950 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-950",
                )}
              >
                {locale === "mr" ? opt.labelMr : opt.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom 2-capsule + Search CTA row modeled after modern travel search bars */}
      <div className="mt-4 grid gap-3 lg:grid-cols-12 lg:items-stretch">
        {/* Capsule 1: Boarding City <-> Ashtavinayak Yatra Circuit */}
        <div className="relative grid grid-cols-1 items-center rounded-lg border border-zinc-200 bg-white sm:grid-cols-[1fr_auto_1fr] lg:col-span-6">
          {/* From City dropdown */}
          <div ref={cityMenuRef} className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={cityMenuOpen}
              onClick={() => {
                setCalendarOpen(false);
                setCityMenuOpen((prev) => !prev);
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-l-lg px-4 py-3 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E84C1C]"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {locale === "mr" ? "प्रस्थान शहर" : "FROM CITY"}
                </p>
                <p className="mt-0.5 truncate text-base font-bold text-zinc-950">
                  {locale === "mr" ? activeCity.shortMr : activeCity.shortEn}
                </p>
                <p className="truncate text-[11px] text-zinc-500">
                  {locale === "mr" ? activeCity.subMr : activeCity.subEn}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-zinc-400 transition-transform",
                  cityMenuOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {cityMenuOpen ? (
              <ul
                role="listbox"
                aria-label="Select boarding city"
                className="menu-pop absolute top-full left-0 z-50 mt-2 w-full min-w-[260px] rounded-lg border border-zinc-200 bg-white py-1.5 shadow-xl"
              >
                {BOARDING_CITIES.map((item) => {
                  const isSelected = item.value === city;
                  return (
                    <li
                      key={item.value}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setCity(item.value);
                        setCityMenuOpen(false);
                      }}
                      className={cn(
                        "cursor-pointer px-3.5 py-2.5 transition-colors",
                        isSelected
                          ? "bg-[#FFF2E6] text-[#B83214]"
                          : "hover:bg-zinc-50",
                      )}
                    >
                      <p className="text-sm font-semibold">
                        {locale === "mr" ? item.shortMr : item.shortEn}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {locale === "mr" ? item.subMr : item.subEn}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          {/* Middle circular cycle button */}
          <div className="flex items-center justify-center border-y border-zinc-100 py-1 sm:border-x sm:border-y-0 sm:px-2">
            <button
              type="button"
              onClick={cycleCity}
              title={
                locale === "mr" ? "प्रस्थान शहर बदला" : "Cycle boarding city"
              }
              aria-label="Cycle boarding city"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#E84C1C] hover:text-[#E84C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Right Destination Circuit */}
          <div className="px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {locale === "mr" ? "यात्रा मार्ग" : "YATRA CIRCUIT"}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-base font-bold text-zinc-950">
              <MapPin
                className="h-4 w-4 shrink-0 text-[#E84C1C]"
                aria-hidden="true"
              />
              <span>
                {locale === "mr" ? "सर्व ८ अष्टविनायक" : "All 8 Ashtavinayak"}
              </span>
            </p>
            <p className="truncate text-[11px] text-zinc-500">
              {locale === "mr"
                ? "मोरगाव ते पाली संपूर्ण दर्शन"
                : "Morgaon to Pali circuit"}
            </p>
          </div>
        </div>

        {/* Capsule 2: Journey Date + 21st.dev Calendar Popover + 3 Quick Date Chips */}
        <div
          ref={calendarMenuRef}
          className="relative flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 lg:col-span-4"
        >
          <div className="min-w-[130px] flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {locale === "mr" ? "प्रवास तारीख" : "JOURNEY DATE"}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={calendarOpen}
                onClick={() => {
                  setCityMenuOpen(false);
                  setCalendarOpen((prev) => !prev);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-left text-sm font-bold tabular-nums text-zinc-950 transition-colors hover:text-[#E84C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C]"
              >
                <Calendar
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    calendarOpen ? "text-[#E84C1C]" : "text-zinc-400",
                  )}
                  aria-hidden="true"
                />
                <span>{formatSelectedDateDisplay(date, locale)}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-zinc-400 transition-transform",
                    calendarOpen && "rotate-180 text-[#E84C1C]",
                  )}
                  aria-hidden="true"
                />
              </button>

              {date ? (
                <button
                  type="button"
                  onClick={() => setDate("")}
                  aria-label="Clear selected date"
                  className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {calendarOpen ? (
            <div className="menu-pop absolute top-full left-0 z-50 mt-2">
              <YatraDateCalendar
                value={date}
                todayIso={quickDates[0]?.iso ?? "2026-11-18"}
                locale={locale}
                onSelect={(iso) => {
                  setDate(iso);
                  setCalendarOpen(false);
                }}
              />
            </div>
          ) : null}

          {/* 3 Quick date pills */}
          <div className="flex items-stretch divide-x divide-zinc-200 rounded-md border border-zinc-200 bg-zinc-50/70">
            {quickDates.map((qd) => {
              const active = date === qd.iso;
              return (
                <button
                  key={qd.iso}
                  type="button"
                  onClick={() => {
                    setDate(active ? "" : qd.iso);
                    setCalendarOpen(false);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "cursor-pointer px-2.5 py-1.5 text-center leading-tight transition-all duration-150 active:scale-95 first:rounded-l-md last:rounded-r-md",
                    active
                      ? "bg-[#FFF2E6] text-[#B83214]"
                      : "text-zinc-700 hover:bg-white",
                  )}
                >
                  <span className="block text-xs font-bold tabular-nums">
                    {qd.day}
                  </span>
                  <span className="block text-[10px] font-medium text-zinc-500">
                    {qd.month}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search CTA button */}
        <button
          type="submit"
          className="btn-shimmer group/cta inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#E84C1C] px-6 text-sm font-bold uppercase tracking-wider text-white shadow-xs hover:bg-[#CC3810] hover:shadow-[0_12px_26px_-8px_rgba(232,76,28,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C] focus-visible:ring-offset-2 lg:col-span-2"
        >
          <span>{locale === "mr" ? "शोधा" : "SEARCH"}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </form>
  );
}

