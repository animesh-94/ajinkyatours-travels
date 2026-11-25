import { cookies } from "next/headers";
import { HeroYatraAnimation } from "@/components/booking/hero-yatra-animation";
import { LandingSections } from "@/components/booking/landing-sections";
import { MumbaiPackagesGrid } from "@/components/booking/mumbai-packages-grid";
import type { Locale } from "@/i18n";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  return (
    <>
      <HeroYatraAnimation locale={locale} />
      <MumbaiPackagesGrid locale={locale} />
      <LandingSections locale={locale} />
    </>
  );
}
