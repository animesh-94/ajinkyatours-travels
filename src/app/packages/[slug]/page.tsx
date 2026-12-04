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

  let matchingRouteTrips: Array<{
    id: string;
    finalPriceInclusivePaise: number;
    vehicleName: string;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const mumbaiTrips = await searchPublicTrips(getDb(), {
        city: "MUMBAI",
        vehicleType: "ALL",
        acType: "ALL",
      });
      matchingRouteTrips = mumbaiTrips
        .filter((t) => t.routeCode === pkg.routeCode)
        .map((t) => ({
          id: t.id,
          finalPriceInclusivePaise: t.finalPriceInclusivePaise,
          vehicleName: t.vehicleName,
        }));
    } catch {
      // Fallback cleanly to preview trip IDs if DB has no active schedule yet
    }
  }

  const sortedTrips = [...matchingRouteTrips].sort(
    (a, b) => a.finalPriceInclusivePaise - b.finalPriceInclusivePaise,
  );

  // If the customer clicked a specific Bus/Car card on the landing page, keep that
  // exact tripId as the primary booking destination.
  const clickedTrip = selectedTripIdParam
    ? matchingRouteTrips.find((t) => t.id === selectedTripIdParam) ?? null
    : null;

  const tierBookingHrefs: Record<string, string> = {};
  pkg.tiers.forEach((tier, idx) => {
    const liveTrip = clickedTrip ?? sortedTrips[idx] ?? sortedTrips[0] ?? null;
    const resolvedTripId = liveTrip
      ? liveTrip.id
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
