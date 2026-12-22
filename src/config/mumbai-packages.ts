import { OFFICIAL_MUMBAI_PICKUP_POINTS } from "./pickup-points";

export type MumbaiRouteCode =
  | "MUM-ASHTA-01"
  | "MUM-SHASTROKTA-01"
  | "MUM-ASHTA-2D";

export interface PackageTierPricing {
  id: string;
  name: string;
  roomTypeLabel: string;
  perAdultPaise: number;
  thirdPersonPaise?: number;
  child3To8Paise?: number;
  childColumnHint?: string;
  staySummary: string;
  previewTripId: string;
  preferredVehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
}

export interface PackageExtraPolicy {
  label: string;
  amountPaise: number;
}

export interface PackageItineraryDay {
  dayLabel: string;
  title: string;
  description: string;
}

export interface MumbaiYatraPackage {
  slug: string;
  routeCode: MumbaiRouteCode;
  routeNumber: 1 | 2 | 3;
  cardTitle: string;
  cardTitleMr: string;
  detailTitle: string;
  detailTitleMr: string;
  shrinesSubtitle: string;
  shrinesSubtitleMr: string;
  scheduleBadge: string;
  scheduleBadgeMr: string;
  durationLabel: string;
  hotelStaySummary: string;
  vehicleLabel: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  pickupCorridorSummary: string;
  imageSrc: string;
  imageAlt: string;
  startingPricePaise: number;
  tiers: PackageTierPricing[];
  extraPolicies: PackageExtraPolicy[];
  accommodationNotes: Array<{
    tier: string;
    detail: string;
    highlight?: string;
  }>;
  itinerary: PackageItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  pickupPoints: Array<{
    stop: string;
    time: string;
    landmark: string;
  }>;
  terms: string[];
  editorialParagraphs: string[];
}

export const MUMBAI_PICKUP_BAYS = OFFICIAL_MUMBAI_PICKUP_POINTS.map((p) => ({
  stop: `${String(p.srNo).padStart(2, "0")}. ${p.stopNameEn}`,
  time: p.timing,
  landmark: `${p.corridor} · ${p.cityName}`,
}));

const COMMON_TERMS = [
  "Reporting time is 15 minutes prior to your selected pickup point timing (Borivali 4:45 AM through Kalamboli 8:00 AM).",
  "Carry a valid government photo ID (Aadhaar / PAN / Voter ID) for hotel check-in.",
  "Flat ₹6,500 per person tariff applies across all routes and seated passenger types. Travel agent / broker coupon codes can be entered at checkout for partner discount.",
  "Bus seating follows Ajinkya Tours' official 49-seat 2x2 push-back AC luxury coach matrix (Seats A–N & 1–35).",
  "Seat numbers selected on the coach map are held exclusively for 7 minutes during checkout.",
  "Cancellations requested at least 24 hours before scheduled departure are eligible for a refund processed via Razorpay within 5–7 business days. Cancellations within 24 hours or no-shows are non-refundable.",
  "For group bookings, cancellations, or assistance, call Ajinkya Tours Dadar office on +91 89767 77755 / +91 99306 68755.",
];

