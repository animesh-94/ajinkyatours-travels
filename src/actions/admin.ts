"use server";

import { hash } from "bcryptjs";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import {
  auditLogs,
  bookingSeats,
  bookings,
  brokerCommissionLedger,
  brokers,
  payments,
  pricingRules,
  refunds,
  routeStops,
  routes,
  systemSettings,
  tripSeats,
  trips,
  users,
  vehicles,
} from "@/db/schema";
import {
  executeVehicleDecommission,
  previewVehicleDecommission,
  syncBookingStatusAfterRefund,
  type DecommissionPreviewResult,
  type ExecuteDecommissionResult,
} from "@/lib/admin/decommission";
import { ensureUpcomingFridayTrips } from "@/lib/admin/friday-scheduler";
import { requireAdminAction } from "@/lib/auth/guards";
import {
  ADMIN_FRONT_QUOTA_TOKEN,
  isDefaultAdminFrontQuotaSeat,
} from "@/lib/fleet/seat-layouts";
import {
  processSingleRefund,
  type ProcessRefundResult,
} from "@/lib/booking/refunds";
import {
  adjustBrokerWallet,
  reviewWalletTopupRequest,
} from "@/lib/broker/wallet";
import {
  buildPersonalizedDispatchMessage,
  type DispatchBookingRecipient,
} from "@/lib/notifications/bus-dispatch";
import {
  dispatchOutboxBatch,
  enqueueNotification,
} from "@/lib/notifications/outbox";
import { isSmsGatewayConfigured } from "@/lib/notifications/sms-gateway-notifier";
import { isSmtpConfigured } from "@/lib/notifications/smtp-notifier";
import { isWhatsAppCloudConfigured } from "@/lib/notifications/whatsapp-cloud-notifier";
import {
  createRazorpayLinkedAccount,
  getPaymentGateway,
} from "@/lib/payments/razorpay";
import {
  adjustBrokerWalletSchema,
  adminCancelBookingSchema,
  broadcastBusDispatchSchema,
  brokerCommissionOverrideSchema,
  brokerPayoutSchema,
  brokerStatusUpdateSchema,
  createRecurringTripsSchema,
  createStaffUserSchema,
  createTripSchema,
  decommissionConfirmSchema,
  decommissionPreviewSchema,
  deleteVehicleSchema,
  globalCommissionSchema,
  maxSurgeCapSchema,
  provisionBrokerRouteAccountSchema,
  reorderPricingRuleSchema,
  retryRefundSchema,
  reviewBrokerWalletTopupSchema,
  sendTripAlertSchema,
  togglePricingRuleSchema,
  toggleTripSeatBlockSchema,
  toggleUserActiveSchema,
  updateAnnouncementSchema,
  updateBrokerRouteAccountSchema,
  upsertPricingRuleSchema,
  upsertRouteSchema,
  upsertVehicleSchema,
} from "@/lib/validation/admin";

type ActionResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export async function updateBrokerStatusAction(
  input: unknown,
): Promise<ActionResult<{ status: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = brokerStatusUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input.",
      };
    }

    const db = getDb();
    const { brokerId, action, reason } = parsed.data;
    const nextStatus =
      action === "APPROVE"
        ? "APPROVED"
        : action === "REJECT"
          ? "REJECTED"
          : "SUSPENDED";
    const now = new Date();

    const updatedStatus = await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.id, brokerId))
        .for("update");
      const broker = rows[0];
      if (!broker) {
        throw new Error("Broker record not found.");
      }

      const beforeState = {
        status: broker.status,
        rejectionReason: broker.rejectionReason,
        approvedAt: broker.approvedAt?.toISOString() ?? null,
      };

      const nextReason =
        action === "APPROVE" ? null : (reason?.trim() ?? null);

      await tx
        .update(brokers)
        .set({
          status: nextStatus,
          rejectionReason: nextReason,
          approvedAt: action === "APPROVE" ? now : broker.approvedAt,
          approvedBy: action === "APPROVE" ? admin.userId : broker.approvedBy,
          updatedAt: now,
        })
        .where(eq(brokers.id, broker.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: `BROKER_${action}`,
        beforeState,
        afterState: {
          status: nextStatus,
          rejectionReason: nextReason,
        },
        reason: nextReason ?? "Approved by administrator",
      });

      await enqueueNotification(tx, {
        eventType: "BROKER_STATUS_UPDATED",
        channel: "EMAIL",
        recipient: broker.email,
        subject: `Broker Application ${nextStatus} — ${broker.agencyName}`,
        payload: {
          brokerName: broker.agencyName,
          status: nextStatus,
          reason: nextReason ?? undefined,
        },
      });

      return nextStatus;
    });

    try {
      await dispatchOutboxBatch(db, { limit: 10 });
    } catch {
      // Swept by cron on failure
    }

    revalidatePath("/admin");
    revalidatePath("/admin/brokers");
    return { ok: true, status: updatedStatus };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update broker status.",
    };
  }
}

export async function updateBrokerCommissionAction(
  input: unknown,
): Promise<ActionResult<{ commissionRateBps: number | null }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = brokerCommissionOverrideSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid commission rate.",
      };
    }

    const db = getDb();
    const { brokerId, commissionRateBps, reason } = parsed.data;

    await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.id, brokerId))
        .for("update");
      const broker = rows[0];
      if (!broker) {
        throw new Error("Broker not found.");
      }

      const beforeBps = broker.commissionRateBps;
      await tx
        .update(brokers)
        .set({
          commissionRateBps,
          updatedAt: new Date(),
        })
        .where(eq(brokers.id, broker.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: "BROKER_COMMISSION_OVERRIDE_UPDATED",
        beforeState: { commissionRateBps: beforeBps },
        afterState: { commissionRateBps },
        reason,
      });
    });

    revalidatePath("/admin/brokers");
    return { ok: true, commissionRateBps };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update broker commission rate.",
    };
  }
}

export async function updateGlobalCommissionRateAction(
  input: unknown,
): Promise<ActionResult<{ defaultCommissionBps: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = globalCommissionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid default rate.",
      };
    }

    const db = getDb();
    const { defaultCommissionBps } = parsed.data;
    const now = new Date();

    await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, "default_broker_commission_bps"))
        .limit(1);
      const beforeVal =
        existing[0]?.valueInt ??
        SITE_CONFIG.bookingRules.defaultBrokerCommissionBps;

      await tx
        .insert(systemSettings)
        .values({
          key: "default_broker_commission_bps",
          valueInt: defaultCommissionBps,
          updatedBy: admin.userId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            valueInt: defaultCommissionBps,
            updatedBy: admin.userId,
            updatedAt: now,
          },
        });

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "SYSTEM_CONFIG",
        entityId: "default_broker_commission_bps",
        action: "GLOBAL_COMMISSION_UPDATED",
        beforeState: { defaultCommissionBps: beforeVal },
        afterState: { defaultCommissionBps },
        reason: "Updated default broker commission tier",
      });
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker/rates");
    return { ok: true, defaultCommissionBps };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update global commission rate.",
    };
  }
}

export async function recordBrokerPayoutAction(
  input: unknown,
): Promise<ActionResult<{ amountPaise: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = brokerPayoutSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid payout details.",
      };
    }

    const db = getDb();
    const { brokerId, amountPaise, note } = parsed.data;

    await db.transaction(async (tx) => {
      const rows = await tx
        .select({ id: brokers.id, agencyName: brokers.agencyName })
        .from(brokers)
        .where(eq(brokers.id, brokerId))
        .limit(1);
      const broker = rows[0];
      if (!broker) {
        throw new Error("Broker not found.");
      }

      const [entry] = await tx
        .insert(brokerCommissionLedger)
        .values({
          brokerId: broker.id,
          bookingId: null,
          entryType: "PAID",
          amountPaise,
          rateBpsSnapshot: null,
          note,
          createdByUserId: admin.userId,
        })
        .returning({ id: brokerCommissionLedger.id });

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: "BROKER_PAYOUT_RECORDED",
        beforeState: null,
        afterState: {
          ledgerEntryId: entry?.id ?? null,
          amountPaise,
          note,
        },
        reason: note,
      });
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker/ledger");
    return { ok: true, amountPaise };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to record payout.",
    };
  }
}

