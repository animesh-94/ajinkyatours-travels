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
      title: isMr ? "मुंबई यात्रा मार्ग" : "Mumbai Yatra Routes",
      links: [
        {
          label: isMr
            ? "अष्टविनायक – जेजुरी – प्रतिबालाजी (३ दिवस)"
            : "Ashtavinayak – Jejuri – Prati Balaji (3 Days)",
          href: "/packages/ashtavinayak-jejuri-pratibalaji",
        },
        {
          label: isMr
            ? "पंढरपूर – गाणगापूर – तुळजापूर – अक्कलकोट (३ दिवस)"
            : "Pandharpur – Gangapur – Tuljapur – Akkalkot (3 Days)",
          href: "/packages/pandharpur-gangapur-tuljapur-akkalkot",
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
