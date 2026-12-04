import type { Metadata } from "next";
import { cookies } from "next/headers";
import { HeroYatraAnimation } from "@/components/booking/hero-yatra-animation";
import { LandingSections } from "@/components/booking/landing-sections";
import { MumbaiPackagesGrid } from "@/components/booking/mumbai-packages-grid";
import type { TripCardItem } from "@/components/shared/types";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import type { Locale } from "@/i18n";
import { getPreviewTrips } from "@/lib/booking/preview-trips";
import { searchPublicTrips } from "@/lib/booking/queries";
import { buildHomepageJsonLd } from "@/lib/seo/structured-data";
import { getIstQuickDates } from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}`,
  description:
    "Book 3-day 2x2 Push-Back AC Luxury Bus Ashtavinayak–Jejuri–Prati Balaji (every Friday) and Pandharpur–Gangapur–Tuljapur–Akkalkot pilgrimage tours from Mumbai across 24 pickup points with 5% instant online discount.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  let liveTrips: TripCardItem[] = [];

  if (process.env.DATABASE_URL) {
    try {
      liveTrips = await searchPublicTrips(getDb(), {
        city: "MUMBAI",
        vehicleType: "ALL",
        acType: "ALL",
      });
    } catch {
      liveTrips = [];
    }
  }

  if (liveTrips.length === 0) {
    const todayIst =
      getIstQuickDates(1)[0]?.iso ?? new Date().toISOString().slice(0, 10);
    liveTrips = getPreviewTrips({
      city: "MUMBAI",
      vehicleType: "ALL",
      acType: "ALL",
      defaultDateIso: todayIst,
    });
  }

  const jsonLd = buildHomepageJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroYatraAnimation locale={locale} />
      <MumbaiPackagesGrid locale={locale} liveTrips={liveTrips} />
      <LandingSections locale={locale} />
    </>
  );
}