export async function upsertRouteAction(
  input: unknown,
): Promise<ActionResult<{ routeId: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = upsertRouteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid route details.",
      };
    }

    const db = getDb();
    const data = parsed.data;
    const now = new Date();

    const routeId = await db.transaction(async (tx) => {
      let targetRouteId = data.id;
      let beforeState: Record<string, unknown> | null = null;

      if (targetRouteId) {
        const existing = await tx
          .select()
          .from(routes)
          .where(eq(routes.id, targetRouteId))
          .for("update");
        if (!existing[0]) {
          throw new Error("Route not found.");
        }
        beforeState = {
          code: existing[0].code,
          originCity: existing[0].originCity,
          nameEn: existing[0].nameEn,
          isActive: existing[0].isActive,
        };

        await tx
          .update(routes)
          .set({
            code: data.code.toUpperCase(),
            originCity: data.originCity,
            nameEn: data.nameEn,
            nameMr: data.nameMr,
            descriptionEn: data.descriptionEn,
            descriptionMr: data.descriptionMr,
            durationHours: data.durationHours,
            distanceKm: data.distanceKm,
            isActive: data.isActive,
            updatedAt: now,
          })
          .where(eq(routes.id, targetRouteId));

        await tx.delete(routeStops).where(eq(routeStops.routeId, targetRouteId));
      } else {
        const [inserted] = await tx
          .insert(routes)
          .values({
            code: data.code.toUpperCase(),
            originCity: data.originCity,
            nameEn: data.nameEn,
            nameMr: data.nameMr,
            descriptionEn: data.descriptionEn,
            descriptionMr: data.descriptionMr,
            durationHours: data.durationHours,
            distanceKm: data.distanceKm,
            isActive: data.isActive,
          })
          .returning({ id: routes.id });
        if (!inserted) {
          throw new Error("Failed to insert route.");
        }
        targetRouteId = inserted.id;
      }

      const sortedStops = [...data.stops].sort(
        (a, b) => a.stopOrder - b.stopOrder,
      );
      await tx.insert(routeStops).values(
        sortedStops.map((stop, idx) => ({
          routeId: targetRouteId as string,
          stopOrder: idx + 1,
          cityName: stop.cityName,
          stopNameEn: stop.stopNameEn,
          stopNameMr: stop.stopNameMr,
          templeNameEn: stop.templeNameEn?.trim() || null,
          templeNameMr: stop.templeNameMr?.trim() || null,
          isBoardingPoint: stop.isBoardingPoint,
          isDroppingPoint: stop.isDroppingPoint,
          offsetMinutes: stop.offsetMinutes,
        })),
      );

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "ROUTE",
        entityId: targetRouteId as string,
        action: data.id ? "ROUTE_UPDATED" : "ROUTE_CREATED",
        beforeState,
        afterState: {
          code: data.code.toUpperCase(),
          originCity: data.originCity,
          nameEn: data.nameEn,
          stopsCount: sortedStops.length,
          isActive: data.isActive,
        },
        reason: data.id ? "Route updated via admin panel" : "New route created",
      });

      return targetRouteId as string;
    });

    revalidatePath("/");
    revalidatePath("/admin/fleet");
    return { ok: true, routeId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save route.",
    };
  }
}

export async function upsertVehicleAction(
  input: unknown,
): Promise<ActionResult<{ vehicleId: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = upsertVehicleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid vehicle configuration.",
      };
    }

    const db = getDb();
    const data = parsed.data;
    const totalSeats = data.seatLayout.seats.length;
    const now = new Date();

    const vehicleId = await db.transaction(async (tx) => {
      if (data.id) {
        const existing = await tx
          .select()
          .from(vehicles)
          .where(eq(vehicles.id, data.id))
          .for("update");
        if (!existing[0]) {
          throw new Error("Vehicle not found.");
        }

        const beforeState = {
          registrationNumber: existing[0].registrationNumber,
          name: existing[0].name,
          totalSeats: existing[0].totalSeats,
          status: existing[0].status,
        };

        await tx
          .update(vehicles)
          .set({
            registrationNumber: data.registrationNumber,
            name: data.name,
            vehicleType: data.vehicleType,
            acType: data.acType,
            bookingMode: data.bookingMode,
            includedRooms: data.includedRooms,
            packagePersonCount: data.packagePersonCount,
            totalSeats,
            amenities: data.amenities,
            seatLayout: data.seatLayout,
            updatedAt: now,
          })
          .where(eq(vehicles.id, data.id));

        await tx.insert(auditLogs).values({
          actorUserId: admin.userId,
          actorRole: "ADMIN",
          entityType: "VEHICLE",
          entityId: data.id,
          action: "VEHICLE_UPDATED",
          beforeState,
          afterState: {
            registrationNumber: data.registrationNumber,
            name: data.name,
            totalSeats,
            bookingMode: data.bookingMode,
          },
          reason: "Vehicle updated via admin panel",
        });

        return data.id;
      }

      const [inserted] = await tx
        .insert(vehicles)
        .values({
          registrationNumber: data.registrationNumber,
          name: data.name,
          vehicleType: data.vehicleType,
          acType: data.acType,
          bookingMode: data.bookingMode,
          includedRooms: data.includedRooms,
          packagePersonCount: data.packagePersonCount,
          totalSeats,
          amenities: data.amenities,
          seatLayout: data.seatLayout,
          status: "ACTIVE",
        })
        .returning({ id: vehicles.id });

      if (!inserted) {
        throw new Error("Failed to insert vehicle.");
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "VEHICLE",
        entityId: inserted.id,
        action: "VEHICLE_CREATED",
        beforeState: null,
        afterState: {
          registrationNumber: data.registrationNumber,
          name: data.name,
          vehicleType: data.vehicleType,
          totalSeats,
        },
        reason: "New vehicle added to fleet",
      });

      return inserted.id;
    });

    revalidatePath("/");
    revalidatePath("/admin/fleet");
    revalidatePath("/admin/decommission");
    return { ok: true, vehicleId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save vehicle.",
    };
  }
}

export async function createTripAction(
  input: unknown,
): Promise<ActionResult<{ tripId: string; seatCount: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = createTripSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid trip schedule.",
      };
    }

    const db = getDb();
    const { routeId, vehicleId, departureTimeIso, arrivalTimeIso, baseFarePaise } =
      parsed.data;
    const departureTime = new Date(departureTimeIso);
    const arrivalTime = new Date(arrivalTimeIso);

    const created = await db.transaction(async (tx) => {
      const routeRows = await tx
        .select()
        .from(routes)
        .where(eq(routes.id, routeId))
        .limit(1);
      if (!routeRows[0]) {
        throw new Error("Selected route does not exist.");
      }

      const vehicleRows = await tx
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, vehicleId))
        .for("update");
      const vehicle = vehicleRows[0];
      if (!vehicle) {
        throw new Error("Selected vehicle does not exist.");
      }
      if (vehicle.status !== "ACTIVE") {
        throw new Error(
          `Vehicle ${vehicle.registrationNumber} is ${vehicle.status} and cannot be scheduled.`,
        );
      }

      const [trip] = await tx
        .insert(trips)
        .values({
          routeId,
          vehicleId,
          departureTime,
          arrivalTime,
          baseFarePaise,
          status: "SCHEDULED",
        })
        .returning({ id: trips.id });

      if (!trip) {
        throw new Error("Failed to insert trip.");
      }

      const routeCode = routeRows[0].code;
      const seatsToInsert = vehicle.seatLayout.seats.map((cell) => {
        const isAdminQuota = isDefaultAdminFrontQuotaSeat(
          routeCode,
          cell.seatNumber,
        );
        return {
          tripId: trip.id,
          seatNumber: cell.seatNumber,
          deck: cell.deck,
          seatType: cell.seatType,
          rowIndex: cell.rowIndex,
          colIndex: cell.colIndex,
          isLadiesOnly: cell.isLadiesOnly,
          seatFarePaise: Math.max(100, baseFarePaise + cell.fareDeltaPaise),
          status: isAdminQuota ? ("BLOCKED" as const) : ("AVAILABLE" as const),
          heldByToken: isAdminQuota ? ADMIN_FRONT_QUOTA_TOKEN : null,
          heldUntil: null,
        };
      });

      await tx.insert(tripSeats).values(seatsToInsert);

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: trip.id,
        action: "TRIP_SCHEDULED",
        beforeState: null,
        afterState: {
          routeId,
          vehicleId,
          departureTimeIso: departureTime.toISOString(),
          baseFarePaise,
          seatCount: seatsToInsert.length,
        },
        reason: "Trip scheduled from fleet manager",
      });

      return { tripId: trip.id, seatCount: seatsToInsert.length };
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/fleet");
    return { ok: true, ...created };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create trip.",
    };
  }
}

