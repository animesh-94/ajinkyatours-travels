import {
  getMumbaiPackageBySlug,
  MUMBAI_YATRA_PACKAGES,
  type MumbaiYatraPackage,
} from "@/config/mumbai-packages";
import { OFFICIAL_MUMBAI_PICKUP_POINTS } from "@/config/pickup-points";
import { SITE_CONFIG } from "@/config/site";

function formatInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

function renderPackageMarkdown(pkg: MumbaiYatraPackage): string {
  const baseUrl = SITE_CONFIG.siteUrl;
  const canonical = `${baseUrl}/packages/${pkg.slug}`;

  const tierRows = pkg.tiers
    .map(
      (t) =>
        `| ${t.name} | ${formatInr(t.perAdultPaise)} | ${formatInr(t.thirdPersonPaise)} | ${formatInr(t.child3To8Paise)} |`,
    )
    .join("\n");

  const itineraryMd = pkg.itinerary
    .map((day) => `### ${day.dayLabel}: ${day.title}\n\n${day.description}`)
    .join("\n\n");

  const inclusionsMd = pkg.inclusions.map((i) => `- ${i}`).join("\n");
  const exclusionsMd = pkg.exclusions.map((e) => `- ${e}`).join("\n");
  const pickupsMd = OFFICIAL_MUMBAI_PICKUP_POINTS.map(
    (p) =>
      `| ${String(p.srNo).padStart(2, "0")} | ${p.stopNameEn} | ${p.corridor} | ${p.timing} |`,
  ).join("\n");

  return `---
title: "${pkg.detailTitle} — ${SITE_CONFIG.brandName}"
url: "${canonical}"
schedule: "${pkg.scheduleBadge}"
duration: "${pkg.durationLabel}"
vehicle: "${pkg.vehicleLabel}"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# ${pkg.cardTitle}

${pkg.shrinesSubtitle}

- **Schedule:** ${pkg.scheduleBadge}
- **Duration:** ${pkg.durationLabel}
- **Coach:** ${pkg.vehicleLabel}
- **Pickup Corridor:** ${pkg.pickupCorridorSummary}
- **Online Discount:** 5% instant online discount before 5% GST
- **Book Online:** ${canonical}

## Published Tariffs (Per Person)

| Package Tier | Per Adult | 3rd Person | Child (3–8 yrs) |
|---|---:|---:|---:|
${tierRows}

## Day-by-Day Itinerary

${itineraryMd}

## Inclusions

${inclusionsMd}

## Exclusions

${exclusionsMd}

## 24 Official Mumbai → Thane → Navi Mumbai Pickup Points

| # | Pickup Stop | Corridor | Timing |
|---|---|---|---|
${pickupsMd}

## Contact & Booking Desk

- **Helpline:** ${SITE_CONFIG.supportPhone}
- **24x7 On-Route Support:** ${SITE_CONFIG.emergencyPhone}
- **Email:** ${SITE_CONFIG.supportEmail}
- **Office:** ${SITE_CONFIG.officeAddressEn}
`;
}

