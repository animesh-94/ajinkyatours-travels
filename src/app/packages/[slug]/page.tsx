import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PackageDetailClient } from "@/components/booking/package-detail-client";
import { getMumbaiPackageBySlug } from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import type { Locale } from "@/i18n";
import { searchPublicTrips } from "@/lib/booking/queries";
import { buildPackagePageJsonLd } from "@/lib/seo/structured-data";

export const dynamic = "force-dynamic";

function resolveTierIdForTrip(
  vehicleName: string,
  tiers: Array<{ id: string; name: string; roomTypeLabel: string }>,
): string {
  const lower = vehicleName.toLowerCase();
  const isNonAcRoom =
    lower.includes("non-ac") || lower.includes("non ac");
  const isAcRoom = !isNonAcRoom && lower.includes("ac room");

  if (isNonAcRoom) {
    const match = tiers.find(
      (t) =>
        t.roomTypeLabel.toLowerCase().includes("non-ac") ||
        t.name.toLowerCase().includes("non-ac"),
    );
    if (match) return match.id;
  }
  if (isAcRoom) {
    const match = tiers.find(
      (t) =>
        !t.roomTypeLabel.toLowerCase().includes("non-ac") &&
        (t.roomTypeLabel.toLowerCase().includes("ac") ||
          t.name.toLowerCase().includes("ac room")),
    );
    if (match) return match.id;
  }
  return tiers[0]?.id ?? "standard";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = getMumbaiPackageBySlug(slug);
  if (!pkg) {
    return { title: `Package Not Found — ${SITE_CONFIG.brandName}` };
  }
  return {
    title: `${pkg.detailTitle} — ${SITE_CONFIG.brandName}`,
    description: `${pkg.cardTitle} departing from Mumbai (${pkg.scheduleBadge}). Official 2x2 AC Luxury Bus rates across 24 pickup points with 5% instant online discount.`,
    alternates: {
      canonical: `/packages/${pkg.slug}`,
    },
  };
}

export default async function PackageDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const rawQuery = await searchParams;
  const selectedTripIdParam =
    typeof rawQuery.tripId === "string" && rawQuery.tripId.trim().length > 0
      ? rawQuery.tripId.trim()
      : null;

  const pkg = getMumbaiPackageBySlug(slug);
  if (!pkg) {
    notFound();
  }

  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  let departures: Array<{
    tripId: string;
    tierId: string;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const mumbaiTrips = await searchPublicTrips(getDb(), {
        city: "MUMBAI",
        vehicleType: "ALL",
        acType: "ALL",
      });
      departures = mumbaiTrips
        .filter((t) => t.routeCode === pkg.routeCode)
        .map((t) => ({
          tripId: t.id,
          tierId: resolveTierIdForTrip(t.vehicleName, pkg.tiers),
        }));
    } catch {
      // Fallback cleanly to preview trip IDs if DB has no active schedule yet
    }
  }

  const clickedTrip = selectedTripIdParam
    ? departures.find((d) => d.tripId === selectedTripIdParam) ?? null
    : null;

  const tierBookingHrefs: Record<string, string> = {};
  pkg.tiers.forEach((tier) => {
    const liveMatch =
      clickedTrip ??
      departures.find((d) => d.tierId === tier.id) ??
      departures[0] ??
      null;
    const resolvedTripId = liveMatch
      ? liveMatch.tripId
      : (selectedTripIdParam ?? tier.previewTripId);

    tierBookingHrefs[tier.id] =
      `/trips/${resolvedTripId}?pkg=${encodeURIComponent(pkg.slug)}&tier=${encodeURIComponent(tier.id)}`;
  });

  const firstTierId = pkg.tiers[0]?.id;
  const primaryBookHref = selectedTripIdParam
    ? `/trips/${selectedTripIdParam}?pkg=${encodeURIComponent(pkg.slug)}`
    : ((firstTierId ? tierBookingHrefs[firstTierId] : undefined) ??
      `/trips/${pkg.tiers[0]?.previewTripId ?? "preview-mumbai-ashta-nonac"}?pkg=${encodeURIComponent(pkg.slug)}`);

  const jsonLd = buildPackagePageJsonLd(pkg);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PackageDetailClient
        pkg={pkg}
        tierBookingHrefs={tierBookingHrefs}
        primaryBookHref={primaryBookHref}
        locale={locale}
      />
    </>
  );
}