export async function previewDecommissionAction(
  input: unknown,
): Promise<ActionResult<{ preview: DecommissionPreviewResult }>> {
  try {
    await requireAdminAction();
    const parsed = decommissionPreviewSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid preview request.",
      };
    }

    const effectiveDate = new Date(parsed.data.effectiveDateIso);
    if (Number.isNaN(effectiveDate.getTime())) {
      return { ok: false, error: "Invalid effective date." };
    }

    const db = getDb();
    const preview = await previewVehicleDecommission(
      db,
      parsed.data.vehicleId,
      effectiveDate,
    );
    return { ok: true, preview };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to preview impact.",
    };
  }
}

export async function confirmDecommissionAction(
  input: unknown,
): Promise<ActionResult<{ result: ExecuteDecommissionResult }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = decommissionConfirmSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid decommission confirmation.",
      };
    }

    const effectiveDate = new Date(parsed.data.effectiveDateIso);
    if (Number.isNaN(effectiveDate.getTime())) {
      return { ok: false, error: "Invalid effective date." };
    }

    const db = getDb();
    const gateway = getPaymentGateway();
    const result = await executeVehicleDecommission(db, gateway, {
      vehicleId: parsed.data.vehicleId,
      effectiveDate,
      confirmationRegNumber: parsed.data.confirmationRegNumber,
      reason: parsed.data.reason,
      adminUserId: admin.userId,
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/fleet");
    revalidatePath("/admin/decommission");
    revalidatePath("/broker/ledger");
    revalidatePath("/broker/bookings");
    return { ok: true, result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Decommission failed.",
    };
  }
}

export async function retryRefundAction(
  input: unknown,
): Promise<ActionResult<{ result: ProcessRefundResult }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = retryRefundSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid refund ID.",
      };
    }

    const db = getDb();
    const existingRows = await db
      .select()
      .from(refunds)
      .where(eq(refunds.id, parsed.data.refundId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) {
      return { ok: false, error: "Refund record not found." };
    }

    const gateway = getPaymentGateway();
    const result = await processSingleRefund(
      db,
      gateway,
      parsed.data.refundId,
      admin.userId,
    );

    if (result.status === "REFUNDED") {
      await syncBookingStatusAfterRefund(db, parsed.data.refundId);
    }

    await db.insert(auditLogs).values({
      actorUserId: admin.userId,
      actorRole: "ADMIN",
      entityType: "REFUND",
      entityId: parsed.data.refundId,
      action: "REFUND_RETRY_TRIGGERED",
      beforeState: {
        status: existing.status,
        attemptCount: existing.attemptCount,
      },
      afterState: {
        status: result.status,
        gatewayRefundId: result.gatewayRefundId,
        error: result.error,
      },
      reason: "Manual admin refund retry",
    });

    try {
      await dispatchOutboxBatch(db, { limit: 10 });
    } catch {
      // Swept later by outbox cron
    }

    revalidatePath("/admin");
    revalidatePath("/admin/decommission");
    return { ok: true, result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to retry refund.",
    };
  }
}

export async function upsertPricingRuleAction(
  input: unknown,
): Promise<ActionResult<{ ruleId: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = upsertPricingRuleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid pricing rule.",
      };
    }

    const db = getDb();
    const d = parsed.data;
    const validFrom = d.validFromIso ? new Date(d.validFromIso) : null;
    const validUntil = d.validUntilIso ? new Date(d.validUntilIso) : null;
    const now = new Date();

    const ruleId = await db.transaction(async (tx) => {
      if (d.id) {
        const existing = await tx
          .select()
          .from(pricingRules)
          .where(eq(pricingRules.id, d.id))
          .for("update");
        if (!existing[0]) {
          throw new Error("Pricing rule not found.");
        }

        await tx
          .update(pricingRules)
          .set({
            name: d.name,
            ruleType: d.ruleType,
            isEnabled: d.isEnabled,
            priority: d.priority,
            validFrom,
            validUntil,
            thresholdPct: d.thresholdPct ?? null,
            multiplierBps: d.multiplierBps,
            flatAdjustmentPaise: d.flatAdjustmentPaise,
            appliesToRouteId: d.appliesToRouteId ?? null,
            appliesToVehicleType: d.appliesToVehicleType ?? null,
            updatedAt: now,
          })
          .where(eq(pricingRules.id, d.id));

        await tx.insert(auditLogs).values({
          actorUserId: admin.userId,
          actorRole: "ADMIN",
          entityType: "PRICING_RULE",
          entityId: d.id,
          action: "PRICING_RULE_UPDATED",
          beforeState: {
            name: existing[0].name,
            isEnabled: existing[0].isEnabled,
            priority: existing[0].priority,
            multiplierBps: existing[0].multiplierBps,
            flatAdjustmentPaise: existing[0].flatAdjustmentPaise,
          },
          afterState: {
            name: d.name,
            isEnabled: d.isEnabled,
            priority: d.priority,
            multiplierBps: d.multiplierBps,
            flatAdjustmentPaise: d.flatAdjustmentPaise,
          },
          reason: "Pricing rule edited in admin panel",
        });

        return d.id;
      }

      const [inserted] = await tx
        .insert(pricingRules)
        .values({
          name: d.name,
          ruleType: d.ruleType,
          isEnabled: d.isEnabled,
          priority: d.priority,
          validFrom,
          validUntil,
          thresholdPct: d.thresholdPct ?? null,
          multiplierBps: d.multiplierBps,
          flatAdjustmentPaise: d.flatAdjustmentPaise,
          appliesToRouteId: d.appliesToRouteId ?? null,
          appliesToVehicleType: d.appliesToVehicleType ?? null,
        })
        .returning({ id: pricingRules.id });

      if (!inserted) {
        throw new Error("Failed to insert pricing rule.");
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "PRICING_RULE",
        entityId: inserted.id,
        action: "PRICING_RULE_CREATED",
        beforeState: null,
        afterState: {
          name: d.name,
          ruleType: d.ruleType,
          priority: d.priority,
          multiplierBps: d.multiplierBps,
          flatAdjustmentPaise: d.flatAdjustmentPaise,
        },
        reason: "Pricing rule created in admin panel",
      });

      return inserted.id;
    });

    revalidatePath("/");
    revalidatePath("/admin/pricing");
    return { ok: true, ruleId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save pricing rule.",
    };
  }
}

