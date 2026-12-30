import type { SeatLayoutCell, VehicleSeatLayout } from "@/db/types";

export const ASHTAVINAYAK_2D_ROUTE_CODE = "MUM-ASHTA-2D";
export const ADMIN_FRONT_QUOTA_TOKEN = "ADMIN_FRONT_QUOTA";
export const ASHTAVINAYAK_2D_ADMIN_SEATS = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "1",
  "2",
] as const;

const ASHTAVINAYAK_2D_ADMIN_SEAT_SET = new Set<string>(
  ASHTAVINAYAK_2D_ADMIN_SEATS,
);

/**
 * Returns true if the seat belongs to the Ashtavinayak 2-Days front quota
 * (A–L, 1, 2) that defaults to blocked for public passengers and vacant/controlled
 * exclusively by the Admin Panel until Admin makes it public.
 */
export function isDefaultAdminFrontQuotaSeat(
  routeCode: string,
  seatNumber: string,
): boolean {
  return (
    routeCode === ASHTAVINAYAK_2D_ROUTE_CODE &&
    ASHTAVINAYAK_2D_ADMIN_SEAT_SET.has(seatNumber.trim().toUpperCase())
  );
}

/**
 * Official Ajinkya Tours 49-Seat 2x2 Push-Back AC Luxury Bus Seating Matrix.
 *
 * 12 rows x 5 columns:
 * - Columns 0 & 1: Left 2x2 pair
 * - Column 2: Center aisle (null on rows 0–10; seat "33" on back row 11)
 * - Columns 3 & 4: Right 2x2 pair
 *
 * Serpentine numbering matching the company's official seat chart:
 * Row  0: A  B  |  C  D
 * Row  1: H  G  |  F  E
 * Row  2: I  J  |  K  L
 * Row  3: M  N  |  1  2
 * Row  4: 6  5  |  4  3
 * Row  5: 7  8  |  9  10
 * Row  6: 14 13 |  12 11
 * Row  7: 15 16 |  17 18
 * Row  8: 22 21 |  20 19
 * Row  9: 23 24 |  25 26
 * Row 10: 30 29 |  28 27
 * Row 11: 31 32 33 34 35 (5-seat rear bench)
 */
export const OFFICIAL_49_SEAT_MATRIX_ROWS: ReadonlyArray<
  readonly [
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
  ]
> = [
  ["A", "B", null, "C", "D"],
  ["H", "G", null, "F", "E"],
  ["I", "J", null, "K", "L"],
  ["M", "N", null, "1", "2"],
  ["6", "5", null, "4", "3"],
  ["7", "8", null, "9", "10"],
  ["14", "13", null, "12", "11"],
  ["15", "16", null, "17", "18"],
  ["22", "21", null, "20", "19"],
  ["23", "24", null, "25", "26"],
  ["30", "29", null, "28", "27"],
  ["31", "32", "33", "34", "35"],
] as const;

export function buildOfficial49SeatBusLayout(): VehicleSeatLayout {
  const seats: SeatLayoutCell[] = [];

  OFFICIAL_49_SEAT_MATRIX_ROWS.forEach((rowCells, rowIndex) => {
    rowCells.forEach((seatNumber, colIndex) => {
      if (!seatNumber) return;
      seats.push({
        seatNumber,
        deck: "LOWER",
        seatType: "SEATER",
        rowIndex,
        colIndex,
        isLadiesOnly: false,
        fareDeltaPaise: 0,
      });
    });
  });

  return {
    rows: OFFICIAL_49_SEAT_MATRIX_ROWS.length, // 12
    cols: 5, // 2 left + 1 center aisle/rear seat + 2 right
    hasUpperDeck: false,
    aisleAfterCol: null,
    seats,
  };
}
