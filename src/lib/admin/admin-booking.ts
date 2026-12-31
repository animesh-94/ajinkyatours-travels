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
import {
  ADMIN_FRONT_QUOTA_TOKEN,
  isDefaultAdminFrontQuotaSeat,
} from "@/lib/fleet/seat-layouts";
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

export const adminToggleQuotaSeatsSchema = z.object({
  tripId: z.string().uuid(),
  seatIds: z.array(z.string().uuid()).min(1, "Select at least 1 seat").max(60),
  mode: z.enum(["MAKE_PUBLIC", "MAKE_ADMIN_ONLY"]),
});

export const adminCreateOnDemandBusSchema = z.object({
  mode: z.enum(["ADDITIONAL_SERVICE", "DIRECT_FULL_BUS", "HOLD_WHOLE_BUS"]),
  routeId: z.string().uuid("Select a tour route"),
  vehicleId: z.string().uuid("Select a bus / room package"),
  departureDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid departure date"),
  departureTimeIst: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Select a valid departure time")
    .default("04:45"),
  durationHours: z.coerce.number().int().min(12).max(168),
  baseFarePaise: z
    .number()
    .int()
    .min(10000, "Per-seat fare must be at least ₹100"),
  openAllSeatsPublic: z.boolean().default(true),
  groupLabel: z.string().trim().max(120).optional().or(z.literal("")),
  customerName: z.string().trim().max(80).optional().or(z.literal("")),
  customerPhone: z.string().trim().max(20).optional().or(z.literal("")),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  boardingStopId: z.string().uuid().optional().or(z.literal("")),
  droppingStopId: z.string().uuid().optional().or(z.literal("")),
  paymentMethod: z.enum(ADMIN_PAYMENT_METHODS).optional(),
  paymentReference: z.string().trim().max(100).optional().or(z.literal("")),
  collectedAmountPaise: z.number().int().min(100).optional(),
  note: z.string().trim().max(300).optional().or(z.literal("")),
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
  adminQuotaSeats: number;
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
  isAdminQuotaBlocked: boolean;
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

  const officialRouteCodes = [
    "MUM-ASHTA-01",
    "MUM-SHASTROKTA-01",
    "MUM-ASHTA-2D",
  ];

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
      .where(
        and(
          eq(trips.status, "SCHEDULED"),
          gte(trips.departureTime, now),
          inArray(routes.code, officialRouteCodes),
          eq(vehicles.vehicleType, "LUXURY_BUS"),
        ),
      )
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
            heldByToken: tripSeats.heldByToken,
          })
          .from(tripSeats)
          .where(inArray(tripSeats.tripId, tripIds))
      : [];

  const countsByTrip = new Map<
    string,
    {
      available: number;
      booked: number;
      blocked: number;
      quota: number;
      held: number;
    }
  >();
  for (const s of seatStatusRows) {
    const c = countsByTrip.get(s.tripId) ?? {
      available: 0,
      booked: 0,
      blocked: 0,
      quota: 0,
      held: 0,
    };
    if (s.status === "AVAILABLE") c.available += 1;
    else if (s.status === "BOOKED") c.booked += 1;
    else if (s.status === "BLOCKED") {
      if (s.heldByToken === ADMIN_FRONT_QUOTA_TOKEN) c.quota += 1;
      else c.blocked += 1;
    } else if (s.status === "HELD") c.held += 1;
    countsByTrip.set(s.tripId, c);
  }

  return {
    trips: tripRows.map((r) => {
      const c = countsByTrip.get(r.trip.id) ?? {
        available: 0,
        booked: 0,
        blocked: 0,
        quota: 0,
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
        adminQuotaSeats: c.quota,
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
      const isAdminQuotaBlocked =
        s.status === "BLOCKED" && s.heldByToken === ADMIN_FRONT_QUOTA_TOKEN;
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
        isAdminQuotaBlocked,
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

    const unavailable = lockedSeats.filter(
      (s) =>
        s.status !== "AVAILABLE" &&
        !(s.status === "BLOCKED" && s.heldByToken === ADMIN_FRONT_QUOTA_TOKEN),
    );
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

    // Seats must be AVAILABLE, admin-only front quota (vacant for admin),
    // or BLOCKED belonging to the adminHoldId being converted
    const badSeats = lockedSeats.filter((s) => {
      if (s.status === "AVAILABLE") return false;
      if (s.status === "BLOCKED" && s.heldByToken === ADMIN_FRONT_QUOTA_TOKEN) {
        return false;
      }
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

/**
 * Toggles visibility of admin-controlled seats (such as Ashtavinayak 2-Days front
 * seats A–L, 1, 2) between:
 * - MAKE_PUBLIC: status = AVAILABLE (shown as vacant/free globally to all passengers)
 * - MAKE_ADMIN_ONLY: status = BLOCKED + heldByToken = ADMIN_FRONT_QUOTA (shown as
 *   booked/blocked to public passengers, but vacant & bookable in the Admin Panel)
 */
export async function toggleAdminQuotaSeatsVisibility(
  db: Database,
  input: z.infer<typeof adminToggleQuotaSeatsSchema>,
  adminUserId: string,
): Promise<
  | { ok: true; updatedSeatNumbers: string[]; mode: "MAKE_PUBLIC" | "MAKE_ADMIN_ONLY" }
  | { ok: false; error: string }
> {
  const uniqueSeatIds = Array.from(new Set(input.seatIds));
  const now = new Date();

  return db.transaction(async (tx) => {
    await sweepExpiredHolds(tx, input.tripId, now);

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

    if (lockedSeats.length === 0) {
      return { ok: false, error: "No matching seats found on this bus." };
    }

    const eligible =
      input.mode === "MAKE_PUBLIC"
        ? lockedSeats.filter(
            (s) =>
              s.status === "BLOCKED" &&
              s.heldByToken === ADMIN_FRONT_QUOTA_TOKEN,
          )
        : lockedSeats.filter((s) => s.status === "AVAILABLE");

    if (eligible.length === 0) {
      return {
        ok: false,
        error:
          input.mode === "MAKE_PUBLIC"
            ? "Selected seats are already public or booked."
            : "Only currently available (unbooked) seats can be hidden for admin-only control.",
      };
    }

    const eligibleIds = eligible.map((s) => s.id);
    const orderedSeatNumbers = [...eligible]
      .sort((a, b) =>
        a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true }),
      )
      .map((s) => s.seatNumber);

    await tx
      .update(tripSeats)
      .set(
        input.mode === "MAKE_PUBLIC"
          ? {
              status: "AVAILABLE",
              heldByToken: null,
              heldUntil: null,
              version: sql`${tripSeats.version} + 1`,
            }
          : {
              status: "BLOCKED",
              heldByToken: ADMIN_FRONT_QUOTA_TOKEN,
              heldUntil: null,
              version: sql`${tripSeats.version} + 1`,
            },
      )
      .where(
        and(
          eq(tripSeats.tripId, input.tripId),
          inArray(tripSeats.id, eligibleIds),
        ),
      );

    await tx.insert(auditLogs).values({
      actorUserId: adminUserId,
      actorRole: "ADMIN",
      entityType: "TRIP",
      entityId: input.tripId,
      action:
        input.mode === "MAKE_PUBLIC"
          ? "ADMIN_QUOTA_OPENED_PUBLIC"
          : "ADMIN_QUOTA_LOCKED_ADMIN_ONLY",
      beforeState: {
        seats: orderedSeatNumbers,
        visibility: input.mode === "MAKE_PUBLIC" ? "ADMIN_ONLY" : "PUBLIC",
      },
      afterState: {
        seats: orderedSeatNumbers,
        visibility: input.mode === "MAKE_PUBLIC" ? "PUBLIC" : "ADMIN_ONLY",
      },
      reason:
        input.mode === "MAKE_PUBLIC"
          ? `Opened seats to public passengers: ${orderedSeatNumbers.join(", ")}`
          : `Set seats to admin-only vacant control: ${orderedSeatNumbers.join(", ")}`,
    });

    return {
      ok: true,
      updatedSeatNumbers: orderedSeatNumbers,
      mode: input.mode,
    };
  });
}

export interface AdminOnDemandRouteOption {
  id: string;
  code: string;
  nameEn: string;
  durationHours: number;
  boardingStops: Array<{ id: string; labelEn: string }>;
  droppingStops: Array<{ id: string; labelEn: string }>;
}

export interface AdminOnDemandVehicleOption {
  id: string;
  name: string;
  registrationNumber: string;
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  totalSeats: number;
}

export async function getAdminOnDemandCatalog(db: Database): Promise<{
  routes: AdminOnDemandRouteOption[];
  vehicles: AdminOnDemandVehicleOption[];
  upcomingTrips: AdminBookableTripItem[];
}> {
  const officialRouteCodes = [
    "MUM-ASHTA-01",
    "MUM-SHASTROKTA-01",
    "MUM-ASHTA-2D",
  ];
  const [routeRows, stopRows, vehicleRows, bookable] = await Promise.all([
    db
      .select()
      .from(routes)
      .where(
        and(eq(routes.isActive, true), inArray(routes.code, officialRouteCodes)),
      )
      .orderBy(asc(routes.code)),
    db.select().from(routeStops).orderBy(asc(routeStops.stopOrder)),
    db
      .select()
      .from(vehicles)
      .where(
        and(
          eq(vehicles.status, "ACTIVE"),
          eq(vehicles.vehicleType, "LUXURY_BUS"),
        ),
      )
      .orderBy(asc(vehicles.name)),
    listAdminBookableTripsAndHolds(db),
  ]);

  const stopsByRoute = new Map<
    string,
    {
      boarding: Array<{ id: string; labelEn: string }>;
      dropping: Array<{ id: string; labelEn: string }>;
    }
  >();

  for (const s of stopRows) {
    const entry = stopsByRoute.get(s.routeId) ?? {
      boarding: [],
      dropping: [],
    };
    if (s.isBoardingPoint) {
      entry.boarding.push({ id: s.id, labelEn: s.stopNameEn });
    }
    if (s.isDroppingPoint) {
      entry.dropping.push({ id: s.id, labelEn: s.stopNameEn });
    }
    stopsByRoute.set(s.routeId, entry);
  }

  return {
    routes: routeRows.map((r) => {
      const stops = stopsByRoute.get(r.id) ?? { boarding: [], dropping: [] };
      return {
        id: r.id,
        code: r.code,
        nameEn: r.nameEn,
        durationHours: r.durationHours,
        boardingStops: stops.boarding,
        droppingStops: stops.dropping,
      };
    }),
    vehicles: vehicleRows.map((v) => ({
      id: v.id,
      name: v.name,
      registrationNumber: v.registrationNumber,
      acType: v.acType,
      bookingMode: v.bookingMode,
      totalSeats: v.totalSeats,
    })),
    upcomingTrips: bookable.trips,
  };
}

export async function createAdminOnDemandBus(
  db: Database,
  input: z.infer<typeof adminCreateOnDemandBusSchema>,
  adminUserId: string,
): Promise<
  | {
      ok: true;
      mode: "ADDITIONAL_SERVICE" | "DIRECT_FULL_BUS" | "HOLD_WHOLE_BUS";
      tripId: string;
      seatCount: number;
      pnr?: string;
      phone?: string;
      holdId?: string;
    }
  | { ok: false; error: string }
> {
  const departureTime = new Date(
    `${input.departureDate}T${input.departureTimeIst}:00.000+05:30`,
  );
  if (Number.isNaN(departureTime.getTime())) {
    return { ok: false, error: "Invalid departure date or time." };
  }
  const arrivalTime = new Date(
    departureTime.getTime() + input.durationHours * 60 * 60 * 1000,
  );
  const now = new Date();

  if (input.mode === "DIRECT_FULL_BUS" || input.mode === "HOLD_WHOLE_BUS") {
    const phoneCheck = indianPhoneSchema.safeParse(input.customerPhone ?? "");
    if (!phoneCheck.success) {
      return {
        ok: false,
        error: "Enter a valid 10-digit Indian mobile number for the party.",
      };
    }
    if (!input.customerName || input.customerName.trim().length < 2) {
      return { ok: false, error: "Enter contact person / party name." };
    }
  }

  if (input.mode === "DIRECT_FULL_BUS") {
    if (!input.collectedAmountPaise || input.collectedAmountPaise < 100) {
      return { ok: false, error: "Enter collected charter amount (at least ₹1)." };
    }
  }

  const txResult = await db.transaction(async (tx) => {
    const [routeRow] = await tx
      .select()
      .from(routes)
      .where(eq(routes.id, input.routeId))
      .limit(1);
    if (!routeRow) {
      return { ok: false as const, error: "Selected tour route was not found." };
    }

    const [vehicleRow] = await tx
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, input.vehicleId))
      .limit(1);
    if (!vehicleRow || vehicleRow.status !== "ACTIVE") {
      return {
        ok: false as const,
        error: "Selected bus is not active.",
      };
    }

    const [createdTrip] = await tx
      .insert(trips)
      .values({
        routeId: routeRow.id,
        vehicleId: vehicleRow.id,
        departureTime,
        arrivalTime,
        baseFarePaise: input.baseFarePaise,
        status: "SCHEDULED",
      })
      .returning({ id: trips.id });

    if (!createdTrip) {
      throw new Error("Failed to create on-demand bus trip.");
    }

    const seatsToInsert = vehicleRow.seatLayout.seats.map((cell) => {
      if (input.mode === "DIRECT_FULL_BUS") {
        return {
          tripId: createdTrip.id,
          seatNumber: cell.seatNumber,
          deck: cell.deck,
          seatType: cell.seatType,
          rowIndex: cell.rowIndex,
          colIndex: cell.colIndex,
          isLadiesOnly: cell.isLadiesOnly,
          seatFarePaise: Math.max(100, input.baseFarePaise + cell.fareDeltaPaise),
          status: "BOOKED" as const,
          heldByToken: null,
          heldUntil: null,
        };
      }
      if (input.mode === "HOLD_WHOLE_BUS") {
        return {
          tripId: createdTrip.id,
          seatNumber: cell.seatNumber,
          deck: cell.deck,
          seatType: cell.seatType,
          rowIndex: cell.rowIndex,
          colIndex: cell.colIndex,
          isLadiesOnly: cell.isLadiesOnly,
          seatFarePaise: Math.max(100, input.baseFarePaise + cell.fareDeltaPaise),
          status: "BLOCKED" as const,
          heldByToken: null,
          heldUntil: null,
        };
      }

      const isAdminQuota =
        !input.openAllSeatsPublic &&
        isDefaultAdminFrontQuotaSeat(routeRow.code, cell.seatNumber);
      return {
        tripId: createdTrip.id,
        seatNumber: cell.seatNumber,
        deck: cell.deck,
        seatType: cell.seatType,
        rowIndex: cell.rowIndex,
        colIndex: cell.colIndex,
        isLadiesOnly: cell.isLadiesOnly,
        seatFarePaise: Math.max(100, input.baseFarePaise + cell.fareDeltaPaise),
        status: isAdminQuota ? ("BLOCKED" as const) : ("AVAILABLE" as const),
        heldByToken: isAdminQuota ? ADMIN_FRONT_QUOTA_TOKEN : null,
        heldUntil: null,
      };
    });

    const insertedSeats = await tx
      .insert(tripSeats)
      .values(seatsToInsert)
      .returning({
        id: tripSeats.id,
        seatNumber: tripSeats.seatNumber,
        seatFarePaise: tripSeats.seatFarePaise,
      });

    const orderedSeats = [...insertedSeats].sort((a, b) =>
      a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true }),
    );

    if (input.mode === "ADDITIONAL_SERVICE") {
      await tx.insert(auditLogs).values({
        actorUserId: adminUserId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: createdTrip.id,
        action: "ON_DEMAND_BUS_ADDED",
        beforeState: null,
        afterState: {
          routeCode: routeRow.code,
          departureTimeIso: departureTime.toISOString(),
          baseFarePaise: input.baseFarePaise,
          seatCount: orderedSeats.length,
        },
        reason: input.note?.trim() || "Additional on-demand bus service added",
      });

      return {
        ok: true as const,
        mode: "ADDITIONAL_SERVICE" as const,
        tripId: createdTrip.id,
        seatCount: orderedSeats.length,
        hasEmail: false,
      };
    }

    if (input.mode === "HOLD_WHOLE_BUS") {
      const label =
        input.groupLabel?.trim() ||
        `On-Demand Full Bus — ${input.customerName!.trim()}`;
      const [hold] = await tx
        .insert(adminSeatHolds)
        .values({
          tripId: createdTrip.id,
          groupLabel: label,
          contactName: input.customerName!.trim(),
          contactPhone: input.customerPhone!.trim(),
          contactEmail: input.customerEmail?.trim() || null,
          note: input.note?.trim() || "On-demand extra bus reserved by Admin",
          seatIds: orderedSeats.map((s) => s.id),
          seatNumbers: orderedSeats.map((s) => s.seatNumber),
          status: "ACTIVE",
          createdByUserId: adminUserId,
        })
        .returning({ id: adminSeatHolds.id });

      await tx.insert(auditLogs).values({
        actorUserId: adminUserId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: createdTrip.id,
        action: "ON_DEMAND_BUS_HELD",
        beforeState: null,
        afterState: {
          holdId: hold?.id,
          groupLabel: label,
          seatCount: orderedSeats.length,
        },
        reason: `On-demand bus created & held for ${label}`,
      });

      return {
        ok: true as const,
        mode: "HOLD_WHOLE_BUS" as const,
        tripId: createdTrip.id,
        holdId: hold?.id,
        seatCount: orderedSeats.length,
        hasEmail: false,
      };
    }

    // DIRECT_FULL_BUS
    const routeStopList = await tx
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, routeRow.id))
      .orderBy(asc(routeStops.stopOrder));

    const boardingStop =
      routeStopList.find(
        (s) => s.id === input.boardingStopId && s.isBoardingPoint,
      ) ?? routeStopList.find((s) => s.isBoardingPoint);
    const droppingStop =
      routeStopList.find(
        (s) => s.id === input.droppingStopId && s.isDroppingPoint,
      ) ?? routeStopList.find((s) => s.isDroppingPoint);

    if (!boardingStop || !droppingStop) {
      return {
        ok: false as const,
        error: "Boarding or dropping stop is missing for this route.",
      };
    }

    const pnr = generatePnr(now);
    const idempotencyKey = `ondemand_${crypto.randomUUID()}`;
    const customerName = input.customerName!.trim();
    const customerPhone = input.customerPhone!.trim();
    const customerEmail =
      input.customerEmail?.trim() || SITE_CONFIG.supportEmail;
    const baseFareTotalPaise = orderedSeats.reduce(
      (sum, s) => sum + s.seatFarePaise,
      0,
    );
    const totalAmountPaise = input.collectedAmountPaise!;
    const payMethod = input.paymentMethod ?? "CASH";
    const groupTitle = input.groupLabel?.trim() || customerName;

    const [booking] = await tx
      .insert(bookings)
      .values({
        pnr,
        idempotencyKey,
        holdId: null,
        tripId: createdTrip.id,
        boardingStopId: boardingStop.id,
        droppingStopId: droppingStop.id,
        channel: "ADMIN_DESK",
        customerName,
        customerPhone,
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
            name: `On-Demand Full Bus (${payMethod})${input.note ? ` — ${input.note}` : ""}`,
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
      throw new Error("Failed to insert direct full-bus booking.");
    }

    const perSeatPaise = Math.floor(totalAmountPaise / orderedSeats.length);
    const remainder = totalAmountPaise % orderedSeats.length;

    await tx.insert(bookingSeats).values(
      orderedSeats.map((seat, idx) => ({
        bookingId: booking.id,
        tripId: createdTrip.id,
        tripSeatId: seat.id,
        seatNumber: seat.seatNumber,
        passengerName:
          idx === 0 ? customerName : `${groupTitle} (Seat ${seat.seatNumber})`,
        passengerAge: 35,
        passengerGender: "MALE" as const,
        farePaise: perSeatPaise + (idx === 0 ? remainder : 0),
        isActive: true,
      })),
    );

    await tx.insert(payments).values({
      bookingId: booking.id,
      idempotencyKey: `pay_${idempotencyKey}`,
      gatewayName: `ADMIN_${payMethod}`,
      gatewayOrderId: `ONDEMAND_${pnr}`,
      gatewayPaymentId:
        input.paymentReference?.trim() || `ONDEMAND_${payMethod}_${pnr}`,
      amountPaise: totalAmountPaise,
      currency: SITE_CONFIG.currency,
      status: "CAPTURED",
      capturedAt: now,
    });

    await tx.insert(auditLogs).values({
      actorUserId: adminUserId,
      actorRole: "ADMIN",
      entityType: "BOOKING",
      entityId: booking.id,
      action: "ON_DEMAND_FULL_BUS_BOOKED",
      beforeState: null,
      afterState: {
        tripId: createdTrip.id,
        pnr,
        groupLabel: groupTitle,
        paymentMethod: payMethod,
        totalAmountPaise,
        seatCount: orderedSeats.length,
      },
      reason: `On-demand full bus booked directly (${payMethod}) for ${groupTitle}`,
    });

    if (input.customerEmail?.trim()) {
      await enqueueNotification(tx, {
        eventType: "BOOKING_CONFIRMED",
        channel: "EMAIL",
        recipient: customerEmail,
        subject: `Full Bus Booking Confirmed — ${routeRow.nameEn}`,
        payload: {
          pnr,
          customerName,
          routeName: routeRow.nameEn,
          departureTimeIso: departureTime.toISOString(),
          boardingPoint: boardingStop.stopNameEn,
          seats: orderedSeats.map((s) => s.seatNumber),
          totalAmountPaise,
        },
      });
    }

    return {
      ok: true as const,
      mode: "DIRECT_FULL_BUS" as const,
      tripId: createdTrip.id,
      pnr,
      phone: customerPhone,
      seatCount: orderedSeats.length,
      hasEmail: Boolean(input.customerEmail?.trim()),
    };
  });

  if (!txResult.ok) return txResult;

  if (txResult.hasEmail) {
    await dispatchOutboxBatch(db, { limit: 10 }).catch(() => undefined);
  }

  return {
    ok: true,
    mode: txResult.mode,
    tripId: txResult.tripId,
    seatCount: txResult.seatCount,
    pnr: "pnr" in txResult ? txResult.pnr : undefined,
    phone: "phone" in txResult ? txResult.phone : undefined,
    holdId: "holdId" in txResult ? txResult.holdId : undefined,
  };
}
