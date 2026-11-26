export interface PackageTierPricing {
  id: string;
  name: string;
  roomTypeLabel: string;
  perAdultPaise: number;
  thirdPersonPaise: number;
  child3To8Paise: number;
  childColumnHint: string;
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
  routeCode: "MUM-ASHTA-01" | "MUM-PANDH-01";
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

export const MUMBAI_PICKUP_BAYS = [
  {
    stop: "Borivali East — National Park Gate",
    time: "04:30 AM",
    landmark: "Western Express Highway — Borivali to Dadar corridor",
  },
  {
    stop: "Andheri East — Gundavali / WEH",
    time: "04:50 AM",
    landmark: "Western Express Highway Southbound Bus Bay",
  },
  {
    stop: "Dadar — Giridhari Sadan / Dadar TT",
    time: "05:15 AM",
    landmark: "Near Ajinkya Tours Office, D.L. Vaidya Road / Dadar TT Circle",
  },
  {
    stop: "Sion Circle — Sion Hospital Gate",
    time: "05:30 AM",
    landmark: "Dadar to Thane Express Corridor",
  },
  {
    stop: "Thane — Teen Hath Naka",
    time: "05:55 AM",
    landmark: "Eastern Express Highway — Thane Boarding Bay",
  },
] as const;

const COMMON_TERMS = [
  "Reporting time is 15 minutes prior to your selected Borivali–Dadar or Dadar–Thane pickup bay timing.",
  "Carry a valid government photo ID (Aadhaar / PAN / Voter ID) for hotel check-in.",
  "Every booking automatically receives a 5% instant online discount before 5% GST at checkout.",
  "Bus seating follows Ajinkya Tours' official 49-seat 2x2 push-back AC luxury coach matrix (Seats A–N & 1–35).",
  "Seat numbers selected on the coach map are held exclusively for 7 minutes during checkout.",
  "For group bookings or assistance, call Ajinkya Tours Dadar office on +91 89767 77755 / +91 99306 68755.",
];

export const MUMBAI_YATRA_PACKAGES: MumbaiYatraPackage[] = [
  {
    slug: "ashtavinayak-jejuri-pratibalaji",
    routeCode: "MUM-ASHTA-01",
    cardTitle: "Ashtavinayak – Jejuri – Prati Balaji (3 Days)",
    cardTitleMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी (३ दिवस)",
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
    pickupCorridorSummary: "Borivali – Dadar · Dadar – Thane",
    imageSrc: "/images/yatra/slide-1-morgaon.jpg",
    imageAlt:
      "Ashtavinayak – Jejuri – Prati Balaji 3-Day 2x2 Luxury AC Bus Yatra from Mumbai",
    startingPricePaise: 600000,
    tiers: [
      {
        id: "ac-bus-non-ac-room",
        name: "AC Bus + Non-AC Room",
        roomTypeLabel: "AC Bus · Non-AC Room",
        perAdultPaise: 600000,
        thirdPersonPaise: 580000,
        child3To8Paise: 570000,
        childColumnHint: "Child between 3 to 8 yrs.",
        staySummary: "2x2 AC Luxury Bus & Non-AC Hotel Room (Pune 2 Nights)",
        previewTripId: "preview-mumbai-ashta-nonac",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "ac-bus-ac-room",
        name: "AC Bus + AC Room",
        roomTypeLabel: "AC Bus · AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 630000,
        child3To8Paise: 620000,
        childColumnHint: "Child between 3 to 8 yrs.",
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
        highlight: "Pickups: Borivali – Dadar & Dadar – Thane",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai – Mahad – Pali – Ranjangaon – Pune",
        description:
          "Depart early Friday morning from Mumbai across Borivali–Dadar and Dadar–Thane pickup points in our 2x2 AC Luxury Bus. Begin the yatra with darshan of Swayambhu Lord Varadavinayak at Mahad, followed by Lord Ballaleshwar at Pali and Shri Mahaganpati at Ranjangaon. Evening arrival and overnight hotel stay in Pune.",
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
      "5% instant online discount automatically applied at checkout",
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
      "Pick your exact seats directly on our official 2x2 coach map (Seats A–N & 1–35), enjoy an automatic 5% discount on every online transaction, and pay securely via Razorpay.",
    ],
  },
  {
    slug: "pandharpur-gangapur-tuljapur-akkalkot",
    routeCode: "MUM-PANDH-01",
    cardTitle: "Pandharpur – Gangapur – Tuljapur – Akkalkot (3 Days)",
    cardTitleMr: "पंढरपूर – गाणगापूर – तुळजापूर – अक्कलकोट (३ दिवस)",
    detailTitle: "PANDHARPUR – GANGAPUR – TULJAPUR – AKKALKOT",
    detailTitleMr: "पंढरपूर – गाणगापूर – तुळजापूर – अक्कलकोट यात्रा (३ दिवस)",
    shrinesSubtitle:
      "Solapur, Akkalkot (Shri Swami Samarth), Gangapur (Shri Dattatreya), Tuljapur (Tulja Bhavani) and Pandharpur (Shri Vitthal–Rukmini)",
    shrinesSubtitleMr:
      "सोलापूर, अक्कलकोट (श्री स्वामी समर्थ), गाणगापूर (श्री दत्तात्रेय), तुळजापूर (तुळजाभवानी) आणि पंढरपूर (श्री विठ्ठल-रुक्मिणी)",
    scheduleBadge: "Monthly Scheduled Departures",
    scheduleBadgeMr: "दरमहा नियोजित प्रस्थान तारखा",
    durationLabel: "3 Days · 1 Night Solapur Stay",
    hotelStaySummary: "Solapur (1 Night)",
    vehicleLabel: "2x2 Push-Back AC Luxury Bus (49 Seats)",
    vehicleType: "LUXURY_BUS",
    pickupCorridorSummary: "Borivali to Dadar · Dadar to Thane",
    imageSrc: "/images/yatra/slide-2-coach.jpg",
    imageAlt:
      "Pandharpur – Gangapur – Tuljapur – Akkalkot 3-Day 2x2 Push-Back AC Luxury Bus Yatra from Mumbai",
    startingPricePaise: 650000,
    tiers: [
      {
        id: "ac-bus-non-ac-room",
        name: "AC Bus + Non-AC Room",
        roomTypeLabel: "AC Bus · Non-AC Room",
        perAdultPaise: 650000,
        thirdPersonPaise: 630000,
        child3To8Paise: 600000,
        childColumnHint: "3 to 8 years child without bed",
        staySummary:
          "2x2 Push-Back AC Luxury Bus & Non-AC Hotel Room (Solapur 1 Night)",
        previewTripId: "preview-mumbai-pandharpur-nonac",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "ac-bus-ac-room",
        name: "AC Bus + AC Room",
        roomTypeLabel: "AC Bus · AC Room",
        perAdultPaise: 680000,
        thirdPersonPaise: 660000,
        child3To8Paise: 630000,
        childColumnHint: "3 to 8 years child without bed",
        staySummary:
          "2x2 Push-Back AC Luxury Bus & AC Hotel Room (Solapur 1 Night)",
        previewTripId: "preview-mumbai-pandharpur-ac",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    extraPolicies: [
      {
        label: "3 to 5 years child without seat & bed",
        amountPaise: 100000,
      },
      {
        label: "Single person (Non-AC separate room) extra",
        amountPaise: 80000,
      },
    ],
    accommodationNotes: [
      {
        tier: "Hotel Stay",
        detail: "Solapur (1 Night) — Clean family hotel accommodation.",
      },
      {
        tier: "Bus",
        detail:
          "2x2 Push-back seat AC Luxury Bus (Official 49-seat layout: A–N & 1–35).",
      },
      {
        tier: "Tour Dates & Pickups",
        detail: "Monthly scheduled departures from Mumbai.",
        highlight: "Pickup: Borivali to Dadar & Dadar to Thane",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai – Departure for Solapur",
        description:
          "Board our 2x2 Push-Back Seat AC Luxury Bus from your selected Mumbai pickup bay across Borivali to Dadar and Dadar to Thane. Overnight comfortable highway journey towards Solapur.",
      },
      {
        dayLabel: "Day 02",
        title: "Solapur – Akkalkot – Gangapur and Solapur Stay",
        description:
          "Arrive in Solapur, freshen up and enjoy breakfast before proceeding to Akkalkot for sacred darshan of Shri Swami Samarth Maharaj. Continue onwards to Gangapur (Ganagapur) for Shri Narasimha Saraswati / Dattatreya darshan. Return to Solapur for dinner and overnight hotel stay.",
      },
      {
        dayLabel: "Day 03",
        title: "Solapur – Tuljapur – Pandharpur – Departure for Mumbai",
        description:
          "After early morning breakfast, visit Tuljapur for Shri Tulja Bhavani Mata darshan, followed by Pandharpur for auspicious darshan of Shri Vitthal–Rukmini on the banks of the Chandrabhaga river. Begin return journey to Mumbai; arrival at Mumbai concludes the yatra with blessings.",
      },
    ],
    inclusions: [
      "Transportation in 2x2 Push-Back Seat AC Luxury Bus (Mumbai to Mumbai)",
      "Accommodation in Solapur (1 Night — Non-AC or AC Room as selected)",
      "Breakfast, lunch & dinner during the yatra",
      "5% instant online discount automatically applied at checkout",
    ],
    exclusions: [
      "First day's and last day's dinner is not included in the tour cost",
      "Personal VIP darshan passes, temple pooja samagri, or dakshina",
      "Mineral water, laundry, room service, or personal expenses",
    ],
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Experience Maharashtra and Karnataka's most revered spiritual circuit with Ajinkya Tours' 3-Day Pandharpur – Gangapur – Tuljapur – Akkalkot Yatra departing from Mumbai on monthly scheduled tour dates.",
      "Journey in our 2x2 push-back AC luxury coach from Borivali–Dadar and Dadar–Thane to seek blessings at Akkalkot Shri Swami Samarth, Gangapur Dattatreya Peeth, Tuljapur Shri Tulja Bhavani, and Pandharpur Shri Vitthal–Rukmini with a restful 1-night stay in Solapur.",
      "Choose between AC Bus + Non-AC Room (₹6,500) or AC Bus + AC Room (₹6,800), select your exact seats on our official 49-seat matrix, and receive an instant 5% discount on every online booking.",
    ],
  },
];

const LEGACY_SLUG_MAP: Record<string, string> = {
  "ashtavinayak-bus-2n3d": "ashtavinayak-jejuri-pratibalaji",
  "shastrokta-bus-2n3d": "ashtavinayak-jejuri-pratibalaji",
  "ashtavinayak-bus-1n2d": "ashtavinayak-jejuri-pratibalaji",
  "ashtavinayak-car": "ashtavinayak-jejuri-pratibalaji",
};

export function getMumbaiPackageBySlug(
  slug: string,
): MumbaiYatraPackage | undefined {
  const canonical = LEGACY_SLUG_MAP[slug] ?? slug;
  return MUMBAI_YATRA_PACKAGES.find((p) => p.slug === canonical);
}
