import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import { OFFICIAL_MUMBAI_PICKUP_POINTS } from "@/config/pickup-points";
import { SITE_CONFIG } from "@/config/site";

export const dynamic = "force-static";

function formatInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

export function GET() {
  const baseUrl = SITE_CONFIG.siteUrl;

  const packageLines = MUMBAI_YATRA_PACKAGES.map((pkg) => {
    const tierSummary = pkg.tiers
      .map((t) => `${t.name}: ${formatInr(t.perAdultPaise)}/adult`)
      .join(" | ");
    return `- [${pkg.cardTitle}](${baseUrl}/packages/${pkg.slug}): ${pkg.scheduleBadge} · ${pkg.durationLabel} · ${pkg.vehicleLabel}. Shrines: ${pkg.shrinesSubtitle}. Tariffs: ${tierSummary}.`;
  }).join("\n");

  const pickupLines = OFFICIAL_MUMBAI_PICKUP_POINTS.map(
    (p) =>
      `- ${String(p.srNo).padStart(2, "0")}. ${p.stopNameEn} (${p.corridor}, ${p.cityName}) — ${p.timing}`,
  ).join("\n");

  const body = `# ${SITE_CONFIG.brandName}

> ${SITE_CONFIG.legalEntityName} operates scheduled 2-day and 3-day 2x2 Push-Back AC Luxury Bus Ashtavinayak pilgrimage tours departing from Mumbai, Thane, and Navi Mumbai — covering Ashtavinayak–Jejuri–Balaji (3 Days, every Friday), Shastrokta Ashtavinayak (3 Days, every Friday), and Ashtavinayak (2 Days, every month).

## Business Details
- Legal Entity: ${SITE_CONFIG.legalEntityName}
- Head Office: ${SITE_CONFIG.officeAddressEn}
- Booking Helpline: ${SITE_CONFIG.supportPhone} (Daily 6:00 AM – 10:00 PM IST)
- 24x7 On-Route Emergency Support: ${SITE_CONFIG.emergencyPhone}
- Email: ${SITE_CONFIG.supportEmail}
- Online Booking Benefit: Published brochure tariffs with zero hidden charges, exact seat selection on a 49-seat 2x2 coach map (Seats A–N & 1–35), optional 5% broker coupon code discount at checkout, and 7-minute atomic seat holds during Razorpay checkout.

## Yatra Packages
${packageLines}

## Key Pages
- [Home & Upcoming Departures](${baseUrl}/): Overview of all 3 Mumbai Ashtavinayak pilgrimage circuits, departure dates, and instant seat booking.
- [Ashtavinayak – Jejuri – Balaji (3 Days)](${baseUrl}/packages/ashtavinayak-jejuri-pratibalaji): Full 3-day itinerary, Pune 2-night hotel tiers, inclusions, exclusions, and Friday departures.
- [Shastrokta Ashtavinayak (3 Days)](${baseUrl}/packages/shastrokta-ashtavinayak): Traditional scriptural sequence starting and concluding at Morgaon, Pune 2-night stay, Friday departures.
- [Ashtavinayak (2 Days)](${baseUrl}/packages/ashtavinayak-2-days): Express 2-day all-8-temples yatra with 1-night Ozar/Narayangaon stay, monthly departures.
- [Cancellation & Refund Policy](${baseUrl}/cancellation-policy): 24-hour cancellation window, 48-hour batch transfer, operator cancellation rules, and 5–7 business day Razorpay refunds.
- [About Ajinkya Tours](${baseUrl}/about): Company overview, operational standards, fleet details, and Dadar head office.
- [Contact & Helpdesk](${baseUrl}/contact): Booking helpline, 24x7 on-route support, Dadar office address, and email.
- [Terms & Conditions](${baseUrl}/terms): Booking rules, reporting times, published tour tariffs, broker coupon policy, and cancellation policy.
- [Privacy Policy](${baseUrl}/privacy): Passenger data handling, Razorpay payment security, and transactional notifications.

## Official Mumbai → Thane → Navi Mumbai Pickup Corridor (24 Stops)
${pickupLines}

## Machine & Agent Interfaces
- [XML Sitemap](${baseUrl}/sitemap.xml)
- [Robots & Content Signals](${baseUrl}/robots.txt)
- [MCP Server Card (SEP-1649)](${baseUrl}/.well-known/mcp/server-card.json)
- [MCP Server Endpoint (Streamable HTTP JSON-RPC 2.0)](${baseUrl}/api/mcp)
- Markdown Negotiation: Send \`Accept: text/markdown\` to \`/\`, \`/packages/{slug}\`, \`/about\`, \`/contact\`, \`/cancellation-policy\`, \`/terms\`, or \`/privacy\` for token-efficient Markdown representations.
`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
