import crypto from "node:crypto";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  adminSeatHolds,
  auditLogs,
  bookingSeats,
  bookings,
  payments,
  routeStops,
  routes,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { sweepExpiredHolds } from "@/lib/booking/holds";
import { generatePnr } from "@/lib/booking/pnr";
import { dispatchOutboxBatch, enqueueNotification } from "@/lib/notifications/outbox";
import { toIstDateKey } from "@/lib/time";
import { indianPhoneSchema } from "@/lib/validation/booking";

export const ADMIN_PAYMENT_METHODS = [
  "CASH",
  "UPI",
  "POS_CARD",
  "BANK_TRANSFER",
  "OTHER",
] as const;

export type AdminPaymentMethod = (typeof ADMIN_PAYMENT_METHODS)[number];

export const adminHoldSeatsSchema = z.object({
  tripId: z.string().uuid(),
  seatIds: z.array(z.string().uuid()).min(1, "Select at least 1 seat to hold").max(60),
  groupLabel: z
    .string()
    .trim()
    .min(2, "Enter a group or customer label (min 2 chars)")
    .max(120),
  contactName: z.string().trim().min(2, "Enter contact person name").max(80),
  contactPhone: indianPhoneSchema,
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

export const adminReleaseHoldSchema = z.object({
  holdId: z.string().uuid(),
  seatIdsToRelease: z.array(z.string().uuid()).optional(),
});

export const adminDirectBookSchema = z.object({
  tripId: z.string().uuid(),
  adminHoldId: z.string().uuid().optional().nullable(),
  seatIds: z.array(z.string().uuid()).min(1, "Select at least 1 seat to book").max(60),
  boardingStopId: z.string().uuid("Select a boarding stop"),
  droppingStopId: z.string().uuid("Select a dropping stop"),
  customerName: z.string().trim().min(2, "Enter lead passenger / group name").max(80),
  customerPhone: indianPhoneSchema,
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  paymentMethod: z.enum(ADMIN_PAYMENT_METHODS),
  paymentReference: z.string().trim().max(100).optional().or(z.literal("")),
  collectedAmountPaise: z
    .number()
    .int()
    .min(100, "Collected amount must be at least ₹1"),
  note: z.string().trim().max(300).optional().or(z.literal("")),
  passengers: z
    .array(
      z.object({
        tripSeatId: z.string().uuid(),
        seatNumber: z.string().trim().min(1).max(12),
        passengerName: z.string().trim().min(2, "Passenger name required").max(80),
        passengerAge: z.coerce.number().int().min(1).max(120),
        passengerGender: z.enum(["MALE", "FEMALE", "OTHER"]),
      }),
    )
    .min(1)
    .max(60),
});

export interface AdminBookableTripItem {
  id: string;
  routeCode: string;
  routeNameEn: string;
  departureTimeIso: string;
  arrivalTimeIso: string;
  dateKey: string;
  vehicleName: string;
  registrationNumber: string;
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  baseFarePaise: number;
  totalSeats: number;
  availableSeats: number;
  bookedSeats: number;
  adminHeldSeats: number;
  customerHeldSeats: number;
}

export interface AdminSeatHoldItem {
  id: string;
  tripId: string;
  routeCode: string;
  routeNameEn: string;
  departureTimeIso: string;
  vehicleName: string;
  groupLabel: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  note: string | null;
  seatIds: string[];
  seatNumbers: string[];
  status: "ACTIVE" | "CONVERTED" | "RELEASED";
  bookingId: string | null;
  createdAtIso: string;
}

export interface AdminTripConsoleSeat {
  id: string;
  seatNumber: string;
  deck: "LOWER" | "UPPER";
  seatType: "SEATER" | "SLEEPER";
  rowIndex: number;
  colIndex: number;
  isLadiesOnly: boolean;
  status: "AVAILABLE" | "HELD" | "BOOKED" | "BLOCKED";
  seatFarePaise: number;
  adminHoldId: string | null;
  adminHoldLabel: string | null;
}

export interface AdminTripConsoleData {
  tripId: string;
  routeCode: string;
  routeNameEn: string;
  departureTimeIso: string;
  arrivalTimeIso: string;
  vehicleName: string;
  registrationNumber: string;
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  baseFarePaise: number;
  rows: number;
  cols: number;
  aisleAfterCol: number | null;
  hasUpperDeck: boolean;
  seats: AdminTripConsoleSeat[];
  boardingStops: Array<{ id: string; labelEn: string }>;
  droppingStops: Array<{ id: string; labelEn: string }>;
  activeHolds: AdminSeatHoldItem[];
}

export async function listAdminBookableTripsAndHolds(db: Database): Promise<{
  trips: AdminBookableTripItem[];
  activeHolds: AdminSeatHoldItem[];
}> {
  const now = new Date();
  await sweepExpiredHolds(db, undefined, now);

  const [tripRows, activeHoldRows] = await Promise.all([
    db
      .select({
        trip: trips,
        route: routes,
        vehicle: vehicles,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(and(eq(trips.status, "SCHEDULED"), gte(trips.departureTime, now)))
      .orderBy(asc(trips.departureTime), asc(routes.code)),
    db
      .select({
        hold: adminSeatHolds,
        trip: trips,
        route: routes,
        vehicle: vehicles,
      })
      .from(adminSeatHolds)
      .innerJoin(trips, eq(adminSeatHolds.tripId, trips.id))
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(adminSeatHolds.status, "ACTIVE"))
      .orderBy(desc(adminSeatHolds.createdAt)),
  ]);

  const tripIds = tripRows.map((r) => r.trip.id);
  const seatStatusRows =
    tripIds.length > 0
      ? await db
          .select({
            tripId: tripSeats.tripId,
            status: tripSeats.status,
          })
          .from(tripSeats)
          .where(inArray(tripSeats.tripId, tripIds))
      : [];

  const countsByTrip = new Map<
    string,
    { available: number; booked: number; blocked: number; held: number }
  >();
  for (const s of seatStatusRows) {
    const c = countsByTrip.get(s.tripId) ?? {
      available: 0,
      booked: 0,
      blocked: 0,
      held: 0,
    };
    if (s.status === "AVAILABLE") c.available += 1;
    else if (s.status === "BOOKED") c.booked += 1;
    else if (s.status === "BLOCKED") c.blocked += 1;
    else if (s.status === "HELD") c.held += 1;
    countsByTrip.set(s.tripId, c);
  }

  return {
    trips: tripRows.map((r) => {
      const c = countsByTrip.get(r.trip.id) ?? {
        available: 0,
        booked: 0,
        blocked: 0,
        held: 0,
      };
      return {
        id: r.trip.id,
        routeCode: r.route.code,
        routeNameEn: r.route.nameEn,
        departureTimeIso: r.trip.departureTime.toISOString(),
        arrivalTimeIso: r.trip.arrivalTime.toISOString(),
        dateKey: toIstDateKey(r.trip.departureTime),
        vehicleName: r.vehicle.name,
        registrationNumber: r.vehicle.registrationNumber,
        acType: r.vehicle.acType,
        bookingMode: r.vehicle.bookingMode,
        baseFarePaise: r.trip.baseFarePaise,
        totalSeats: r.vehicle.totalSeats,
        availableSeats: c.available,
        bookedSeats: c.booked,
        adminHeldSeats: c.blocked,
        customerHeldSeats: c.held,
      };
    }),
    activeHolds: activeHoldRows.map((h) => ({
      id: h.hold.id,
      tripId: h.hold.tripId,
      routeCode: h.route.code,
      routeNameEn: h.route.nameEn,
      departureTimeIso: h.trip.departureTime.toISOString(),
      vehicleName: h.vehicle.name,
      groupLabel: h.hold.groupLabel,
      contactName: h.hold.contactName,
      contactPhone: h.hold.contactPhone,
      contactEmail: h.hold.contactEmail ?? null,
      note: h.hold.note ?? null,
      seatIds: h.hold.seatIds ?? [],
      seatNumbers: h.hold.seatNumbers ?? [],
      status: h.hold.status,
      bookingId: h.hold.bookingId ?? null,
      createdAtIso: h.hold.createdAt.toISOString(),
    })),
  };
}

export async function getAdminTripSeatConsole(
  db: Database,
  tripId: string,
): Promise<AdminTripConsoleData | null> {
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
  if (!row) return null;

  const [rawSeats, stops, holdRows] = await Promise.all([
    db
      .select()
      .from(tripSeats)
      .where(eq(tripSeats.tripId, tripId))
      .orderBy(
        asc(tripSeats.deck),
        asc(tripSeats.rowIndex),
        asc(tripSeats.colIndex),
      ),
    db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, row.route.id))
      .orderBy(asc(routeStops.stopOrder)),
    db
      .select()
      .from(adminSeatHolds)
      .where(
        and(
          eq(adminSeatHolds.tripId, tripId),
          eq(adminSeatHolds.status, "ACTIVE"),
        ),
      )
      .orderBy(desc(adminSeatHolds.createdAt)),
  ]);

  const holdBySeatId = new Map<string, { id: string; label: string }>();
  for (const h of holdRows) {
    for (const sid of h.seatIds ?? []) {
      holdBySeatId.set(sid, { id: h.id, label: h.groupLabel });
    }
  }

  return {
    tripId: row.trip.id,
    routeCode: row.route.code,
    routeNameEn: row.route.nameEn,
    departureTimeIso: row.trip.departureTime.toISOString(),
    arrivalTimeIso: row.trip.arrivalTime.toISOString(),
    vehicleName: row.vehicle.name,
    registrationNumber: row.vehicle.registrationNumber,
    acType: row.vehicle.acType,
    bookingMode: row.vehicle.bookingMode,
    baseFarePaise: row.trip.baseFarePaise,
    rows: row.vehicle.seatLayout.rows,
    cols: row.vehicle.seatLayout.cols,
    aisleAfterCol: row.vehicle.seatLayout.aisleAfterCol,
    hasUpperDeck: row.vehicle.seatLayout.hasUpperDeck,
    seats: rawSeats.map((s) => {
      const holdInfo = holdBySeatId.get(s.id);
      return {
        id: s.id,
        seatNumber: s.seatNumber,
        deck: s.deck,
        seatType: s.seatType,
        rowIndex: s.rowIndex,
        colIndex: s.colIndex,
        isLadiesOnly: s.isLadiesOnly,
        status: s.status,
        seatFarePaise: s.seatFarePaise,
        adminHoldId: holdInfo?.id ?? null,
        adminHoldLabel: holdInfo?.label ?? null,
      };
    }),
    boardingStops: stops
      .filter((s) => s.isBoardingPoint)
      .map((s) => ({ id: s.id, labelEn: s.stopNameEn })),
    droppingStops: stops
      .filter((s) => s.isDroppingPoint)
      .map((s) => ({ id: s.id, labelEn: s.stopNameEn })),
    activeHolds: holdRows.map((h) => ({
      id: h.id,
      tripId: h.tripId,
      routeCode: row.route.code,
      routeNameEn: row.route.nameEn,
      departureTimeIso: row.trip.departureTime.toISOString(),
      vehicleName: row.vehicle.name,
      groupLabel: h.groupLabel,
      contactName: h.contactName,
      contactPhone: h.contactPhone,
      contactEmail: h.contactEmail ?? null,
      note: h.note ?? null,
      seatIds: h.seatIds ?? [],
      seatNumbers: h.seatNumbers ?? [],
      status: h.status,
      bookingId: h.bookingId ?? null,
      createdAtIso: h.createdAt.toISOString(),
    })),
  };
}

export async function createAdminSeatHold(
  db: Database,
  input: z.infer<typeof adminHoldSeatsSchema>,
  adminUserId: string,
): Promise<
  | { ok: true; holdId: string; seatNumbers: string[] }
  | { ok: false; error: string }
> {
  const uniqueSeatIds = Array.from(new Set(input.seatIds));
  const now = new Date();

  return db.transaction(async (tx) => {
    await sweepExpiredHolds(tx, input.tripId, now);

    const tripRows = await tx
      .select({ id: trips.id, status: trips.status })
      .from(trips)
      .where(eq(trips.id, input.tripId))
      .limit(1);
    if (!tripRows[0] || tripRows[0].status !== "SCHEDULED") {
      return { ok: false, error: "This trip is not open for holding seats." };
    }

    const lockedSeats = await tx
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, input.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
        ),
      )
      .orderBy(asc(tripSeats.id))
      .for("update");

    if (lockedSeats.length !== uniqueSeatIds.length) {
      return {
        ok: false,
        error: "One or more selected seats do not exist on this bus.",
      };
    }

    const unavailable = lockedSeats.filter((s) => s.status !== "AVAILABLE");
    if (unavailable.length > 0) {
      return {
        ok: false,
        error: `Seat(s) ${unavailable.map((s) => s.seatNumber).join(", ")} are no longer available.`,
      };
    }

    const orderedLockedSeats = [...lockedSeats].sort((a, b) =>
      a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true }),
    );
    const orderedSeatIds = orderedLockedSeats.map((s) => s.id);
    const seatNumbers = orderedLockedSeats.map((s) => s.seatNumber);

    await tx
      .update(tripSeats)
      .set({
        status: "BLOCKED",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(
        and(
          eq(tripSeats.tripId, input.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
          eq(tripSeats.status, "AVAILABLE"),
        ),
      );

    const [createdHold] = await tx
      .insert(adminSeatHolds)
      .values({
        tripId: input.tripId,
        groupLabel: input.groupLabel,
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail?.trim() || null,
        note: input.note?.trim() || null,
        seatIds: orderedSeatIds,
        seatNumbers,
        status: "ACTIVE",
        createdByUserId: adminUserId,
      })
      .returning({ id: adminSeatHolds.id });

    if (!createdHold) {
      throw new Error("Failed to create admin seat hold.");
    }

    await tx.insert(auditLogs).values({
      actorUserId: adminUserId,
      actorRole: "ADMIN",
      entityType: "TRIP",
      entityId: input.tripId,
      action: "ADMIN_SEATS_HELD",
      beforeState: { seats: seatNumbers, status: "AVAILABLE" },
      afterState: {
        holdId: createdHold.id,
        groupLabel: input.groupLabel,
        seats: seatNumbers,
        status: "BLOCKED",
      },
      reason: `Admin Hold: ${input.groupLabel} (${seatNumbers.join(", ")})`,
    });

    return { ok: true, holdId: createdHold.id, seatNumbers };
  });
}

