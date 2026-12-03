import { and, eq, inArray, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  auditLogs,
  bookingSeats,
  bookings,
  brokerCommissionLedger,
  payments,
  refunds,
  routes,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { processSingleRefund, type ProcessRefundResult } from "@/lib/booking/refunds";
import {
  dispatchOutboxBatch,
  enqueueNotification,
} from "@/lib/notifications/outbox";
import type { PaymentGateway } from "@/lib/payments/gateway";

export interface PartitionableTrip {
  id: string;
  departureTime: Date;
  status: string;
}

/**
 * Pure date-boundary partitioner:
 * Trips strictly before `effectiveDate` remain untouched;
 * Scheduled/In-Progress trips departing at or after `effectiveDate` are affected.
 */
export function partitionTripsByEffectiveDate<T extends PartitionableTrip>(
  allTrips: T[],
  effectiveDate: Date,
): { affected: T[]; untouched: T[] } {
  const cutoffMs = effectiveDate.getTime();
  const affected: T[] = [];
  const untouched: T[] = [];

  for (const trip of allTrips) {
    const isCancelableStatus =
      trip.status === "SCHEDULED" || trip.status === "IN_PROGRESS";
    if (isCancelableStatus && trip.departureTime.getTime() >= cutoffMs) {
      affected.push(trip);
    } else {
      untouched.push(trip);
    }
  }

  return { affected, untouched };
}

export interface DecommissionAffectedBookingPreview {
  bookingId: string;
  pnr: string;
  tripId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmountPaise: number;
  brokerCommissionPaise: number | null;
  departureTimeIso: string;
  routeName: string;
}

export interface DecommissionPreviewResult {
  vehicleId: string;
  registrationNumber: string;
  vehicleName: string;
  vehicleStatus: "ACTIVE" | "DECOMMISSIONED";
  effectiveDateIso: string;
  affectedTripsCount: number;
  untouchedScheduledTripsCount: number;
  affectedConfirmedBookingsCount: number;
  totalRefundPaise: number;
  totalCommissionReversalPaise: number;
  affectedTrips: Array<{
    tripId: string;
    routeName: string;
    departureTimeIso: string;
    confirmedBookingsCount: number;
  }>;
  affectedBookings: DecommissionAffectedBookingPreview[];
}

export async function previewVehicleDecommission(
  db: Database,
  vehicleId: string,
  effectiveDate: Date,
): Promise<DecommissionPreviewResult> {
  const vehicleRows = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId))
    .limit(1);
  const vehicle = vehicleRows[0];
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const tripRows = await db
    .select({
      id: trips.id,
      departureTime: trips.departureTime,
      status: trips.status,
      routeName: routes.nameEn,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .where(eq(trips.vehicleId, vehicleId));

  const { affected, untouched } = partitionTripsByEffectiveDate(
    tripRows,
    effectiveDate,
  );
  const untouchedScheduledTripsCount = untouched.filter(
    (t) => t.status === "SCHEDULED",
  ).length;

  if (affected.length === 0) {
    return {
      vehicleId: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      vehicleName: vehicle.name,
      vehicleStatus: vehicle.status,
      effectiveDateIso: effectiveDate.toISOString(),
      affectedTripsCount: 0,
      untouchedScheduledTripsCount,
      affectedConfirmedBookingsCount: 0,
      totalRefundPaise: 0,
      totalCommissionReversalPaise: 0,
      affectedTrips: [],
      affectedBookings: [],
    };
  }

  const affectedTripIds = affected.map((t) => t.id);
  const tripMetaMap = new Map(affected.map((t) => [t.id, t]));

  const confirmedBookings = await db
    .select()
    .from(bookings)
    .where(
      and(
        inArray(bookings.tripId, affectedTripIds),
        eq(bookings.status, "CONFIRMED"),
      ),
    );

  const countByTrip = new Map<string, number>();
  let totalRefundPaise = 0;
  let totalCommissionReversalPaise = 0;
  const affectedBookings: DecommissionAffectedBookingPreview[] = [];

  for (const b of confirmedBookings) {
    totalRefundPaise += b.totalAmountPaise;
    if (b.brokerId && b.brokerCommissionPaise && b.brokerCommissionPaise > 0) {
      totalCommissionReversalPaise += b.brokerCommissionPaise;
    }
    countByTrip.set(b.tripId, (countByTrip.get(b.tripId) ?? 0) + 1);

    const meta = tripMetaMap.get(b.tripId);
    affectedBookings.push({
      bookingId: b.id,
      pnr: b.pnr,
      tripId: b.tripId,
      customerName: b.customerName,
      customerEmail: b.customerEmail,
      customerPhone: b.customerPhone,
      totalAmountPaise: b.totalAmountPaise,
      brokerCommissionPaise: b.brokerCommissionPaise,
      departureTimeIso: meta
        ? meta.departureTime.toISOString()
        : effectiveDate.toISOString(),
      routeName: meta?.routeName ?? "Yatra Route",
    });
  }

  return {
    vehicleId: vehicle.id,
    registrationNumber: vehicle.registrationNumber,
    vehicleName: vehicle.name,
    vehicleStatus: vehicle.status,
    effectiveDateIso: effectiveDate.toISOString(),
    affectedTripsCount: affected.length,
    untouchedScheduledTripsCount,
    affectedConfirmedBookingsCount: confirmedBookings.length,
    totalRefundPaise,
    totalCommissionReversalPaise,
    affectedTrips: affected.map((t) => ({
      tripId: t.id,
      routeName: t.routeName,
      departureTimeIso: t.departureTime.toISOString(),
      confirmedBookingsCount: countByTrip.get(t.id) ?? 0,
    })),
    affectedBookings,
  };
}

export interface ExecuteDecommissionInput {
  vehicleId: string;
  effectiveDate: Date;
  confirmationRegNumber: string;
  reason: string;
  adminUserId: string;
}

export interface ExecuteDecommissionResult {
  vehicleId: string;
  registrationNumber: string;
  cancelledTripsCount: number;
  flaggedBookingsCount: number;
  flaggedRefundIds: string[];
  refundResults: ProcessRefundResult[];
}

export async function syncBookingStatusAfterRefund(
  db: Database,
  refundId: string,
): Promise<void> {
  const rows = await db
    .select({
      refundStatus: refunds.status,
      refundReason: refunds.reason,
      bookingId: refunds.bookingId,
    })
    .from(refunds)
    .where(eq(refunds.id, refundId))
    .limit(1);

  const row = rows[0];
  if (
    row &&
    row.refundStatus === "REFUNDED" &&
    row.refundReason === "VEHICLE_DECOMMISSION"
  ) {
    await db
      .update(bookings)
      .set({
        status: "CANCELLED_DECOMMISSION",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, row.bookingId));
  }
}

export async function executeVehicleDecommission(
  db: Database,
  gateway: PaymentGateway,
  input: ExecuteDecommissionInput,
): Promise<ExecuteDecommissionResult> {
  const now = new Date();

  const txResult = await db.transaction(async (tx) => {
    const vehicleRows = await tx
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, input.vehicleId))
      .for("update");
    const vehicle = vehicleRows[0];

    if (!vehicle) {
      throw new Error("Vehicle not found.");
    }
    if (vehicle.status === "DECOMMISSIONED") {
      throw new Error(
        `Vehicle ${vehicle.registrationNumber} is already decommissioned.`,
      );
    }

    const normalizedExpected = vehicle.registrationNumber
      .toUpperCase()
      .replace(/\s+/g, "");
    const normalizedProvided = input.confirmationRegNumber
      .toUpperCase()
      .replace(/\s+/g, "");
    if (normalizedExpected !== normalizedProvided) {
      throw new Error(
        "Registration number confirmation does not match the selected vehicle.",
      );
    }

    await tx
      .update(vehicles)
      .set({
        status: "DECOMMISSIONED",
        decommissionedAt: now,
        decommissionEffectiveDate: input.effectiveDate,
        updatedAt: now,
      })
      .where(eq(vehicles.id, vehicle.id));

    const vehicleTrips = await tx
      .select()
      .from(trips)
      .where(eq(trips.vehicleId, vehicle.id))
      .for("update");

    const { affected } = partitionTripsByEffectiveDate(
      vehicleTrips,
      input.effectiveDate,
    );
    const affectedTripIds = affected.map((t) => t.id);

    const flaggedRefundIds: string[] = [];
    let flaggedBookingsCount = 0;
    let totalRefundPaise = 0;

    if (affectedTripIds.length > 0) {
      await tx
        .update(trips)
        .set({
          status: "CANCELLED",
          cancelledAt: now,
          cancellationReason: input.reason,
          updatedAt: now,
        })
        .where(inArray(trips.id, affectedTripIds));

      await tx
        .update(tripSeats)
        .set({
          status: "BLOCKED",
          heldByToken: null,
          heldUntil: null,
          version: sql`${tripSeats.version} + 1`,
        })
        .where(inArray(tripSeats.tripId, affectedTripIds));

      const pendingBookings = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            inArray(bookings.tripId, affectedTripIds),
            eq(bookings.status, "PENDING_PAYMENT"),
          ),
        )
        .for("update");

      if (pendingBookings.length > 0) {
        const pendingIds = pendingBookings.map((b) => b.id);
        await tx
          .update(bookings)
          .set({
            status: "CANCELLED_DECOMMISSION",
            cancelledAt: now,
            cancellationReason: input.reason,
            updatedAt: now,
          })
          .where(inArray(bookings.id, pendingIds));
      }

      const confirmedBookings = await tx
        .select()
        .from(bookings)
        .where(
          and(
            inArray(bookings.tripId, affectedTripIds),
            eq(bookings.status, "CONFIRMED"),
          ),
        )
        .for("update");

      if (confirmedBookings.length > 0) {
        const confirmedIds = confirmedBookings.map((b) => b.id);
        flaggedBookingsCount = confirmedIds.length;

        await tx
          .update(bookings)
          .set({
            status: "CANCELLATION_FLAGGED",
            cancelledAt: now,
            cancellationReason: input.reason,
            updatedAt: now,
          })
          .where(inArray(bookings.id, confirmedIds));

        await tx
          .update(bookingSeats)
          .set({ isActive: false })
          .where(inArray(bookingSeats.bookingId, confirmedIds));

        const capturedPayments = await tx
          .select()
          .from(payments)
          .where(
            and(
              inArray(payments.bookingId, confirmedIds),
              eq(payments.status, "CAPTURED"),
            ),
          );
        const paymentByBookingId = new Map(
          capturedPayments.map((p) => [p.bookingId, p]),
        );

        for (const booking of confirmedBookings) {
          const payment = paymentByBookingId.get(booking.id);
          const bookingRefundPaise = payment
            ? payment.amountPaise
            : booking.totalAmountPaise;
          totalRefundPaise += bookingRefundPaise;

          if (
            payment?.gatewayName !== "BROKER_WALLET" &&
            booking.brokerId &&
            booking.brokerCommissionPaise &&
            booking.brokerCommissionPaise > 0
          ) {
            await tx
              .insert(brokerCommissionLedger)
              .values({
                brokerId: booking.brokerId,
                bookingId: booking.id,
                entryType: "REVERSED",
                amountPaise: booking.brokerCommissionPaise,
                rateBpsSnapshot: booking.brokerCommissionRateBps ?? null,
                note: `Commission reversed due to vehicle ${vehicle.registrationNumber} decommission`,
                createdByUserId: input.adminUserId,
              })
              .onConflictDoNothing();
          }

          if (payment) {
            const inserted = await tx
              .insert(refunds)
              .values({
                bookingId: booking.id,
                paymentId: payment.id,
                idempotencyKey: `decomm-${booking.id}`,
                amountPaise: bookingRefundPaise,
                reason: "VEHICLE_DECOMMISSION",
                status: "FLAGGED",
                initiatedByUserId: input.adminUserId,
              })
              .onConflictDoNothing()
              .returning({ id: refunds.id });

            if (inserted[0]?.id) {
              flaggedRefundIds.push(inserted[0].id);
            }
          }

          await enqueueNotification(tx, {
            eventType: "BOOKING_CANCELLED_DECOMMISSION",
            channel: "EMAIL",
            recipient: booking.customerEmail,
            subject: `Trip Cancelled & Full Refund Initiated — ${SITE_CONFIG.brandName}`,
            payload: {
              pnr: booking.pnr,
              customerName: booking.customerName,
              reason: input.reason,
              refundAmountPaise: bookingRefundPaise,
            },
          });

          await enqueueNotification(tx, {
            eventType: "BOOKING_CANCELLED_DECOMMISSION",
            channel: "WHATSAPP",
            recipient: booking.customerPhone,
            payload: {
              pnr: booking.pnr,
              customerName: booking.customerName,
              reason: input.reason,
              refundAmountPaise: bookingRefundPaise,
            },
          });
        }
      }
    }

    await tx.insert(auditLogs).values({
      actorUserId: input.adminUserId,
      actorRole: "ADMIN",
      entityType: "VEHICLE",
      entityId: vehicle.id,
      action: "VEHICLE_DECOMMISSIONED",
      beforeState: {
        status: vehicle.status,
        registrationNumber: vehicle.registrationNumber,
      },
      afterState: {
        status: "DECOMMISSIONED",
        effectiveDateIso: input.effectiveDate.toISOString(),
        cancelledTripsCount: affectedTripIds.length,
        flaggedBookingsCount,
        totalRefundPaise,
      },
      reason: input.reason,
    });

    return {
      vehicleId: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      cancelledTripsCount: affectedTripIds.length,
      flaggedBookingsCount,
      flaggedRefundIds,
    };
  });

  const refundResults: ProcessRefundResult[] = [];
  for (const refundId of txResult.flaggedRefundIds) {
    try {
      const res = await processSingleRefund(
        db,
        gateway,
        refundId,
        input.adminUserId,
      );
      if (res.status === "REFUNDED") {
        await syncBookingStatusAfterRefund(db, refundId);
      }
      refundResults.push(res);
    } catch (error) {
      refundResults.push({
        refundId,
        status: "REFUND_FAILED",
        gatewayRefundId: null,
        error:
          error instanceof Error
            ? error.message
            : "Failed to initiate gateway refund.",
      });
    }
  }

  try {
    await dispatchOutboxBatch(db, { limit: 25 });
  } catch {
    // Outbox cron sweeps pending rows on schedule if immediate delivery fails
  }

  return {
    ...txResult,
    refundResults,
  };
}
