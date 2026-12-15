import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { Providers } from "@/components/layout/providers";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";
import "./globals.css";

const jakartaSans = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

const notoDevanagari = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-devanagari",
  display: "swap",
});

const fraunces = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description:
    "Book scheduled 2x2 AC Luxury Bus Ashtavinayak–Jejuri–Balaji (3 Days), Shastrokta Ashtavinayak (3 Days), and Ashtavinayak (2 Days) tours from Mumbai across 24 pickup points with 5% instant online discount.",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "256x256" },
      { url: "/images/ajinkya-icon.png", type: "image/png", sizes: "256x256" },
    ],
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    url: SITE_CONFIG.siteUrl,
    siteName: SITE_CONFIG.brandName,
    title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}`,
    description:
      "Official 2x2 Push-Back AC Luxury Bus yatra packages from Mumbai, Thane & Navi Mumbai with exact seat selection, hotel stay, vegetarian meals, and 5% instant online discount.",
    locale: "en_IN",
    images: [
      {
        url: "/images/yatra/slide-1-morgaon.jpg",
        alt: "Ajinkya Tours Ashtavinayak Yatra from Mumbai",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}`,
    description:
      "2-day and 3-day 2x2 AC Luxury Bus Ashtavinayak pilgrimage tours from Mumbai across 24 scheduled pickup points with 5% instant online discount.",
    images: ["/images/yatra/slide-1-morgaon.jpg"],
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get("ajinkya_locale")?.value;
  const initialLocale: Locale = rawLocale === "mr" ? "mr" : "en";

  return (
    <html
      lang={initialLocale}
      className={`${jakartaSans.variable} ${notoDevanagari.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:border focus:border-ring focus:bg-primary focus:px-4 focus:py-2 focus:font-semibold focus:text-primary-foreground"
        >
          {initialLocale === "mr"
            ? "मुख्य मजकुरावर जा"
            : "Skip to main content"}
        </a>
        <Providers initialLocale={initialLocale}>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