export async function togglePricingRuleAction(
  input: unknown,
): Promise<ActionResult<{ isEnabled: boolean }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = togglePricingRuleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid rule toggle input." };
    }

    const db = getDb();
    await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(pricingRules)
        .where(eq(pricingRules.id, parsed.data.ruleId))
        .for("update");
      if (!existing[0]) {
        throw new Error("Pricing rule not found.");
      }

      await tx
        .update(pricingRules)
        .set({ isEnabled: parsed.data.isEnabled, updatedAt: new Date() })
        .where(eq(pricingRules.id, parsed.data.ruleId));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "PRICING_RULE",
        entityId: parsed.data.ruleId,
        action: "PRICING_RULE_TOGGLED",
        beforeState: { isEnabled: existing[0].isEnabled },
        afterState: { isEnabled: parsed.data.isEnabled },
        reason: parsed.data.isEnabled ? "Rule enabled" : "Rule disabled",
      });
    });

    revalidatePath("/");
    revalidatePath("/admin/pricing");
    return { ok: true, isEnabled: parsed.data.isEnabled };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to toggle rule.",
    };
  }
}

export async function reorderPricingRulePriorityAction(
  input: unknown,
): Promise<ActionResult<{ priority: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = reorderPricingRuleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid priority value." };
    }

    const db = getDb();
    await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(pricingRules)
        .where(eq(pricingRules.id, parsed.data.ruleId))
        .for("update");
      if (!existing[0]) {
        throw new Error("Pricing rule not found.");
      }

      await tx
        .update(pricingRules)
        .set({ priority: parsed.data.priority, updatedAt: new Date() })
        .where(eq(pricingRules.id, parsed.data.ruleId));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "PRICING_RULE",
        entityId: parsed.data.ruleId,
        action: "PRICING_RULE_PRIORITY_UPDATED",
        beforeState: { priority: existing[0].priority },
        afterState: { priority: parsed.data.priority },
        reason: "Adjusted rule priority order",
      });
    });

    revalidatePath("/");
    revalidatePath("/admin/pricing");
    return { ok: true, priority: parsed.data.priority };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update priority.",
    };
  }
}

export async function updateMaxSurgeCapAction(
  input: unknown,
): Promise<ActionResult<{ maxSurgeMultiplierBps: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = maxSurgeCapSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid max surge cap.",
      };
    }

    const db = getDb();
    const now = new Date();
    const cap = parsed.data.maxSurgeMultiplierBps;

    await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, "max_surge_multiplier_bps"))
        .limit(1);
      const beforeCap =
        existing[0]?.valueInt ??
        SITE_CONFIG.bookingRules.maxSurgeMultiplierBps;

      await tx
        .insert(systemSettings)
        .values({
          key: "max_surge_multiplier_bps",
          valueInt: cap,
          updatedBy: admin.userId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            valueInt: cap,
            updatedBy: admin.userId,
            updatedAt: now,
          },
        });

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "SYSTEM_CONFIG",
        entityId: "max_surge_multiplier_bps",
        action: "MAX_SURGE_CAP_UPDATED",
        beforeState: { maxSurgeMultiplierBps: beforeCap },
        afterState: { maxSurgeMultiplierBps: cap },
        reason: "Updated global surge multiplier ceiling",
      });
    });

    revalidatePath("/");
    revalidatePath("/admin/pricing");
    return { ok: true, maxSurgeMultiplierBps: cap };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update cap.",
    };
  }
}

export async function createRecurringTripsAction(
  input: unknown,
): Promise<ActionResult<{ createdTripsCount: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = createRecurringTripsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid recurring schedule.",
      };
    }

    const db = getDb();
    const {
      routeId,
      vehicleId,
      startDateIst,
      departureTimeIst,
      durationHours,
      daysOfWeek,
      repeatWeeks,
      baseFarePaise,
    } = parsed.data;

    const startAnchor = new Date(`${startDateIst}T${departureTimeIst}:00+05:30`);
    if (Number.isNaN(startAnchor.getTime())) {
      return { ok: false, error: "Invalid start date or time." };
    }

    const allowedDays = new Set(daysOfWeek);
    const totalDays = repeatWeeks * 7;
    const targetDepartures: Date[] = [];

    for (let offset = 0; offset < totalDays; offset++) {
      const candidate = new Date(
        startAnchor.getTime() + offset * 24 * 60 * 60 * 1000,
      );
      const istWeekdayStr = new Intl.DateTimeFormat("en-US", {
        timeZone: SITE_CONFIG.timezone,
        weekday: "short",
      }).format(candidate);
      const weekdayMap: Record<string, number> = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
      };
      const weekdayNum = weekdayMap[istWeekdayStr] ?? candidate.getDay();
      if (allowedDays.has(weekdayNum)) {
        targetDepartures.push(candidate);
      }
    }

    if (targetDepartures.length === 0) {
      return {
        ok: false,
        error: "No matching weekday dates found in the selected window.",
      };
    }

    const createdTripsCount = await db.transaction(async (tx) => {
      const routeRows = await tx
        .select({ id: routes.id })
        .from(routes)
        .where(eq(routes.id, routeId))
        .limit(1);
      if (!routeRows[0]) {
        throw new Error("Selected route not found.");
      }

      const vehicleRows = await tx
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, vehicleId))
        .for("update");
      const vehicle = vehicleRows[0];
      if (!vehicle) {
        throw new Error("Selected vehicle not found.");
      }
      if (vehicle.status !== "ACTIVE") {
        throw new Error(
          `Vehicle ${vehicle.registrationNumber} is ${vehicle.status}.`,
        );
      }

      for (const dep of targetDepartures) {
        const arr = new Date(dep.getTime() + durationHours * 60 * 60 * 1000);
        const [trip] = await tx
          .insert(trips)
          .values({
            routeId,
            vehicleId,
            departureTime: dep,
            arrivalTime: arr,
            baseFarePaise,
            status: "SCHEDULED",
          })
          .returning({ id: trips.id });

        if (!trip) {
          throw new Error("Failed to insert scheduled trip.");
        }

        await tx.insert(tripSeats).values(
          vehicle.seatLayout.seats.map((cell) => ({
            tripId: trip.id,
            seatNumber: cell.seatNumber,
            deck: cell.deck,
            seatType: cell.seatType,
            rowIndex: cell.rowIndex,
            colIndex: cell.colIndex,
            isLadiesOnly: cell.isLadiesOnly,
            seatFarePaise: Math.max(100, baseFarePaise + cell.fareDeltaPaise),
            status: "AVAILABLE" as const,
          })),
        );
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: routeId,
        action: "RECURRING_TRIPS_SCHEDULED",
        beforeState: null,
        afterState: {
          vehicleId,
          createdTripsCount: targetDepartures.length,
          repeatWeeks,
          baseFarePaise,
        },
        reason: "Scheduled recurring departures via admin fleet builder",
      });

      return targetDepartures.length;
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/fleet");
    return { ok: true, createdTripsCount };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to schedule recurring trips.",
    };
  }
}

export async function getTripSeatsForAdminAction(tripId: string): Promise<
  ActionResult<{
    seats: Array<{
      id: string;
      seatNumber: string;
      deck: "LOWER" | "UPPER";
      seatType: "SEATER" | "SLEEPER";
      rowIndex: number;
      colIndex: number;
      isLadiesOnly: boolean;
      status: "AVAILABLE" | "HELD" | "BOOKED" | "BLOCKED";
    }>;
  }>
> {
  try {
    await requireAdminAction();
    if (!tripId) {
      return { ok: false, error: "Missing tripId." };
    }
    const db = getDb();
    const rows = await db
      .select({
        id: tripSeats.id,
        seatNumber: tripSeats.seatNumber,
        deck: tripSeats.deck,
        seatType: tripSeats.seatType,
        rowIndex: tripSeats.rowIndex,
        colIndex: tripSeats.colIndex,
        isLadiesOnly: tripSeats.isLadiesOnly,
        status: tripSeats.status,
      })
      .from(tripSeats)
      .where(eq(tripSeats.tripId, tripId))
      .orderBy(asc(tripSeats.deck), asc(tripSeats.rowIndex), asc(tripSeats.colIndex));

    return { ok: true, seats: rows };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load seats.",
    };
  }
}