export async function releaseAdminSeatHold(
  db: Database,
  input: z.infer<typeof adminReleaseHoldSchema>,
  adminUserId: string,
): Promise<
  | {
      ok: true;
      tripId: string;
      releasedSeatNumbers: string[];
      remainingCount: number;
    }
  | { ok: false; error: string }
> {
  const now = new Date();

  return db.transaction(async (tx) => {
    const holdRows = await tx
      .select()
      .from(adminSeatHolds)
      .where(eq(adminSeatHolds.id, input.holdId))
      .for("update");
    const hold = holdRows[0];
    if (!hold || hold.status !== "ACTIVE") {
      return { ok: false, error: "Admin hold is no longer active." };
    }

    const currentSeatIds = hold.seatIds ?? [];
    const targetIds =
      input.seatIdsToRelease && input.seatIdsToRelease.length > 0
        ? currentSeatIds.filter((id) => input.seatIdsToRelease!.includes(id))
        : currentSeatIds;

    if (targetIds.length === 0) {
      return { ok: false, error: "No held seats matched for release." };
    }

    const releasedRows = await tx
      .update(tripSeats)
      .set({
        status: "AVAILABLE",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(
        and(
          eq(tripSeats.tripId, hold.tripId),
          inArray(tripSeats.id, targetIds),
          eq(tripSeats.status, "BLOCKED"),
        ),
      )
      .returning({ id: tripSeats.id, seatNumber: tripSeats.seatNumber });

    const releasedSet = new Set(targetIds);
    const remainingIds = currentSeatIds.filter((id) => !releasedSet.has(id));
    const remainingSeats =
      remainingIds.length > 0
        ? await tx
            .select({ id: tripSeats.id, seatNumber: tripSeats.seatNumber })
            .from(tripSeats)
            .where(inArray(tripSeats.id, remainingIds))
        : [];

    const orderedRemainingSeats = [...remainingSeats].sort((a, b) =>
      a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true }),
    );

    await tx
      .update(adminSeatHolds)
      .set({
        seatIds: orderedRemainingSeats.map((s) => s.id),
        seatNumbers: orderedRemainingSeats.map((s) => s.seatNumber),
        status: orderedRemainingSeats.length === 0 ? "RELEASED" : "ACTIVE",
        updatedAt: now,
      })
      .where(eq(adminSeatHolds.id, hold.id));

    const releasedSeatNumbers = releasedRows.map((r) => r.seatNumber);

    await tx.insert(auditLogs).values({
      actorUserId: adminUserId,
      actorRole: "ADMIN",
      entityType: "TRIP",
      entityId: hold.tripId,
      action: "ADMIN_HOLD_RELEASED",
      beforeState: { holdId: hold.id, seats: hold.seatNumbers },
      afterState: {
        releasedSeats: releasedSeatNumbers,
        remainingSeats: remainingSeats.map((s) => s.seatNumber),
      },
      reason: `Released admin hold "${hold.groupLabel}": ${releasedSeatNumbers.join(", ")}`,
    });

    return {
      ok: true,
      tripId: hold.tripId,
      releasedSeatNumbers,
      remainingCount: remainingSeats.length,
    };
  });
}

