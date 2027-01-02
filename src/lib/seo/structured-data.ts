import {
  MUMBAI_YATRA_PACKAGES,
  type MumbaiYatraPackage,
} from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";

function paiseToRupeesString(paise: number): string {
  return (paise / 100).toFixed(0);
}

export function buildOrganizationNode() {
  const baseUrl = SITE_CONFIG.siteUrl;
  return {
    "@type": ["TravelAgency", "LocalBusiness", "Organization"],
    "@id": `${baseUrl}/#organization`,
    name: SITE_CONFIG.brandName,
    legalName: SITE_CONFIG.legalEntityName,
    url: baseUrl,
    logo: {
      "@type": "ImageObject",
      url: `${baseUrl}/images/ajinkya-logo.png`,
      width: 936,
      height: 182,
    },
    image: `${baseUrl}/images/yatra/slide-1-morgaon.jpg`,
    description:
      "Scheduled 2-day and 3-day 2x2 Push-Back AC Luxury Bus Ashtavinayak pilgrimage tours from Mumbai, Thane, and Navi Mumbai covering Ashtavinayak–Jejuri–Balaji (3 Days), Shastrokta Ashtavinayak (3 Days), and Ashtavinayak (2 Days).",
    telephone: SITE_CONFIG.supportPhone,
    email: SITE_CONFIG.supportEmail,
    priceRange: "₹4,700 - ₹7,500",
    currenciesAccepted: "INR",
    paymentAccepted: "UPI, Credit Card, Debit Card, Net Banking, Razorpay",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Shop No. 1, Giridhari Sadan, D.L. Vaidya Road, Dadar",
      addressLocality: "Mumbai",
      addressRegion: "Maharashtra",
      postalCode: "400028",
      addressCountry: "IN",
    },
    areaServed: [
      { "@type": "City", name: "Mumbai" },
      { "@type": "City", name: "Thane" },
      { "@type": "City", name: "Navi Mumbai" },
      { "@type": "State", name: "Maharashtra" },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "06:00",
        closes: "22:00",
      },
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: SITE_CONFIG.supportPhone,
        contactType: "reservations",
        email: SITE_CONFIG.supportEmail,
        areaServed: "IN",
        availableLanguage: ["English", "Marathi", "Hindi"],
      },
      {
        "@type": "ContactPoint",
        telephone: SITE_CONFIG.emergencyPhone,
        contactType: "emergency",
        areaServed: "IN",
        availableLanguage: ["English", "Marathi", "Hindi"],
      },
    ],
    sameAs: [...SITE_CONFIG.sameAs],
  };
}

export function buildTouristTripNode(pkg: MumbaiYatraPackage) {
  const baseUrl = SITE_CONFIG.siteUrl;
  const pageUrl = `${baseUrl}/packages/${pkg.slug}`;
  return {
    "@type": "TouristTrip",
    "@id": `${pageUrl}#trip`,
    name: pkg.cardTitle,
    description: `${pkg.cardTitle} departing from Mumbai (${pkg.scheduleBadge}). ${pkg.shrinesSubtitle}. ${pkg.durationLabel} in ${pkg.vehicleLabel}.`,
    url: pageUrl,
    image: `${baseUrl}${pkg.imageSrc}`,
    touristType: ["Pilgrimage Travelers", "Families", "Senior Citizens"],
    provider: {
      "@id": `${baseUrl}/#organization`,
    },
    itinerary: {
      "@type": "ItemList",
      numberOfItems: pkg.itinerary.length,
      itemListElement: pkg.itinerary.map((day, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: `${day.dayLabel}: ${day.title}`,
        description: day.description,
      })),
    },
    offers: pkg.tiers.map((tier) => ({
      "@type": "Offer",
      name: `${pkg.cardTitle} — ${tier.name}`,
      description: tier.staySummary,
      price: paiseToRupeesString(tier.perAdultPaise),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: pageUrl,
      seller: {
        "@id": `${baseUrl}/#organization`,
      },
    })),
  };
}