export async function toggleTripSeatBlockAction(
  input: unknown,
): Promise<ActionResult<{ status: "AVAILABLE" | "BLOCKED" }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = toggleTripSeatBlockSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid seat toggle request." };
    }

    const db = getDb();
    const nextStatus = parsed.data.block ? "BLOCKED" : "AVAILABLE";

    await db.transaction(async (tx) => {
      const seatRows = await tx
        .select()
        .from(tripSeats)
        .where(
          and(
            eq(tripSeats.id, parsed.data.seatId),
            eq(tripSeats.tripId, parsed.data.tripId),
          ),
        )
        .for("update");

      const seat = seatRows[0];
      if (!seat) {
        throw new Error("Seat not found on this trip.");
      }
      if (seat.status === "BOOKED" || seat.status === "HELD") {
        throw new Error(
          `Seat ${seat.seatNumber} is currently ${seat.status} and cannot be toggled manually.`,
        );
      }

      await tx
        .update(tripSeats)
        .set({
          status: nextStatus,
          version: sql`${tripSeats.version} + 1`,
        })
        .where(eq(tripSeats.id, seat.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: parsed.data.tripId,
        action: parsed.data.block ? "TRIP_SEAT_BLOCKED" : "TRIP_SEAT_UNBLOCKED",
        beforeState: { seatNumber: seat.seatNumber, status: seat.status },
        afterState: { seatNumber: seat.seatNumber, status: nextStatus },
        reason:
          parsed.data.reason?.trim() ||
          (parsed.data.block
            ? "Blocked for offline/counter quota"
            : "Released counter block back to inventory"),
      });
    });

    revalidatePath("/");
    revalidatePath(`/trips/${parsed.data.tripId}`);
    revalidatePath("/admin/fleet");
    return { ok: true, status: nextStatus };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to update seat status.",
    };
  }
}

export async function deleteVehicleAction(
  input: unknown,
): Promise<ActionResult<{ deleted: true }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = deleteVehicleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid vehicle ID." };
    }

    const db = getDb();
    await db.transaction(async (tx) => {
      const vRows = await tx
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, parsed.data.vehicleId))
        .for("update");
      const vehicle = vRows[0];
      if (!vehicle) {
        throw new Error("Vehicle not found.");
      }

      const linkedTrips = await tx
        .select({ id: trips.id })
        .from(trips)
        .where(eq(trips.vehicleId, vehicle.id))
        .limit(1);

      if (linkedTrips.length > 0) {
        throw new Error(
          `Vehicle ${vehicle.registrationNumber} has historical or scheduled trips. Use Decommission & Refunds instead of deleting.`,
        );
      }

      await tx.delete(vehicles).where(eq(vehicles.id, vehicle.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "VEHICLE",
        entityId: vehicle.id,
        action: "VEHICLE_DELETED",
        beforeState: {
          registrationNumber: vehicle.registrationNumber,
          name: vehicle.name,
        },
        afterState: null,
        reason: "Removed unused vehicle with no linked trips",
      });
    });

    revalidatePath("/admin/fleet");
    revalidatePath("/admin/decommission");
    return { ok: true, deleted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete vehicle.",
    };
  }
}

export async function adminCancelBookingAction(
  input: unknown,
): Promise<ActionResult<{ refundAmountPaise: number; refundStatus: string | null }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = adminCancelBookingSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid cancellation input.",
      };
    }

    const db = getDb();
    const now = new Date();
    const { bookingId, cancellationFeePaise, reason } = parsed.data;

    const txOut = await db.transaction(async (tx) => {
      const bRows = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .for("update");
      const booking = bRows[0];
      if (!booking) {
        throw new Error("Booking not found.");
      }
      if (booking.status !== "CONFIRMED") {
        throw new Error(
          `Only CONFIRMED bookings can be cancelled cleanly (current: ${booking.status}).`,
        );
      }
      const capPayments = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.bookingId, booking.id),
            eq(payments.status, "CAPTURED"),
          ),
        )
        .limit(1);
      const capPay = capPayments[0];
      const refundBasePaise =
        capPay?.gatewayName === "BROKER_WALLET"
          ? capPay.amountPaise
          : booking.totalAmountPaise;

      if (cancellationFeePaise > refundBasePaise) {
        throw new Error("Cancellation fee cannot exceed the total paid amount.");
      }

      const refundAmountPaise = refundBasePaise - cancellationFeePaise;

      await tx
        .update(bookings)
        .set({
          status: "CANCELLED_BY_USER",
          cancelledAt: now,
          cancellationReason: reason,
          updatedAt: now,
        })
        .where(eq(bookings.id, booking.id));

      const seatLinks = await tx
        .select({ tripSeatId: bookingSeats.tripSeatId })
        .from(bookingSeats)
        .where(
          and(
            eq(bookingSeats.bookingId, booking.id),
            eq(bookingSeats.isActive, true),
          ),
        );

      await tx
        .update(bookingSeats)
        .set({ isActive: false })
        .where(eq(bookingSeats.bookingId, booking.id));

      if (seatLinks.length > 0) {
        await tx
          .update(tripSeats)
          .set({
            status: "AVAILABLE",
            heldByToken: null,
            heldUntil: null,
            version: sql`${tripSeats.version} + 1`,
          })
          .where(
            inArray(
              tripSeats.id,
              seatLinks.map((s) => s.tripSeatId),
            ),
          );
      }

      if (
        capPay?.gatewayName !== "BROKER_WALLET" &&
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
            note: `Reversed on admin cancellation (${booking.customerName})`,
            createdByUserId: admin.userId,
          })
          .onConflictDoNothing();
      }

      let createdRefundId: string | null = null;
      if (refundAmountPaise > 0 && capPay) {
        const [refInserted] = await tx
          .insert(refunds)
          .values({
            bookingId: booking.id,
            paymentId: capPay.id,
            idempotencyKey: `admin-cancel-${booking.id}`,
            amountPaise: refundAmountPaise,
            reason: "CUSTOMER_CANCELLATION",
            status: "FLAGGED",
            initiatedByUserId: admin.userId,
          })
          .onConflictDoNothing()
          .returning({ id: refunds.id });
        createdRefundId = refInserted?.id ?? null;
      }

      await enqueueNotification(tx, {
        eventType: "BOOKING_CANCELLED_ADMIN",
        channel: "EMAIL",
        recipient: booking.customerEmail,
        subject: `Booking Cancelled — ${SITE_CONFIG.brandName}`,
        payload: {
          customerName: booking.customerName,
          reason,
          refundAmountPaise,
        },
      });

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BOOKING",
        entityId: booking.id,
        action: "ADMIN_BOOKING_CANCELLED",
        beforeState: { status: booking.status, totalAmountPaise: booking.totalAmountPaise },
        afterState: {
          status: "CANCELLED_BY_USER",
          cancellationFeePaise,
          refundAmountPaise,
        },
        reason,
      });

      return { refundAmountPaise, createdRefundId };
    });

    let refundStatus: string | null = null;
    if (txOut.createdRefundId) {
      const gateway = getPaymentGateway();
      const res = await processSingleRefund(
        db,
        gateway,
        txOut.createdRefundId,
        admin.userId,
      );
      refundStatus = res.status;
    }

    try {
      await dispatchOutboxBatch(db, { limit: 10 });
    } catch {
      // Cron sweeps on schedule
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/bookings");
    revalidatePath("/admin/decommission");
    revalidatePath("/broker/bookings");
    revalidatePath("/broker/ledger");
    return {
      ok: true,
      refundAmountPaise: txOut.refundAmountPaise,
      refundStatus,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to cancel booking.",
    };
  }
}