export const MUMBAI_YATRA_PACKAGES: MumbaiYatraPackage[] = [
  {
    slug: "ashtavinayak-jejuri-pratibalaji",
    routeCode: "MUM-ASHTA-01",
    routeNumber: 1,
    cardTitle: "Ashtavinayak – Jejuri – Balaji (3 Days)",
    cardTitleMr: "अष्टविनायक – जेजुरी – बालाजी (३ दिवस)",
    detailTitle: "ASHTAVINAYAK – JEJURI – PRATI BALAJI",
    detailTitleMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी यात्रा (३ दिवस)",
    shrinesSubtitle:
      "Mahad, Pali, Ranjangaon, Theur, Siddhatek, Morgaon, Ozar, Lenyadri, Jejuri and Prati Balaji",
    shrinesSubtitleMr:
      "महड, पाली, रांजणगाव, थेऊर, सिद्धटेक, मोरगाव, ओझर, लेण्याद्री, जेजुरी आणि प्रतिबालाजी",
    scheduleBadge: "Every Friday",
    scheduleBadgeMr: "दर शुक्रवारी प्रस्थान",
    durationLabel: "3 Days · 2 Nights Pune Stay",
    hotelStaySummary: "Pune (2 Nights)",
    vehicleLabel: "2x2 Luxury AC Bus (49 Seats)",
    vehicleType: "LUXURY_BUS",
    pickupCorridorSummary: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    imageSrc: "/images/yatra/slide-2-coach.jpg",
    imageAlt:
      "Ashtavinayak – Jejuri – Prati Balaji 3-Day 2x2 Luxury AC Bus Yatra from Mumbai",
    startingPricePaise: 650000,
    tiers: [
      {
        id: "ac-bus-non-ac-room",
        name: "AC Bus + Non-AC Room",
        roomTypeLabel: "AC Bus · Non-AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "Child between 3 to 8 yrs. (With Bus Seat)",
        staySummary: "2x2 AC Luxury Bus & Non-AC Hotel Room (Pune 2 Nights)",
        previewTripId: "preview-mumbai-ashta-nonac",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "ac-bus-ac-room",
        name: "AC Bus + AC Room",
        roomTypeLabel: "AC Bus · AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "Child between 3 to 8 yrs. (With Bus Seat)",
        staySummary: "2x2 AC Luxury Bus & AC Hotel Room (Pune 2 Nights)",
        previewTripId: "preview-mumbai-ashta-ac",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    extraPolicies: [
      {
        label: "3 to 5 yrs. Child without seat and bed",
        amountPaise: 150000,
      },
      {
        label: "Single Person [Separate Room] (Non-AC Room) Extra",
        amountPaise: 150000,
      },
    ],
    accommodationNotes: [
      {
        tier: "Hotel Stay",
        detail: "Pune (2 Nights) — Verified twin-sharing rooms.",
      },
      {
        tier: "Bus Journey",
        detail:
          "2x2 Luxury AC Push-Back Bus (Official 49-seat layout: A–N & 1–35).",
      },
      {
        tier: "Schedule & Pickups",
        detail: "Departs Every Friday.",
        highlight:
          "24 Pickups: Borivali (4:45 AM) → Dadar (5:45 AM) → Thane (6:45 AM) → Kalamboli (8:00 AM)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai – Mahad – Pali – Ranjangaon – Pune",
        description:
          "Depart early Friday morning from Mumbai across our 24 scheduled pickup points (Borivali National Park 4:45 AM through Dadar, Thane, Navi Mumbai, and Kalamboli McDonald's 8:00 AM) in our 2x2 AC Luxury Bus. Begin the yatra with darshan of Swayambhu Lord Varadavinayak at Mahad, followed by Lord Ballaleshwar at Pali and Shri Mahaganpati at Ranjangaon. Evening arrival and overnight hotel stay in Pune.",
      },
      {
        dayLabel: "Day 02",
        title: "Pune – Theur – Siddhatek – Morgaon – Jejuri – Prati Balaji – Pune",
        description:
          "Start after morning tea and breakfast for darshan of Lord Chintamani at Theur, Shri Siddhivinayak at Siddhatek, and Shri Mayureshwar at Morgaon. Continue onwards for darshan of Lord Khandoba at Jejuri and the majestic Prati Balaji temple at Narayanpur before returning to your Pune hotel for dinner and second night stay.",
      },
      {
        dayLabel: "Day 03",
        title: "Pune – Ozar – Lenyadri – Mumbai",
        description:
          "Check out from Pune after breakfast and proceed to Ozar for darshan of Shri Vighneshwar and Lenyadri for hillside cave darshan of Shri Girijatmaj. Complete all eight Ashtavinayak shrines plus Jejuri & Prati Balaji, then return comfortably to Mumbai drop points.",
      },
    ],
    inclusions: [
      "Transportation in 2x2 Push-Back AC Luxury Bus (Mumbai to Mumbai)",
      "Hotel stay in Pune for 2 Nights (Non-AC or AC Room as selected)",
      "Three-time tea in a day throughout the yatra",
      "Morning breakfast (limited) & wholesome vegetarian food two times a day",
    ],
    exclusions: [
      "Tour cost does not include third day night meal",
      "Personal temple VIP passes, abhishek dakshina, or Lenyadri doli/ropeway charges",
      "Mineral water bottles, laundry, room service, or personal expenses",
    ],
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Join Ajinkya Tours every Friday from Mumbai for the complete 3-Day Ashtavinayak – Jejuri – Prati Balaji pilgrimage covering Mahad, Pali, Ranjangaon, Theur, Siddhatek, Morgaon, Ozar, Lenyadri, Jejuri Khandoba, and Prati Balaji.",
      "Travel comfortably in our official 49-seat 2x2 AC Luxury Bus with verified Pune hotel accommodation for 2 nights, three-time daily tea, morning breakfast, and two wholesome vegetarian meals daily.",
      "Pick your exact seats directly on our official 2x2 coach map (Seats A–N & 1–35) at a flat ₹6,500 per-person rate and pay securely via Razorpay.",
    ],
  },
  {
    slug: "shastrokta-ashtavinayak",
    routeCode: "MUM-SHASTROKTA-01",
    routeNumber: 2,
    cardTitle: "Shastrokta Ashtavinayak (3 Days)",
    cardTitleMr: "शास्त्रोक्त अष्टविनायक (३ दिवस)",
    detailTitle: "SHASTROKTA ASHTAVINAYAK",
    detailTitleMr: "शास्त्रोक्त अष्टविनायक यात्रा (३ दिवस)",
    shrinesSubtitle:
      "Morgaon – Siddhatek – Pali – Mahad – Theur – Lenyadri – Ozar – Ranjangaon – Morgaon",
    shrinesSubtitleMr:
      "मोरगाव – सिद्धटेक – पाली – महड – थेऊर – लेण्याद्री – ओझर – रांजणगाव – मोरगाव",
    scheduleBadge: "Every Friday",
    scheduleBadgeMr: "दर शुक्रवारी प्रस्थान",
    durationLabel: "3 Days · 2 Nights Pune Stay",
    hotelStaySummary: "Pune (2 Nights)",
    vehicleLabel: "2x2 Push-Back AC Luxury Bus (49 Seats)",
    vehicleType: "LUXURY_BUS",
    pickupCorridorSummary: "Borivali to Dadar · Dadar to Thane (24 Pickups)",
    imageSrc: "/images/yatra/slide-1-morgaon.jpg",
    imageAlt:
      "Shastrokta Ashtavinayak 3-Day Traditional Sequence Yatra starting and concluding at Morgaon",
    startingPricePaise: 650000,
    tiers: [
      {
        id: "ac-bus-non-ac-room",
        name: "AC Bus + Non-AC Room",
        roomTypeLabel: "AC Bus · Non-AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "3 to 8 years child without bed",
        staySummary:
          "2x2 Push-Back Seat AC Luxury Bus & Non-AC Room (Pune 2 Nights)",
        previewTripId: "preview-mumbai-shastrokta-nonac",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "ac-bus-ac-room",
        name: "AC Bus + AC Room",
        roomTypeLabel: "AC Bus · AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "3 to 8 years child without bed",
        staySummary:
          "2x2 Push-Back Seat AC Luxury Bus & AC Room (Pune 2 Nights)",
        previewTripId: "preview-mumbai-shastrokta-ac",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    extraPolicies: [
      {
        label: "3 to 5 years child without seat & bed",
        amountPaise: 200000,
      },
      {
        label: "Single person (Non-AC separate room) extra",
        amountPaise: 200000,
      },
    ],
    accommodationNotes: [
      {
        tier: "Hotel Stay",
        detail: "Pune (2 Nights) — Clean twin-sharing hotel rooms.",
      },
      {
        tier: "Bus",
        detail:
          "2x2 Push-back seat AC Luxury Bus (Official 49-seat layout: A–N & 1–35).",
      },
      {
        tier: "Tour Dates & Pickups",
        detail: "Departs Every Friday.",
        highlight: "Pick up: Borivali to Dadar, Dadar to Thane (24 Stops)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai – Morgaon – Siddhatek – Pune",
        description:
          "Depart Friday morning from Mumbai across Borivali to Dadar and Dadar to Thane pickup points in our 2x2 Push-Back AC Luxury Bus. Begin the authentic Shastrokta sequence with first darshan of Shri Mayureshwar at Morgaon, followed by Shri Siddhivinayak at Siddhatek. Evening arrival and overnight hotel stay in Pune.",
      },
      {
        dayLabel: "Day 02",
        title: "Pune – Pali – Mahad – Theur – Pune",
        description:
          "After morning breakfast, proceed for darshan of Shri Ballaleshwar at Pali, Swayambhu Shri Varadavinayak at Mahad, and Shri Chintamani at Theur. Return to your Pune hotel in the evening for dinner and second night stay.",
      },
      {
        dayLabel: "Day 03",
        title: "Pune – Lenyadri – Ozar – Ranjangaon – Morgaon – Mumbai",
        description:
          "Check out from Pune after breakfast for darshan of Shri Girijatmaj at Lenyadri, Shri Vighnahar at Ozar, and Shri Mahaganpati at Ranjangaon, then conclude the Shastrokta pilgrimage back at Shri Mayureshwar, Morgaon before returning to Mumbai drop points.",
      },
    ],
    inclusions: [
      "Transportation in 2x2 Push-Back Seat AC Luxury Bus (Mumbai to Mumbai)",
      "Hotel accommodation in Pune for 2 Nights (Non-AC or AC Room as selected)",
      "Breakfast, lunch & dinner during the yatra",
    ],
    exclusions: [
      "Third day's dinner is not included in the tour cost",
      "Personal temple VIP passes, abhishek dakshina, or Lenyadri doli/ropeway charges",
      "Mineral water bottles, laundry, room service, or personal expenses",
    ],
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Perform the traditional Shastrokta Ashtavinayak Yatra in the sacred scriptural sequence — beginning and concluding at Shri Mayureshwar, Morgaon — departing every Friday from Mumbai with Ajinkya Tours.",
      "Cover Morgaon, Siddhatek, Pali, Mahad, Theur, Lenyadri, Ozar, Ranjangaon, and back to Morgaon over 3 comfortable days with 2 nights hotel stay in Pune, 2x2 Push-Back AC Luxury Bus travel, and daily vegetarian meals.",
      "Flat ₹6,500 per person across AC and Non-AC room options — select your preferred seat numbers on our 49-seat coach map and book securely online.",
    ],
  },
  {
    slug: "ashtavinayak-2-days",
    routeCode: "MUM-ASHTA-2D",
    routeNumber: 3,
    cardTitle: "Ashtavinayak (2 Days)",
    cardTitleMr: "अष्टविनायक (२ दिवस)",
    detailTitle: "ASHTAVINAYAK (2 DAYS)",
    detailTitleMr: "अष्टविनायक यात्रा (२ दिवस)",
    shrinesSubtitle:
      "Mahad, Pali, Lenyadri, Ozar, Ranjangaon, Theur, Siddhatek and Morgaon",
    shrinesSubtitleMr:
      "महड, पाली, लेण्याद्री, ओझर, रांजणगाव, थेऊर, सिध्दटेक, मोरगाव",
    scheduleBadge: "Every Month",
    scheduleBadgeMr: "प्रत्येक महिन्यात",
    durationLabel: "2 Days · 1 Night Ozar / Narayangaon Stay",
    hotelStaySummary: "Ozar / Narayangaon (1 Night)",
    vehicleLabel: "2x2 AC Luxury Bus (49 Seats)",
    vehicleType: "LUXURY_BUS",
    pickupCorridorSummary: "Borivali to Dadar · Dadar to Thane (24 Pickups)",
    imageSrc: "/images/yatra/slide-4-lenyadri.jpg",
    imageAlt:
      "Ashtavinayak 2-Day Express 2x2 AC Luxury Bus Yatra from Mumbai with Ozar/Narayangaon stay",
    startingPricePaise: 650000,
    tiers: [
      {
        id: "ac-bus-non-ac-room",
        name: "AC Bus + Non-AC Room",
        roomTypeLabel: "AC Bus · Non-AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "Child between 3 to 8 yrs. (With Bus Seat)",
        staySummary:
          "2x2 AC Luxury Bus & Non-AC Room (Ozar / Narayangaon 1 Night)",
        previewTripId: "preview-mumbai-ashta2d-nonac",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "ac-bus-ac-room",
        name: "AC Bus + AC Room",
        roomTypeLabel: "AC Bus · AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 650000,
        child3To8Paise: 650000,
        childColumnHint: "Child between 3 to 8 yrs. (With Bus Seat)",
        staySummary: "2x2 AC Luxury Bus & AC Room (Ozar / Narayangaon 1 Night)",
        previewTripId: "preview-mumbai-ashta2d-ac",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    extraPolicies: [],
    accommodationNotes: [
      {
        tier: "Hotel Stay",
        detail: "Ozar / Narayangaon (1 Night) — Clean hotel accommodation.",
      },
      {
        tier: "Bus Journey",
        detail:
          "2x2 AC Luxury Bus (Official 49-seat layout: A–N & 1–35).",
      },
      {
        tier: "Tour Dates & Pickups",
        detail: "Scheduled departures every month.",
        highlight: "Pickups: Borivali to Dadar, Dadar to Thane (24 Stops)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai – Mahad – Pali – Ozar – Lenyadri – Ozar / Narayangaon",
        description:
          "Depart early morning from Mumbai across Borivali to Dadar and Dadar to Thane pickup points in our 2x2 AC Luxury Bus. Complete darshan of Shri Varadavinayak (Mahad), Shri Ballaleshwar (Pali), Shri Vighnahar (Ozar), and Shri Girijatmaj (Lenyadri). Overnight hotel stay and dinner at Ozar / Narayangaon.",
      },
      {
        dayLabel: "Day 02",
        title:
          "Ozar / Narayangaon – Ranjangaon – Theur – Siddhatek – Morgaon – Mumbai",
        description:
          "Check out after morning tea and breakfast for darshan of Shri Mahaganpati (Ranjangaon), Shri Chintamani (Theur), Shri Siddhivinayak (Siddhatek), and Shri Mayureshwar (Morgaon). Complete all eight sacred Ashtavinayak shrines and return comfortably to Mumbai drop points.",
      },
    ],
    inclusions: [
      "Travel in 2x2 AC Luxury Bus (Mumbai to Mumbai)",
      "Hotel stay at Ozar / Narayangaon for 1 Night (Non-AC or AC Room as selected)",
      "Tea three times a day during the yatra",
      "Morning breakfast (limited) & two pure vegetarian meals (lunch & dinner)",
    ],
    exclusions: [
      "Second day's night dinner is not included in the tour cost",
      "Personal temple VIP passes, abhishek dakshina, or Lenyadri doli/ropeway charges",
      "Mineral water bottles, laundry, room service, or personal expenses",
    ],
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Complete all eight sacred Ashtavinayak temples in a compact 2-Day weekend pilgrimage departing every month from Mumbai with Ajinkya Tours.",
      "Visit Mahad, Pali, Ozar, Lenyadri, Ranjangaon, Theur, Siddhatek, and Morgaon in a 2x2 AC Luxury Bus with a comfortable 1-night hotel stay at Ozar/Narayangaon, 3-time daily tea, morning breakfast, and pure vegetarian meals.",
      "Flat ₹6,500 per person across AC and Non-AC room options with exact 49-seat coach map selection and instant digital ticket confirmation.",
    ],
  },
];

const LEGACY_SLUG_MAP: Record<string, string> = {
  "ashtavinayak-bus-2n3d": "ashtavinayak-jejuri-pratibalaji",
  "shastrokta-bus-2n3d": "shastrokta-ashtavinayak",
  "ashtavinayak-bus-1n2d": "ashtavinayak-2-days",
  "ashtavinayak-car": "ashtavinayak-jejuri-pratibalaji",
};

export function getMumbaiPackageBySlug(
  slug: string,
): MumbaiYatraPackage | undefined {
  const canonical = LEGACY_SLUG_MAP[slug] ?? slug;
  return MUMBAI_YATRA_PACKAGES.find((p) => p.slug === canonical);
}
