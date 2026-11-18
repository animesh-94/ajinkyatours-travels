import { cookies } from "next/headers";
import { HeroSearchCard } from "@/components/booking/hero-search-card";
import { HeroYatraAnimation } from "@/components/booking/hero-yatra-animation";
import { LandingSections } from "@/components/booking/landing-sections";
import type { SearchQueryValues } from "@/components/shared/search-bar";
import type { Locale } from "@/i18n";
import { getIstQuickDates } from "@/lib/time";
import { tripSearchSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

export default async function HomePage({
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

  return (
    <>
      <HeroYatraAnimation locale={locale}>
        <HeroSearchCard initialValues={initialValues} quickDates={quickDates} />
      </HeroYatraAnimation>

      <LandingSections locale={locale} />
    </>
  );
}
