"use client";

import { useLocale } from "@/components/layout/locale-provider";
import type { CircuitStopInfo } from "@/config/yatra-circuit";
import { cn } from "@/lib/utils";

interface YatraRouteSpineProps {
  stops: CircuitStopInfo[];
  compact?: boolean;
  className?: string;
}

export function YatraRouteSpine({
  stops,
  compact = false,
  className,
}: YatraRouteSpineProps) {
  const { locale } = useLocale();

  return (
    <div
      className={cn(
        "rounded-md border border-border bg-surface p-5",
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between border-b border-accent-gold/50 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === "mr" ? "अष्टविनायक यात्रा मार्गक्रम" : "Ashtavinayak Route Spine"}
        </span>
        <span className="text-xs font-semibold tabular-nums text-saffron-text">
          {stops.length} {locale === "mr" ? "थांबे" : "Stops"}
        </span>
      </div>

      <ol className="relative space-y-3">
        {stops.map((stop, idx) => {
          const isLast = idx === stops.length - 1;
          const temple = locale === "mr" ? stop.templeMr : stop.templeEn;
          const place = locale === "mr" ? stop.placeMr : stop.placeEn;
          const note = locale === "mr" ? stop.noteMr : stop.noteEn;

          return (
            <li key={stop.order} className="relative flex gap-3.5">
              <div className="flex w-6 shrink-0 flex-col items-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="mt-1 shrink-0"
                >
                  <circle
                    cx="10"
                    cy="10"
                    r="8"
                    fill="var(--surface)"
                    stroke={idx === 0 || isLast ? "var(--primary)" : "var(--accent-gold)"}
                    strokeWidth="2"
                  />
                  <circle
                    cx="10"
                    cy="10"
                    r="3.5"
                    fill={idx === 0 || isLast ? "var(--primary)" : "var(--accent-gold)"}
                  />
                </svg>
                {!isLast ? (
                  <svg
                    width="2"
                    height={compact ? "28" : "42"}
                    viewBox="0 0 2 42"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="my-0.5 flex-1"
                  >
                    <line
                      x1="1"
                      y1="0"
                      x2="1"
                      y2="42"
                      stroke="var(--accent-gold)"
                      strokeWidth="1.5"
                    />
                  </svg>
                ) : null}
              </div>

              <div className={cn("min-w-0 flex-1", !isLast ? "pb-2" : undefined)}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-serif text-xl font-semibold leading-snug text-foreground">
                    {temple}
                  </p>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">
                    {stop.typicalTime}
                  </span>
                </div>
                {!compact ? (
                  <p className="mt-0.5 text-sm text-text-secondary">
                    {place} — {note}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-muted-foreground">{place}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

