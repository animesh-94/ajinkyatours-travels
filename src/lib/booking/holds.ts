import crypto from "node:crypto";
import { and, asc, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  bookings,
  bookingSeats,
  routes,
  routeStops,
  seatHolds,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import type { AppliedPricingRuleSnapshot } from "@/db/types";
import { logInfo } from "@/lib/logger";
import { calculateTripFare } from "@/lib/pricing/engine";
import { loadPricingConfig } from "@/lib/pricing/load-rules";
import {
  formatPassengerMixLabel,
  resolvePassengerTariff,
} from "./passenger-pricing";

type DbOrTx = Pick<Database, "select" | "insert" | "update">;

export async function sweepExpiredHolds(
  dbOrTx: DbOrTx,
  tripId?: string,
  now = new Date(),
): Promise<{ releasedSeats: number }> {
  const seatCondition = tripId
    ? and(
        eq(tripSeats.tripId, tripId),
        eq(tripSeats.status, "HELD"),
        lte(tripSeats.heldUntil, now),
      )
    : and(eq(tripSeats.status, "HELD"), lte(tripSeats.heldUntil, now));

  const released = await dbOrTx
    .update(tripSeats)
    .set({
      status: "AVAILABLE",
      heldByToken: null,
      heldUntil: null,
      version: sql`${tripSeats.version} + 1`,
    })
    .where(seatCondition)
    .returning({ id: tripSeats.id });

  const holdCondition = tripId
    ? and(
        eq(seatHolds.tripId, tripId),
        isNull(seatHolds.releasedAt),
        lte(seatHolds.expiresAt, now),
      )
    : and(isNull(seatHolds.releasedAt), lte(seatHolds.expiresAt, now));

  const expiredHolds = await dbOrTx
    .update(seatHolds)
    .set({ releasedAt: now })
    .where(holdCondition)
    .returning({ id: seatHolds.id });

  if (expiredHolds.length > 0) {
    const expiredHoldIds = expiredHolds.map((h) => h.id);
    const abandonedPendingBookings = await dbOrTx
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          inArray(bookings.holdId, expiredHoldIds),
          eq(bookings.status, "PENDING_PAYMENT"),
        ),
      );

    if (abandonedPendingBookings.length > 0) {
      await dbOrTx
        .update(bookingSeats)
        .set({ isActive: false })
        .where(
          inArray(
            bookingSeats.bookingId,
            abandonedPendingBookings.map((b) => b.id),
          ),
        );
    }
  }

  if (released.length > 0) {
    logInfo("holds_swept", {
      tripId,
      releasedSeats: released.length,
    });
  }

  return { releasedSeats: released.length };
}

export interface AcquireHoldParams {
  tripId: string;
  seatIds: string[];
  boardingStopId: string;
  droppingStopId: string;
  quotedTotalPaise?: number;
  adultCount?: number;
  childWithSeatCount?: number;
  childWithoutSeatCount?: number;
  createdByUserId?: string | null;
}

export type AcquireHoldOutcome =
  | {
      ok: true;
      holdToken: string;
      expiresAtIso: string;
      quotedTotalPaise: number;
    }
  | {
      ok: false;
      code:
        | "TRIP_UNAVAILABLE"
        | "INVALID_STOPS"
        | "SEAT_CONFLICT"
        | "FULL_CAR_REQUIRED"
        | "PRICE_CHANGED";
      message: string;
      newTotalPaise?: number;
    };

