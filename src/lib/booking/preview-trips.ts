import type { TripCardItem } from "@/components/shared/types";
import type { CityOption } from "@/components/shared/search-bar";

interface PreviewSeed {
  id: string;
  city: CityOption;
  routeNameEn: string;
  routeNameMr: string;
  depHourIst: number;
  depMinuteIst: number;
  durationMinutes: number;
  boardingPoint: string;
  droppingPoint: string;
  vehicleName: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  includedRooms: number;
  packagePersonCount: number | null;
  amenities: string[];
  totalSeats: number;
  seatsAvailable: number;
  finalPriceInclusivePaise: number;
}

const PREVIEW_CATALOG: PreviewSeed[] = [
  {
    id: "preview-pune-volvo-ac",
    city: "PUNE",
    routeNameEn: "Pune — Complete 8-Temple Ashtavinayak Yatra",
    routeNameMr: "पुणे — संपूर्ण ८ अष्टविनायक यात्रा",
    depHourIst: 5,
    depMinuteIst: 30,
    durationMinutes: 2040,
    boardingPoint: "Swargate Gate 3",
    droppingPoint: "Swargate Bus Bay",
    vehicleName: "Mayureshwar Volvo 9600 AC Seater",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["AC", "Pushback Seater", "GPS Tracking", "Charging Point"],
    totalSeats: 40,
    seatsAvailable: 14,
    finalPriceInclusivePaise: 168000,
  },
  {
    id: "preview-pune-sleeper-ac",
    city: "PUNE",
    routeNameEn: "Pune — Weekend Ashtavinayak Sleeper Express",
    routeNameMr: "पुणे — शनिवार-रविवार अष्टविनायक स्लीपर एक्सप्रेस",
    depHourIst: 22,
    depMinuteIst: 15,
    durationMinutes: 1980,
    boardingPoint: "Shivajinagar Wakdewadi",
    droppingPoint: "Shivajinagar Wakdewadi",
    vehicleName: "Chintamani BharatBenz AC Sleeper",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["AC", "Sleeper", "Blanket & Pillow", "GPS Tracking"],
    totalSeats: 30,
    seatsAvailable: 9,
    finalPriceInclusivePaise: 215000,
  },
  {
    id: "preview-pune-nonac",
    city: "PUNE",
    routeNameEn: "Pune — Economy Ashtavinayak Darshan Coach",
    routeNameMr: "पुणे — अष्टविनायक दर्शन नॉन-एसी बस",
    depHourIst: 6,
    depMinuteIst: 0,
    durationMinutes: 2100,
    boardingPoint: "Viman Nagar Phoenix Bay",
    droppingPoint: "Swargate Gate 3",
    vehicleName: "Vighnahar Express Non-AC Seater",
    vehicleType: "LUXURY_BUS",
    acType: "NON_AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["Non-AC", "Pushback Seater", "GPS Tracking", "Verified Bays"],
    totalSeats: 44,
    seatsAvailable: 22,
    finalPriceInclusivePaise: 118000,
  },
  {
    id: "preview-pune-innova",
    city: "PUNE",
    routeNameEn: "Pune — Family Private Ashtavinayak Car Package",
    routeNameMr: "पुणे — कुटुंबासाठी खाजगी इनोव्हा अष्टविनायक यात्रा",
    depHourIst: 5,
    depMinuteIst: 45,
    durationMinutes: 1920,
    boardingPoint: "Pune Doorstep / Swargate",
    droppingPoint: "Pune Doorstep Drop",
    vehicleName: "Ballaleshwar Innova Crysta AC (6 Pax)",
    vehicleType: "PRIVATE_CAR",
    acType: "AC",
    bookingMode: "FULL_VEHICLE",
    includedRooms: 2,
    packagePersonCount: 6,
    amenities: ["AC", "Private Car", "2 Hotel Rooms Included", "GPS Tracking"],
    totalSeats: 1,
    seatsAvailable: 1,
    finalPriceInclusivePaise: 1365000,
  },
  {
    id: "preview-pune-ertiga",
    city: "PUNE",
    routeNameEn: "Pune — Compact Family Car Ashtavinayak Yatra",
    routeNameMr: "पुणे — अर्टिगा अष्टविनायक कार पॅकेज",
    depHourIst: 7,
    depMinuteIst: 0,
    durationMinutes: 1920,
    boardingPoint: "Shivajinagar Wakdewadi",
    droppingPoint: "Shivajinagar Wakdewadi",
    vehicleName: "Siddhivinayak Maruti Ertiga AC (4 Pax)",
    vehicleType: "PRIVATE_CAR",
    acType: "AC",
    bookingMode: "FULL_VEHICLE",
    includedRooms: 1,
    packagePersonCount: 4,
    amenities: ["AC", "Private Car", "1 Hotel Room Included", "Verified Bays"],
    totalSeats: 1,
    seatsAvailable: 1,
    finalPriceInclusivePaise: 997500,
  },
  {
    id: "preview-mumbai-volvo",
    city: "MUMBAI",
    routeNameEn: "Mumbai — Ashtavinayak Deluxe Volvo Yatra",
    routeNameMr: "मुंबई — अष्टविनायक डिलक्स व्होल्वो यात्रा",
    depHourIst: 5,
    depMinuteIst: 0,
    durationMinutes: 2160,
    boardingPoint: "Dadar TT Circle",
    droppingPoint: "Dadar TT Circle",
    vehicleName: "Mahaganpati Volvo B11R AC Seater",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["AC", "Pushback Seater", "GPS Tracking", "Charging Point"],
    totalSeats: 40,
    seatsAvailable: 11,
    finalPriceInclusivePaise: 189000,
  },
  {
    id: "preview-mumbai-sleeper",
    city: "MUMBAI",
    routeNameEn: "Mumbai — Overnight Ashtavinayak Sleeper Coach",
    routeNameMr: "मुंबई — रात्रीची अष्टविनायक स्लीपर बस",
    depHourIst: 22,
    depMinuteIst: 30,
    durationMinutes: 2100,
    boardingPoint: "Thane Teen Hath Naka",
    droppingPoint: "Borivali National Park",
    vehicleName: "Varadavinayak AC Sleeper Coach",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["AC", "Sleeper", "Blanket & Pillow", "GPS Tracking"],
    totalSeats: 30,
    seatsAvailable: 7,
    finalPriceInclusivePaise: 235000,
  },
  {
    id: "preview-mumbai-nonac",
    city: "MUMBAI",
    routeNameEn: "Mumbai — Konkan Corridor Express Coach",
    routeNameMr: "मुंबई — कोकण मार्ग नॉन-एसी बस",
    depHourIst: 11,
    depMinuteIst: 15,
    durationMinutes: 2160,
    boardingPoint: "Borivali National Park",
    droppingPoint: "Dadar TT Circle",
    vehicleName: "Girijatmaj Non-AC Semi-Sleeper",
    vehicleType: "LUXURY_BUS",
    acType: "NON_AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["Non-AC", "Sleeper", "Verified Bays", "GPS Tracking"],
    totalSeats: 36,
    seatsAvailable: 19,
    finalPriceInclusivePaise: 142000,
  },
  {
    id: "preview-mumbai-innova",
    city: "MUMBAI",
    routeNameEn: "Mumbai — Private Family Innova Ashtavinayak Tour",
    routeNameMr: "मुंबई — कुटुंब इनोव्हा अष्टविनायक टूर",
    depHourIst: 6,
    depMinuteIst: 0,
    durationMinutes: 2040,
    boardingPoint: "Dadar TT / Thane Pickup",
    droppingPoint: "Mumbai Home Drop",
    vehicleName: "Ballaleshwar Innova Crysta AC (6 Pax)",
    vehicleType: "PRIVATE_CAR",
    acType: "AC",
    bookingMode: "FULL_VEHICLE",
    includedRooms: 2,
    packagePersonCount: 6,
    amenities: ["AC", "Private Car", "2 Hotel Rooms Included", "GPS Tracking"],
    totalSeats: 1,
    seatsAvailable: 1,
    finalPriceInclusivePaise: 1490000,
  },
  {
    id: "preview-nashik-volvo",
    city: "NASHIK",
    routeNameEn: "Nashik — Sahyadri Ashtavinayak Luxury Express",
    routeNameMr: "नाशिक — सह्याद्री अष्टविनायक लक्झरी एक्सप्रेस",
    depHourIst: 5,
    depMinuteIst: 30,
    durationMinutes: 2220,
    boardingPoint: "Nashik CBS Bay 4",
    droppingPoint: "Dwarka Circle",
    vehicleName: "Ozar Vighnahar Volvo AC Seater",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["AC", "Pushback Seater", "GPS Tracking", "Charging Point"],
    totalSeats: 40,
    seatsAvailable: 16,
    finalPriceInclusivePaise: 195000,
  },
  {
    id: "preview-nashik-nonac",
    city: "NASHIK",
    routeNameEn: "Nashik — Standard Pilgrim Coach",
    routeNameMr: "नाशिक — नियमित यात्रा बस",
    depHourIst: 16,
    depMinuteIst: 45,
    durationMinutes: 2280,
    boardingPoint: "Dwarka Circle",
    droppingPoint: "Nashik CBS Bay 4",
    vehicleName: "Lenyadri Express Non-AC Coach",
    vehicleType: "LUXURY_BUS",
    acType: "NON_AC",
    bookingMode: "PER_SEAT",
    includedRooms: 0,
    packagePersonCount: null,
    amenities: ["Non-AC", "Pushback Seater", "Verified Bays"],
    totalSeats: 44,
    seatsAvailable: 25,
    finalPriceInclusivePaise: 138000,
  },
  {
    id: "preview-nashik-ertiga",
    city: "NASHIK",
    routeNameEn: "Nashik — Private Family Car Ashtavinayak Yatra",
    routeNameMr: "नाशिक — कुटुंब खाजगी कार अष्टविनायक यात्रा",
    depHourIst: 6,
    depMinuteIst: 30,
    durationMinutes: 2100,
    boardingPoint: "Nashik CBS / College Road",
    droppingPoint: "Nashik Doorstep Drop",
    vehicleName: "Siddhivinayak Maruti Ertiga AC (4 Pax)",
    vehicleType: "PRIVATE_CAR",
    acType: "AC",
    bookingMode: "FULL_VEHICLE",
    includedRooms: 1,
    packagePersonCount: 4,
    amenities: ["AC", "Private Car", "1 Hotel Room Included", "GPS Tracking"],
    totalSeats: 1,
    seatsAvailable: 1,
    finalPriceInclusivePaise: 1120000,
  },
];

