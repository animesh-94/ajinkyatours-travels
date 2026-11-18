import { SITE_CONFIG } from "@/config/site";

export function formatIstTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: SITE_CONFIG.timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatIstDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: SITE_CONFIG.timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatIstDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${formatIstDate(d)}, ${formatIstTime(d)} IST`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export interface QuickDateOption {
  iso: string;
  day: string;
  month: string;
  labelFull: string;
}

export function getIstQuickDates(count = 3): QuickDateOption[] {
  const results: QuickDateOption[] = [];
  const now = new Date();
  const isoFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: SITE_CONFIG.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dayFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    day: "2-digit",
  });
  const monthFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    month: "short",
  });
  const fullFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  for (let i = 0; i < count; i++) {
    const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    results.push({
      iso: isoFormatter.format(d),
      day: dayFormatter.format(d),
      month: monthFormatter.format(d),
      labelFull: fullFormatter.format(d),
    });
  }
  return results;
}

