"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Armchair,
  ArrowDown,
  ArrowUp,
  BedDouble,
  Bus,
  Car,
  CheckCircle2,
  LayoutGrid,
  MapPin,
  Moon,
  Navigation,
  ShieldCheck,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Users,
  Wind,
} from "lucide-react";
import { useLocale } from "@/components/layout/locale-provider";
import { Drawer } from "@/components/shared/drawer";
import type { SearchQueryValues } from "@/components/shared/search-bar";
import type { TripCardItem } from "@/components/shared/types";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { formatDurationMinutes, formatIstTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type SortKey = "PRICE" | "SEATS" | "DEPARTURE" | "SERVICE";
type TimeSlot = "ALL" | "BEFORE_10" | "10_TO_17" | "17_TO_23" | "AFTER_23";
type ComfortFilter =
  | "AC"
  | "NON_AC"
  | "SLEEPER"
  | "SEATER"
  | "GPS"
  | "VERIFIED";
type QuickFilterTab = "BOARDING" | "SERVICES" | "AMENITIES";

function getIstHour(iso: string): number {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    hour: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  return Number(hourStr);
}

export function IxigoResultsClient({
  initialFilters,
  trips,
  isPreview,
  loadError,
}: {
  initialFilters: SearchQueryValues;
  trips: TripCardItem[];
  isPreview: boolean;
  loadError: string | null;
}) {
  const router = useRouter();
  const { locale } = useLocale();

  const [vehicleScope, setVehicleScope] = React.useState<
    "ALL" | "LUXURY_BUS" | "PRIVATE_CAR"
  >(initialFilters.vehicleType);
  const [comfortTags, setComfortTags] = React.useState<ComfortFilter[]>([]);
  const [timeSlot, setTimeSlot] = React.useState<TimeSlot>("ALL");
  const [selectedBoarding, setSelectedBoarding] = React.useState<string>("ALL");
  const [quickTab, setQuickTab] = React.useState<QuickFilterTab>("BOARDING");
  const [sortBy, setSortBy] = React.useState<SortKey>("PRICE");
  const [sortDir, setSortDir] = React.useState<"ASC" | "DESC">("ASC");

  const maxFareInTripsPaise = React.useMemo(() => {
    const highest = trips.reduce(
      (max, t) => Math.max(max, t.finalPriceInclusivePaise),
      250000,
    );
    return Math.max(highest, 1500000);
  }, [trips]);

  const [maxPricePaise, setMaxPricePaise] = React.useState<number>(
    maxFareInTripsPaise,
  );
  const [previewDrawerTrip, setPreviewDrawerTrip] =
    React.useState<TripCardItem | null>(null);

  React.useEffect(() => {
    setVehicleScope(initialFilters.vehicleType);
    setSelectedBoarding("ALL");
    setMaxPricePaise(maxFareInTripsPaise);
  }, [initialFilters, maxFareInTripsPaise]);

  function toggleComfort(tag: ComfortFilter) {
    setComfortTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function handleSort(nextKey: SortKey) {
    if (sortBy === nextKey) {
      setSortDir((d) => (d === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(nextKey);
      setSortDir(nextKey === "SEATS" ? "DESC" : "ASC");
    }
  }

  function clearAllFilters() {
    setVehicleScope("ALL");
    setComfortTags([]);
    setTimeSlot("ALL");
    setSelectedBoarding("ALL");
    setMaxPricePaise(maxFareInTripsPaise);
  }

  const boardingPoints = React.useMemo(
    () => Array.from(new Set(trips.map((t) => t.boardingPoint))),
    [trips],
  );

  const filteredAndSorted = React.useMemo(() => {
    const filtered = trips.filter((t) => {
      if (vehicleScope !== "ALL" && t.vehicleType !== vehicleScope) {
        return false;
      }
      if (t.finalPriceInclusivePaise > maxPricePaise) {
        return false;
      }
      if (selectedBoarding !== "ALL" && t.boardingPoint !== selectedBoarding) {
        return false;
      }
      if (timeSlot !== "ALL") {
        const h = getIstHour(t.departureTimeIso);
        if (timeSlot === "BEFORE_10" && h >= 10) return false;
        if (timeSlot === "10_TO_17" && (h < 10 || h >= 17)) return false;
        if (timeSlot === "17_TO_23" && (h < 17 || h >= 23)) return false;
        if (timeSlot === "AFTER_23" && h < 23 && h >= 4) return false;
      }
      if (comfortTags.length > 0) {
        const lowerAmenities = t.amenities.map((a) => a.toLowerCase()).join(" ");
        const lowerVehicle = t.vehicleName.toLowerCase();
        for (const tag of comfortTags) {
          if (tag === "AC" && t.acType !== "AC") return false;
          if (tag === "NON_AC" && t.acType !== "NON_AC") return false;
          if (
            tag === "SLEEPER" &&
            !lowerAmenities.includes("sleeper") &&
            !lowerVehicle.includes("sleeper")
          ) {
            return false;
          }
          if (
            tag === "SEATER" &&
            !lowerAmenities.includes("seater") &&
            !lowerVehicle.includes("seater")
          ) {
            return false;
          }
          if (tag === "GPS" && !lowerAmenities.includes("gps")) return false;
          if (tag === "VERIFIED" && !lowerAmenities.includes("verified")) {
            return false;
          }
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "PRICE") {
        cmp = a.finalPriceInclusivePaise - b.finalPriceInclusivePaise;
      } else if (sortBy === "SEATS") {
        cmp = a.seatsAvailable - b.seatsAvailable;
      } else if (sortBy === "DEPARTURE") {
        cmp =
          new Date(a.departureTimeIso).getTime() -
          new Date(b.departureTimeIso).getTime();
      } else {
        cmp = a.vehicleType.localeCompare(b.vehicleType);
      }
      return sortDir === "ASC" ? cmp : -cmp;
    });
  }, [
    trips,
    vehicleScope,
    maxPricePaise,
    selectedBoarding,
    timeSlot,
    comfortTags,
    sortBy,
    sortDir,
  ]);

  const busCount = filteredAndSorted.filter(
    (t) => t.vehicleType === "LUXURY_BUS",
  ).length;
  const carCount = filteredAndSorted.filter(
    (t) => t.vehicleType === "PRIVATE_CAR",
  ).length;

  function handleSelectService(trip: TripCardItem) {
    if (trip.id.startsWith("preview-")) {
      setPreviewDrawerTrip(trip);
      return;
    }
    router.push(`/trips/${trip.id}`);
  }

  return (
    <div className="space-y-4">
      {isPreview ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-[#FFF8EC] px-4 py-2.5 text-xs text-amber-900">
          <span>
            Showing interactive Ashtavinayak schedule preview. Connect{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              DATABASE_URL
            </code>{" "}
            to enable live seat holds and checkout.
          </span>
          <span className="font-semibold">
            {initialFilters.city} ·{" "}
            {initialFilters.date ? initialFilters.date : "All Upcoming"}
          </span>
        </div>
      ) : null}

      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT FILTER SIDEBAR (Ixigo-style) */}
        <aside className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs lg:sticky lg:top-28 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h2 className="text-sm font-bold text-zinc-950">
              {locale === "mr" ? "फिल्टर्स" : "Filters"}
            </h2>
            <button
              type="button"
              onClick={clearAllFilters}
              className="cursor-pointer text-xs font-semibold text-[#E84C1C] hover:text-[#CC3810]"
            >
              {locale === "mr" ? "सर्व काढा" : "Clear All"}
            </button>
          </div>

          {/* Service Category: All / Bus / Car with crisp icons */}
          <div className="mt-4 space-y-2.5 border-b border-zinc-100 pb-4">
            <p className="text-xs font-semibold text-zinc-700">
              {locale === "mr" ? "वाहन सेवा प्रकार" : "Service Mode"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "ALL", label: "All", icon: LayoutGrid },
                  { id: "LUXURY_BUS", label: "Buses", icon: Bus },
                  { id: "PRIVATE_CAR", label: "Cars", icon: Car },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = vehicleScope === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVehicleScope(item.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-colors",
                      active
                        ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bus & Coach Type Icon Grid (Ixigo 2-column feature tiles) */}
          <div className="mt-4 space-y-2.5 border-b border-zinc-100 pb-4">
            <p className="text-xs font-semibold text-zinc-700">
              {locale === "mr" ? "बस व सुविधा प्रकार" : "Coach & Features"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "AC", label: "AC", icon: Snowflake },
                  { id: "NON_AC", label: "Non AC", icon: Wind },
                  { id: "SLEEPER", label: "Sleeper", icon: BedDouble },
                  { id: "SEATER", label: "Seater", icon: Armchair },
                  { id: "GPS", label: "GPS Track", icon: Navigation },
                  { id: "VERIFIED", label: "Fixed Bays", icon: ShieldCheck },
                ] as const
              ).map((tile) => {
                const Icon = tile.icon;
                const active = comfortTags.includes(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => toggleComfort(tile.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-colors",
                      active
                        ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tile.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Range Slider */}
          <div className="mt-4 space-y-2 border-b border-zinc-100 pb-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-700">Price Range</span>
              <span className="font-bold tabular-nums text-[#B83214]">
                Up to {formatInrFromPaise(maxPricePaise)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Maximum fare filter"
              min={100000}
              max={maxFareInTripsPaise}
              step={50000}
              value={maxPricePaise}
              onChange={(e) => setMaxPricePaise(Number(e.target.value))}
              className="w-full cursor-pointer accent-[#E84C1C]"
            />
            <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-zinc-500">
              <span>₹1,000</span>
              <span>{formatInrFromPaise(maxFareInTripsPaise)}</span>
            </div>
          </div>

          {/* Departure Time 2x2 Grid */}
          <div className="mt-4 space-y-2.5">
            <p className="text-xs font-semibold text-zinc-700">
              Departure Time
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "BEFORE_10", label: "Before 10 AM", icon: Sunrise },
                  { id: "10_TO_17", label: "10 AM – 5 PM", icon: Sun },
                  { id: "17_TO_23", label: "5 PM – 11 PM", icon: Sunset },
                  { id: "AFTER_23", label: "After 11 PM", icon: Moon },
                ] as const
              ).map((slot) => {
                const Icon = slot.icon;
                const active = timeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setTimeSlot(active ? "ALL" : slot.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-colors",
                      active
                        ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RIGHT RESULTS COLUMN (Ixigo-style highlights, sort bar, popular filters, service cards) */}
        <div className="space-y-4 lg:col-span-9">
          {/* Top 3 Offer / Assurance Highlight Cards */}
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setVehicleScope("ALL")}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-200/80 bg-[#FFF5EC] p-3 text-left transition-colors hover:border-[#E84C1C]/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#E84C1C] shadow-xs">
                <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-950">
                  Buses &amp; Private Cars
                </p>
                <p className="truncate text-[11px] text-zinc-600">
                  View all live options together
                </p>
              </div>
            </button>

            <div className="flex items-center gap-3 rounded-xl border border-sky-200/80 bg-[#EFF6FF] p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-sky-700 shadow-xs">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-950">
                  Ajinkya Assured
                </p>
                <p className="truncate text-[11px] text-zinc-600">
                  7-min checkout lock &amp; GPS bays
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleComfort("AC")}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF6] p-3 text-left transition-colors hover:border-emerald-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-xs">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-950">
                  8-Temple Circuit
                </p>
                <p className="truncate text-[11px] text-zinc-600">
                  5% GST-inclusive instant PNR
                </p>
              </div>
            </button>
          </div>

          {/* Sort By Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-5">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                Sort by
              </span>
              {(
                [
                  { id: "PRICE", label: "Price" },
                  { id: "SEATS", label: "Seats" },
                  { id: "DEPARTURE", label: "Departure Time" },
                  { id: "SERVICE", label: "Vehicle Type" },
                ] as const
              ).map((s) => {
                const active = sortBy === s.id;
                const Icon =
                  sortBy === s.id && sortDir === "DESC" ? ArrowDown : ArrowUp;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSort(s.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 text-xs font-semibold transition-colors",
                      active
                        ? "text-[#E84C1C]"
                        : "text-zinc-700 hover:text-zinc-950",
                    )}
                  >
                    <span>{s.label}</span>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold text-[#B83214]">
              <span className="inline-flex items-center gap-1">
                <Bus className="h-3.5 w-3.5" aria-hidden="true" />
                {busCount} {busCount === 1 ? "Bus" : "Buses"}
              </span>
              <span className="text-zinc-300">·</span>
              <span className="inline-flex items-center gap-1">
                <Car className="h-3.5 w-3.5" aria-hidden="true" />
                {carCount} {carCount === 1 ? "Car" : "Cars"}
              </span>
            </div>
          </div>

          {/* Popular Filters Strip (Boarding Points / Service Types / Amenities) */}
          <div className="rounded-xl border border-zinc-200 bg-gradient-to-r from-[#EFF6FF] via-[#FFFDF9] to-[#FFF2E6] p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 pb-2">
              <p className="text-sm font-bold text-zinc-950">Popular Filters</p>
              <div className="flex items-center gap-4 text-xs font-semibold">
                {(
                  [
                    { id: "BOARDING", label: "Boarding Points" },
                    { id: "SERVICES", label: "Services (Bus / Car)" },
                    { id: "AMENITIES", label: "Amenities" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQuickTab(t.id)}
                    className={cn(
                      "cursor-pointer border-b-2 pb-1 transition-colors",
                      quickTab === t.id
                        ? "border-[#E84C1C] text-[#B83214]"
                        : "border-transparent text-zinc-500 hover:text-zinc-900",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {quickTab === "BOARDING" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedBoarding("ALL")}
                    className={cn(
                      "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                      selectedBoarding === "ALL"
                        ? "border-[#E84C1C] bg-[#FFF2E6] text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                    )}
                  >
                    All Boarding Points
                  </button>
                  {boardingPoints.map((bp) => (
                    <button
                      key={bp}
                      type="button"
                      onClick={() =>
                        setSelectedBoarding(
                          selectedBoarding === bp ? "ALL" : bp,
                        )
                      }
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                        selectedBoarding === bp
                          ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                      )}
                    >
                      {bp}
                    </button>
                  ))}
                </>
              ) : quickTab === "SERVICES" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setVehicleScope("ALL")}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                      vehicleScope === "ALL"
                        ? "border-[#E84C1C] bg-[#FFF2E6] text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>All Vehicles ({busCount + carCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleScope("LUXURY_BUS")}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                      vehicleScope === "LUXURY_BUS"
                        ? "border-[#E84C1C] bg-[#FFF2E6] text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                    )}
                  >
                    <Bus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Luxury Buses</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleScope("PRIVATE_CAR")}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                      vehicleScope === "PRIVATE_CAR"
                        ? "border-[#E84C1C] bg-[#FFF2E6] text-[#B83214]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                    )}
                  >
                    <Car className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Private Family Cars</span>
                  </button>
                </>
              ) : (
                <>
                  {(
                    [
                      { id: "AC", label: "AC Only" },
                      { id: "SLEEPER", label: "Sleeper Berth" },
                      { id: "SEATER", label: "Pushback Seater" },
                      { id: "GPS", label: "GPS Tracked" },
                    ] as const
                  ).map((item) => {
                    const active = comfortTags.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleComfort(item.id)}
                        className={cn(
                          "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>

          {/* Service Result Cards */}
          {filteredAndSorted.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className="text-base font-bold text-zinc-950">
                No matching departures found
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Try clearing filters or increasing your price cap to see more
                buses and private cars.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={clearAllFilters}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAndSorted.map((trip) => {
                const isBus = trip.vehicleType === "LUXURY_BUS";
                const soldOut = trip.seatsAvailable === 0;
                const title =
                  locale === "mr" ? trip.routeNameMr : trip.routeNameEn;

                return (
                  <article
                    key={trip.id}
                    className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition-all hover:border-[#E84C1C]/45 sm:p-5"
                  >
                    <div className="grid gap-4 md:grid-cols-12 md:items-center">
                      {/* Left: Vehicle Type Icon Badge + Vehicle Name & Route */}
                      <div className="flex items-start gap-3.5 md:col-span-5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                            isBus
                              ? "border-[#E84C1C]/20 bg-[#FFF2E6] text-[#E84C1C]"
                              : "border-sky-200 bg-[#EFF6FF] text-sky-700",
                          )}
                        >
                          {isBus ? (
                            <Bus className="h-5 w-5" />
                          ) : (
                            <Car className="h-5 w-5" />
                          )}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-zinc-950">
                              {trip.vehicleName}
                            </h3>
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-zinc-500">
                            {title}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                                isBus
                                  ? "bg-[#FFF2E6] text-[#B83214]"
                                  : "bg-[#EFF6FF] text-sky-800",
                              )}
                            >
                              {isBus ? (
                                <>
                                  <Bus className="h-3 w-3" aria-hidden="true" />
                                  Luxury Bus
                                </>
                              ) : (
                                <>
                                  <Car className="h-3 w-3" aria-hidden="true" />
                                  Private Car
                                </>
                              )}
                            </span>

                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                              {trip.acType === "AC" ? "AC" : "Non-AC"}
                            </span>

                            {!isBus && trip.packagePersonCount ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                                <Users className="h-3 w-3" aria-hidden="true" />
                                {trip.packagePersonCount} Pax ·{" "}
                                {trip.includedRooms}{" "}
                                {trip.includedRooms === 1 ? "Room" : "Rooms"}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Departure -> Duration -> Arrival & Boarding Point */}
                      <div className="flex items-center justify-between gap-3 border-y border-zinc-100 py-3 md:col-span-4 md:border-x md:border-y-0 md:px-4 md:py-0">
                        <div>
                          <p className="text-lg font-bold tabular-nums text-zinc-950">
                            {formatIstTime(trip.departureTimeIso)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                            <MapPin className="h-3 w-3 text-[#E84C1C]" aria-hidden="true" />
                            <span>{trip.boardingPoint}</span>
                          </p>
                        </div>

                        <div className="px-2 text-center">
                          <span className="block text-[10px] font-semibold tabular-nums text-zinc-400">
                            {formatDurationMinutes(trip.durationMinutes)}
                          </span>
                          <div className="my-1 h-[1px] w-14 bg-zinc-300" />
                          <span className="block text-[10px] text-zinc-400">
                            8 Temples
                          </span>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-bold tabular-nums text-zinc-950">
                            {formatIstTime(trip.arrivalTimeIso)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {trip.droppingPoint}
                          </p>
                        </div>
                      </div>

                      {/* Right: Fare & Select CTA */}
                      <div className="flex items-center justify-between gap-3 md:col-span-3 md:flex-col md:items-end">
                        <div className="md:text-right">
                          <p className="text-[11px] font-medium text-zinc-400">
                            {trip.bookingMode === "FULL_VEHICLE"
                              ? "Package Fare"
                              : "Starting from"}
                          </p>
                          <p className="text-2xl font-bold tabular-nums text-zinc-950">
                            {formatInrFromPaise(trip.finalPriceInclusivePaise)}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            5% GST Included ·{" "}
                            {isBus
                              ? `${trip.seatsAvailable}/${trip.totalSeats} seats`
                              : soldOut
                                ? "Booked"
                                : "Available"}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => handleSelectService(trip)}
                          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-[#E84C1C] px-5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#CC3810] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {soldOut
                            ? "Sold Out"
                            : isBus
                              ? "View Seats"
                              : "Book Car"}
                        </button>
                      </div>
                    </div>

                    {/* Footer Amenity & Assurance strip */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500">
                      <div className="flex flex-wrap items-center gap-2">
                        {trip.amenities.map((amenity) => (
                          <span
                            key={amenity}
                            className="rounded bg-zinc-50 px-2 py-0.5 font-medium text-zinc-600"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                      <span className="font-medium text-emerald-700">
                        {SITE_CONFIG.bookingRules.cancellationRefundPctBps /
                          100}
                        % refund up to{" "}
                        {SITE_CONFIG.bookingRules.cancellationCutoffHours}h
                        prior
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Preview Service Drawer when DATABASE_URL is not configured yet */}
      <Drawer
        open={Boolean(previewDrawerTrip)}
        onClose={() => setPreviewDrawerTrip(null)}
        title={previewDrawerTrip?.vehicleName ?? "Service Preview"}
        footer={
          <Button
            className="w-full bg-[#E84C1C] text-white hover:bg-[#CC3810]"
            onClick={() => setPreviewDrawerTrip(null)}
          >
            Close Preview
          </Button>
        }
      >
        {previewDrawerTrip ? (
          <div className="space-y-4 text-sm text-zinc-700">
            <div className="rounded-lg border border-amber-200 bg-[#FFF8EC] p-3 text-xs text-amber-900">
              Live seat reservation and payment require connecting your
              PostgreSQL <code className="font-mono">DATABASE_URL</code>.
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-zinc-950">
                {locale === "mr"
                  ? previewDrawerTrip.routeNameMr
                  : previewDrawerTrip.routeNameEn}
              </p>
              <p className="text-xs text-zinc-500">
                Boarding: {previewDrawerTrip.boardingPoint} · Dropping:{" "}
                {previewDrawerTrip.droppingPoint}
              </p>
              <p className="text-xs font-medium text-zinc-700">
                Departure: {formatIstTime(previewDrawerTrip.departureTimeIso)} →{" "}
                {formatIstTime(previewDrawerTrip.arrivalTimeIso)} (
                {formatDurationMinutes(previewDrawerTrip.durationMinutes)})
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <p className="text-xs text-zinc-500">
                GST-Inclusive Fare (5% GST Included)
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-950">
                {formatInrFromPaise(previewDrawerTrip.finalPriceInclusivePaise)}
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                {previewDrawerTrip.bookingMode === "FULL_VEHICLE"
                  ? `Private package for up to ${previewDrawerTrip.packagePersonCount ?? 6} passengers with ${previewDrawerTrip.includedRooms} hotel room(s).`
                  : `${previewDrawerTrip.seatsAvailable} of ${previewDrawerTrip.totalSeats} seats currently open.`}
              </p>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