function buildIstIso(dateStr: string, hourIst: number, minuteIst: number, addMinutes = 0): string {
  const hh = String(hourIst).padStart(2, "0");
  const mm = String(minuteIst).padStart(2, "0");
  const base = new Date(`${dateStr}T${hh}:${mm}:00+05:30`);
  return new Date(base.getTime() + addMinutes * 60_000).toISOString();
}

export function getPreviewTrips(filters: {
  city: CityOption;
  date?: string;
  vehicleType: "ALL" | "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "ALL" | "AC" | "NON_AC";
  defaultDateIso: string;
}): TripCardItem[] {
  const targetDate = filters.date || filters.defaultDateIso;

  return PREVIEW_CATALOG.filter((item) => {
    if (item.city !== filters.city) return false;
    if (
      filters.vehicleType !== "ALL" &&
      item.vehicleType !== filters.vehicleType
    ) {
      return false;
    }
    if (filters.acType !== "ALL" && item.acType !== filters.acType) {
      return false;
    }
    return true;
  }).map((item) => {
    const departureTimeIso = buildIstIso(
      targetDate,
      item.depHourIst,
      item.depMinuteIst,
    );
    const arrivalTimeIso = buildIstIso(
      targetDate,
      item.depHourIst,
      item.depMinuteIst,
      item.durationMinutes,
    );

    return {
      id: item.id,
      routeNameEn: item.routeNameEn,
      routeNameMr: item.routeNameMr,
      departureTimeIso,
      arrivalTimeIso,
      durationMinutes: item.durationMinutes,
      boardingPoint: item.boardingPoint,
      droppingPoint: item.droppingPoint,
      vehicleName: item.vehicleName,
      vehicleType: item.vehicleType,
      acType: item.acType,
      bookingMode: item.bookingMode,
      includedRooms: item.includedRooms,
      packagePersonCount: item.packagePersonCount,
      amenities: item.amenities,
      totalSeats: item.totalSeats,
      seatsAvailable: item.seatsAvailable,
      finalPriceInclusivePaise: item.finalPriceInclusivePaise,
    };
  });
}
