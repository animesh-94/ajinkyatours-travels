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
    pathname?.startsWith("/dev/admin-preview") ||
    pathname?.startsWith("/dev/broker-preview")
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
      title: isMr ? "मुंबई यात्रा मार्ग" : "Mumbai Yatra Routes",
      links: [
        {
          label: isMr
            ? "अष्टविनायक – जेजुरी – बालाजी (३ दिवस)"
            : "Ashtavinayak – Jejuri – Balaji (3 Days)",
          href: "/packages/ashtavinayak-jejuri-pratibalaji",
        },
        {
          label: isMr
            ? "शास्त्रोक्त अष्टविनायक (३ दिवस)"
            : "Shastrokta Ashtavinayak (3 Days)",
          href: "/packages/shastrokta-ashtavinayak",
        },
        {
          label: isMr ? "अष्टविनायक (२ दिवस)" : "Ashtavinayak (2 Days)",
          href: "/packages/ashtavinayak-2-days",
        },
        {
          label: isMr ? "सर्व मुंबई पॅकेजेस" : "View all routes",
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
      title: isMr ? "कंपनी व नियम" : "Company & Legal",
      links: [
        { label: messages.nav.brokerPortal, href: "/broker" },
        {
          label: isMr ? "ट्रॅव्हल एजंट नोंदणी" : "Register Agency",
          href: "/broker/register",
        },
        {
          label: isMr ? "रद्द व परतावा धोरण" : "Cancellation Policy",
          href: "/cancellation-policy",
        },
        {
          label: isMr ? "अटी व शर्ती" : "Terms & Conditions",
          href: "/terms",
        },
        {
          label: isMr ? "गोपनीयता धोरण" : "Privacy Policy",
          href: "/privacy",
        },
        {
          label: `GSTIN: ${SITE_CONFIG.gstNumber}`,
          href: "/contact",
        },
      ],
    },
  ];

  const bottomLinks: DuneHaulLink[] = [
    { label: isMr ? "आमच्याबद्दल" : "About", href: "/about" },
    { label: isMr ? "संपर्क" : "Contact", href: "/contact" },
    {
      label: isMr ? "रद्द धोरण" : "Cancellation Policy",
      href: "/cancellation-policy",
    },
    { label: isMr ? "अटी व शर्ती" : "Terms", href: "/terms" },
    { label: isMr ? "गोपनीयता" : "Privacy", href: "/privacy" },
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