export function buildHomepageJsonLd() {
  const baseUrl = SITE_CONFIG.siteUrl;
  const tripNodes = MUMBAI_YATRA_PACKAGES.map((pkg) =>
    buildTouristTripNode(pkg),
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: SITE_CONFIG.brandName,
        description: SITE_CONFIG.taglineEn,
        inLanguage: ["en-IN", "mr-IN"],
        publisher: {
          "@id": `${baseUrl}/#organization`,
        },
      },
      {
        "@type": "WebPage",
        "@id": `${baseUrl}/#webpage`,
        url: baseUrl,
        name: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.taglineEn}`,
        description:
          "Book 2x2 AC Luxury Bus Ashtavinayak–Jejuri–Balaji (3 Days), Shastrokta Ashtavinayak (3 Days), and Ashtavinayak (2 Days) Yatra packages from Mumbai with exact seat selection.",
        isPartOf: {
          "@id": `${baseUrl}/#website`,
        },
        about: {
          "@id": `${baseUrl}/#organization`,
        },
        inLanguage: "en-IN",
      },
      {
        "@type": "ItemList",
        "@id": `${baseUrl}/#packages`,
        name: "Mumbai Yatra Packages by Ajinkya Tours",
        numberOfItems: tripNodes.length,
        itemListElement: tripNodes.map((trip, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: trip,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${baseUrl}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: "When does the Ashtavinayak – Jejuri – Prati Balaji bus depart from Mumbai?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Our 3-Day Ashtavinayak – Jejuri – Prati Balaji 2x2 AC Luxury Bus departs every Friday morning across scheduled Mumbai, Thane, and Navi Mumbai pickup points starting at 4:45 AM from Borivali – Gokul Hotel, Chamunda Circle through 8:00 AM at Kalamboli McDonald's.",
            },
          },
          {
            "@type": "Question",
            name: "What are the pickup and drop points in Mumbai, Thane, and Navi Mumbai?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Ajinkya Tours operates timed boarding points from Borivali – Gokul Hotel, Chamunda Circle & National Park (4:45 AM), Kandivali, Malad, Goregaon, Andheri, Bandra, Dadar Veer Kotwal Udyan (5:45 AM), Sion, Kurla, Chembur, Ghatkopar, Mulund, Thane Teen Haath Naka (6:45 AM), Airoli, Nerul, CBD Belapur, to Kalamboli McDonald's (8:00 AM). Return drops are available at Sion, Bandra, Borivali / Anywhere along Western Expressway (till Borivali), and Anywhere along Eastern Expressway.",
            },
          },
          {
            "@type": "Question",
            name: "What are the tour fares and instant online discount?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Ashtavinayak–Jejuri–Prati Balaji (3 Days) is ₹6,000 (Non-AC Room) / ₹6,500 (AC Room), Shastrokta Ashtavinayak (3 Days) is ₹7,000 (Non-AC Room) / ₹7,500 (AC Room), and Ashtavinayak (2 Days) is ₹4,700 / ₹4,900, with exact seat selection on our 2x2 coach layout. Every seat booked online or via broker automatically gets a ₹500 per-seat instant discount at checkout.",
            },
          },
          {
            "@type": "Question",
            name: "What is the cancellation and refund policy?",
            acceptedAnswer: {
              "@type": "Answer",
              text: `Cancellations requested more than 72 hours before departure incur a 20% cancellation charge (80% refunded within 5–7 business days). Cancellations within 72 hours of departure or no-shows are non-refundable (no refund). Contact our Dadar booking desk on ${SITE_CONFIG.supportPhone} or ${SITE_CONFIG.supportEmail} for assistance.`,
            },
          },
        ],
      },
    ],
  };
}

export function buildPackagePageJsonLd(pkg: MumbaiYatraPackage) {
  const baseUrl = SITE_CONFIG.siteUrl;
  const pageUrl = `${baseUrl}/packages/${pkg.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildOrganizationNode(),
      buildTouristTripNode(pkg),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: baseUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: pkg.cardTitle,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}
