import crypto from "node:crypto";
import { SITE_CONFIG } from "@/config/site";

export function generatePnr(now = new Date()): string {
  const istParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const yy = istParts.find((p) => p.type === "year")?.value ?? "26";
  const mm = istParts.find((p) => p.type === "month")?.value ?? "01";
  const dd = istParts.find((p) => p.type === "day")?.value ?? "01";
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AT${yy}${mm}${dd}${suffix}`;
}

