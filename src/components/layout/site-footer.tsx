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
    ? "मुंबई, पुणे आणि नाशिक येथून अष्टविनायक यात्रा बस व खाजगी कार सेवा. निश्चित वेळापत्रक व पारदर्शक दर."
    : "Ashtavinayak Yatra luxury coaches and private car packages from Mumbai, Pune, and Nashik. Fixed timings, GST-inclusive fares.";

  const columns: DuneHaulColumn[] = [
    {
      title: isMr ? "प्रस्थान" : "Departures",
      links: [
        {
          label: isMr ? "मुंबई प्रस्थान" : "Mumbai Departures",
          href: "/search?city=MUMBAI",
        },
        {
          label: isMr ? "पुणे प्रस्थान" : "Pune Departures",
          href: "/search?city=PUNE",
        },
        {
          label: isMr ? "नाशिक प्रस्थान" : "Nashik Departures",
          href: "/search?city=NASHIK",
        },
        {
          label: isMr ? "लक्झरी बस सेवा" : "Luxury Coaches",
          href: "/search?vehicleType=LUXURY_BUS",
        },
        {
          label: isMr ? "खाजगी कार पॅकेज" : "Private Cars",
          href: "/search?vehicleType=PRIVATE_CAR",
        },
        {
          label: isMr ? "सर्व वेळापत्रक" : "View all",
          href: "/search?city=PUNE",
          arrow: true,
        },
      ],
    },
    {
      title: isMr ? "प्रवासी मदत" : "Support",
      links: [
        { label: messages.nav.trackBooking, href: "/track" },
        {
          label: isMr ? "तिकीट रद्द व परतावा" : "Cancellations & Refunds",
          href: "/track",
        },
        {
          label: `${messages.footer.helpline}: ${SITE_CONFIG.supportPhone}`,
          href: `tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`,
        },
        {
          label: `${messages.footer.emergency}: ${SITE_CONFIG.emergencyPhone}`,
          href: `tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`,
        },
        {
          label: isMr ? "अष्टविनायक यात्रा मार्ग" : "8-Temple Route & Map",
          href: "/routes",
        },
        {
          label: isMr ? "पिकअप व मंदिर थांबे" : "Boarding Points",
          href: "/routes#boarding-points",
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
          label: isMr ? "स्वारगेट कार्यालय, पुणे" : "Swargate Office, Pune",
          href: "/contact",
        },
        {
          label: `GSTIN: ${SITE_CONFIG.gstNumber}`,
          href: "/contact",
        },
      ],
    },
  ];

  const bottomLinks: DuneHaulLink[] = [
    { label: isMr ? "तिकीट तपासा" : "Track PNR", href: "/track" },
    { label: messages.nav.brokerPortal, href: "/broker" },
    { label: `IST (${SITE_CONFIG.timezone})`, href: "/search?city=PUNE" },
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
      copyright={`© ${year} ${SITE_CONFIG.legalEntityName} All rights reserved.`}
    />
  );
}
