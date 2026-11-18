import { cookies } from "next/headers";
import { RoutesShowcase } from "@/components/routes/routes-showcase";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Ashtavinayak Route Map & 8-Temple Timeline — ${SITE_CONFIG.brandName}`,
  description:
    "Interactive map and Darshan sequence across all 8 Ashtavinayak Ganpati shrines in Pune, Ahilyanagar, and Raigad districts.",
};

export default async function RoutesPage() {
  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get("ajinkya_locale")?.value === "mr" ? "mr" : "en";

  return <RoutesShowcase locale={locale} />;
}