export async function createStaffUserAction(
  input: unknown,
): Promise<ActionResult<{ userId: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = createStaffUserSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid staff account details.",
      };
    }

    const db = getDb();
    const normalizedEmail = parsed.data.email.toLowerCase();
    const passwordHash = await hash(parsed.data.password, 10);

    const userId = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);
      if (existing[0]) {
        throw new Error("A user with this email already exists.");
      }

      const [inserted] = await tx
        .insert(users)
        .values({
          email: normalizedEmail,
          name: parsed.data.name,
          phone: parsed.data.phone,
          passwordHash,
          role: "ADMIN",
          isActive: true,
        })
        .returning({ id: users.id });

      if (!inserted) {
        throw new Error("Failed to create staff user.");
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "SYSTEM_CONFIG",
        entityId: inserted.id,
        action: "STAFF_ADMIN_CREATED",
        beforeState: null,
        afterState: { email: normalizedEmail, name: parsed.data.name, role: "ADMIN" },
        reason: "Created operations staff account",
      });

      return inserted.id;
    });

    revalidatePath("/admin/users");
    return { ok: true, userId };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to create staff user.",
    };
  }
}

export async function toggleUserActiveAction(
  input: unknown,
): Promise<ActionResult<{ isActive: boolean }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = toggleUserActiveSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid user status request." };
    }

    if (parsed.data.userId === admin.userId && !parsed.data.isActive) {
      return {
        ok: false,
        error: "You cannot deactivate your own active admin session.",
      };
    }

    const db = getDb();
    await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(users)
        .where(eq(users.id, parsed.data.userId))
        .for("update");
      const user = existing[0];
      if (!user) {
        throw new Error("User account not found.");
      }

      await tx
        .update(users)
        .set({ isActive: parsed.data.isActive, updatedAt: new Date() })
        .where(eq(users.id, user.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "SYSTEM_CONFIG",
        entityId: user.id,
        action: parsed.data.isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        beforeState: { isActive: user.isActive, email: user.email },
        afterState: { isActive: parsed.data.isActive, email: user.email },
        reason: parsed.data.isActive
          ? "Reactivated user access"
          : "Suspended user access",
      });
    });

    revalidatePath("/admin/users");
    return { ok: true, isActive: parsed.data.isActive };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update user status.",
    };
  }
}

export async function sendTripAlertAction(
  input: unknown,
): Promise<ActionResult<{ queuedCount: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = sendTripAlertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid alert broadcast.",
      };
    }

    const db = getDb();
    const { tripId, channel, subject, message } = parsed.data;

    const queuedCount = await db.transaction(async (tx) => {
      const confirmedBookings = await tx
        .select({
          pnr: bookings.pnr,
          customerName: bookings.customerName,
          customerEmail: bookings.customerEmail,
          customerPhone: bookings.customerPhone,
        })
        .from(bookings)
        .where(
          and(
            eq(bookings.tripId, tripId),
            eq(bookings.status, "CONFIRMED"),
          ),
        );

      for (const b of confirmedBookings) {
        await enqueueNotification(tx, {
          eventType: "ADMIN_TRIP_ALERT",
          channel,
          recipient: channel === "EMAIL" ? b.customerEmail : b.customerPhone,
          subject: channel === "EMAIL" ? subject : undefined,
          payload: {
            pnr: b.pnr,
            customerName: b.customerName,
            reason: message,
          },
        });
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: tripId,
        action: "PASSENGER_ALERT_QUEUED",
        beforeState: null,
        afterState: { channel, recipientsCount: confirmedBookings.length, subject },
        reason: message,
      });

      return confirmedBookings.length;
    });

    try {
      await dispatchOutboxBatch(db, { limit: 30 });
    } catch {
      // Swept on schedule
    }

    revalidatePath("/admin/notifications");
    return { ok: true, queuedCount };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to queue passenger alert.",
    };
  }
}

export async function getTripDispatchRecipientsAction(
  tripId: string,
): Promise<
  ActionResult<{
    recipients: DispatchBookingRecipient[];
    channels: {
      emailReady: boolean;
      whatsappApiReady: boolean;
      smsGatewayReady: boolean;
    };
  }>
> {
  try {
    await requireAdminAction();
    if (!/^[0-9a-f-]{36}$/i.test(tripId)) {
      return { ok: false, error: "Invalid trip identifier." };
    }

    const db = getDb();
    const [tripMeta] = await db
      .select({
        id: trips.id,
        departureTime: trips.departureTime,
        routeCode: routes.code,
        routeName: routes.nameEn,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .where(eq(trips.id, tripId))
      .limit(1);

    if (!tripMeta) {
      return { ok: false, error: "Scheduled departure not found." };
    }

    const confirmedBookings = await db
      .select({
        id: bookings.id,
        tripId: bookings.tripId,
        customerName: bookings.customerName,
        customerPhone: bookings.customerPhone,
        customerEmail: bookings.customerEmail,
        boardingStopId: bookings.boardingStopId,
        droppingStopId: bookings.droppingStopId,
      })
      .from(bookings)
      .where(
        and(eq(bookings.tripId, tripId), eq(bookings.status, "CONFIRMED")),
      );

    if (confirmedBookings.length === 0) {
      return {
        ok: true,
        recipients: [],
        channels: {
          emailReady: isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY),
          whatsappApiReady: isWhatsAppCloudConfigured(),
          smsGatewayReady: isSmsGatewayConfigured(),
        },
      };
    }

    const bookingIds = confirmedBookings.map((b) => b.id);
    const stopIds = Array.from(
      new Set(
        confirmedBookings.flatMap((b) => [b.boardingStopId, b.droppingStopId]),
      ),
    );

    const [seatRows, stopRows] = await Promise.all([
      db
        .select({
          bookingId: bookingSeats.bookingId,
          seatNumber: bookingSeats.seatNumber,
        })
        .from(bookingSeats)
        .where(inArray(bookingSeats.bookingId, bookingIds))
        .orderBy(asc(bookingSeats.seatNumber)),
      db
        .select({
          id: routeStops.id,
          stopNameEn: routeStops.stopNameEn,
          stopOrder: routeStops.stopOrder,
        })
        .from(routeStops)
        .where(inArray(routeStops.id, stopIds)),
    ]);

    const seatsByBooking = new Map<string, string[]>();
    for (const s of seatRows) {
      const list = seatsByBooking.get(s.bookingId) ?? [];
      list.push(s.seatNumber);
      seatsByBooking.set(s.bookingId, list);
    }

    const stopMap = new Map(stopRows.map((s) => [s.id, s]));

    const recipients: DispatchBookingRecipient[] = confirmedBookings
      .map((b) => {
        const seats = seatsByBooking.get(b.id) ?? [];
        const boardingStop = stopMap.get(b.boardingStopId);
        const droppingStop = stopMap.get(b.droppingStopId);
        return {
          bookingId: b.id,
          tripId: b.tripId,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          customerEmail: b.customerEmail,
          boardingStopName: boardingStop?.stopNameEn ?? "Scheduled Pickup Point",
          droppingStopName: droppingStop?.stopNameEn ?? "Mumbai Return Drop",
          seats,
          passengerCount: Math.max(1, seats.length),
          routeName: tripMeta.routeName,
          routeCode: tripMeta.routeCode,
          departureTimeIso: tripMeta.departureTime.toISOString(),
          _stopOrder: boardingStop?.stopOrder ?? 999,
        };
      })
      .sort((a, b) =>
        a._stopOrder !== b._stopOrder
          ? a._stopOrder - b._stopOrder
          : a.customerName.localeCompare(b.customerName),
      )
      .map(({ _stopOrder: _ignored, ...rest }) => rest);

    return {
      ok: true,
      recipients,
      channels: {
        emailReady: isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY),
        whatsappApiReady: isWhatsAppCloudConfigured(),
        smsGatewayReady: isSmsGatewayConfigured(),
      },
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load trip dispatch recipients.",
    };
  }
}

export async function broadcastBusDispatchAction(
  input: unknown,
): Promise<
  ActionResult<{
    recipientCount: number;
    queuedEmails: number;
    queuedWhatsapp: number;
    queuedSms: number;
    sentNow: number;
    failedNow: number;
  }>
