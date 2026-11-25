export interface PackageTierPricing {
  id: string;
  name: string;
  mrpPaise: number;
  discountedPaise: number;
  childPaise: number;
  staySummary: string;
  hotelBrands?: string;
  previewTripId: string;
  preferredVehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
}

export interface PackageItineraryDay {
  dayLabel: string;
  title: string;
  description: string;
}

export interface MumbaiYatraPackage {
  slug: string;
  cardTitle: string;
  cardTitleMr: string;
  detailTitle: string;
  detailTitleMr: string;
  scheduleBadge: string;
  scheduleBadgeMr: string;
  durationLabel: string;
  vehicleLabel: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  imageSrc: string;
  imageAlt: string;
  startingPricePaise: number;
  tiers: PackageTierPricing[];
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
    landmark: "Opposite Sanjay Gandhi National Park Main Gate, WEH",
  },
  {
    stop: "Goregaon East — Oberoi Mall Flyover",
    time: "04:45 AM",
    landmark: "Western Express Highway Southbound Bus Bay",
  },
  {
    stop: "Andheri East — Gundavali Metro / WEH",
    time: "05:00 AM",
    landmark: "Below Gundavali Metro Footover Bridge",
  },
  {
    stop: "Sion Circle — Sion Hospital Gate",
    time: "05:25 AM",
    landmark: "Near Sion Circle Signal, Eastern Express Connector",
  },
  {
    stop: "Chembur — Amar Mahal / Yogi Hotel",
    time: "05:40 AM",
    landmark: "Opposite Diamond Garden, Sion-Trombay Road",
  },
  {
    stop: "Vashi Plaza — Highway Bus Stop",
    time: "06:00 AM",
    landmark: "Sion-Panvel Highway, Below Vashi Plaza Bridge",
  },
  {
    stop: "Panvel — McDonald's / Kalamboli Circle",
    time: "06:30 AM",
    landmark: "Mumbai–Pune Expressway Entry Point",
  },
] as const;

const COMMON_BUS_INCLUSIONS = [
  "Mumbai to Mumbai travel in GPS-tracked 2x2 AC Pushback / Sleeper Coach",
  "Hotel accommodation as per selected package tier (twin sharing)",
  "Daily vegetarian breakfast, wholesome lunch, evening tea/snacks & dinner",
  "Dedicated experienced Marathi/Hindi/English tour escort across all 8 shrines",
  "All highway tolls, driver allowance, state taxes & temple parking charges",
  "Instant 5% online booking discount applied automatically on every booking",
];

const COMMON_EXCLUSIONS = [
  "VIP / Mukh Darshan temple entry passes or personal abhishek dakshina",
  "Rope-way / doli charges at Lenyadri mountain caves (optional)",
  "Mineral water bottles, laundry, room service, or personal shopping",
  "Any unforeseen expenses caused by highway closures, weather, or strikes",
];

const COMMON_TERMS = [
  "Reporting time is 15 minutes prior to scheduled Mumbai pickup bay timing.",
  "Carry a valid government photo ID (Aadhaar / PAN / Voter ID) for hotel check-in.",
  "5% GST is itemized transparently at checkout; 5% instant discount applies to every transaction.",
  "Child policy (3–8 yrs without extra mattress) applies when sharing room with two adults.",
  "Seat numbers selected on the coach map are locked for 7 minutes during checkout.",
  "For rescheduling or cancellations, call our Mumbai helpline before 24 hours of departure.",
];

