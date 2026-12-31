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
        `| ${t.name} | ${formatInr(t.perAdultPaise)} | ${typeof t.thirdPersonPaise === "number" ? formatInr(t.thirdPersonPaise) : "—"} | ${typeof t.child3To8Paise === "number" ? formatInr(t.child3To8Paise) : "—"} |`,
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
- **Tariff:** Published brochure rates with instant ₹500 discount at checkout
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
description: "Scheduled 2-day and 3-day 2x2 AC Luxury Bus Ashtavinayak–Jejuri–Balaji, Shastrokta Ashtavinayak, and Ashtavinayak (2 Days) tours from Mumbai."
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# ${SITE_CONFIG.brandName}

> ${SITE_CONFIG.legalEntityName} operates dedicated 2-day and 3-day 2x2 Push-Back AC Luxury Bus Ashtavinayak pilgrimage tours departing from Mumbai, Thane, and Navi Mumbai with verified hotel stays, daily vegetarian meals, and exact coach map selection.

## Official Mumbai Yatra Packages

${packagesSummary}

## Scheduled Pickup & Return Dropping Points (Mumbai → Thane → Navi Mumbai)

First pickup: **01. Borivali – Gokul Point (4:45 AM)** → Borivali – National Park (4:45 AM) → Dadar – Veer Kotwal Udyan (5:45 AM) → Thane – Teen Haath Naka (6:45 AM) → Last pickup: **Kalamboli – McDonald's (8:00 AM)**. Return dropping points: Sion, Bandra, Borivali / Anywhere along Western Expressway (till Borivali), and Anywhere along Eastern Expressway.

## Head Office & Helplines

- **Legal Entity:** ${SITE_CONFIG.legalEntityName}
- **Address:** ${SITE_CONFIG.officeAddressEn}
- **Booking Helpline:** ${SITE_CONFIG.supportPhone} (6:00 AM – 10:00 PM IST)
- **24x7 On-Route Support:** ${SITE_CONFIG.emergencyPhone}
- **Email:** ${SITE_CONFIG.supportEmail}

## Navigation

- [About Ajinkya Tours](${baseUrl}/about)
- [Contact & Helpdesk](${baseUrl}/contact)
- [Cancellation & Refund Policy](${baseUrl}/cancellation-policy)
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

Operating from **${SITE_CONFIG.officeAddressEn}**, ${SITE_CONFIG.legalEntityName} organizes dedicated 2-day and 3-day 2x2 push-back AC luxury bus Ashtavinayak pilgrimage tours from Mumbai.

## Key Operational Facts

- **3 Official Circuits:** Ashtavinayak–Jejuri–Balaji (3 Days, Every Friday), Shastrokta Ashtavinayak (3 Days, Every Friday), & Ashtavinayak (2 Days, Every Month)
- **Coach Standard:** 2x2 Push-Back AC Luxury Bus
- **Pickup & Drop Corridor:** Timed Mumbai, Thane & Navi Mumbai boarding stops (starting at Borivali Gokul Point 4:45 AM through Kalamboli 8:00 AM) with return drops at Sion, Bandra, Borivali, Eastern Expressway & Western Expressway (till Borivali)
- **Fare Policy:** Published brochure tariffs across all 3 routes with instant ₹500 per-seat checkout discount and 7-minute seat hold

## Contact

- Helpline: ${SITE_CONFIG.supportPhone} | Emergency: ${SITE_CONFIG.emergencyPhone}
- Email: ${SITE_CONFIG.supportEmail}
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
`;
  }

  if (normalized === "/terms") {
    return `---
title: "Terms & Conditions — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/terms"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Terms & Conditions — ${SITE_CONFIG.legalEntityName}

1. **Seat Holds & Reservations:** Seats selected on the 2x2 AC Luxury Bus map are held exclusively for ${Math.round(SITE_CONFIG.bookingRules.holdDurationSeconds / 60)} minutes during Razorpay checkout with no per-order seat cap.
2. **Tariff & Checkout Discount:** Published brochure tariffs apply across all 3 official routes with an instant ₹${SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100} per-seat discount on every online and broker booking.
3. **Reporting & Photo ID:** Report 15 minutes prior to your selected pickup stop time (Borivali 4:45 AM – Kalamboli 8:00 AM) with a valid government photo ID.
4. **Cancellations & Refunds:** 72+ hours before departure = full refund; 24 to 72 hours before departure = 20% cancellation fee (80% refund); under 24 hours / no-show = non-refundable.
5. **Contact:** ${SITE_CONFIG.supportPhone} / ${SITE_CONFIG.supportEmail}.
`;
  }

  if (normalized === "/cancellation-policy") {
    return `---
title: "Cancellation & Refund Policy — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/cancellation-policy"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Cancellation & Refund Policy — ${SITE_CONFIG.legalEntityName}

1. **72+ Hours Before Departure:** Eligible for full refund (5–7 business days via Razorpay) or batch date transfer subject to seat availability.
2. **24 to 72 Hours Before Departure:** 20% cancellation deduction applies (80% refunded back to your original payment source within 5–7 business days).
3. **Less Than 24 Hours / No-Show:** Non-refundable once bus seats and hotel rooms are confirmed for the batch.
4. **Operator Cancellation:** 100% full refund or free shift to the next departure date.
5. **Cancellation Desk:** Call ${SITE_CONFIG.supportPhone} / ${SITE_CONFIG.emergencyPhone} or email ${SITE_CONFIG.supportEmail}.
`;
  }

  if (normalized === "/privacy") {
    return `---
title: "Privacy Policy — ${SITE_CONFIG.brandName}"
url: "${baseUrl}/privacy"
content-signal: "search=yes, ai-input=yes, ai-train=no"
---

# Privacy Policy — ${SITE_CONFIG.legalEntityName}

- **Data Collected:** Only booking, passenger manifest, boarding point, and payment receipt details required to deliver your yatra.
- **Payment Security:** Processed via Razorpay under PCI-DSS standards; no card numbers, CVV, or UPI PINs are stored on our servers.
- **No Third-Party Selling:** Passenger data is never sold to marketers and is shared solely with assigned hotels and coach dispatch teams for trip operations.
- **Privacy Requests:** Email ${SITE_CONFIG.supportEmail} or call ${SITE_CONFIG.supportPhone}.
`;
  }

  return null;
}
