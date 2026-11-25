import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PackageDetailClient } from "@/components/booking/package-detail-client";
import { getMumbaiPackageBySlug } from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import type { Locale } from "@/i18n";
import { searchPublicTrips } from "@/lib/booking/queries";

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
    description: `${pkg.cardTitle} departing from Mumbai (${pkg.scheduleBadge}). Compare Deluxe, Super Deluxe & Luxury tiers with 5% instant discount.`,
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = getMumbaiPackageBySlug(slug);
  if (!pkg) {
    notFound();
  }

  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  let liveMumbaiBusTripId: string | null = null;
  let liveMumbaiCarTripId: string | null = null;

  if (process.env.DATABASE_URL) {
    try {
      const mumbaiTrips = await searchPublicTrips(getDb(), {
        city: "MUMBAI",
        vehicleType: "ALL",
        acType: "ALL",
      });
      liveMumbaiBusTripId =
        mumbaiTrips.find((t) => t.vehicleType === "LUXURY_BUS")?.id ?? null;
      liveMumbaiCarTripId =
        mumbaiTrips.find((t) => t.vehicleType === "PRIVATE_CAR")?.id ?? null;
    } catch {
      // Fallback cleanly to preview trip IDs if DB has no active Mumbai schedule yet
    }
  }

  const tierBookingHrefs: Record<string, string> = {};
  for (const tier of pkg.tiers) {
    const resolvedTripId =
      tier.preferredVehicleType === "PRIVATE_CAR"
        ? (liveMumbaiCarTripId ?? tier.previewTripId)
        : (liveMumbaiBusTripId ?? tier.previewTripId);

    tierBookingHrefs[tier.id] =
      `/trips/${resolvedTripId}?pkg=${encodeURIComponent(pkg.slug)}&tier=${encodeURIComponent(tier.id)}`;
  }

  const firstTierId = pkg.tiers[0]?.id;
  const primaryBookHref =
    (firstTierId ? tierBookingHrefs[firstTierId] : undefined) ??
    `/trips/${pkg.tiers[0]?.previewTripId ?? "preview-mumbai-volvo"}?pkg=${encodeURIComponent(pkg.slug)}`;

  return (
    <PackageDetailClient
      pkg={pkg}
      tierBookingHrefs={tierBookingHrefs}
      primaryBookHref={primaryBookHref}
      locale={locale}
    />
  );
}
