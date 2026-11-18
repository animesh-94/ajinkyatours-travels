"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "@/components/layout/locale-provider";
import { Drawer } from "@/components/shared/drawer";
import { PrivateCarTable } from "@/components/shared/private-car-table";
import {
  SearchBar,
  type SearchQueryValues,
} from "@/components/shared/search-bar";
import { TripCard } from "@/components/shared/trip-card";
import type { TripCardItem } from "@/components/shared/types";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";

type TimeBand = "ALL" | "MORNING" | "AFTERNOON" | "EVENING";

interface HomeSearchClientProps {
  initialFilters: SearchQueryValues;
  trips: TripCardItem[];
  loadError: string | null;
  showSearchBar?: boolean;
}

function getIstHour(iso: string): number {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    hour: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  return Number(hourStr);
}

export function HomeSearchClient({
  initialFilters,
  trips,
  loadError,
  showSearchBar = true,
}: HomeSearchClientProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const reducedMotion = useReducedMotion();
  const [, startTransition] = React.useTransition();

  const [timeBand, setTimeBand] = React.useState<TimeBand>("ALL");
  const [boardingFilter, setBoardingFilter] = React.useState<string>("ALL");
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);

  const boardingOptions = React.useMemo(
    () => Array.from(new Set(trips.map((t) => t.boardingPoint))),
    [trips],
  );

  const filteredTrips = React.useMemo(() => {
    return trips.filter((t) => {
      if (boardingFilter !== "ALL" && t.boardingPoint !== boardingFilter) {
        return false;
      }
      if (timeBand !== "ALL") {
        const h = getIstHour(t.departureTimeIso);
        if (timeBand === "MORNING" && (h < 4 || h >= 12)) return false;
        if (timeBand === "AFTERNOON" && (h < 12 || h >= 18)) return false;
        if (timeBand === "EVENING" && h < 18 && h >= 4) return false;
      }
      return true;
    });
  }, [trips, boardingFilter, timeBand]);

  function handleSearch(values: SearchQueryValues) {
    const params = new URLSearchParams();
    params.set("city", values.city);
    if (values.date) params.set("date", values.date);
    params.set("vehicleType", values.vehicleType);
    params.set("acType", values.acType);
    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  }

  function openTrip(tripId: string) {
    router.push(`/trips/${tripId}`);
  }

  const busTrips = filteredTrips.filter((t) => t.vehicleType === "LUXURY_BUS");
  const carPackages = filteredTrips.filter(
    (t) => t.vehicleType === "PRIVATE_CAR",
  );

  const filterControls = (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "ALL", label: locale === "mr" ? "सर्व वेळा" : "All times" },
            {
              id: "MORNING",
              label: locale === "mr" ? "सकाळ (०४–१२)" : "Morning (04–12)",
            },
            {
              id: "AFTERNOON",
              label: locale === "mr" ? "दुपार (१२–१८)" : "Afternoon (12–18)",
            },
            {
              id: "EVENING",
              label: locale === "mr" ? "संध्याकाळ (१८+)" : "Evening (18+)",
            },
          ] as const
        ).map((band) => (
          <button
            key={band.id}
            type="button"
            onClick={() => setTimeBand(band.id)}
            className={cn(
              "min-h-[44px] cursor-pointer rounded-sm border px-3 text-sm font-semibold transition-colors",
              timeBand === band.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-text-secondary hover:bg-surface-raised",
            )}
          >
            {band.label}
          </button>
        ))}
      </div>

      {boardingOptions.length > 1 ? (
        <select
          aria-label="Filter by boarding point"
          value={boardingFilter}
          onChange={(e) => setBoardingFilter(e.target.value)}
          className="min-h-[44px] rounded-sm border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">
            {locale === "mr" ? "सर्व बसण्याचे ठिकाण" : "All boarding points"}
          </option>
          {boardingOptions.map((bp) => (
            <option key={bp} value={bp}>
              {bp}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      {showSearchBar ? (
        <SearchBar initialValues={initialFilters} onSearch={handleSearch} />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-raised px-4 py-3">
        <div className="text-sm tabular-nums text-text-secondary">
          <span className="font-bold text-foreground">
            {initialFilters.city}
          </span>
          {initialFilters.date ? ` · ${initialFilters.date}` : " · All upcoming"}
          {" · "}
          <span>
            {filteredTrips.length}{" "}
            {locale === "mr" ? "फेऱ्या" : "departures"}
          </span>
        </div>

        <div className="hidden md:block">{filterControls}</div>

        <Button
          variant="secondary"
          size="sm"
          className="md:hidden"
          onClick={() => setFilterSheetOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{locale === "mr" ? "फिल्टर" : "Filters"}</span>
        </Button>
      </div>

      {loadError ? (
        <ErrorState
          title={messages.states.errorTitle}
          description={loadError}
          retryLabel={messages.states.retry}
          onRetry={() => router.refresh()}
        />
      ) : filteredTrips.length === 0 ? (
        <EmptyState
          title={messages.states.emptyTitle}
          description={messages.search.noMatches}
          actionLabel={messages.states.emptyAction}
          onAction={() => {
            setTimeBand("ALL");
            setBoardingFilter("ALL");
            handleSearch({
              city: initialFilters.city,
              date: "",
              vehicleType: "ALL",
              acType: "ALL",
            });
          }}
        />
      ) : (
        <div className="space-y-8">
          {busTrips.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">
                {messages.search.busSectionTitle}
              </h2>
              <div className="space-y-3">
                {busTrips.map((trip, index) => (
                  <motion.div
                    key={trip.id}
                    initial={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                    }
                    animate={
                      reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                    }
                    transition={{
                      duration: 0.18,
                      delay: index < 8 && !reducedMotion ? index * 0.03 : 0,
                    }}
                  >
                    <TripCard trip={trip} onSelect={openTrip} />
                  </motion.div>
                ))}
              </div>
            </section>
          ) : null}

          {carPackages.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">
                {messages.search.carSectionTitle}
              </h2>
              <PrivateCarTable packages={carPackages} onBookCar={openTrip} />
            </section>
          ) : null}
        </div>
      )}

      <Drawer
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title={locale === "mr" ? "फेऱ्या फिल्टर करा" : "Filter Departures"}
        footer={
          <Button
            className="w-full"
            onClick={() => setFilterSheetOpen(false)}
          >
            {locale === "mr" ? "लागू करा" : "Apply filters"}
          </Button>
        }
      >
        {filterControls}
      </Drawer>
    </div>
  );
}
