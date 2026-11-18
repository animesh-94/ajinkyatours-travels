import type { SeatMapCell, TripCardItem } from "@/components/shared/types";
import type { CityOption } from "@/components/shared/search-bar";
import type { TripDetailData } from "./queries";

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

const CITY_STOPS: Record<
  CityOption,
  {
    boarding: { id: string; labelEn: string; labelMr: string }[];
    dropping: { id: string; labelEn: string; labelMr: string }[];
  }
> = {
  PUNE: {
    boarding: [
      {
        id: "stop-pune-swargate",
        labelEn: "Swargate Gate 3 — 05:30 AM (Main Dispatch Bay)",
        labelMr: "स्वारगेट गेट ३ — सकाळी ५:३०",
      },
      {
        id: "stop-pune-shivajinagar",
        labelEn: "Shivajinagar Wakdewadi — 05:50 AM",
        labelMr: "शिवाजीनगर वाकडेवाडी — सकाळी ५:५०",
      },
      {
        id: "stop-pune-chandni",
        labelEn: "Chandni Chowk Express Bay — 06:10 AM",
        labelMr: "चांदणी चौक — सकाळी ६:१०",
      },
    ],
    dropping: [
      {
        id: "drop-pune-swargate",
        labelEn: "Swargate Bus Bay (Return Drop)",
        labelMr: "स्वारगेट बस स्थानक",
      },
      {
        id: "drop-pune-shivajinagar",
        labelEn: "Shivajinagar Wakdewadi",
        labelMr: "शिवाजीनगर वाकडेवाडी",
      },
    ],
  },
  MUMBAI: {
    boarding: [
      {
        id: "stop-mum-borivali",
        labelEn: "Borivali National Park — 04:30 AM",
        labelMr: "बोरिवली नॅशनल पार्क — पहाटे ४:३०",
      },
      {
        id: "stop-mum-dadar",
        labelEn: "Dadar TT Circle (Swaminarayan) — 05:00 AM",
        labelMr: "दादर टीटी सर्कल — सकाळी ५:००",
      },
      {
        id: "stop-mum-thane",
        labelEn: "Thane Teen Hath Naka — 05:30 AM",
        labelMr: "ठाणे तीन हात नाका — सकाळी ५:३०",
      },
    ],
    dropping: [
      {
        id: "drop-mum-dadar",
        labelEn: "Dadar TT Circle",
        labelMr: "दादर टीटी सर्कल",
      },
      {
        id: "drop-mum-thane",
        labelEn: "Thane Teen Hath Naka",
        labelMr: "ठाणे तीन हात नाका",
      },
    ],
  },
  NASHIK: {
    boarding: [
      {
        id: "stop-nsk-cbs",
        labelEn: "Nashik CBS Bay 4 — 05:30 AM",
        labelMr: "नाशिक सीबीएस फलाट ४ — सकाळी ५:३०",
      },
      {
        id: "stop-nsk-dwarka",
        labelEn: "Dwarka Circle Highway Point — 05:45 AM",
        labelMr: "द्वारका सर्कल — सकाळी ५:४५",
      },
      {
        id: "stop-nsk-sinnar",
        labelEn: "Sinnar Bypass Pickup — 06:15 AM",
        labelMr: "सिन्नर बायपास — सकाळी ६:१५",
      },
    ],
    dropping: [
      {
        id: "drop-nsk-cbs",
        labelEn: "Nashik CBS Bay 4",
        labelMr: "नाशिक सीबीएस",
      },
      {
        id: "drop-nsk-dwarka",
        labelEn: "Dwarka Circle",
        labelMr: "द्वारका सर्कल",
      },
    ],
  },
};

