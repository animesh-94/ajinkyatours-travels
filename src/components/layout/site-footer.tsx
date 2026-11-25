"use client";

import { usePathname } from "next/navigation";
import DuneHaulFooter, {
  type DuneHaulColumn,
  type DuneHaulLink,
} from "@/components/ui/dune-haul-footer";
import { SITE_CONFIG } from "@/config/site";
import { useLocale } from "./locale-provider";

export function SiteFooter() {
  const pathname = usePathname();
  const { locale, messages } = useLocale();

  if (
    pathname?.startsWith("/admin") ||
    (pathname?.startsWith("/broker") && pathname !== "/broker/register") ||
    pathname?.startsWith("/dev/admin-preview")
  ) {
    return null;
  }

  const isMr = locale === "mr";
  const brand = isMr ? SITE_CONFIG.brandNameMr : SITE_CONFIG.brandName;
  const description = isMr
    ? "मुंबई येथून अष्टविनायक यात्रा बस व खाजगी कार पॅकेज सेवा. निश्चित वेळापत्रक, ५% थेट सवलत व पारदर्शक दर."
    : "Dedicated Ashtavinayak Yatra luxury coaches and private family car packages departing from Mumbai. Fixed timings, 5% instant discount, and GST-inclusive fares.";

  const columns: DuneHaulColumn[] = [
    {
      title: isMr ? "मुंबई पॅकेजेस" : "Mumbai Packages",
      links: [
        {
          label: isMr ? "अष्टविनायक बस (2N/3D)" : "Ashtavinayak Bus (2N/3D)",
          href: "/packages/ashtavinayak-bus-2n3d",
        },
        {
          label: isMr ? "शास्त्रोक्त बस यात्रा (2N/3D)" : "Shastrokta Bus (2N/3D)",
          href: "/packages/shastrokta-bus-2n3d",
        },
        {
          label: isMr ? "अष्टविनायक बस (1N/2D)" : "Ashtavinayak Bus (1N/2D)",
          href: "/packages/ashtavinayak-bus-1n2d",
        },
        {
          label: isMr ? "खाजगी कार पॅकेज" : "Ashtavinayak By Car",
          href: "/packages/ashtavinayak-car",
        },
        {
          label: isMr ? "सर्व मुंबई पॅकेजेस" : "View all packages",
          href: "/#mumbai-packages",
          arrow: true,
        },
      ],
    },
    {
      title: isMr ? "प्रवासी मदत" : "Support",
      links: [
        {
          label: `${messages.footer.helpline}: ${SITE_CONFIG.supportPhone}`,
          href: `tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`,
        },
        {
          label: `${messages.footer.emergency}: ${SITE_CONFIG.emergencyPhone}`,
          href: `tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`,
        },
        {
          label: isMr ? "आमच्याबद्दल" : "About Us",
          href: "/about",
        },
        {
          label: isMr ? "संपर्क साधा" : "Contact Us",
          href: "/contact",
        },
      ],
    },
    {
      title: isMr ? "कंपनी व भागीदार" : "Company",
      links: [
        { label: messages.nav.brokerPortal, href: "/broker" },
        {
          label: isMr ? "ट्रॅव्हल एजंट नोंदणी" : "Register Agency",
          href: "/broker/register",
        },
        {
          label: isMr ? "पार्टनर साइन इन" : "Partner Sign In",
          href: "/login",
        },
        {
          label: `GSTIN: ${SITE_CONFIG.gstNumber}`,
          href: "/contact",
        },
      ],
    },
  ];

  const bottomLinks: DuneHaulLink[] = [
    { label: isMr ? "पॅकेजेस" : "Packages", href: "/#mumbai-packages" },
    { label: messages.nav.brokerPortal, href: "/broker" },
    { label: isMr ? "संपर्क" : "Contact", href: "/contact" },
  ];

  const year = new Date().getFullYear();

  return (
    <DuneHaulFooter
      name={brand}
      description={description}
      brandHref="/"
      columns={columns}
      bottomLinks={bottomLinks}
      preset="auto"
      honk={isMr ? "शुभ यात्रा!" : "SHUBH YATRA!"}
      copyright={`© ${year} ${SITE_CONFIG.legalEntityName}`}
    />
  );
}
