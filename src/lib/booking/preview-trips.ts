import type { SeatMapCell, TripCardItem } from "@/components/shared/types";
import type { CityOption } from "@/components/shared/search-bar";
import { OFFICIAL_MUMBAI_PICKUP_POINTS } from "@/config/pickup-points";
import { buildOfficial49SeatBusLayout } from "@/lib/fleet/seat-layouts";
import type { TripDetailData } from "./queries";

interface PreviewSeed {
  id: string;
  routeCode: "MUM-ASHTA-01" | "MUM-SHASTROKTA-01" | "MUM-ASHTA-2D";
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
    id: "preview-mumbai-ashta-nonac",
    routeCode: "MUM-ASHTA-01",
    city: "MUMBAI",
    routeNameEn: "Ashtavinayak – Jejuri – Prati Balaji (AC Bus · Non-AC Room)",
    routeNameMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी (एसी बस · नॉन-एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 3600,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 Push-Back AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 2,
    packagePersonCount: null,
    amenities: [
      "2x2 Push-Back AC Bus",
      "Pune 2 Nights Non-AC Room",
      "3x Tea + Veg Meals",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 37,
    finalPriceInclusivePaise: 598500, // ₹6,000 - 5% discount (₹5,700) + 5% GST
  },
  {
    id: "preview-mumbai-ashta-ac",
    routeCode: "MUM-ASHTA-01",
    city: "MUMBAI",
    routeNameEn: "Ashtavinayak – Jejuri – Prati Balaji (AC Bus · AC Room)",
    routeNameMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी (एसी बस · एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 3600,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 Push-Back AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 2,
    packagePersonCount: null,
    amenities: [
      "2x2 Push-Back AC Bus",
      "Pune 2 Nights AC Room",
      "3x Tea + Veg Meals",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 35,
    finalPriceInclusivePaise: 648375, // ₹6,500 - 5% discount + 5% GST
  },
  {
    id: "preview-mumbai-shastrokta-nonac",
    routeCode: "MUM-SHASTROKTA-01",
    city: "MUMBAI",
    routeNameEn: "Shastrokta Ashtavinayak (AC Bus · Non-AC Room)",
    routeNameMr: "शास्त्रोक्त अष्टविनायक (एसी बस · नॉन-एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 3600,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 Push-Back AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 2,
    packagePersonCount: null,
    amenities: [
      "2x2 Push-Back AC Bus",
      "Pune 2 Nights Non-AC Room",
      "Breakfast, Lunch & Dinner",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 39,
    finalPriceInclusivePaise: 698250, // ₹7,000 - 5% discount + 5% GST
  },
  {
    id: "preview-mumbai-shastrokta-ac",
    routeCode: "MUM-SHASTROKTA-01",
    city: "MUMBAI",
    routeNameEn: "Shastrokta Ashtavinayak (AC Bus · AC Room)",
    routeNameMr: "शास्त्रोक्त अष्टविनायक (एसी बस · एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 3600,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 Push-Back AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 2,
    packagePersonCount: null,
    amenities: [
      "2x2 Push-Back AC Bus",
      "Pune 2 Nights AC Room",
      "Breakfast, Lunch & Dinner",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 36,
    finalPriceInclusivePaise: 748125, // ₹7,500 - 5% discount + 5% GST
  },
  {
    id: "preview-mumbai-ashta2d-nonac",
    routeCode: "MUM-ASHTA-2D",
    city: "MUMBAI",
    routeNameEn: "Ashtavinayak 2 Days (AC Bus · Non-AC Room)",
    routeNameMr: "अष्टविनायक २ दिवस (एसी बस · नॉन-एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 2400,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 1,
    packagePersonCount: null,
    amenities: [
      "2x2 AC Luxury Bus",
      "Ozar/Narayangaon 1 Night Non-AC Room",
      "3x Tea + Veg Meals",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 41,
    finalPriceInclusivePaise: 468825, // ₹4,700 - 5% discount + 5% GST
  },
  {
    id: "preview-mumbai-ashta2d-ac",
    routeCode: "MUM-ASHTA-2D",
    city: "MUMBAI",
    routeNameEn: "Ashtavinayak 2 Days (AC Bus · AC Room)",
    routeNameMr: "अष्टविनायक २ दिवस (एसी बस · एसी रूम)",
    depHourIst: 4,
    depMinuteIst: 30,
    durationMinutes: 2400,
    boardingPoint: "Borivali – Dadar – Thane – Kalamboli (24 Pickups)",
    droppingPoint: "Kalamboli – Thane – Dadar – Borivali (24 Drops)",
    vehicleName: "Ajinkya 2x2 AC Luxury Bus (49-Seater)",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 1,
    packagePersonCount: null,
    amenities: [
      "2x2 AC Luxury Bus",
      "Ozar/Narayangaon 1 Night AC Room",
      "3x Tea + Veg Meals",
      "GPS Tracking",
    ],
    totalSeats: 49,
    seatsAvailable: 38,
    finalPriceInclusivePaise: 488775, // ₹4,900 - 5% discount + 5% GST
  },
];

const LEGACY_PREVIEW_ID_MAP: Record<string, string> = {
  "preview-mumbai-volvo": "preview-mumbai-ashta-nonac",
  "preview-mumbai-sleeper": "preview-mumbai-ashta-ac",
  "preview-mumbai-innova": "preview-mumbai-ashta-ac",
  "preview-mumbai-nonac": "preview-mumbai-ashta-nonac",
  "preview-mumbai-pandharpur-nonac": "preview-mumbai-shastrokta-nonac",
  "preview-mumbai-pandharpur-ac": "preview-mumbai-shastrokta-ac",
};

function buildIstIso(
  dateStr: string,
  hourIst: number,
  minuteIst: number,
  addMinutes = 0,
): string {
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
      routeCode: item.routeCode,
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

const MUMBAI_STOPS = {
  boarding: OFFICIAL_MUMBAI_PICKUP_POINTS.map((p) => ({
    id: `stop-mum-${p.id}`,
    labelEn: `${p.stopNameEn} · ${p.timing}`,
    labelMr: `${p.stopNameMr} · ${p.timing}`,
    timing: p.timing,
    cityName: p.cityName,
  })),
  dropping: [...OFFICIAL_MUMBAI_PICKUP_POINTS].reverse().map((p) => ({
    id: `drop-mum-${p.id}`,
    labelEn: `${p.stopNameEn} (Drop)`,
    labelMr: `${p.stopNameMr} (उतार)`,
    cityName: p.cityName,
  })),
};

function buildPreviewSeats(seed: PreviewSeed): {
  seats: SeatMapCell[];
  rows: number;
  cols: number;
  aisleAfterCol: number | null;
  hasUpperDeck: boolean;
} {
  const layout = buildOfficial49SeatBusLayout();
  const bookedSet = new Set(["A", "B", "C", "D", "1", "2", "7", "8", "15", "16"]);
  const heldSet = new Set(["5", "6"]);
  const ladiesSet = new Set(["H", "G", "I", "J"]);

  const seats: SeatMapCell[] = layout.seats.map((cell) => ({
    id: `${seed.id}-${cell.seatNumber}`,
    seatNumber: cell.seatNumber,
    deck: cell.deck,
    seatType: cell.seatType,
    rowIndex: cell.rowIndex,
    colIndex: cell.colIndex,
    isLadiesOnly: ladiesSet.has(cell.seatNumber),
    status: bookedSet.has(cell.seatNumber)
      ? "BOOKED"
      : heldSet.has(cell.seatNumber)
        ? "HELD"
        : "AVAILABLE",
    fareInclusivePaise: seed.finalPriceInclusivePaise,
  }));

  return {
    seats,
    rows: layout.rows,
    cols: layout.cols,
    aisleAfterCol: layout.aisleAfterCol,
    hasUpperDeck: layout.hasUpperDeck,
  };
}

export function getPreviewTripDetail(
  tripId: string,
  defaultDateIso: string,
): TripDetailData | null {
  const canonicalId = LEGACY_PREVIEW_ID_MAP[tripId] ?? tripId;
  const seed = PREVIEW_CATALOG.find((item) => item.id === canonicalId);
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
    boardingStops: MUMBAI_STOPS.boarding,
    droppingStops: MUMBAI_STOPS.dropping,
  };
}