export async function acquireSeatHold(
  db: Database,
  params: AcquireHoldParams,
): Promise<AcquireHoldOutcome> {
  const pricingConfig = await loadPricingConfig(db);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + SITE_CONFIG.bookingRules.holdDurationSeconds * 1000,
  );
  const uniqueSeatIds = Array.from(new Set(params.seatIds));

  return db.transaction(async (tx) => {
    await sweepExpiredHolds(tx, params.tripId, now);

    const tripRows = await tx
      .select({
        trip: trips,
        route: routes,
        vehicle: vehicles,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(trips.id, params.tripId))
      .limit(1);

    const tripRow = tripRows[0];
    if (
      !tripRow ||
      tripRow.trip.status !== "SCHEDULED" ||
      tripRow.trip.departureTime <= now
    ) {
      return {
        ok: false,
        code: "TRIP_UNAVAILABLE",
        message:
          "This departure is no longer open for booking. Please select another departure.",
      };
    }

    const stops = await tx
      .select()
      .from(routeStops)
      .where(
        and(
          eq(routeStops.routeId, tripRow.trip.routeId),
          inArray(routeStops.id, [
            params.boardingStopId,
            params.droppingStopId,
          ]),
        ),
      );

    const boardingStop = stops.find(
      (s) => s.id === params.boardingStopId && s.isBoardingPoint,
    );
    const droppingStop = stops.find(
      (s) => s.id === params.droppingStopId && s.isDroppingPoint,
    );
    if (!boardingStop || !droppingStop) {
      return {
        ok: false,
        code: "INVALID_STOPS",
        message: "Selected boarding or dropping point is invalid for this route.",
      };
    }

    const allTripSeats = await tx
      .select({ id: tripSeats.id, status: tripSeats.status })
      .from(tripSeats)
      .where(eq(tripSeats.tripId, params.tripId));

    const availableCountBeforeHold = allTripSeats.filter(
      (s) => s.status === "AVAILABLE",
    ).length;

    if (tripRow.vehicle.bookingMode === "FULL_VEHICLE") {
      if (uniqueSeatIds.length !== allTripSeats.length) {
        return {
          ok: false,
          code: "FULL_CAR_REQUIRED",
          message:
            "Private car bookings allocate the full car together. Select the full car option.",
        };
      }
    }

    const lockedSeats = await tx
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, params.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
        ),
      )
      .orderBy(asc(tripSeats.id))
      .for("update");

    if (lockedSeats.length !== uniqueSeatIds.length) {
      return {
        ok: false,
        code: "SEAT_CONFLICT",
        message: "One or more selected seats do not exist on this trip.",
      };
    }

    const unavailable = lockedSeats.filter((s) => s.status !== "AVAILABLE");
    if (unavailable.length > 0) {
      return {
        ok: false,
        code: "SEAT_CONFLICT",
        message:
          "One or more selected seats were just held or booked by another traveller. Please choose different seats.",
      };
    }

    let quotedSubtotalPaise = 0;
    let quotedGstPaise = 0;
    let quotedTotalPaise = 0;
    let appliedPricingRules: AppliedPricingRuleSnapshot[] = [];

    if (tripRow.vehicle.bookingMode === "FULL_VEHICLE") {
      const fare = calculateTripFare({
        baseFarePaise: tripRow.trip.baseFarePaise,
        routeId: tripRow.trip.routeId,
        vehicleType: tripRow.vehicle.vehicleType,
        totalSeats: tripRow.vehicle.totalSeats,
        availableSeats: availableCountBeforeHold,
        departureTime: tripRow.trip.departureTime,
        evaluatedAt: now,
        maxMultiplierBps: pricingConfig.maxMultiplierBps,
        gstRateBps: pricingConfig.gstRateBps,
        rules: pricingConfig.rules,
      });
      quotedSubtotalPaise = fare.subtotalBeforeGstPaise;
      quotedGstPaise = fare.gstPaise;
      quotedTotalPaise = fare.finalInclusivePaise;
      appliedPricingRules = fare.appliedRules;
    } else {
      const tariff = resolvePassengerTariff(
        tripRow.route.code,
        tripRow.vehicle.name,
        tripRow.trip.baseFarePaise,
      );

      const requestedChildWithSeat =
        tariff.childWithSeatBasePaise !== null
          ? Math.max(0, params.childWithSeatCount ?? 0)
          : 0;
      const requestedChildWithoutSeat =
        tariff.childWithoutSeatBasePaise !== null
          ? Math.max(0, Math.min(4, params.childWithoutSeatCount ?? 0))
          : 0;
      const requestedAdults =
        params.adultCount !== undefined
          ? params.adultCount
          : Math.max(1, lockedSeats.length - requestedChildWithSeat);

      const hasValidMix =
        requestedAdults >= 1 &&
        requestedAdults + requestedChildWithSeat === lockedSeats.length;

      const effectiveChildWithSeat = hasValidMix ? requestedChildWithSeat : 0;
      const effectiveAdults = lockedSeats.length - effectiveChildWithSeat;

      // Compute total base across all selected seats (adults + children with seat) + children without seat
      let combinedBasePaise = 0;
      lockedSeats.forEach((seat, idx) => {
        const isChildSeat = idx >= effectiveAdults;
        if (isChildSeat && tariff.childWithSeatBasePaise !== null) {
          combinedBasePaise += tariff.childWithSeatBasePaise;
        } else {
          combinedBasePaise += seat.seatFarePaise;
        }
      });

      if (
        requestedChildWithoutSeat > 0 &&
        tariff.childWithoutSeatBasePaise !== null
      ) {
        combinedBasePaise +=
          requestedChildWithoutSeat * tariff.childWithoutSeatBasePaise;
      }

      const combinedFare = calculateTripFare({
        baseFarePaise: combinedBasePaise,
        routeId: tripRow.trip.routeId,
        vehicleType: tripRow.vehicle.vehicleType,
        totalSeats: tripRow.vehicle.totalSeats,
        availableSeats: availableCountBeforeHold,
        departureTime: tripRow.trip.departureTime,
        evaluatedAt: now,
        maxMultiplierBps: pricingConfig.maxMultiplierBps,
        gstRateBps: pricingConfig.gstRateBps,
        rules: pricingConfig.rules,
      });

      quotedSubtotalPaise = combinedFare.subtotalBeforeGstPaise;
      quotedGstPaise = combinedFare.gstPaise;
      quotedTotalPaise = combinedFare.finalInclusivePaise;
      appliedPricingRules = [...combinedFare.appliedRules];

      if (effectiveChildWithSeat > 0 || requestedChildWithoutSeat > 0) {
        appliedPricingRules.push({
          ruleId: null,
          name: `Travellers: ${formatPassengerMixLabel(
            effectiveAdults,
            effectiveChildWithSeat,
            requestedChildWithoutSeat,
          )}`,
          ruleType: "FLAT_ADJUSTMENT",
          priority: 99998,
          multiplierBps: 0,
          flatAdjustmentPaise:
            requestedChildWithoutSeat *
            (tariff.childWithoutSeatBasePaise ?? 0),
          deltaPaise: 0,
        });
      }
    }

    if (
      params.quotedTotalPaise !== undefined &&
      params.quotedTotalPaise !== quotedTotalPaise
    ) {
      return {
        ok: false,
        code: "PRICE_CHANGED",
        message:
          "The fare updated while you were selecting seats. Review the updated price and try holding again.",
        newTotalPaise: quotedTotalPaise,
      };
    }

    const holdToken = crypto.randomBytes(24).toString("hex");

    await tx
      .update(tripSeats)
      .set({
        status: "HELD",
        heldByToken: holdToken,
        heldUntil: expiresAt,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(
        and(
          eq(tripSeats.tripId, params.tripId),
          inArray(tripSeats.id, uniqueSeatIds),
          eq(tripSeats.status, "AVAILABLE"),
        ),
      );

    await tx.insert(seatHolds).values({
      holdToken,
      tripId: params.tripId,
      boardingStopId: params.boardingStopId,
      droppingStopId: params.droppingStopId,
      quotedSubtotalPaise,
      quotedGstPaise,
      quotedTotalPaise,
      appliedPricingRules,
      expiresAt,
      createdByUserId: params.createdByUserId ?? null,
    });

    return {
      ok: true,
      holdToken,
      expiresAtIso: expiresAt.toISOString(),
      quotedTotalPaise,
    };
  });
}

