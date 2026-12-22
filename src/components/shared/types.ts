export type TripCardItem = {
  id: string;
  routeCode?: string;
  routeNameEn: string;
  routeNameMr: string;
  departureTimeIso: string;
  arrivalTimeIso: string;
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
  baseFarePaise?: number;
  finalPriceInclusivePaise: number;
};

export type SeatVisualStatus =
  | "AVAILABLE"
  | "SELECTED"
  | "HELD"
  | "BOOKED"
  | "LADIES_ONLY";

export type SeatMapCell = {
  id: string;
  seatNumber: string;
  deck: "LOWER" | "UPPER";
  seatType: "SEATER" | "SLEEPER";
  rowIndex: number;
  colIndex: number;
  isLadiesOnly: boolean;
  status: "AVAILABLE" | "HELD" | "BOOKED" | "BLOCKED";
  baseFarePaise?: number;
  fareInclusivePaise: number;
};

