import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { SeatMapCell, TripCardItem } from "@/components/shared/types";
import type { Database } from "@/db";
import {
  bookingSeats,
  bookings,
  refunds,
  routeStops,
  routes,
  seatHolds,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { calculateTripFare } from "@/lib/pricing/engine";
import { loadPricingConfig } from "@/lib/pricing/load-rules";
import type { TripSearchInput } from "@/lib/validation/booking";
import { sweepExpiredHolds } from "./holds";

function getIstDayBounds(dateStr: string): { start: Date; end: Date } {
  const start = new Date(`${dateStr}T00:00:00.000+05:30`);
  const end = new Date(`${dateStr}T23:59:59.999+05:30`);
  return { start, end };
}

export async function searchPublicTrips(
  db: Database,
  filters: TripSearchInput,
): Promise<TripCardItem[]> {
  const now = new Date();
  await sweepExpiredHolds(db, undefined, now);
  const pricingConfig = await loadPricingConfig(db);

  const conditions = [
    eq(routes.originCity, filters.city),
    eq(routes.isActive, true),
    eq(trips.status, "SCHEDULED"),
    eq(vehicles.status, "ACTIVE"),
    gte(trips.departureTime, now),
  ];

  if (filters.date) {
    const { start, end } = getIstDayBounds(filters.date);
    const effectiveStart = start > now ? start : now;
    conditions.push(gte(trips.departureTime, effectiveStart));
    conditions.push(lte(trips.departureTime, end));
  }
  if (filters.vehicleType !== "ALL") {
    conditions.push(eq(vehicles.vehicleType, filters.vehicleType));
  }
  if (filters.acType !== "ALL") {
    conditions.push(eq(vehicles.acType, filters.acType));
  }

  const rows = await db
    .select({
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(and(...conditions))
    .orderBy(asc(trips.departureTime));

  if (rows.length === 0) {
    return [];
  }

  const tripIds = rows.map((r) => r.trip.id);
  const routeIds = Array.from(new Set(rows.map((r) => r.route.id)));

  const [availableSeatRows, allRouteStops] = await Promise.all([
    db
      .select({
        tripId: tripSeats.tripId,
        availableCount: sql<number>`count(*)::int`,
      })
      .from(tripSeats)
      .where(
        and(
          inArray(tripSeats.tripId, tripIds),
          eq(tripSeats.status, "AVAILABLE"),
        ),
      )
      .groupBy(tripSeats.tripId),
    db
      .select()
      .from(routeStops)
      .where(inArray(routeStops.routeId, routeIds))
      .orderBy(asc(routeStops.stopOrder)),
  ]);

  const availableByTrip = new Map(
    availableSeatRows.map((r) => [r.tripId, r.availableCount]),
  );
  const stopsByRoute = new Map<string, typeof allRouteStops>();
  for (const s of allRouteStops) {
    const arr = stopsByRoute.get(s.routeId) ?? [];
    arr.push(s);
    stopsByRoute.set(s.routeId, arr);
  }

  const results: TripCardItem[] = [];

  for (const row of rows) {
    const stops = stopsByRoute.get(row.route.id) ?? [];
    const availableCount = availableByTrip.get(row.trip.id) ?? 0;
    const fare = calculateTripFare({
      baseFarePaise: row.trip.baseFarePaise,
      routeId: row.route.id,
      vehicleType: row.vehicle.vehicleType,
      totalSeats: row.vehicle.totalSeats,
      availableSeats: availableCount,
      departureTime: row.trip.departureTime,
      evaluatedAt: now,
      maxMultiplierBps: pricingConfig.maxMultiplierBps,
      gstRateBps: pricingConfig.gstRateBps,
      rules: pricingConfig.rules,
    });

    const boarding = stops.find((s) => s.isBoardingPoint);
    const dropping = [...stops].reverse().find((s) => s.isDroppingPoint);
    const durationMinutes = Math.round(
      (row.trip.arrivalTime.getTime() - row.trip.departureTime.getTime()) /
        60000,
    );

    results.push({
      id: row.trip.id,
      routeCode: row.route.code,
      routeNameEn: row.route.nameEn,
      routeNameMr: row.route.nameMr,
      departureTimeIso: row.trip.departureTime.toISOString(),
      arrivalTimeIso: row.trip.arrivalTime.toISOString(),
      durationMinutes,
      boardingPoint: boarding?.stopNameEn ?? row.route.originCity,
      droppingPoint: dropping?.stopNameEn ?? row.route.originCity,
      vehicleName: row.vehicle.name,
      vehicleType: row.vehicle.vehicleType,
      acType: row.vehicle.acType,
      bookingMode: row.vehicle.bookingMode,
      includedRooms: row.vehicle.includedRooms,
      packagePersonCount: row.vehicle.packagePersonCount,
      amenities: row.vehicle.amenities,
      totalSeats: row.vehicle.totalSeats,
      seatsAvailable: availableCount,
      baseFarePaise: row.trip.baseFarePaise,
      finalPriceInclusivePaise: fare.finalInclusivePaise,
    });
  }

  return results;
}

export interface RouteStopOption {
  id: string;
  labelEn: string;
  labelMr: string;
  timing?: string;
  cityName?: string;
}

export interface TripDetailData {
  tripId: string;
  routeCode?: string;
  baseFarePaise?: number;
  routeNameEn: string;
  routeNameMr: string;
  departureTimeIso: string;
  arrivalTimeIso: string;
  vehicleName: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  includedRooms: number;
  packagePersonCount: number | null;
  rows: number;
  cols: number;
  aisleAfterCol: number | null;
  hasUpperDeck: boolean;
  fullVehiclePricePaise: number;
  seats: SeatMapCell[];
  boardingStops: RouteStopOption[];
  droppingStops: RouteStopOption[];
}

export async function getTripDetailWithSeats(
  db: Database,
  tripId: string,
): Promise<TripDetailData | null> {
  const now = new Date();
  await sweepExpiredHolds(db, tripId, now);

  const tripRows = await db
    .select({
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(and(eq(trips.id, tripId), eq(trips.status, "SCHEDULED")))
    .limit(1);

  const row = tripRows[0];
  if (!row || row.trip.departureTime <= now) return null;

  const [pricingConfig, rawSeats, stops] = await Promise.all([
    loadPricingConfig(db),
    db
      .select()
      .from(tripSeats)
      .where(eq(tripSeats.tripId, tripId))
      .orderBy(asc(tripSeats.deck), asc(tripSeats.rowIndex), asc(tripSeats.colIndex)),
    db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, row.route.id))
      .orderBy(asc(routeStops.stopOrder)),
  ]);

  const availableCount = rawSeats.filter((s) => s.status === "AVAILABLE").length;

  const fullCarFare = calculateTripFare({
    baseFarePaise: row.trip.baseFarePaise,
    routeId: row.route.id,
    vehicleType: row.vehicle.vehicleType,
    totalSeats: row.vehicle.totalSeats,
    availableSeats: availableCount,
    departureTime: row.trip.departureTime,
    evaluatedAt: now,
    maxMultiplierBps: pricingConfig.maxMultiplierBps,
    gstRateBps: pricingConfig.gstRateBps,
    rules: pricingConfig.rules,
  });

  const seats: SeatMapCell[] = rawSeats.map((s) => {
    const seatFare = calculateTripFare({
      baseFarePaise: s.seatFarePaise,
      routeId: row.route.id,
      vehicleType: row.vehicle.vehicleType,
      totalSeats: row.vehicle.totalSeats,
      availableSeats: availableCount,
      departureTime: row.trip.departureTime,
      evaluatedAt: now,
      maxMultiplierBps: pricingConfig.maxMultiplierBps,
      gstRateBps: pricingConfig.gstRateBps,
      rules: pricingConfig.rules,
    });
    return {
      id: s.id,
      seatNumber: s.seatNumber,
      deck: s.deck,
      seatType: s.seatType,
      rowIndex: s.rowIndex,
      colIndex: s.colIndex,
      isLadiesOnly: s.isLadiesOnly,
      // Admin-held seats (BLOCKED in DB) appear as BOOKED on the public frontend
      status: s.status === "BLOCKED" ? ("BOOKED" as const) : s.status,
      baseFarePaise: s.seatFarePaise,
      fareInclusivePaise: seatFare.finalInclusivePaise,
    };
  });

  return {
    tripId: row.trip.id,
    routeCode: row.route.code,
    baseFarePaise: row.trip.baseFarePaise,
    routeNameEn: row.route.nameEn,
    routeNameMr: row.route.nameMr,
    departureTimeIso: row.trip.departureTime.toISOString(),
    arrivalTimeIso: row.trip.arrivalTime.toISOString(),
    vehicleName: row.vehicle.name,
    vehicleType: row.vehicle.vehicleType,
    acType: row.vehicle.acType,
    bookingMode: row.vehicle.bookingMode,
    includedRooms: row.vehicle.includedRooms,
    packagePersonCount: row.vehicle.packagePersonCount,
    rows: row.vehicle.seatLayout.rows,
    cols: row.vehicle.seatLayout.cols,
    aisleAfterCol: row.vehicle.seatLayout.aisleAfterCol,
    hasUpperDeck: row.vehicle.seatLayout.hasUpperDeck,
    fullVehiclePricePaise: fullCarFare.finalInclusivePaise,
    seats,
    boardingStops: stops
      .filter((s) => s.isBoardingPoint)
      .map((s) => {
        const parts = s.stopNameEn.split(" · ");
        return {
          id: s.id,
          labelEn: s.stopNameEn,
          labelMr: s.stopNameMr,
          timing: parts.length > 1 ? parts[parts.length - 1] : undefined,
          cityName: s.cityName,
        };
      }),
    droppingStops: stops
      .filter((s) => s.isDroppingPoint)
      .map((s) => ({
        id: s.id,
        labelEn: s.stopNameEn,
        labelMr: s.stopNameMr,
        cityName: s.cityName,
      })),
  };
}

export interface CheckoutHoldView {
  holdToken: string;
  tripId: string;
  expired: boolean;
  expiresAtIso: string;
  routeCode: string;
  routeNameEn: string;
  routeNameMr: string;
  departureTimeIso: string;
  vehicleName: string;
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  baseFarePaise: number;
  boardingStopId: string;
  droppingStopId: string;
  boardingStopName: string;
  droppingStopName: string;
  quotedSubtotalPaise: number;
  quotedGstPaise: number;
  quotedTotalPaise: number;
  passengerMixSummary?: string | null;
  initialAdultCount: number;
  initialChildWithSeatCount: number;
  initialChildWithoutSeatCount: number;
  heldSeats: {
    id: string;
    seatNumber: string;
    isLadiesOnly: boolean;
  }[];
}

export async function getCheckoutHoldDetails(
  db: Database,
  holdToken: string,
): Promise<CheckoutHoldView | null> {
  const now = new Date();
  await sweepExpiredHolds(db, undefined, now);

  const holdRows = await db
    .select({
      hold: seatHolds,
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(seatHolds)
    .innerJoin(trips, eq(seatHolds.tripId, trips.id))
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(eq(seatHolds.holdToken, holdToken))
    .limit(1);

  const row = holdRows[0];
  if (!row) return null;

  const [heldSeats, stops] = await Promise.all([
    db
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, row.hold.tripId),
          eq(tripSeats.heldByToken, holdToken),
          eq(tripSeats.status, "HELD"),
        ),
      )
      .orderBy(asc(tripSeats.seatNumber)),
    db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, row.route.id)),
  ]);

  const expired =
    row.hold.releasedAt !== null ||
    row.hold.expiresAt <= now ||
    heldSeats.length === 0;

  const boarding = stops.find((s) => s.id === row.hold.boardingStopId);
  const dropping = stops.find((s) => s.id === row.hold.droppingStopId);

  const mixRule = Array.isArray(row.hold.appliedPricingRules)
    ? row.hold.appliedPricingRules.find((r) =>
        r.name.startsWith("Travellers: "),
      )
    : undefined;
  const passengerMixSummary = mixRule
    ? mixRule.name.replace(/^Travellers:\s*/, "")
    : null;

  const childWithMatch = passengerMixSummary?.match(
    /(\d+)\s+Child(?:ren)?\s*\(with seat\)/i,
  );
  const childNoSeatMatch = passengerMixSummary?.match(
    /(\d+)\s+Child(?:ren)?\s*\(no seat\)/i,
  );
  const initialChildWithSeatCount = Math.min(
    Math.max(0, heldSeats.length - 1),
    childWithMatch ? Number.parseInt(childWithMatch[1] ?? "0", 10) || 0 : 0,
  );
  const initialChildWithoutSeatCount = childNoSeatMatch
    ? Math.max(0, Number.parseInt(childNoSeatMatch[1] ?? "0", 10) || 0)
    : 0;
  const initialAdultCount = Math.max(
    1,
    heldSeats.length - initialChildWithSeatCount,
  );

  return {
    holdToken,
    tripId: row.hold.tripId,
    expired,
    expiresAtIso: row.hold.expiresAt.toISOString(),
    routeCode: row.route.code,
    routeNameEn: row.route.nameEn,
    routeNameMr: row.route.nameMr,
    departureTimeIso: row.trip.departureTime.toISOString(),
    vehicleName: row.vehicle.name,
    bookingMode: row.vehicle.bookingMode,
    baseFarePaise: row.trip.baseFarePaise,
    boardingStopId: row.hold.boardingStopId,
    droppingStopId: row.hold.droppingStopId,
    boardingStopName: boarding?.stopNameEn ?? row.route.originCity,
    droppingStopName: dropping?.stopNameEn ?? row.route.originCity,
    quotedSubtotalPaise: row.hold.quotedSubtotalPaise,
    quotedGstPaise: row.hold.quotedGstPaise,
    quotedTotalPaise: row.hold.quotedTotalPaise,
    passengerMixSummary,
    initialAdultCount,
    initialChildWithSeatCount,
    initialChildWithoutSeatCount,
    heldSeats: heldSeats.map((s) => ({
      id: s.id,
      seatNumber: s.seatNumber,
      isLadiesOnly: s.isLadiesOnly,
    })),
  };
}

