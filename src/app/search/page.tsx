import { cookies } from "next/headers";
import { HeroSearchCard } from "@/components/booking/hero-search-card";
import { IxigoResultsClient } from "@/components/booking/ixigo-results-client";
import type { SearchQueryValues } from "@/components/shared/search-bar";
import type { TripCardItem } from "@/components/shared/types";
import { getDb } from "@/db";
import type { Locale } from "@/i18n";
import { getPreviewTrips } from "@/lib/booking/preview-trips";
import { searchPublicTrips } from "@/lib/booking/queries";
import { getIstQuickDates } from "@/lib/time";
import { tripSearchSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

export default async function SearchResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  const raw = await searchParams;
  const parsed = tripSearchSchema.safeParse({
    city: typeof raw.city === "string" ? raw.city : undefined,
    date: typeof raw.date === "string" && raw.date ? raw.date : undefined,
    vehicleType:
      typeof raw.vehicleType === "string" ? raw.vehicleType : undefined,
    acType: typeof raw.acType === "string" ? raw.acType : undefined,
  });

  const filters = parsed.success
    ? parsed.data
    : {
        city: "PUNE" as const,
        date: undefined,
        vehicleType: "ALL" as const,
        acType: "ALL" as const,
      };

  const initialValues: SearchQueryValues = {
    city: filters.city,
    date: filters.date ?? "",
    vehicleType: filters.vehicleType,
    acType: filters.acType,
  };

  const quickDates = getIstQuickDates(3);
  const defaultDateIso = quickDates[0]?.iso ?? "2026-11-18";

  let trips: TripCardItem[] = [];
  let isPreview = false;
  let loadError: string | null = null;

  if (process.env.DATABASE_URL) {
    try {
      trips = await searchPublicTrips(getDb(), filters);
    } catch (err) {
      loadError =
        err instanceof Error
          ? `Could not query departures (${err.message}).`
          : "Could not load departures from PostgreSQL.";
    }
  } else {
    isPreview = true;
    trips = getPreviewTrips({
      ...filters,
      defaultDateIso,
    });
  }

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-[#F7F6F3]">
      {/* Compact Modify Search Header */}
      <div className="border-b border-[#EAD9C4] bg-[#FFF4E8] py-5">
        <div className="mx-auto max-w-[1200px] px-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="font-serif text-xl font-bold text-[#1C1917] sm:text-2xl">
              {locale === "mr"
                ? `${filters.city} — अष्टविनायक बस व कार सेवा`
                : `${filters.city} to Ashtavinayak — Available Coaches & Cars`}
            </h1>
            <span className="text-xs font-medium text-zinc-600">
              All 8 Temples · 5% GST Inclusive
            </span>
          </div>

          <HeroSearchCard
            initialValues={initialValues}
            quickDates={quickDates}
          />
        </div>
      </div>

      {/* Ixigo-style 2-Column Filters & Services Layout */}
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:py-8">
        <IxigoResultsClient
          initialFilters={initialValues}
          trips={trips}
          isPreview={isPreview}
          loadError={loadError}
        />
      </div>
    </div>
  );
}