export async function createAdminDirectBooking(
  db: Database,
  input: z.infer<typeof adminDirectBookSchema>,
  adminUserId: string,
): Promise<
  | { ok: true; bookingId: string; pnr: string; phone: string; seats: string[] }
  | { ok: false; error: string }
> {
  const uniqueSeatIds = Array.from(new Set(input.seatIds));
  if (uniqueSeatIds.length !== input.passengers.length) {
    return {
      ok: false,
      error: "Passenger entries must match the exact number of selected seats.",
    };
  }

  const now = new Date();
  const idempotencyKey = `adm_${crypto.randomUUID()}`;

  const txResult = await db.transaction(async (tx) => {
    await sweepExpiredHolds(tx, input.tripId, now);

    const tripRows = await tx
      .select({ trip: trips, route: routes, vehicle: vehicles })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(trips.id, input.tripId))
      .limit(1);
    const tripRow = tripRows[0];
    if (!tripRow || tripRow.trip.status !== "SCHEDULED") {
      return { ok: false as const, error: "Selected trip is no longer active." };
    }

    const stops = await tx
      .select()
      .from(routeStops)
      .where(
        and(
          eq(routeStops.routeId, tripRow.trip.routeId),
          inArray(routeStops.id, [input.boardingStopId, input.droppingStopId]),
        ),
      );
    const boardingStop = stops.find(
      (s) => s.id === input.boardingStopId && s.isBoardingPoint,
    );
    const droppingStop = stops.find(
      (s) => s.id === input.droppingStopId && s.isDroppingPoint,
    );
    if (!boardingStop || !droppingStop) {
      return {
        ok: false as const,
        error: "Invalid boarding or dropping point for this route.",
      };
    }

    let existingAdminHold: typeof adminSeatHolds.$inferSelect | null = null;
    if (input.adminHoldId) {
      const holdRows = await tx
        .select()
        .from(adminSeatHolds)
        .where(eq(adminSeatHolds.id, input.adminHoldId))
        .for("update");
      existingAdminHold = holdRows[0] ?? null;
      if (!existingAdminHold || existingAdminHold.status !== "ACTIVE") {
        return {
          ok: false as const,
          error: "Selected admin hold is no longer active.",
        };
      }
    }

    const heldSeatSet = new Set(existingAdminHold?.seatIds ?? []);

    const lockedSeats = await tx
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, input.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
        ),
      )
      .orderBy(asc(tripSeats.id))
      .for("update");

    if (lockedSeats.length !== uniqueSeatIds.length) {
      return {
        ok: false as const,
        error: "One or more selected seats could not be found.",
      };
    }

    // Seats must be AVAILABLE, or BLOCKED belonging to the adminHoldId being converted
    const badSeats = lockedSeats.filter((s) => {
      if (s.status === "AVAILABLE") return false;
      if (s.status === "BLOCKED" && heldSeatSet.has(s.id)) return false;
      return true;
    });
    if (badSeats.length > 0) {
      return {
        ok: false as const,
        error: `Seat(s) ${badSeats.map((s) => s.seatNumber).join(", ")} are already booked or held.`,
      };
    }

    const seatById = new Map(lockedSeats.map((s) => [s.id, s]));
    const baseFareTotalPaise = lockedSeats.reduce(
      (sum, s) => sum + s.seatFarePaise,
      0,
    );
    const totalAmountPaise = input.collectedAmountPaise;
    const pnr = generatePnr(now);
    const customerEmail =
      input.customerEmail?.trim() || SITE_CONFIG.supportEmail;

    const [booking] = await tx
      .insert(bookings)
      .values({
        pnr,
        idempotencyKey,
        holdId: null,
        tripId: input.tripId,
        boardingStopId: input.boardingStopId,
        droppingStopId: input.droppingStopId,
        channel: "ADMIN_DESK",
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail,
        brokerId: null,
        bookedByUserId: adminUserId,
        baseFareTotalPaise,
        pricingAdjustmentPaise: totalAmountPaise - baseFareTotalPaise,
        gstPaise: 0,
        totalAmountPaise,
        appliedPricingRules: [
          {
            ruleId: null,
            name: `Admin Desk Booking (${input.paymentMethod})${input.note ? ` — ${input.note}` : ""}`,
            ruleType: "FLAT_ADJUSTMENT" as const,
            priority: 99999,
            multiplierBps: 0,
            flatAdjustmentPaise: totalAmountPaise - baseFareTotalPaise,
            deltaPaise: totalAmountPaise - baseFareTotalPaise,
          },
        ],
        brokerCommissionRateBps: null,
        brokerCommissionPaise: null,
        status: "CONFIRMED",
      })
      .returning();

    if (!booking) {
      throw new Error("Failed to insert admin booking.");
    }

    const perSeatBase = Math.max(
      1,
      Math.floor(totalAmountPaise / input.passengers.length),
    );
    const remainder = Math.max(
      0,
      totalAmountPaise - perSeatBase * input.passengers.length,
    );

    await tx.insert(bookingSeats).values(
      input.passengers.map((pax, index) => ({
        bookingId: booking.id,
        tripId: input.tripId,
        tripSeatId: pax.tripSeatId,
        seatNumber: seatById.get(pax.tripSeatId)?.seatNumber ?? pax.seatNumber,
        passengerName: pax.passengerName,
        passengerAge: pax.passengerAge,
        passengerGender: pax.passengerGender,
        farePaise: perSeatBase + (index === 0 ? remainder : 0),
        isActive: true,
      })),
    );

    await tx
      .update(tripSeats)
      .set({
        status: "BOOKED",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(
        and(
          eq(tripSeats.tripId, input.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
        ),
      );

    const gatewayName = `ADMIN_${input.paymentMethod}`;
    const paymentRef =
      input.paymentReference?.trim() || `${gatewayName}_${pnr}`;

    await tx.insert(payments).values({
      bookingId: booking.id,
      idempotencyKey: `pay_${idempotencyKey}`,
      gatewayName,
      gatewayOrderId: `desk_ord_${pnr}`,
      gatewayPaymentId: paymentRef,
      amountPaise: totalAmountPaise,
      currency: SITE_CONFIG.currency,
      status: "CAPTURED",
      capturedAt: now,
    });

    if (existingAdminHold) {
      const remainingIds = (existingAdminHold.seatIds ?? []).filter(
        (id) => !uniqueSeatIds.includes(id),
      );
      if (remainingIds.length === 0) {
        await tx
          .update(adminSeatHolds)
          .set({
            status: "CONVERTED",
            bookingId: booking.id,
            updatedAt: now,
          })
          .where(eq(adminSeatHolds.id, existingAdminHold.id));
      } else {
        const remainingSeatRows = await tx
          .select({ id: tripSeats.id, seatNumber: tripSeats.seatNumber })
          .from(tripSeats)
          .where(inArray(tripSeats.id, remainingIds));
        await tx
          .update(adminSeatHolds)
          .set({
            seatIds: remainingSeatRows.map((s) => s.id),
            seatNumbers: remainingSeatRows.map((s) => s.seatNumber),
            updatedAt: now,
          })
          .where(eq(adminSeatHolds.id, existingAdminHold.id));
      }
    }

    const seatList = lockedSeats.map((s) => s.seatNumber);

    await tx.insert(auditLogs).values({
      actorUserId: adminUserId,
      actorRole: "ADMIN",
      entityType: "BOOKING",
      entityId: booking.id,
      action: "ADMIN_DIRECT_BOOKING_CREATED",
      beforeState: existingAdminHold
        ? { adminHoldId: existingAdminHold.id }
        : null,
      afterState: {
        pnr,
        seats: seatList,
        paymentMethod: input.paymentMethod,
        paymentRef,
        totalAmountPaise,
      },
      reason: `Admin Desk Booking (${input.paymentMethod}) for ${input.customerName} — Seats ${seatList.join(", ")}`,
    });

    if (input.customerEmail?.trim()) {
      await enqueueNotification(tx, {
        eventType: "BOOKING_CONFIRMED",
        channel: "EMAIL",
        recipient: input.customerEmail.trim(),
        subject: `Booking Confirmed — Seats ${seatList.join(", ")} (${SITE_CONFIG.brandName})`,
        payload: {
          customerName: input.customerName,
          routeName: tripRow.route.nameEn,
          departureTimeIso: tripRow.trip.departureTime.toISOString(),
          boardingPoint: boardingStop.stopNameEn,
          seats: seatList,
          totalAmountPaise,
        },
      });
    }

    return {
      ok: true as const,
      bookingId: booking.id,
      pnr,
      phone: input.customerPhone,
      seats: seatList,
      hasEmail: Boolean(input.customerEmail?.trim()),
    };
  });

  if (!txResult.ok) {
    return txResult;
  }

  if (txResult.hasEmail) {
    await dispatchOutboxBatch(db, { limit: 10 }).catch(() => undefined);
  }

  return {
    ok: true,
    bookingId: txResult.bookingId,
    pnr: txResult.pnr,
    phone: txResult.phone,
    seats: txResult.seats,
  };
}
