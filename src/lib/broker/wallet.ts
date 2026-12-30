import crypto from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  auditLogs,
  bookingSeats,
  bookings,
  brokerWalletTopupRequests,
  brokerWalletTransactions,
  brokers,
  payments,
  routeStops,
  seatHolds,
  systemSettings,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { computeCheckoutTotals } from "@/lib/booking/passenger-pricing";
import { generatePnr } from "@/lib/booking/pnr";
import { logInfo, logWarn } from "@/lib/logger";
import { dispatchOutboxBatch, enqueueNotification } from "@/lib/notifications/outbox";
import type { CheckoutFormInput } from "@/lib/validation/booking";
import {
  computeBrokerCommission,
  computeBrokerWalletPayable,
  resolveEffectiveCommissionBps,
} from "./commission";

export type BrokerWalletBookingOutcome =
  | {
      ok: true;
      status: "CONFIRMED";
      bookingId: string;
      pnr: string;
      phone: string;
      walletDebitPaise: number;
      walletBalanceAfterPaise: number;
    }
  | {
      ok: false;
      code:
        | "HOLD_EXPIRED"
        | "LADIES_ONLY_VIOLATION"
        | "INVALID_STOPS"
        | "BROKER_INACTIVE"
        | "INSUFFICIENT_WALLET_BALANCE";
      message: string;
      shortfallPaise?: number;
    };

/**
 * Books held seats in a single atomic transaction by locking the broker row first,
 * deducting the net wholesale fare (`quotedTotalPaise - commissionPaise`), and
 * immediately confirming the booking + tickets.
 */