export async function releaseHoldByToken(
  db: Database,
  holdToken: string,
): Promise<{ released: boolean }> {
  const now = new Date();
  return db.transaction(async (tx) => {
    const releasedSeats = await tx
      .update(tripSeats)
      .set({
        status: "AVAILABLE",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(
        and(
          eq(tripSeats.heldByToken, holdToken),
          eq(tripSeats.status, "HELD"),
        ),
      )
      .returning({ id: tripSeats.id });

    const releasedHolds = await tx
      .update(seatHolds)
      .set({ releasedAt: now })
      .where(
        and(
          eq(seatHolds.holdToken, holdToken),
          isNull(seatHolds.releasedAt),
        ),
      )
      .returning({ id: seatHolds.id });

    if (releasedHolds.length > 0) {
      const pendingForHold = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            inArray(
              bookings.holdId,
              releasedHolds.map((h) => h.id),
            ),
            eq(bookings.status, "PENDING_PAYMENT"),
          ),
        );

      if (pendingForHold.length > 0) {
        await tx
          .update(bookingSeats)
          .set({ isActive: false })
          .where(
            inArray(
              bookingSeats.bookingId,
              pendingForHold.map((b) => b.id),
            ),
          );
      }
    }

    return { released: releasedSeats.length > 0 };
  });
}