export const MUMBAI_YATRA_PACKAGES: MumbaiYatraPackage[] = [
  {
    slug: "ashtavinayak-bus-2n3d",
    cardTitle: "Ashtavinayak Yatra By Bus (2N/3D)",
    cardTitleMr: "अष्टविनायक यात्रा बसने (२ रात्री / ३ दिवस)",
    detailTitle: "Ashtavinayak Darshan (2N/3D) by Bus",
    detailTitleMr: "अष्टविनायक दर्शन (२ रात्री / ३ दिवस) बस यात्रा",
    scheduleBadge: "Every Friday",
    scheduleBadgeMr: "दर शुक्रवारी प्रस्थान",
    durationLabel: "2 Nights / 3 Days",
    vehicleLabel: "AC Luxury Coach",
    vehicleType: "LUXURY_BUS",
    imageSrc: "/images/yatra/slide-2-coach.jpg",
    imageAlt: "Luxury AC Ashtavinayak Yatra Coach departing from Mumbai",
    startingPricePaise: 522500,
    tiers: [
      {
        id: "deluxe-ac",
        name: "Deluxe A/C",
        mrpPaise: 600000,
        discountedPaise: 550000,
        childPaise: 500000,
        staySummary: "AC Bus & Non-AC Room (Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "super-deluxe-ac",
        name: "Super Deluxe A/C",
        mrpPaise: 650000,
        discountedPaise: 600000,
        childPaise: 600000,
        staySummary: "AC Bus & AC Room (Super Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "luxury-ac",
        name: "Luxury A/C",
        mrpPaise: 700000,
        discountedPaise: 665000,
        childPaise: 650000,
        staySummary: "AC Bus & AC Room",
        hotelBrands: "Hotel Holiday Inn, Spree Hotel, Hotel Inventree",
        previewTripId: "preview-mumbai-sleeper",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    accommodationNotes: [
      {
        tier: "Deluxe AC",
        detail: "AC Bus & N-AC Room. (Deluxe Hotels)",
      },
      {
        tier: "Super Deluxe AC",
        detail: "AC Bus & AC Room. (Super Deluxe Hotels)",
      },
      {
        tier: "Luxury AC",
        detail: "AC Bus & AC Room.",
        highlight: "(Hotel Holiday Inn, Spree Hotel, Hotel Inventree)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai → Mahad → Pali → Prati Shirdi",
        description:
          "Board our AC coach from Mumbai (pickup starts from Borivali at 04:30 AM via WEH, Sion, Chembur, Vashi & Panvel). Witness the first darshan of Swayambhu Lord Varadavinayak at Mahad. Post darshan enjoy a fresh hot breakfast and proceed to the second temple at Pali for Lord Ballaleshwar darshan. After lunch and brief rest, enjoy evening darshan of Prati Shirdi Sai Baba Mandir. Unwind with evening tea/coffee and snacks before checking into your hotel for dinner and overnight rest.",
      },
      {
        dayLabel: "Day 02",
        title: "Theur → Siddhatek → Morgaon → Jejuri → Narayanpur",
        description:
          "Wake up early morning and proceed to Prati Vaishno Devi at Pimpri, followed by darshan of Lord Chintamani at Theur. After breakfast, move onwards to Siddhatek for Lord Siddhivinayak darshan beside the Bhima river, then proceed to Lord Mayureshwar at Morgaon. Relax over a wholesome lunch before visiting Lord Khandoba at Jejuri and experiencing South Indian temple architecture at Prati Tirupati Balaji Temple (Narayanpur). Return to hotel after evening tea & snacks for dinner and night halt.",
      },
      {
        dayLabel: "Day 03",
        title: "Ranjangaon → Ozar → Lenyadri → Return to Mumbai",
        description:
          "Begin early morning with auspicious darshan of Ranjangaon Mahaganpati. Halt en route for breakfast and proceed to Ozar to seek blessings at Shri Vighneshwar Temple, followed by Lenyadri — the scenic hillside cave temple of Shri Girijatmaj. After completing all eight Ashtavinayak shrines, enjoy a hearty lunch and begin our comfortable journey back to Mumbai, arriving home with cherished blessings and memories.",
      },
    ],
    inclusions: COMMON_BUS_INCLUSIONS,
    exclusions: COMMON_EXCLUSIONS,
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Are you planning an Ashtavinayak pilgrimage with your friends and family and looking for a comfortable, affordable Ashtavinayak Darshan package tour from Mumbai? You have arrived at the right place. Considered the remover of obstacles, Lord Ganesha is worshipped first before every auspicious beginning — and in Marathi, Ashtavinayak literally means 'Eight Ganeshas'.",
      "The sacred Ashtavinayak Yatra covers eight distinct Swayambhu temples of Lord Ganesha across Pune, Ahilyanagar, and Raigad districts, each carrying its own Puranic legend and unique natural form. Choose between Deluxe AC, Super Deluxe AC, and Luxury AC packages tailored to your family's comfort and budget.",
      "Every coach in our Mumbai fleet is regularly inspected and equipped with comfortable pushback seating, clean interiors, and live GPS tracking for our 2N/3D departures every Friday.",
      "Throughout the yatra we serve fresh, hygienic vegetarian meals and maintain transparent pricing with a 5% instant discount on every online transaction. Reserve your seats online today or reach our helpline for group guidance.",
    ],
  },
  {
    slug: "shastrokta-bus-2n3d",
    cardTitle: "Shastrokta Ashtavinayak Yatra By Bus (2N/3D)",
    cardTitleMr: "शास्त्रोक्त अष्टविनायक यात्रा बसने (२ रात्री / ३ दिवस)",
    detailTitle: "Shastrokta Ashtavinayak Darshan (2N/3D) by Bus",
    detailTitleMr: "शास्त्रोक्त अष्टविनायक दर्शन (२ रात्री / ३ दिवस) बस यात्रा",
    scheduleBadge: "Every Friday · Shastra Order",
    scheduleBadgeMr: "दर शुक्रवारी · शास्त्रोक्त क्रम",
    durationLabel: "2 Nights / 3 Days",
    vehicleLabel: "AC Luxury Coach",
    vehicleType: "LUXURY_BUS",
    imageSrc: "/images/yatra/slide-1-morgaon.jpg",
    imageAlt: "Morgaon Mayureshwar Temple Shastrokta Ashtavinayak Yatra",
    startingPricePaise: 551000,
    tiers: [
      {
        id: "deluxe-ac",
        name: "Deluxe A/C",
        mrpPaise: 620000,
        discountedPaise: 580000,
        childPaise: 520000,
        staySummary: "AC Bus & Non-AC Room (Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "super-deluxe-ac",
        name: "Super Deluxe A/C",
        mrpPaise: 670000,
        discountedPaise: 630000,
        childPaise: 590000,
        staySummary: "AC Bus & AC Room (Super Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "luxury-ac",
        name: "Luxury A/C",
        mrpPaise: 720000,
        discountedPaise: 684000,
        childPaise: 650000,
        staySummary: "AC Bus & AC Room",
        hotelBrands: "Hotel Holiday Inn, Spree Hotel, Hotel Inventree",
        previewTripId: "preview-mumbai-sleeper",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    accommodationNotes: [
      {
        tier: "Deluxe AC",
        detail: "AC Bus & N-AC Room. (Deluxe Hotels)",
      },
      {
        tier: "Super Deluxe AC",
        detail: "AC Bus & AC Room. (Super Deluxe Hotels)",
      },
      {
        tier: "Luxury AC",
        detail: "AC Bus & AC Room.",
        highlight: "(Hotel Holiday Inn, Spree Hotel, Hotel Inventree)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai → Morgaon → Siddhatek → Theur",
        description:
          "Depart early morning from Borivali (04:30 AM) across Mumbai pickup points. Begin your yatra strictly in Shastra sequence with first darshan of Lord Mayureshwar at Morgaon, followed by breakfast and right-trunk Lord Siddhivinayak at Siddhatek. After lunch proceed to Lord Chintamani at Theur before evening tea, dinner, and hotel check-in.",
      },
      {
        dayLabel: "Day 02",
        title: "Ranjangaon → Ozar → Lenyadri",
        description:
          "After morning breakfast, visit Ranjangaon Mahaganpati along the Pune–Nagar corridor. Continue to the golden-spired Vighnahar shrine on the banks of the Kukadi river at Ozar, followed by lunch and darshan at the rock-cut cave shrine of Girijatmaj at Lenyadri. Evening tea, dinner, and restful night halt.",
      },
      {
        dayLabel: "Day 03",
        title: "Mahad → Pali → Return to Morgaon Sankalp & Mumbai",
        description:
          "Descend into Raigad valley for direct sanctum darshan of Lord Varadavinayak at Mahad and concluding darshan of Lord Ballaleshwar at Pali. Complete traditional Shastrokta sankalp with lunch en route and return comfortably to Mumbai drop points by late evening.",
      },
    ],
    inclusions: COMMON_BUS_INCLUSIONS,
    exclusions: COMMON_EXCLUSIONS,
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Designed for devotees who wish to complete the Ashtavinayak Yatra in strict Shastrokta sequence — starting with Morgaon Mayureshwar and proceeding through Siddhatek, Theur, Ranjangaon, Ozar, Lenyadri, Mahad, and Pali.",
      "Our Friday departures from Mumbai coordinate highway timing carefully around temple aarti hours so senior citizens and families enjoy unhurried darshan without rushing.",
      "Every package tier includes fresh vegetarian meals, verified hotels, dedicated tour accompaniment, and an automatic 5% instant online discount.",
    ],
  },
  {
    slug: "ashtavinayak-bus-1n2d",
    cardTitle: "Ashtavinayak Yatra By Bus (1N/2D)",
    cardTitleMr: "अष्टविनायक यात्रा बसने (१ रात्र / २ दिवस)",
    detailTitle: "Ashtavinayak Weekend Express (1N/2D) by Bus",
    detailTitleMr: "अष्टविनायक वीकेंड एक्सप्रेस (१ रात्र / २ दिवस) बस",
    scheduleBadge: "Every Saturday",
    scheduleBadgeMr: "दर शनिवारी प्रस्थान",
    durationLabel: "1 Night / 2 Days",
    vehicleLabel: "AC Express Coach",
    vehicleType: "LUXURY_BUS",
    imageSrc: "/images/yatra/slide-4-lenyadri.jpg",
    imageAlt: "Lenyadri Girijatmaj Caves Weekend Ashtavinayak Bus Yatra",
    startingPricePaise: 427500,
    tiers: [
      {
        id: "deluxe-ac",
        name: "Deluxe A/C",
        mrpPaise: 480000,
        discountedPaise: 450000,
        childPaise: 400000,
        staySummary: "AC Bus & Non-AC Room (Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "super-deluxe-ac",
        name: "Super Deluxe A/C",
        mrpPaise: 520000,
        discountedPaise: 494000,
        childPaise: 450000,
        staySummary: "AC Bus & AC Room (Super Deluxe Hotels)",
        previewTripId: "preview-mumbai-volvo",
        preferredVehicleType: "LUXURY_BUS",
      },
      {
        id: "luxury-ac",
        name: "Luxury A/C",
        mrpPaise: 580000,
        discountedPaise: 551000,
        childPaise: 500000,
        staySummary: "AC Bus & AC Room",
        hotelBrands: "Hotel Holiday Inn, Spree Hotel, Hotel Inventree",
        previewTripId: "preview-mumbai-sleeper",
        preferredVehicleType: "LUXURY_BUS",
      },
    ],
    accommodationNotes: [
      {
        tier: "Deluxe AC",
        detail: "AC Bus & N-AC Room. (Deluxe Hotels)",
      },
      {
        tier: "Super Deluxe AC",
        detail: "AC Bus & AC Room. (Super Deluxe Hotels)",
      },
      {
        tier: "Luxury AC",
        detail: "AC Bus & AC Room.",
        highlight: "(Hotel Holiday Inn, Spree Hotel, Hotel Inventree)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Mumbai → Mahad → Pali → Theur → Siddhatek → Morgaon",
        description:
          "Early Saturday morning departure from Mumbai (Borivali 04:30 AM). Complete morning darshan at Mahad Varadavinayak and Pali Ballaleshwar with breakfast en route. Continue onto the Pune circuit for Theur Chintamani, Siddhatek Siddhivinayak, and Morgaon Mayureshwar before dinner and overnight hotel rest.",
      },
      {
        dayLabel: "Day 02",
        title: "Ranjangaon → Ozar → Lenyadri → Return to Mumbai",
        description:
          "Sunday morning darshan at Ranjangaon Mahaganpati followed by breakfast. Visit Ozar Vighneshwar and Lenyadri Girijatmaj before lunch and smooth expressway return to Mumbai drop points by Sunday night — ready for Monday morning.",
      },
    ],
    inclusions: COMMON_BUS_INCLUSIONS,
    exclusions: COMMON_EXCLUSIONS,
    pickupPoints: [...MUMBAI_PICKUP_BAYS],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Tailored for working professionals and weekend pilgrims from Mumbai who want to complete all eight sacred Ashtavinayak shrines over Saturday and Sunday without taking extra weekday leave.",
      "Our well-paced 1N/2D express schedule minimizes transit delays while maintaining clean vegetarian meals, verified overnight rooms, and AC coach comfort.",
    ],
  },
  {
    slug: "ashtavinayak-car",
    cardTitle: "Ashtavinayak Yatra By Car",
    cardTitleMr: "अष्टविनायक यात्रा खाजगी कारने",
    detailTitle: "Private Family Ashtavinayak Yatra by Car",
    detailTitleMr: "खाजगी फॅमिली अष्टविनायक यात्रा (कार पॅकेज)",
    scheduleBadge: "Everyday Departure",
    scheduleBadgeMr: "दररोज प्रस्थान उपलब्ध",
    durationLabel: "Flexible 2N / 3D",
    vehicleLabel: "Private AC Car",
    vehicleType: "PRIVATE_CAR",
    imageSrc: "/images/yatra/slide-7-family-car.jpg",
    imageAlt: "Private AC Innova Crysta and Ertiga Family Car Ashtavinayak Package",
    startingPricePaise: 1425000,
    tiers: [
      {
        id: "sedan-ac",
        name: "Swift / Aura A/C (4 Pax)",
        mrpPaise: 1600000,
        discountedPaise: 1520000,
        childPaise: 0,
        staySummary: "Full AC Sedan + 2 Hotel Rooms Included",
        previewTripId: "preview-mumbai-innova",
        preferredVehicleType: "PRIVATE_CAR",
      },
      {
        id: "ertiga-ac",
        name: "Ertiga A/C (6 Pax)",
        mrpPaise: 1900000,
        discountedPaise: 1805000,
        childPaise: 0,
        staySummary: "Full AC 6-Seater SUV + 2 AC Hotel Rooms",
        previewTripId: "preview-mumbai-innova",
        preferredVehicleType: "PRIVATE_CAR",
      },
      {
        id: "innova-crysta-ac",
        name: "Innova Crysta A/C (6 Pax)",
        mrpPaise: 2200000,
        discountedPaise: 2090000,
        childPaise: 0,
        staySummary: "Full Luxury Innova Crysta + 3 AC Rooms",
        hotelBrands: "Hotel Holiday Inn, Spree Hotel, Hotel Inventree",
        previewTripId: "preview-mumbai-innova",
        preferredVehicleType: "PRIVATE_CAR",
      },
    ],
    accommodationNotes: [
      {
        tier: "Swift / Aura AC",
        detail: "Full Private AC Sedan for up to 4 family members + Hotel Stay.",
      },
      {
        tier: "Ertiga AC",
        detail: "Full Private AC Ertiga for up to 6 family members + AC Rooms.",
      },
      {
        tier: "Innova Crysta AC",
        detail: "Full Luxury AC Innova Crysta + Premium AC Rooms.",
        highlight: "(Hotel Holiday Inn, Spree Hotel, Hotel Inventree)",
      },
    ],
    itinerary: [
      {
        dayLabel: "Day 01",
        title: "Home Pickup in Mumbai → Mahad → Pali → Hotel Halt",
        description:
          "Enjoy doorstep pickup anywhere in Mumbai, Navi Mumbai, or Thane at your preferred morning time. Proceed comfortably along the expressway to Mahad Varadavinayak and Pali Ballaleshwar with flexible meal stops tailored for elders and children before checking into your private hotel rooms.",
      },
      {
        dayLabel: "Day 02",
        title: "Theur → Siddhatek → Morgaon → Jejuri / Narayanpur",
        description:
          "Start at your family's pace for peaceful darshan at Theur Chintamani, Siddhatek Siddhivinayak, and Morgaon Mayureshwar, with optional halts at Jejuri Khandoba and Prati Balaji Narayanpur before returning for dinner and rest.",
      },
      {
        dayLabel: "Day 03",
        title: "Ranjangaon → Ozar → Lenyadri → Home Drop in Mumbai",
        description:
          "Complete darshan at Ranjangaon Mahaganpati, Ozar Vighneshwar, and Lenyadri Girijatmaj. Relax over lunch and enjoy direct doorstep drop-off back at your Mumbai residence.",
      },
    ],
    inclusions: [
      "Private full-vehicle AC car with doorstep Mumbai pickup & drop",
      "Experienced, polite highway chauffeur familiar with all 8 shrine routes",
      "Verified family hotel rooms included as per chosen car package",
      "All toll taxes, expressway charges, fuel, driver batta & parking fees",
      "Instant 5% online booking discount on every transaction",
    ],
    exclusions: COMMON_EXCLUSIONS,
    pickupPoints: [
      {
        stop: "Doorstep Home Pickup — Mumbai Suburbs & South Mumbai",
        time: "Flexible (05:00 AM – 07:00 AM)",
        landmark: "Borivali, Andheri, Bandra, Dadar, Worli, Powai, Mulund",
      },
      {
        stop: "Thane & Navi Mumbai Doorstep Pickup",
        time: "Flexible (05:30 AM – 07:30 AM)",
        landmark: "Ghodbunder Road, Vashi, Kharghar, Panvel",
      },
    ],
    terms: COMMON_TERMS,
    editorialParagraphs: [
      "Ideal for senior citizens, families with young children, and small groups departing from Mumbai who prefer doorstep pickup, flexible temple halts, and private hotel rooms.",
      "Book the entire vehicle upfront — Swift/Aura, Ertiga, or Innova Crysta — with transparent GST-inclusive fares, 5% instant online discount, and zero hidden driver charges.",
    ],
  },
];

export function getMumbaiPackageBySlug(
  slug: string,
): MumbaiYatraPackage | undefined {
  return MUMBAI_YATRA_PACKAGES.find((p) => p.slug === slug);
}