export async function bookWithBrokerWallet(
  db: Database,
  input: CheckoutFormInput,
  actorContext: {
    brokerId: string;
    bookedByUserId: string;
  },
): Promise<BrokerWalletBookingOutcome> {
  const existing = await db
    .select({
      booking: bookings,
      payment: payments,
      brokerBalance: brokers.walletBalancePaise,
    })
    .from(bookings)
    .innerJoin(payments, eq(payments.bookingId, bookings.id))
    .innerJoin(brokers, eq(brokers.id, actorContext.brokerId))
    .where(eq(bookings.idempotencyKey, input.idempotencyKey))
    .limit(1);

  const prior = existing[0];
  if (
    prior &&
    prior.booking.status === "CONFIRMED" &&
    prior.booking.brokerId === actorContext.brokerId
  ) {
    return {
      ok: true,
      status: "CONFIRMED",
      bookingId: prior.booking.id,
      pnr: prior.booking.pnr,
      phone: prior.booking.customerPhone,
      walletDebitPaise: prior.payment.amountPaise,
      walletBalanceAfterPaise: prior.brokerBalance,
    };
  }

  const now = new Date();

  const outcome = await db.transaction(async (tx): Promise<BrokerWalletBookingOutcome> => {
    const brokerRows = await tx
      .select()
      .from(brokers)
      .where(eq(brokers.id, actorContext.brokerId))
      .for("update");
    const broker = brokerRows[0];
    if (!broker || broker.status !== "APPROVED") {
      return {
        ok: false,
        code: "BROKER_INACTIVE",
        message: "Broker account is not active for wallet bookings.",
      };
    }

    const holdRows = await tx
      .select()
      .from(seatHolds)
      .where(eq(seatHolds.holdToken, input.holdToken))
      .for("update");
    const hold = holdRows[0];
    if (!hold || hold.releasedAt !== null || hold.expiresAt <= now) {
      return {
        ok: false,
        code: "HOLD_EXPIRED",
        message:
          "Your 7-minute seat hold has expired. Select seats again to continue.",
      };
    }

    const tripRows = await tx
      .select({ trip: trips, vehicle: vehicles })
      .from(trips)
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(trips.id, hold.tripId))
      .limit(1);
    const tripRow = tripRows[0];
    if (!tripRow || tripRow.trip.status !== "SCHEDULED") {
      return {
        ok: false,
        code: "HOLD_EXPIRED",
        message: "This departure is no longer active.",
      };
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
    const hasBoarding = stops.some(
      (s) => s.id === input.boardingStopId && s.isBoardingPoint,
    );
    const hasDropping = stops.some(
      (s) => s.id === input.droppingStopId && s.isDroppingPoint,
    );
    if (!hasBoarding || !hasDropping) {
      return {
        ok: false,
        code: "INVALID_STOPS",
        message: "Selected boarding or dropping stop is not valid for this trip.",
      };
    }

    const heldSeats = await tx
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, hold.tripId),
          eq(tripSeats.heldByToken, hold.holdToken),
          eq(tripSeats.status, "HELD"),
        ),
      )
      .orderBy(asc(tripSeats.id))
      .for("update");

    if (
      heldSeats.length === 0 ||
      heldSeats.length !== input.passengers.length
    ) {
      return {
        ok: false,
        code: "HOLD_EXPIRED",
        message:
          "Your held seats do not match this checkout session. Please re-select seats.",
      };
    }

    const seatById = new Map(heldSeats.map((s) => [s.id, s]));
    for (const pax of input.passengers) {
      const seat = seatById.get(pax.tripSeatId);
      if (!seat) {
        return {
          ok: false,
          code: "HOLD_EXPIRED",
          message: "One or more seats in this form are no longer held by you.",
        };
      }
      if (seat.isLadiesOnly && pax.passengerGender !== "FEMALE") {
        return {
          ok: false,
          code: "LADIES_ONLY_VIOLATION",
          message: `Seat ${seat.seatNumber} is reserved for female passengers only.`,
        };
      }
    }

    const defaultRateRows = await tx
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "default_broker_commission_bps"))
      .limit(1);
    const effectiveRateBps = resolveEffectiveCommissionBps(
      broker.commissionRateBps,
      defaultRateRows[0]?.valueInt,
    );
    const checkoutTotals = computeCheckoutTotals({
      subtotalPaise: hold.quotedSubtotalPaise,
      seatCount: heldSeats.length,
      hasBrokerCoupon: true,
      gstRateBps:
        hold.quotedGstPaise > 0 ? SITE_CONFIG.bookingRules.gstRateBps : 0,
    });
    const effectiveSubtotalPaise = checkoutTotals.netSubtotalPaise;
    const effectiveGstPaise = checkoutTotals.gstPaise;
    const effectiveTotalPaise = checkoutTotals.totalPayablePaise;

    const commission = computeBrokerCommission(
      effectiveSubtotalPaise,
      effectiveRateBps,
    );
    const walletDebitPaise = computeBrokerWalletPayable(
      effectiveTotalPaise,
      commission.commissionPaise,
    );

    if (broker.walletBalancePaise < walletDebitPaise) {
      const shortfallPaise = walletDebitPaise - broker.walletBalancePaise;
      return {
        ok: false,
        code: "INSUFFICIENT_WALLET_BALANCE",
        shortfallPaise,
        message: `Insufficient wallet balance. Shortfall of Rs. ${(shortfallPaise / 100).toFixed(2)} — top up your wallet or pay via Razorpay.`,
      };
    }

    const balanceBeforePaise = broker.walletBalancePaise;
    const balanceAfterPaise = balanceBeforePaise - walletDebitPaise;

    const pnr = generatePnr(now);
    const baseFareTotalPaise =
      tripRow.vehicle.bookingMode === "FULL_VEHICLE"
        ? tripRow.trip.baseFarePaise
        : heldSeats.reduce((sum, s) => sum + s.seatFarePaise, 0);

    await tx
      .update(brokers)
      .set({
        walletBalancePaise: balanceAfterPaise,
        updatedAt: now,
      })
      .where(eq(brokers.id, broker.id));

    const insertedBookings = await tx
      .insert(bookings)
      .values({
        pnr,
        idempotencyKey: input.idempotencyKey,
        holdId: hold.id,
        tripId: hold.tripId,
        boardingStopId: input.boardingStopId,
        droppingStopId: input.droppingStopId,
        channel: "BROKER_PORTAL",
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        brokerId: broker.id,
        bookedByUserId: actorContext.bookedByUserId,
        baseFareTotalPaise,
        pricingAdjustmentPaise: effectiveSubtotalPaise - baseFareTotalPaise,
        gstPaise: effectiveGstPaise,
        totalAmountPaise: effectiveTotalPaise,
        appliedPricingRules: [
          ...(hold.appliedPricingRules ?? []),
          ...(checkoutTotals.instantDiscountPaise > 0
            ? [
                {
                  ruleId: null,
                  name: `Instant Seat Discount (₹${Math.round(SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100)} × ${heldSeats.length} seat${heldSeats.length === 1 ? "" : "s"} = -₹${Math.round(checkoutTotals.instantDiscountPaise / 100)})`,
                  ruleType: "FLAT_ADJUSTMENT" as const,
                  priority: 99998,
                  multiplierBps: 0,
                  flatAdjustmentPaise: -checkoutTotals.instantDiscountPaise,
                  deltaPaise: -checkoutTotals.instantDiscountPaise,
                },
              ]
            : []),
        ],
        brokerCommissionRateBps: effectiveRateBps,
        brokerCommissionPaise: commission.commissionPaise,
        status: "CONFIRMED",
      })
      .returning();

    const booking = insertedBookings[0];
    if (!booking) {
      throw new Error("Failed to insert wallet booking");
    }

    const perSeatBase = Math.floor(
      effectiveTotalPaise / input.passengers.length,
    );
    const remainder = effectiveTotalPaise % input.passengers.length;

    await tx.insert(bookingSeats).values(
      input.passengers.map((pax, index) => ({
        bookingId: booking.id,
        tripId: hold.tripId,
        tripSeatId: pax.tripSeatId,
        seatNumber: seatById.get(pax.tripSeatId)?.seatNumber ?? pax.seatNumber,
        passengerName: pax.passengerName,
        passengerAge: pax.passengerAge,
        passengerGender: pax.passengerGender,
        farePaise: perSeatBase + (index === 0 ? remainder : 0),
        isActive: true,
      })),
    );

    const seatIds = heldSeats.map((s) => s.id);
    await tx
      .update(tripSeats)
      .set({
        status: "BOOKED",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(inArray(tripSeats.id, seatIds));

    await tx
      .update(seatHolds)
      .set({ releasedAt: now })
      .where(eq(seatHolds.id, hold.id));

    await tx.insert(payments).values({
      bookingId: booking.id,
      idempotencyKey: `pay_wallet_${input.idempotencyKey}`,
      gatewayName: "BROKER_WALLET",
      gatewayOrderId: null,
      gatewayPaymentId: null,
      amountPaise: walletDebitPaise,
      currency: SITE_CONFIG.currency,
      status: "CAPTURED",
      capturedAt: now,
    });

    await tx.insert(brokerWalletTransactions).values({
      brokerId: broker.id,
      bookingId: booking.id,
      txType: "DEBIT_BOOKING",
      deltaPaise: -walletDebitPaise,
      balanceBeforePaise,
      balanceAfterPaise,
      idempotencyKey: `wallet_debit_${booking.id}`,
      reference: pnr,
      note: `Booked Seats ${heldSeats.map((s) => s.seatNumber).join(", ")} (Retail Rs. ${(hold.quotedTotalPaise / 100).toFixed(2)}, Commission Rs. ${(commission.commissionPaise / 100).toFixed(2)})`,
      createdByUserId: actorContext.bookedByUserId,
    });

    const boardingStop = stops.find((s) => s.id === input.boardingStopId);
    await enqueueNotification(tx, {
      eventType: "BOOKING_CONFIRMED",
      channel: "EMAIL",
      recipient: booking.customerEmail,
      subject: `Seats Confirmed (${heldSeats.map((s) => s.seatNumber).join(", ")}) — ${SITE_CONFIG.brandName}`,
      payload: {
        pnr,
        customerName: booking.customerName,
        departureTimeIso: tripRow.trip.departureTime.toISOString(),
        boardingPoint: boardingStop?.stopNameEn,
        seats: heldSeats.map((s) => s.seatNumber),
        totalAmountPaise: booking.totalAmountPaise,
      },
    });

    await enqueueNotification(tx, {
      eventType: "BOOKING_CONFIRMED",
      channel: "SMS",
      recipient: booking.customerPhone,
      payload: {
        pnr,
        customerName: booking.customerName,
        seats: heldSeats.map((s) => s.seatNumber),
        totalAmountPaise: booking.totalAmountPaise,
      },
    });

    return {
      ok: true,
      status: "CONFIRMED",
      bookingId: booking.id,
      pnr,
      phone: booking.customerPhone,
      walletDebitPaise,
      walletBalanceAfterPaise: balanceAfterPaise,
    };
  });

  if (outcome.ok) {
    logInfo("broker_wallet_booking_confirmed", {
      pnr: outcome.pnr,
      brokerId: actorContext.brokerId,
      walletDebitPaise: outcome.walletDebitPaise,
      walletBalanceAfterPaise: outcome.walletBalanceAfterPaise,
    });
    await dispatchOutboxBatch(db).catch((err) => {
      logWarn("outbox_inline_dispatch_failed", {
        pnr: outcome.pnr,
        errorMessage: err instanceof Error ? err.message : "Unknown error",
      });
    });
  } else {
    logWarn("broker_wallet_booking_rejected", {
      brokerId: actorContext.brokerId,
      code: outcome.code,
    });
  }

  return outcome;
}

