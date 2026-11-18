"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/i18n";
import { cn } from "@/lib/utils";

const WEEKDAYS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const WEEKDAYS_MR = ["रवि", "सोम", "मंगळ", "बुध", "गुरु", "शुक्र", "शनि"] as const;

const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const [yStr, mStr, dStr] = iso.split("-");
  const year = Number(yStr) || 2026;
  const month = (Number(mStr) || 1) - 1;
  const day = Number(dStr) || 1;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(baseIso: string, days: number): string {
  const { year, month, day } = parseIsoParts(baseIso);
  const dt = new Date(Date.UTC(year, month, day + days));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

function getNextWeekendIso(todayIso: string): string {
  const { year, month, day } = parseIsoParts(todayIso);
  const dt = new Date(Date.UTC(year, month, day));
  const dow = dt.getUTCDay(); // 0=Sun .. 6=Sat
  const daysToSat = dow === 6 ? 0 : 6 - dow;
  return addDaysIso(todayIso, daysToSat);
}

export function YatraDateCalendar({
  value,
  todayIso,
  locale = "en",
  onSelect,
}: {
  value: string;
  todayIso: string;
  locale?: Locale;
  onSelect: (iso: string) => void;
}) {
  const initialFocus = parseIsoParts(value || todayIso);
  const todayParts = parseIsoParts(todayIso);

  const [viewYear, setViewYear] = React.useState(initialFocus.year);
  const [viewMonth, setViewMonth] = React.useState(initialFocus.month);

  React.useEffect(() => {
    if (!value) return;
    const next = parseIsoParts(value);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [value]);

  const isAtMinMonth =
    viewYear < todayParts.year ||
    (viewYear === todayParts.year && viewMonth <= todayParts.month);

  function goPrevMonth() {
    if (isAtMinMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const firstDayDow = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const daysInMonth = new Date(
    Date.UTC(viewYear, viewMonth + 1, 0),
  ).getUTCDate();

  const tomorrowIso = addDaysIso(todayIso, 1);
  const weekendIso = getNextWeekendIso(todayIso);

  const cells: Array<{
    key: string;
    day: number | null;
    iso: string | null;
    isPast: boolean;
    isToday: boolean;
    isSelected: boolean;
    isWeekend: boolean;
  }> = [];

  for (let i = 0; i < firstDayDow; i++) {
    cells.push({
      key: `empty-${i}`,
      day: null,
      iso: null,
      isPast: false,
      isToday: false,
      isSelected: false,
      isWeekend: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIsoDate(viewYear, viewMonth, day);
    const dow = new Date(Date.UTC(viewYear, viewMonth, day)).getUTCDay();
    cells.push({
      key: iso,
      day,
      iso,
      isPast: iso < todayIso,
      isToday: iso === todayIso,
      isSelected: iso === value,
      isWeekend: dow === 0 || dow === 6,
    });
  }

  const weekdays = locale === "mr" ? WEEKDAYS_MR : WEEKDAYS_EN;

  const presets = [
    {
      label: locale === "mr" ? "आज" : "Today",
      iso: todayIso,
    },
    {
      label: locale === "mr" ? "उद्या" : "Tomorrow",
      iso: tomorrowIso,
    },
    {
      label: locale === "mr" ? "शनिवार" : "Saturday",
      iso: weekendIso,
    },
    {
      label: locale === "mr" ? "सर्व तारखा" : "All Dates",
      iso: "",
    },
  ];

  return (
    <div
      role="dialog"
      aria-label={locale === "mr" ? "प्रवास तारीख निवडा" : "Select journey date"}
      className="w-[min(336px,calc(100vw-2rem))] rounded-xl border border-zinc-200 bg-white p-3.5 text-zinc-950 shadow-[0_22px_50px_-14px_rgba(28,25,23,0.22)]"
    >
      {/* Quick Presets strip (21st.dev style inline quick actions) */}
      <div className="mb-3 flex flex-wrap gap-1.5 border-b border-zinc-100 pb-3">
        {presets.map((preset) => {
          const active = value === preset.iso;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSelect(preset.iso)}
              className={cn(
                "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "border-[#E84C1C] bg-[#FFF2E6] font-semibold text-[#B83214]"
                  : "border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100",
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Month & Year Navigation Header */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={isAtMinMonth}
          aria-label="Previous month"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <span className="text-sm font-semibold tracking-tight text-zinc-950">
          {MONTHS_EN[viewMonth]} {viewYear}
        </span>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 7-column Weekday Header */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="flex h-7 items-center justify-center text-[11px] font-medium text-zinc-400"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          if (!cell.day || !cell.iso) {
            return <div key={cell.key} className="h-9" />;
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={cell.isPast}
              aria-label={`${cell.day} ${MONTHS_EN[viewMonth]} ${viewYear}`}
              aria-pressed={cell.isSelected}
              onClick={() => onSelect(cell.iso!)}
              className={cn(
                "relative flex h-9 w-full cursor-pointer flex-col items-center justify-center rounded-md text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C]",
                cell.isSelected
                  ? "bg-[#E84C1C] font-semibold text-white shadow-xs hover:bg-[#CC3810]"
                  : cell.isPast
                    ? "cursor-not-allowed text-zinc-300"
                    : cell.isToday
                      ? "border border-[#E84C1C]/40 bg-[#FFF8F2] font-semibold text-[#B83214] hover:bg-[#FFF0E2]"
                      : "text-zinc-800 hover:bg-zinc-100 hover:text-zinc-950",
              )}
            >
              <span>{cell.day}</span>
              {cell.isWeekend && !cell.isPast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 h-1 w-1 rounded-full",
                    cell.isSelected ? "bg-white/85" : "bg-[#E84C1C]/60",
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Subtle footer note */}
      <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2 text-[10px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E84C1C]/70" />
          <span>
            {locale === "mr" ? "शनिवार-रविवार विशेष फेऱ्या" : "Weekend yatra batches"}
          </span>
        </span>
        <span className="tabular-nums">IST</span>
      </div>
    </div>
  );
}

