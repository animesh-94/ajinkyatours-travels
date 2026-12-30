"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, ChevronUp, Users } from "lucide-react";
import {
  DepartureCalendar,
  type CalendarDateSlot,
} from "@/components/shared/departure-calendar";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export interface RouteDepartureOption {
  tripId: string;
  dateKey: string;
  departureTimeIso: string;
  roomLabel: string;
  tierId: string;
  seatsAvailable: number;
  totalSeats: number;
  baseFarePaise: number;
  finalPriceInclusivePaise: number;
}

interface TripDateSwitcherProps {
  currentTripId: string;
  currentDateKey: string;
  currentDepartureIso: string;
  currentTierId: string;
  options: RouteDepartureOption[];
  pkgSlug?: string;
}

export function TripDateSwitcher({
  currentTripId,
  currentDateKey,
  currentDepartureIso,
  currentTierId,
  options,
  pkgSlug,
}: TripDateSwitcherProps) {
  const router = useRouter();
  const [calendarOpen, setCalendarOpen] = React.useState(true);

  const calendarSlots = React.useMemo<CalendarDateSlot[]>(() => {
    const byDate = new Map<string, RouteDepartureOption[]>();
    for (const o of options) {
      const list = byDate.get(o.dateKey) ?? [];
      list.push(o);
      byDate.set(o.dateKey, list);
    }

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, list]) => {
        const match = list.find((i) => i.tierId === currentTierId) ?? list[0]!;
        return {
          dateKey,
          badge: match.seatsAvailable > 0 ? `${match.seatsAvailable} left` : "Full",
          isSoldOut: match.seatsAvailable <= 0,
        };
      });
  }, [options, currentTierId]);

  const currentDateRoomOptions = React.useMemo(() => {
    return options.filter((o) => o.dateKey === currentDateKey);
  }, [options, currentDateKey]);

  const activeOption = React.useMemo(
    () =>
      options.find((o) => o.tripId === currentTripId) ??
      currentDateRoomOptions[0] ??
      null,
    [options, currentTripId, currentDateRoomOptions],
  );

  if (options.length === 0) return null;

  function navigateToTrip(target: RouteDepartureOption) {
    if (target.tripId === currentTripId) return;
    const params = new URLSearchParams();
    if (pkgSlug) params.set("pkg", pkgSlug);
    if (target.tierId) params.set("tier", target.tierId);
    const qs = params.toString();
    router.push(`/trips/${target.tripId}${qs ? `?${qs}` : ""}`);
  }

  function handleSelectDate(dateKey: string) {
    const sameDate = options.filter((o) => o.dateKey === dateKey);
    if (sameDate.length === 0) return;
    const match =
      sameDate.find((o) => o.tierId === currentTierId) ?? sameDate[0]!;
    navigateToTrip(match);
  }

  return (
    <section
      aria-label="Choose Travel Date"
      className="mb-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <CalendarDays
            className="h-4 w-4 shrink-0 text-[#9A0606]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base">
            Select Friday Travel Date &amp; Room Package
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCalendarOpen((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-bold text-zinc-900 transition-colors hover:border-[#9A0606] hover:text-[#9A0606]"
        >
          <span>{calendarOpen ? "Hide Calendar" : "Show Calendar"}</span>
          {calendarOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {calendarOpen ? (
        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DepartureCalendar
              dates={calendarSlots}
              selectedDateKey={currentDateKey}
              onSelectDate={handleSelectDate}
              className="border-zinc-200 shadow-none"
            />
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="border-b border-zinc-200 pb-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A0606]">
                  Selected Friday Departure
                </p>
                <p className="mt-1 text-xl font-extrabold tracking-tight tabular-nums text-zinc-950">
                  {formatIstDate(currentDepartureIso)}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-zinc-600">
                  {formatIstDateTime(currentDepartureIso)}
                </p>
              </div>

              {currentDateRoomOptions.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                    Hotel Room Package on This Friday
                  </p>
                  <div className="grid gap-2">
                    {currentDateRoomOptions.map((opt) => {
                      const active = opt.tripId === currentTripId;
                      return (
                        <button
                          key={opt.tripId}
                          type="button"
                          onClick={() => navigateToTrip(opt)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-2 px-3.5 py-2.5 text-left transition-colors",
                            active
                              ? "border-[#9A0606] bg-[#FEF2F2]"
                              : "border-zinc-200 bg-white hover:border-zinc-400",
                          )}
                        >
                          <div>
                            <p className="text-sm font-bold text-zinc-950">
                              {opt.roomLabel}
                            </p>
                            <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                              {opt.seatsAvailable} seat
                              {opt.seatsAvailable === 1 ? "" : "s"} open
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="text-base font-extrabold text-[#9A0606]">
                              {formatInrFromPaise(opt.baseFarePaise)}
                            </p>
                            <p className="text-[10px] font-semibold text-zinc-600">
                              per person
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {activeOption ? (
              <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 text-xs font-semibold text-zinc-700">
                <span className="inline-flex items-center gap-1.5">
                  <Users
                    className="h-3.5 w-3.5 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>Pick your exact seat numbers below</span>
                </span>
                <span className="font-bold text-[#9A0606] tabular-nums">
                  {activeOption.seatsAvailable} open
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