export function renderMarkdownForPath(rawPath: string): string | null {
  const normalized = rawPath === "/" ? "/" : rawPath.replace(/\/+$/, "");
  const baseUrl = SITE_CONFIG.siteUrl;

  if (normalized === "/") {
    const packagesSummary = MUMBAI_YATRA_PACKAGES.map((pkg) => {
      const tiers = pkg.tiers
        .map((t) => `${t.name}: ${formatInr(t.perAdultPaise)}/adult`)
        .join(" · ");
      return `### [${pkg.cardTitle}](${baseUrl}/packages/${pkg.slug})

- **Schedule:** ${pkg.scheduleBadge} · **Duration:** ${pkg.durationLabel}
- **Shrines:** ${pkg.shrinesSubtitle}
- **Coach:** ${pkg.vehicleLabel}
- **Tariffs:** ${tiers}
- **URL:** ${baseUrl}/packages/${pkg.slug}`;
    }).join("\n\n");

    return `---
title: "${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}"
url: "${baseUrl}/"
description: "Scheduled 3-day 2x2 AC Luxury Bus Ashtavinayak–Jejuri–Prati Balaji and Pandharpur–Gangapur–Tuljapur–Akkalkot pilgrimage tours from Mumbai across 24 pickup points."
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# ${SITE_CONFIG.brandName}

> ${SITE_CONFIG.legalEntityName} operates dedicated 3-day 2x2 Push-Back AC Luxury Bus pilgrimage tours departing from Mumbai, Thane, and Navi Mumbai with verified hotel stays, daily vegetarian meals, exact 49-seat coach map selection, and an automatic 5% instant online discount.

## Official Mumbai Yatra Packages

${packagesSummary}

## 24 Scheduled Pickup Points (Mumbai → Thane → Navi Mumbai)

First pickup: **01. Borivali – National Park (4:45 AM)** → Dadar – Veer Kotwal Udyan (5:45 AM) → Thane – Teen Haath Naka (6:45 AM) → Last pickup: **24. Kalamboli – McDonald's (8:00 AM)**, with matching reverse return drops.

## Head Office & Helplines

- **Legal Entity:** ${SITE_CONFIG.legalEntityName} (GSTIN: ${SITE_CONFIG.gstNumber})
- **Address:** ${SITE_CONFIG.officeAddressEn}
- **Booking Helpline:** ${SITE_CONFIG.supportPhone} (6:00 AM – 10:00 PM IST)
- **24x7 On-Route Support:** ${SITE_CONFIG.emergencyPhone}
- **Email:** ${SITE_CONFIG.supportEmail}

## Navigation

- [About Ajinkya Tours](${baseUrl}/about)
- [Contact & Helpdesk](${baseUrl}/contact)
- [Terms & Conditions](${baseUrl}/terms)
- [Privacy Policy](${baseUrl}/privacy)
- [LLM Summary (llms.txt)](${baseUrl}/llms.txt)
- [Sitemap](${baseUrl}/sitemap.xml)
`;
  }

  if (normalized.startsWith("/packages/")) {
    const slug = normalized.slice("/packages/".length);
    const pkg = getMumbaiPackageBySlug(slug);
    return pkg ? renderPackageMarkdown(pkg) : null;
  }

  if (normalized === "/about") {
    return `---
title: "About — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/about"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# About ${SITE_CONFIG.brandName}

Operating from **${SITE_CONFIG.officeAddressEn}**, ${SITE_CONFIG.legalEntityName} organizes dedicated 3-day 2x2 push-back AC luxury bus pilgrimage tours from Mumbai.

## Key Operational Facts

- **2 Official Circuits:** Ashtavinayak–Jejuri–Prati Balaji (Every Friday) & Pandharpur–Gangapur–Tuljapur–Akkalkot (Monthly Scheduled Departures)
- **Coach Standard:** Official 49-seat 2x2 Push-Back AC Luxury Bus (Seats A–N & 1–35)
- **Pickup Corridor:** 24 timed Mumbai, Thane & Navi Mumbai boarding stops (Borivali 4:45 AM through Kalamboli 8:00 AM) with matching return drops
- **Online Discount:** Automatic 5% instant online discount before 5% GST with 7-minute checkout seat hold

## Contact

- Helpline: ${SITE_CONFIG.supportPhone} | Emergency: ${SITE_CONFIG.emergencyPhone}
- Email: ${SITE_CONFIG.supportEmail} | GSTIN: ${SITE_CONFIG.gstNumber}
`;
  }

  if (normalized === "/contact") {
    return `---
title: "Contact — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/contact"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Contact ${SITE_CONFIG.brandName}

- **Head Office:** ${SITE_CONFIG.officeAddressEn}
- **Booking Helpline:** ${SITE_CONFIG.supportPhone} (Daily 6:00 AM – 10:00 PM IST)
- **24x7 On-Route Emergency Support:** ${SITE_CONFIG.emergencyPhone}
- **Email & Corporate Desk:** ${SITE_CONFIG.supportEmail}
- **GSTIN:** ${SITE_CONFIG.gstNumber}
`;
  }

  if (normalized === "/terms") {
    return `---
title: "Terms & Conditions — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/terms"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Terms & Conditions — ${SITE_CONFIG.legalEntityName}

1. **Seat Holds & Reservations:** Seats selected on the 49-seat 2x2 AC Luxury Bus map are held exclusively for ${Math.round(SITE_CONFIG.bookingRules.holdDurationSeconds / 60)} minutes during Razorpay checkout. Maximum ${SITE_CONFIG.bookingRules.maxSeatsPerBooking} seats per online transaction.
2. **Online Discount & GST:** Every online booking receives an automatic ${SITE_CONFIG.bookingRules.universalDiscountBps / 100}% instant discount applied before ${SITE_CONFIG.bookingRules.gstRateBps / 100}% GST (GSTIN: ${SITE_CONFIG.gstNumber}).
3. **Reporting & Photo ID:** Report 15 minutes prior to your selected pickup stop time (Borivali 4:45 AM – Kalamboli 8:00 AM) with a valid government photo ID.
4. **Cancellations & Refunds:** Cancellations requested at least ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours before departure are eligible for a refund processed via Razorpay within 5–7 business days.
5. **Contact:** ${SITE_CONFIG.supportPhone} / ${SITE_CONFIG.supportEmail}.
`;
  }

  if (normalized === "/privacy") {
    return `---
title: "Privacy Policy — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/privacy"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Privacy Policy — ${SITE_CONFIG.legalEntityName}

- **Data Collected:** Only booking, passenger manifest, boarding point, and GST billing details required to deliver your yatra.
- **Payment Security:** Processed via Razorpay under PCI-DSS standards; no card numbers, CVV, or UPI PINs are stored on our servers.
- **No Third-Party Selling:** Passenger data is never sold to marketers and is shared solely with assigned hotels and coach dispatch teams for trip operations.
- **Privacy Requests:** Email ${SITE_CONFIG.supportEmail} or call ${SITE_CONFIG.supportPhone}.
`;
  }

  return null;
}