export async function reviewWalletTopupRequest(
  db: Database,
  params: {
    requestId: string;
    action: "APPROVE" | "REJECT";
    reason?: string;
    adminUserId: string;
  },
): Promise<{ status: "APPROVED" | "REJECTED"; newBalancePaise: number }> {
  const now = new Date();

  const res = await db.transaction(async (tx) => {
    const reqRows = await tx
      .select()
      .from(brokerWalletTopupRequests)
      .where(eq(brokerWalletTopupRequests.id, params.requestId))
      .for("update");
    const req = reqRows[0];
    if (!req) {
      throw new Error("Top-up request not found.");
    }
    if (req.status !== "PENDING") {
      throw new Error(`Top-up request has already been ${req.status.toLowerCase()}.`);
    }

    const brokerRows = await tx
      .select()
      .from(brokers)
      .where(eq(brokers.id, req.brokerId))
      .for("update");
    const broker = brokerRows[0];
    if (!broker) {
      throw new Error("Broker not found.");
    }

    if (params.action === "REJECT") {
      const reason = params.reason?.trim() || "Rejected by admin review";
      await tx
        .update(brokerWalletTopupRequests)
        .set({
          status: "REJECTED",
          rejectionReason: reason,
          reviewedByUserId: params.adminUserId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(brokerWalletTopupRequests.id, req.id));

      await tx.insert(auditLogs).values({
        actorUserId: params.adminUserId,
        actorRole: "ADMIN",
        entityType: "BROKER",
        entityId: broker.id,
        action: "BROKER_WALLET_TOPUP_REJECT",
        reason,
        beforeState: { topupRequestId: req.id, amountPaise: req.amountPaise },
        afterState: { status: "REJECTED" },
      });

      return {
        status: "REJECTED" as const,
        newBalancePaise: broker.walletBalancePaise,
      };
    }

    const balanceBeforePaise = broker.walletBalancePaise;
    const balanceAfterPaise = balanceBeforePaise + req.amountPaise;

    await tx
      .update(brokers)
      .set({
        walletBalancePaise: balanceAfterPaise,
        updatedAt: now,
      })
      .where(eq(brokers.id, broker.id));

    await tx
      .update(brokerWalletTopupRequests)
      .set({
        status: "APPROVED",
        reviewedByUserId: params.adminUserId,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(brokerWalletTopupRequests.id, req.id));

    await tx.insert(brokerWalletTransactions).values({
      brokerId: broker.id,
      txType: "TOPUP_ADMIN",
      deltaPaise: req.amountPaise,
      balanceBeforePaise,
      balanceAfterPaise,
      idempotencyKey: `wallet_topup_${req.id}`,
      reference: req.utrReference,
      note: `${req.paymentMethod} top-up approved (Ref: ${req.utrReference})${req.note ? ` — ${req.note}` : ""}`,
      createdByUserId: params.adminUserId,
    });

    await tx.insert(auditLogs).values({
      actorUserId: params.adminUserId,
      actorRole: "ADMIN",
      entityType: "BROKER",
      entityId: broker.id,
      action: "BROKER_WALLET_TOPUP_APPROVE",
      reason: params.reason?.trim() || `Approved ${req.paymentMethod} UTR ${req.utrReference}`,
      beforeState: { walletBalancePaise: balanceBeforePaise },
      afterState: { walletBalancePaise: balanceAfterPaise, topupRequestId: req.id },
    });

    return {
      status: "APPROVED" as const,
      newBalancePaise: balanceAfterPaise,
    };
  });

  logInfo("broker_wallet_topup_reviewed", {
    requestId: params.requestId,
    status: res.status,
    newBalancePaise: res.newBalancePaise,
  });

  return res;
}

export async function adjustBrokerWallet(
  db: Database,
  params: {
    brokerId: string;
    deltaPaise: number;
    reference?: string;
    note: string;
    adminUserId: string;
  },
): Promise<{ newBalancePaise: number }> {
  if (!Number.isInteger(params.deltaPaise) || params.deltaPaise === 0) {
    throw new Error("Adjustment amount must be a non-zero integer in paise.");
  }

  const now = new Date();
  const res = await db.transaction(async (tx) => {
    const brokerRows = await tx
      .select()
      .from(brokers)
      .where(eq(brokers.id, params.brokerId))
      .for("update");
    const broker = brokerRows[0];
    if (!broker) {
      throw new Error("Broker account not found.");
    }

    const balanceBeforePaise = broker.walletBalancePaise;
    const balanceAfterPaise = balanceBeforePaise + params.deltaPaise;
    if (balanceAfterPaise < 0) {
      throw new Error(
        `Insufficient wallet balance for debit (current Rs. ${(balanceBeforePaise / 100).toFixed(2)}).`,
      );
    }

    await tx
      .update(brokers)
      .set({
        walletBalancePaise: balanceAfterPaise,
        updatedAt: now,
      })
      .where(eq(brokers.id, broker.id));

    await tx.insert(brokerWalletTransactions).values({
      brokerId: broker.id,
      txType: params.deltaPaise > 0 ? "TOPUP_ADMIN" : "ADMIN_ADJUSTMENT",
      deltaPaise: params.deltaPaise,
      balanceBeforePaise,
      balanceAfterPaise,
      idempotencyKey: `wallet_adj_${crypto.randomUUID()}`,
      reference: params.reference?.trim() || null,
      note: params.note,
      createdByUserId: params.adminUserId,
    });

    await tx.insert(auditLogs).values({
      actorUserId: params.adminUserId,
      actorRole: "ADMIN",
      entityType: "BROKER",
      entityId: broker.id,
      action: params.deltaPaise > 0 ? "BROKER_WALLET_CREDIT" : "BROKER_WALLET_DEBIT",
      reason: params.note,
      beforeState: { walletBalancePaise: balanceBeforePaise },
      afterState: { walletBalancePaise: balanceAfterPaise, deltaPaise: params.deltaPaise },
    });

    return { newBalancePaise: balanceAfterPaise };
  });

  logInfo("broker_wallet_adjusted", {
    brokerId: params.brokerId,
    deltaPaise: params.deltaPaise,
    newBalancePaise: res.newBalancePaise,
  });

  return res;
}