export interface BookingTicketView {
  pnr: string;
  status: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  routeNameEn: string;
  routeNameMr: string;
  vehicleName: string;
  vehicleRegistration: string;
  acType: "AC" | "NON_AC";
  departureTimeIso: string;
  arrivalTimeIso: string;
  boardingPoint: string;
  droppingPoint: string;
  baseFareTotalPaise: number;
  pricingAdjustmentPaise: number;
  gstPaise: number;
  totalAmountPaise: number;
  canSelfCancel: boolean;
  refundStatus: string | null;
  passengers: {
    seatNumber: string;
    passengerName: string;
    passengerAge: number;
    passengerGender: string;
  }[];
}

export async function getBookingTicket(
  db: Database,
  pnr: string,
  phone: string,
): Promise<BookingTicketView | null> {
  const rows = await db
    .select({
      booking: bookings,
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(bookings)
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(
      and(
        eq(bookings.pnr, pnr.trim().toUpperCase()),
        eq(bookings.customerPhone, phone.trim()),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const [passengers, stops, refundRows] = await Promise.all([
    db
      .select()
      .from(bookingSeats)
      .where(eq(bookingSeats.bookingId, row.booking.id))
      .orderBy(asc(bookingSeats.seatNumber)),
    db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, row.route.id)),
    db
      .select({ status: refunds.status })
      .from(refunds)
      .where(eq(refunds.bookingId, row.booking.id))
      .limit(1),
  ]);

  const boarding = stops.find((s) => s.id === row.booking.boardingStopId);
  const dropping = stops.find((s) => s.id === row.booking.droppingStopId);
  const cutoffMs = 24 * 3600 * 1000;
  const canSelfCancel =
    row.booking.status === "CONFIRMED" &&
    row.trip.departureTime.getTime() - Date.now() >= cutoffMs;

  return {
    pnr: row.booking.pnr,
    status: row.booking.status,
    customerName: row.booking.customerName,
    customerPhone: row.booking.customerPhone,
    customerEmail: row.booking.customerEmail,
    routeNameEn: row.route.nameEn,
    routeNameMr: row.route.nameMr,
    vehicleName: row.vehicle.name,
    vehicleRegistration: row.vehicle.registrationNumber,
    acType: row.vehicle.acType,
    departureTimeIso: row.trip.departureTime.toISOString(),
    arrivalTimeIso: row.trip.arrivalTime.toISOString(),
    boardingPoint: boarding?.stopNameEn ?? row.route.originCity,
    droppingPoint: dropping?.stopNameEn ?? row.route.originCity,
    baseFareTotalPaise: row.booking.baseFareTotalPaise,
    pricingAdjustmentPaise: row.booking.pricingAdjustmentPaise,
    gstPaise: row.booking.gstPaise,
    totalAmountPaise: row.booking.totalAmountPaise,
    canSelfCancel,
    refundStatus: refundRows[0]?.status ?? null,
    passengers: passengers.map((p) => ({
      seatNumber: p.seatNumber,
      passengerName: p.passengerName,
      passengerAge: p.passengerAge,
      passengerGender: p.passengerGender,
    })),
  };
}