function buildPreviewSeats(seed: PreviewSeed): {
  seats: SeatMapCell[];
  rows: number;
  cols: number;
  aisleAfterCol: number | null;
  hasUpperDeck: boolean;
} {
  if (seed.bookingMode === "FULL_VEHICLE") {
    const pax = seed.packagePersonCount ?? 6;
    const seats: SeatMapCell[] = [
      {
        id: `${seed.id}-c1`,
        seatNumber: "D+1",
        deck: "LOWER",
        seatType: "SEATER",
        rowIndex: 0,
        colIndex: 1,
        isLadiesOnly: false,
        status: "AVAILABLE",
        fareInclusivePaise: seed.finalPriceInclusivePaise,
      },
      {
        id: `${seed.id}-c2`,
        seatNumber: "M1",
        deck: "LOWER",
        seatType: "SEATER",
        rowIndex: 1,
        colIndex: 0,
        isLadiesOnly: false,
        status: "AVAILABLE",
        fareInclusivePaise: seed.finalPriceInclusivePaise,
      },
      {
        id: `${seed.id}-c3`,
        seatNumber: "M2",
        deck: "LOWER",
        seatType: "SEATER",
        rowIndex: 1,
        colIndex: 1,
        isLadiesOnly: false,
        status: "AVAILABLE",
        fareInclusivePaise: seed.finalPriceInclusivePaise,
      },
      ...(pax >= 5
        ? [
            {
              id: `${seed.id}-c4`,
              seatNumber: "R1",
              deck: "LOWER" as const,
              seatType: "SEATER" as const,
              rowIndex: 2,
              colIndex: 0,
              isLadiesOnly: false,
              status: "AVAILABLE" as const,
              fareInclusivePaise: seed.finalPriceInclusivePaise,
            },
            {
              id: `${seed.id}-c5`,
              seatNumber: "R2",
              deck: "LOWER" as const,
              seatType: "SEATER" as const,
              rowIndex: 2,
              colIndex: 1,
              isLadiesOnly: false,
              status: "AVAILABLE" as const,
              fareInclusivePaise: seed.finalPriceInclusivePaise,
            },
          ]
        : []),
    ];
    return {
      seats,
      rows: pax >= 5 ? 3 : 2,
      cols: 2,
      aisleAfterCol: null,
      hasUpperDeck: false,
    };
  }

  const isSleeper = seed.amenities.some((a) =>
    a.toLowerCase().includes("sleeper"),
  );

  if (isSleeper) {
    // Authentic RedBus 2+1 Sleeper layout across Lower + Upper decks (5 rows x 3 cols)
    const rows = 5;
    const cols = 3;
    const bookedLower = new Set(["L2", "L3", "L8", "L9", "L11"]);
    const heldLower = new Set(["L5"]);
    const ladiesLower = new Set(["L4", "L7"]);
    const bookedUpper = new Set(["U1", "U4", "U6", "U12"]);
    const ladiesUpper = new Set(["U7", "U10"]);

    const seats: SeatMapCell[] = [];
    for (const deck of ["LOWER", "UPPER"] as const) {
      let num = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const code = `${deck === "LOWER" ? "L" : "U"}${num}`;
          num++;
          const isSingle = c === 0;
          const fare =
            deck === "LOWER"
              ? isSingle
                ? seed.finalPriceInclusivePaise + 15000
                : seed.finalPriceInclusivePaise
              : seed.finalPriceInclusivePaise - 10000;

          const status =
            deck === "LOWER"
              ? bookedLower.has(code)
                ? "BOOKED"
                : heldLower.has(code)
                  ? "HELD"
                  : "AVAILABLE"
              : bookedUpper.has(code)
                ? "BOOKED"
                : "AVAILABLE";

          const isLadiesOnly =
            deck === "LOWER" ? ladiesLower.has(code) : ladiesUpper.has(code);

          seats.push({
            id: `${seed.id}-${code}`,
            seatNumber: code,
            deck,
            seatType: "SLEEPER",
            rowIndex: r,
            colIndex: c,
            isLadiesOnly,
            status,
            fareInclusivePaise: fare,
          });
        }
      }
    }

    return {
      seats,
      rows,
      cols,
      aisleAfterCol: 0,
      hasUpperDeck: true,
    };
  }

  // 2x2 Seater Luxury Coach (10 rows x 4 cols)
  const rows = 10;
  const cols = 4;
  const bookedSet = new Set([1, 2, 5, 6, 9, 12, 15, 19, 20, 25, 29, 34]);
  const heldSet = new Set([13, 14]);
  const ladiesSet = new Set([7, 8, 17, 18]);

  const seats: SeatMapCell[] = [];
  let seq = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = seq++;
      const isFrontOrWindow = r < 2 || c === 0 || c === 3;
      const fare = isFrontOrWindow
        ? seed.finalPriceInclusivePaise + 12000
        : seed.finalPriceInclusivePaise;

      seats.push({
        id: `${seed.id}-S${n}`,
        seatNumber: `${n}`,
        deck: "LOWER",
        seatType: "SEATER",
        rowIndex: r,
        colIndex: c,
        isLadiesOnly: ladiesSet.has(n),
        status: bookedSet.has(n)
          ? "BOOKED"
          : heldSet.has(n)
            ? "HELD"
            : "AVAILABLE",
        fareInclusivePaise: fare,
      });
    }
  }

  return {
    seats,
    rows,
    cols,
    aisleAfterCol: 1,
    hasUpperDeck: false,
  };
}

export function getPreviewTripDetail(
  tripId: string,
  defaultDateIso: string,
): TripDetailData | null {
  const seed = PREVIEW_CATALOG.find((item) => item.id === tripId);
  if (!seed) return null;

  const departureTimeIso = buildIstIso(
    defaultDateIso,
    seed.depHourIst,
    seed.depMinuteIst,
  );
  const arrivalTimeIso = buildIstIso(
    defaultDateIso,
    seed.depHourIst,
    seed.depMinuteIst,
    seed.durationMinutes,
  );

  const layout = buildPreviewSeats(seed);
  const stops = CITY_STOPS[seed.city];

  return {
    tripId: seed.id,
    routeNameEn: seed.routeNameEn,
    routeNameMr: seed.routeNameMr,
    departureTimeIso,
    arrivalTimeIso,
    vehicleName: seed.vehicleName,
    vehicleType: seed.vehicleType,
    acType: seed.acType,
    bookingMode: seed.bookingMode,
    includedRooms: seed.includedRooms,
    packagePersonCount: seed.packagePersonCount,
    rows: layout.rows,
    cols: layout.cols,
    aisleAfterCol: layout.aisleAfterCol,
    hasUpperDeck: layout.hasUpperDeck,
    fullVehiclePricePaise: seed.finalPriceInclusivePaise,
    seats: layout.seats,
    boardingStops: stops.boarding,
    droppingStops: stops.dropping,
  };
}
