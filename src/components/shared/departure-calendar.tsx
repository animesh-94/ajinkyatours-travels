"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CalendarDateSlot {
  /** IST date key formatted as YYYY-MM-DD */
  dateKey: string;
  /** Short badge displayed beneath the day number (e.g. "49 left", "12/98") */
  badge?: string;
  /** Optional subtitle for quick pills */
  subLabel?: string;
  /** Marks the date as full / sold out */
  isSoldOut?: boolean;
  /** Optional dot indicator (e.g. has bookings in Admin mode) */
  hasActivity?: boolean;
}

interface DepartureCalendarProps {
  dates: CalendarDateSlot[];
  selectedDateKey: string | null;
  onSelectDate: (dateKey: string) => void;
  /** Optional heading shown above the calendar */
  title?: string;
  subtitle?: string;
  /** Render quick upcoming date pills alongside the calendar grid */
  showQuickStrip?: boolean;
  /** "light" for customer/broker bright cards; "themed" respects admin dark/light tokens */
  variant?: "light" | "themed";
  className?: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_NAMES = [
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

function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const parts = dateKey.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  return {
    year: Number.isFinite(y) && y > 0 ? y : 2026,
    month: Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : 0,
    day: Number.isFinite(d) && d >= 1 && d <= 31 ? d : 1,
  };
}

function buildDateKey(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function formatPillDate(dateKey: string): { weekday: string; dayMonth: string } {
  const d = new Date(`${dateKey}T05:30:00.000+05:30`);
  const weekday = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(d);
  const dayMonth = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
  }).format(d);
  return { weekday, dayMonth };
}