> {
  try {
    const admin = await requireAdminAction();
    const parsed = broadcastBusDispatchSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Invalid bus dispatch details.",
      };
    }

    const data = parsed.data;
    const whatsappReady = isWhatsAppCloudConfigured();
    const smsReady = isSmsGatewayConfigured();

    if (data.sendWhatsappApi && !whatsappReady) {
      return {
        ok: false,
        error:
          "Meta WhatsApp Cloud API keys are not configured yet. Use the ₹0 1-Click WhatsApp Dispatch Sheet below or add WHATSAPP_CLOUD_TOKEN & WHATSAPP_PHONE_NUMBER_ID in Hostinger Env Vars.",
      };
    }

    if (data.sendSmsGateway && !smsReady) {
      return {
        ok: false,
        error:
          "SMS Gateway URL is not configured yet. Use the ₹0 1-Click Mobile SMS buttons below or configure SMS_GATEWAY_URL.",
      };
    }

    const db = getDb();
    const [tripMeta] = await db
      .select({
        id: trips.id,
        departureTime: trips.departureTime,
        routeCode: routes.code,
        routeName: routes.nameEn,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .where(eq(trips.id, data.tripId))
      .limit(1);

    if (!tripMeta) {
      return { ok: false, error: "Scheduled departure not found." };
    }

    const confirmedBookings = await db
      .select({
        id: bookings.id,
        pnr: bookings.pnr,
        customerName: bookings.customerName,
        customerEmail: bookings.customerEmail,
        customerPhone: bookings.customerPhone,
        boardingStopId: bookings.boardingStopId,
        droppingStopId: bookings.droppingStopId,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.tripId, data.tripId),
          eq(bookings.status, "CONFIRMED"),
        ),
      );

    if (confirmedBookings.length === 0) {
      return {
        ok: false,
        error: "No confirmed bookings found on this bus departure yet.",
      };
    }

    const bookingIds = confirmedBookings.map((b) => b.id);
    const stopIds = Array.from(
      new Set(
        confirmedBookings.flatMap((b) => [b.boardingStopId, b.droppingStopId]),
      ),
    );

    const [seatRows, stopRows] = await Promise.all([
      db
        .select({
          bookingId: bookingSeats.bookingId,
          seatNumber: bookingSeats.seatNumber,
        })
        .from(bookingSeats)
        .where(inArray(bookingSeats.bookingId, bookingIds))
        .orderBy(asc(bookingSeats.seatNumber)),
      db
        .select({
          id: routeStops.id,
          stopNameEn: routeStops.stopNameEn,
        })
        .from(routeStops)
        .where(inArray(routeStops.id, stopIds)),
    ]);

    const seatsByBooking = new Map<string, string[]>();
    for (const s of seatRows) {
      const list = seatsByBooking.get(s.bookingId) ?? [];
      list.push(s.seatNumber);
      seatsByBooking.set(s.bookingId, list);
    }
    const stopNameById = new Map(stopRows.map((s) => [s.id, s.stopNameEn]));

    const counts = await db.transaction(async (tx) => {
      let queuedEmails = 0;
      let queuedWhatsapp = 0;
      let queuedSms = 0;

      for (const b of confirmedBookings) {
        const seats = seatsByBooking.get(b.id) ?? [];
        const boardingRaw =
          stopNameById.get(b.boardingStopId) ?? "Scheduled Pickup Point";
        const droppingRaw =
          stopNameById.get(b.droppingStopId) ?? "Mumbai Return Drop";

        const personalized = buildPersonalizedDispatchMessage(
          {
            bookingId: b.id,
            tripId: data.tripId,
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            customerEmail: b.customerEmail,
            boardingStopName: boardingRaw,
            droppingStopName: droppingRaw,
            seats,
            passengerCount: Math.max(1, seats.length),
            routeName: tripMeta.routeName,
            routeCode: tripMeta.routeCode,
            departureTimeIso: tripMeta.departureTime.toISOString(),
          },
          {
            busNumber: data.busNumber,
            driverName: data.driverName,
            driverPhone: data.driverPhone,
            tourManagerName: data.tourManagerName,
            tourManagerPhone: data.tourManagerPhone,
            timingShiftMinutes: data.timingShiftMinutes,
            customMessage: data.customMessage,
            subjectOverride: data.subjectOverride,
          },
        );

        const basePayload = {
          pnr: b.pnr,
          customerName: b.customerName,
          routeName: tripMeta.routeName,
          departureTimeIso: tripMeta.departureTime.toISOString(),
          boardingPoint: personalized.stopName,
          droppingPoint: droppingRaw,
          pickupTime: personalized.adjustedTimingLabel ?? undefined,
          seats,
          busNumber: data.busNumber?.trim() || undefined,
          driverName: data.driverName?.trim() || undefined,
          driverPhone: data.driverPhone?.trim() || undefined,
          tourManagerName: data.tourManagerName?.trim() || undefined,
          tourManagerPhone: data.tourManagerPhone?.trim() || undefined,
          timingShiftMinutes: data.timingShiftMinutes,
          customMessage: data.customMessage?.trim() || undefined,
        };

        if (data.sendEmail && b.customerEmail?.trim()) {
          await enqueueNotification(tx, {
            eventType: "TRIP_BUS_DISPATCH",
            channel: "EMAIL",
            recipient: b.customerEmail.trim(),
            subject: personalized.subject,
            payload: {
              ...basePayload,
              renderedMessage: personalized.smsText,
            },
          });
          queuedEmails += 1;
        }

        if (data.sendWhatsappApi && whatsappReady && b.customerPhone?.trim()) {
          await enqueueNotification(tx, {
            eventType: "TRIP_BUS_DISPATCH",
            channel: "WHATSAPP",
            recipient: b.customerPhone.trim(),
            payload: {
              ...basePayload,
              renderedMessage: personalized.whatsappText,
            },
          });
          queuedWhatsapp += 1;
        }

        if (data.sendSmsGateway && smsReady && b.customerPhone?.trim()) {
          await enqueueNotification(tx, {
            eventType: "TRIP_BUS_DISPATCH",
            channel: "SMS",
            recipient: b.customerPhone.trim(),
            payload: {
              ...basePayload,
              renderedMessage: personalized.smsText,
            },
          });
          queuedSms += 1;
        }
      }

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "TRIP",
        entityId: data.tripId,
        action: "TRIP_BUS_DISPATCH_BROADCAST",
        beforeState: null,
        afterState: {
          recipientCount: confirmedBookings.length,
          queuedEmails,
          queuedWhatsapp,
          queuedSms,
          busNumber: data.busNumber?.trim() || null,
          driverName: data.driverName?.trim() || null,
          tourManagerName: data.tourManagerName?.trim() || null,
          timingShiftMinutes: data.timingShiftMinutes,
        },
        reason:
          data.customMessage?.trim() ||
          `Bus dispatch broadcast (${data.busNumber?.trim() || "pickup details"})`,
      });

      return { queuedEmails, queuedWhatsapp, queuedSms };
    });

    let sentNow = 0;
    let failedNow = 0;
    try {
      const totalQueued =
        counts.queuedEmails + counts.queuedWhatsapp + counts.queuedSms;
      const summary = await dispatchOutboxBatch(db, {
        limit: Math.max(30, Math.min(120, totalQueued + 10)),
      });
      sentNow = summary.sent;
      failedNow = summary.failed;
    } catch {
      // Remaining rows will be retried by /api/cron/dispatch-outbox
    }

    revalidatePath("/admin/notifications");
    revalidatePath("/admin/schedule");
    return {
      ok: true,
      recipientCount: confirmedBookings.length,
      queuedEmails: counts.queuedEmails,
      queuedWhatsapp: counts.queuedWhatsapp,
      queuedSms: counts.queuedSms,
      sentNow,
      failedNow,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to broadcast bus dispatch details.",
    };
  }
}

export async function dispatchOutboxNowAction(): Promise<
  ActionResult<{ processed: number; sent: number; failed: number }>