export function DepartureCalendar({
  dates,
  selectedDateKey,
  onSelectDate,
  title,
  subtitle,
  showQuickStrip = true,
  variant = "light",
  className,
}: DepartureCalendarProps) {
  const slotMap = React.useMemo(
    () => new Map(dates.map((d) => [d.dateKey, d])),
    [dates],
  );

  const sortedDateKeys = React.useMemo(
    () => Array.from(slotMap.keys()).sort(),
    [slotMap],
  );

  const initialAnchor = selectedDateKey ?? sortedDateKeys[0] ?? "2026-12-25";
  const initialParsed = parseDateKey(initialAnchor);

  const [viewYear, setViewYear] = React.useState(initialParsed.year);
  const [viewMonth, setViewMonth] = React.useState(initialParsed.month);

  React.useEffect(() => {
    if (!selectedDateKey) return;
    const p = parseDateKey(selectedDateKey);
    setViewYear(p.year);
    setViewMonth(p.month);
  }, [selectedDateKey]);

  const firstDayWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

  const cells: Array<{ day: number | null; dateKey: string | null }> = [];
  for (let i = 0; i < firstDayWeekday; i++) {
    cells.push({ day: null, dateKey: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      day,
      dateKey: buildDateKey(viewYear, viewMonth, day),
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateKey: null });
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const isThemed = variant === "themed";

  return (
    <div
      className={cn(
        "rounded-xl border p-4 sm:p-5",
        isThemed
          ? "border-border bg-surface text-foreground"
          : "border-zinc-200 bg-white text-zinc-950 shadow-xs",
        className,
      )}
    >
      {title || subtitle ? (
        <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title ? (
              <h3 className="flex items-center gap-2 text-base font-bold tracking-tight">
                <CalendarDays
                  className="h-4 w-4 text-[#9A0606]"
                  aria-hidden="true"
                />
                <span>{title}</span>
              </h3>
            ) : null}
            {subtitle ? (
              <p
                className={cn(
                  "mt-0.5 text-xs",
                  isThemed ? "text-muted-foreground" : "text-zinc-600",
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
              isThemed
                ? "border border-[#9A0606]/40 bg-[#9A0606]/15 text-[#9A0606] dark:text-rose-300"
                : "border border-[#9A0606]/30 bg-[#FEF2F2] text-[#9A0606]",
            )}
          >
            <span className="h-2 w-2 rounded-full bg-[#9A0606]" />
            Every Friday · 5:30 AM IST
          </span>
        </div>
      ) : null}

      {/* Quick Upcoming Friday Strip */}
      {showQuickStrip && sortedDateKeys.length > 0 ? (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {sortedDateKeys.slice(0, 8).map((dk) => {
            const slot = slotMap.get(dk);
            const { weekday, dayMonth } = formatPillDate(dk);
            const active = selectedDateKey === dk;
            return (
              <button
                key={dk}
                type="button"
                onClick={() => onSelectDate(dk)}
                className={cn(
                  "flex shrink-0 cursor-pointer flex-col items-start rounded-lg border-2 px-3 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]",
                  active
                    ? "border-[#9A0606] bg-[#9A0606] text-white shadow-xs"
                    : isThemed
                      ? "border-[#9A0606]/35 bg-[#9A0606]/10 text-foreground hover:border-[#9A0606]"
                      : "border-[#9A0606]/35 bg-[#FEF2F2] text-zinc-950 hover:border-[#9A0606] hover:bg-[#FEE2E2]",
                )}
              >
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider",
                    active ? "text-white/90" : "text-[#9A0606]",
                  )}
                >
                  {weekday}
                </span>
                <span className="text-xs font-extrabold tabular-nums">
                  {dayMonth}
                </span>
                {slot?.badge ? (
                  <span
                    className={cn(
                      "mt-0.5 text-[10px] font-bold tabular-nums",
                      active
                        ? "text-white/90"
                        : slot.isSoldOut
                          ? "text-red-600"
                          : isThemed
                            ? "text-emerald-400"
                            : "text-emerald-800",
                    )}
                  >
                    {slot.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Month Navigator */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className={cn(
            "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors",
            isThemed
              ? "border-border bg-surface-raised text-foreground hover:bg-background"
              : "border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] hover:text-[#9A0606]",
          )}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className="text-sm font-extrabold tracking-tight tabular-nums">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </p>

        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className={cn(
            "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors",
            isThemed
              ? "border-border bg-surface-raised text-foreground hover:bg-background"
              : "border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] hover:text-[#9A0606]",
          )}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday Header — Friday column prominently highlighted */}
      <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((wd, idx) => (
          <div
            key={wd}
            className={cn(
              "rounded-md py-1 text-[11px] font-extrabold uppercase tracking-wider",
              idx === 5
                ? isThemed
                  ? "bg-[#9A0606]/20 text-[#9A0606] dark:text-rose-300"
                  : "bg-[#9A0606] text-white"
                : isThemed
                  ? "text-muted-foreground"
                  : "text-zinc-500",
            )}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, i) => {
          if (!cell.day || !cell.dateKey) {
            return <div key={`empty-${i}`} className="h-12 sm:h-14" />;
          }

          const slot = slotMap.get(cell.dateKey);
          const isSelected = selectedDateKey === cell.dateKey;
          const isFridayCol = i % 7 === 5;

          if (!slot) {
            return (
              <div
                key={cell.dateKey}
                aria-disabled="true"
                className={cn(
                  "flex h-12 flex-col items-center justify-center rounded-lg text-xs tabular-nums sm:h-14",
                  isFridayCol
                    ? isThemed
                      ? "border border-dashed border-[#9A0606]/25 bg-[#9A0606]/5 text-muted-foreground/60"
                      : "border border-dashed border-[#9A0606]/25 bg-[#FEF2F2]/40 text-zinc-400"
                    : isThemed
                      ? "text-muted-foreground/35"
                      : "text-zinc-300",
                )}
              >
                <span className={cn(isFridayCol && "font-semibold")}>
                  {cell.day}
                </span>
                {isFridayCol ? (
                  <span className="mt-0.5 text-[9px] font-medium opacity-70">
                    Fri
                  </span>
                ) : null}
              </div>
            );
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey!)}
              aria-pressed={isSelected}
              className={cn(
                "relative flex h-12 cursor-pointer flex-col items-center justify-center rounded-lg border-2 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606] sm:h-14",
                isSelected
                  ? "border-[#9A0606] bg-[#9A0606] text-white shadow-sm ring-2 ring-[#9A0606]/25"
                  : slot.isSoldOut
                    ? isThemed
                      ? "border-border bg-surface-raised text-muted-foreground hover:border-foreground/40"
                      : "border-zinc-300 bg-zinc-100 text-zinc-500 hover:border-zinc-500"
                    : isThemed
                      ? "border-[#9A0606]/65 bg-[#9A0606]/15 text-foreground hover:border-[#9A0606] hover:bg-[#9A0606]/25"
                      : "border-[#9A0606]/60 bg-[#FEF2F2] text-[#7D0505] shadow-2xs hover:border-[#9A0606] hover:bg-[#FEE2E2]",
              )}
            >
              <span className="text-xs font-extrabold leading-none tabular-nums sm:text-sm">
                {cell.day}
              </span>
              {slot.badge ? (
                <span
                  className={cn(
                    "mt-1 max-w-[92%] truncate rounded-sm px-1 py-0.5 text-[9px] font-extrabold leading-none tabular-nums sm:text-[10px]",
                    isSelected
                      ? "bg-white/20 text-white"
                      : slot.isSoldOut
                        ? "bg-red-100 text-red-700"
                        : isThemed
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-emerald-100 text-emerald-900",
                  )}
                >
                  {slot.badge}
                </span>
              ) : null}
              {!isSelected && (slot.hasActivity || isFridayCol) ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1 right-1 h-1.5 w-1.5 rounded-full",
                    slot.hasActivity ? "bg-emerald-500" : "bg-[#9A0606]",
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div
        className={cn(
          "mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-2.5 text-[11px] font-semibold",
          isThemed
            ? "border-border text-muted-foreground"
            : "border-zinc-200 text-zinc-700",
        )}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs border-2 border-[#9A0606]/60 bg-[#FEF2F2]" />
          Friday Booking Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-[#9A0606]" />
          Selected Friday
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "h-3 w-3 rounded-xs border border-dashed border-[#9A0606]/30",
              isThemed ? "bg-surface-raised" : "bg-zinc-100",
            )}
          />
          Not Scheduled
        </span>
      </div>
    </div>
  );
}