> {
  try {
    await requireAdminAction();
    const db = getDb();
    const summary = await dispatchOutboxBatch(db, { limit: 30 });
    revalidatePath("/admin/notifications");
    return { ok: true, ...summary };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Outbox dispatch failed.",
    };
  }
}

export async function updateAnnouncementAction(
  input: unknown,
): Promise<ActionResult<{ announcementText: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = updateAnnouncementSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid announcement text.",
      };
    }

    const db = getDb();
    const now = new Date();
    const text = parsed.data.announcementText;

    await db.transaction(async (tx) => {
      await tx
        .insert(systemSettings)
        .values({
          key: "site_announcement_en",
          valueText: text || null,
          updatedBy: admin.userId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            valueText: text || null,
            updatedBy: admin.userId,
            updatedAt: now,
          },
        });

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "SYSTEM_CONFIG",
        entityId: "site_announcement_en",
        action: "SITE_ANNOUNCEMENT_UPDATED",
        beforeState: null,
        afterState: { announcementText: text },
        reason: text ? "Updated public notice banner" : "Cleared public notice banner",
      });
    });

    revalidatePath("/");
    revalidatePath("/admin/notifications");
    return { ok: true, announcementText: text };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to save announcement.",
    };
  }
}

export async function reviewBrokerWalletTopupAction(
  input: unknown,
): Promise<ActionResult<{ status: string; newBalancePaise: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = reviewBrokerWalletTopupSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid top-up review input.",
      };
    }

    const db = getDb();
    const res = await reviewWalletTopupRequest(db, {
      requestId: parsed.data.requestId,
      action: parsed.data.action,
      reason: parsed.data.reason,
      adminUserId: admin.userId,
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker");
    revalidatePath("/broker/wallet");
    return {
      ok: true,
      status: res.status,
      newBalancePaise: res.newBalancePaise,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to review top-up request.",
    };
  }
}

export async function adjustBrokerWalletAction(
  input: unknown,
): Promise<ActionResult<{ newBalancePaise: number }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = adjustBrokerWalletSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid wallet adjustment input.",
      };
    }

    const deltaPaise =
      parsed.data.direction === "CREDIT"
        ? parsed.data.amountPaise
        : -parsed.data.amountPaise;

    const db = getDb();
    const res = await adjustBrokerWallet(db, {
      brokerId: parsed.data.brokerId,
      deltaPaise,
      reference: parsed.data.reference,
      note: parsed.data.note,
      adminUserId: admin.userId,
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker");
    return { ok: true, newBalancePaise: res.newBalancePaise };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to adjust broker wallet.",
    };
  }
}

export async function updateBrokerRouteAccountAction(
  input: unknown,
): Promise<ActionResult<{ razorpayAccountId: string | null }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = updateBrokerRouteAccountSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Invalid Razorpay Route account details.",
      };
    }

    const db = getDb();
    const nextAccountId = parsed.data.razorpayAccountId || null;
    const nextHolder = parsed.data.bankAccountHolder?.trim() || null;
    const nextNumber = parsed.data.bankAccountNumber?.trim() || null;
    const nextIfsc = parsed.data.bankIfsc?.trim().toUpperCase() || null;

    await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.id, parsed.data.brokerId))
        .for("update");
      const broker = rows[0];
      if (!broker) {
        throw new Error("Broker not found.");
      }

      const beforeState = {
        razorpayAccountId: broker.razorpayAccountId,
        bankIfsc: broker.bankIfsc,
      };

      await tx
        .update(brokers)
        .set({
          razorpayAccountId: nextAccountId,
          bankAccountHolder: nextHolder ?? broker.bankAccountHolder,
          bankAccountNumber: nextNumber ?? broker.bankAccountNumber,
          bankIfsc: nextIfsc ?? broker.bankIfsc,
          updatedAt: new Date(),
        })
        .where(eq(brokers.id, broker.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: "BROKER_RAZORPAY_ROUTE_LINKED",
        beforeState,
        afterState: {
          razorpayAccountId: nextAccountId,
          bankIfsc: nextIfsc ?? broker.bankIfsc,
        },
        reason: nextAccountId
          ? `Linked Razorpay Route account ${nextAccountId} (instant settlement, no hold)`
          : "Unlinked Razorpay Route account",
      });
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker");
    revalidatePath("/broker/profile");
    revalidatePath("/broker/book");
    return { ok: true, razorpayAccountId: nextAccountId };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to save Razorpay Route account.",
    };
  }
}

export async function provisionBrokerRouteAccountAction(
  input: unknown,
): Promise<ActionResult<{ razorpayAccountId: string; status: string }>> {
  try {
    const admin = await requireAdminAction();
    const parsed = provisionBrokerRouteAccountSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Check bank account holder, number, and IFSC.",
      };
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(brokers)
      .where(eq(brokers.id, parsed.data.brokerId))
      .limit(1);
    const broker = rows[0];
    if (!broker) {
      return { ok: false, error: "Broker not found." };
    }

    const created = await createRazorpayLinkedAccount({
      agencyName: broker.agencyName,
      contactName: broker.contactPerson,
      email: broker.email,
      phone: broker.phone,
      panNumber: broker.panNumber,
      gstNumber: broker.gstNumber,
      referenceId: `BRK_${broker.referralCode}`,
      bankAccountHolder: parsed.data.bankAccountHolder,
      bankAccountNumber: parsed.data.bankAccountNumber,
      bankIfsc: parsed.data.bankIfsc.toUpperCase(),
    });

    await db.transaction(async (tx) => {
      await tx
        .update(brokers)
        .set({
          razorpayAccountId: created.accountId,
          bankAccountHolder: parsed.data.bankAccountHolder,
          bankAccountNumber: parsed.data.bankAccountNumber,
          bankIfsc: parsed.data.bankIfsc.toUpperCase(),
          updatedAt: new Date(),
        })
        .where(eq(brokers.id, broker.id));

      await tx.insert(auditLogs).values({
        actorUserId: admin.userId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: "BROKER_RAZORPAY_ROUTE_PROVISIONED",
        beforeState: { razorpayAccountId: broker.razorpayAccountId },
        afterState: {
          razorpayAccountId: created.accountId,
          status: created.status,
          bankIfsc: parsed.data.bankIfsc.toUpperCase(),
        },
        reason: `Provisioned Razorpay Route Linked Account ${created.accountId} via API`,
      });
    });

    revalidatePath("/admin/brokers");
    revalidatePath("/broker");
    revalidatePath("/broker/profile");
    revalidatePath("/broker/book");
    return {
      ok: true,
      razorpayAccountId: created.accountId,
      status: created.status,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to provision Razorpay Route linked account.",
    };
  }
}

export async function seedUpcomingFridaysAction(
  weeksCount = 8,
): Promise<ActionResult<{ tripsCreated: number; fridaysCovered: string[] }>> {
  try {
    const admin = await requireAdminAction();
    const safeWeeks = Math.max(2, Math.min(20, Math.round(weeksCount)));
    const db = getDb();
    const result = await ensureUpcomingFridayTrips(db, {
      weeksCount: safeWeeks,
    });

    await db.insert(auditLogs).values({
      actorUserId: admin.userId,
      actorRole: "ADMIN",
      entityType: "TRIP",
      entityId: "FRIDAY_BATCH",
      action: "FRIDAY_DEPARTURES_GENERATED",
      beforeState: null,
      afterState: {
        weeksCount: safeWeeks,
        tripsCreated: result.tripsCreated,
        fridaysCovered: result.fridaysCovered,
      },
      reason: `Scheduled upcoming Friday departures for next ${safeWeeks} weeks`,
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/schedule");
    revalidatePath("/admin/fleet");
    revalidatePath("/broker/book");
    revalidatePath("/broker/rates");
    return {
      ok: true,
      tripsCreated: result.tripsCreated,
      fridaysCovered: result.fridaysCovered,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to generate upcoming Friday departures.",
    };
  }
}

