import crypto from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  bookingSeats,
  bookings,
  brokerCommissionLedger,
  brokers,
  payments,
  refunds,
  routeStops,
  routes,
  seatHolds,
  systemSettings,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { computeBrokerCommission } from "@/lib/broker/commission";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { dispatchOutboxBatch, enqueueNotification } from "@/lib/notifications/outbox";
import type { PaymentGateway } from "@/lib/payments/gateway";
import type {
  CancelGuestBookingInput,
  CheckoutFormInput,
} from "@/lib/validation/booking";
import { generatePnr } from "./pnr";
import {
  computeCheckoutTotals,
  computePassengerFareBreakdown,
  resolvePassengerTariff,
} from "./passenger-pricing";
import { processSingleRefund } from "./refunds";

export async function validateReferralCode(
  db: Database,
  rawCode: string,
): Promise<{
  valid: boolean;
  brokerId?: string;
  agencyName?: string;
}> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false };

  const rows = await db
    .select({
      id: brokers.id,
      agencyName: brokers.agencyName,
      status: brokers.status,
    })
    .from(brokers)
    .where(eq(brokers.referralCode, code))
    .limit(1);

  const broker = rows[0];
  if (!broker || broker.status !== "APPROVED") {
    return { valid: false };
  }

  return {
    valid: true,
    brokerId: broker.id,
    agencyName: broker.agencyName,
  };
}

export type CreateBookingOutcome =
  | {
      ok: true;
      bookingId: string;
      pnr: string;
      orderId: string;
      amountPaise: number;
      publicKeyId: string;
      gatewayName: string;
    }
  | {
      ok: false;
      code:
        | "HOLD_EXPIRED"
        | "LADIES_ONLY_VIOLATION"
        | "INVALID_STOPS"
        | "INVALID_REFERRAL"
        | "GATEWAY_ERROR";
      message: string;
    };

export async function createPendingBookingAndOrder(
  db: Database,
  gateway: PaymentGateway,
  input: CheckoutFormInput,
  actorContext?: {
    channel: "GUEST_WEB" | "BROKER_PORTAL";
    brokerId?: string | null;
    bookedByUserId?: string | null;
  },
): Promise<CreateBookingOutcome> {
  const existing = await db
    .select({
      booking: bookings,
      payment: payments,
    })
    .from(bookings)
    .innerJoin(payments, eq(payments.bookingId, bookings.id))
    .where(eq(bookings.idempotencyKey, input.idempotencyKey))
    .limit(1);

  const prior = existing[0];
  if (prior) {
    if (prior.payment.gatewayOrderId) {
      return {
        ok: true,
        bookingId: prior.booking.id,
        pnr: prior.booking.pnr,
        orderId: prior.payment.gatewayOrderId,
        amountPaise: prior.booking.totalAmountPaise,
        publicKeyId: (process.env.RAZORPAY_KEY_ID ?? "")
          .trim()
          .replace(/^["']+|["']+$/g, ""),
        gatewayName: prior.payment.gatewayName,
      };
    }

    const retryTransfers =
      prior.payment.routeTransferAccountId &&
      prior.payment.routeTransferAmountPaise &&
      prior.payment.routeTransferAmountPaise > 0 &&
      prior.payment.routeTransferAmountPaise < prior.booking.totalAmountPaise
        ? [
            {
              account: prior.payment.routeTransferAccountId,
              amountPaise: prior.payment.routeTransferAmountPaise,
              currency: SITE_CONFIG.currency,
              notes: {
                bookingId: prior.booking.id,
                pnr: prior.booking.pnr,
                settlementMode: "INSTANT_NO_HOLD",
              },
            },
          ]
        : undefined;

    try {
      const order = await gateway.createOrder({
        amountPaise: prior.booking.totalAmountPaise,
        receipt: prior.booking.pnr,
        notes: { bookingId: prior.booking.id, pnr: prior.booking.pnr },
        transfers: retryTransfers,
      });
      await db
        .update(payments)
        .set({
          gatewayOrderId: order.orderId,
          routeTransferId:
            order.routeTransferIds?.[0] ?? prior.payment.routeTransferId,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, prior.payment.id));

      return {
        ok: true,
        bookingId: prior.booking.id,
        pnr: prior.booking.pnr,
        orderId: order.orderId,
        amountPaise: prior.booking.totalAmountPaise,
        publicKeyId: order.publicKeyId,
        gatewayName: order.gatewayName,
      };
    } catch (err) {
      logError("checkout_gateway_order_retry_failed", err, {
        pnr: prior.booking.pnr,
        tripId: prior.booking.tripId,
        amountPaise: prior.booking.totalAmountPaise,
        channel: prior.booking.channel,
      });
      return {
        ok: false,
        code: "GATEWAY_ERROR",
        message:
          err instanceof Error
            ? err.message
            : "Payment gateway order creation failed.",
      };
    }
  }

  const now = new Date();
  const txResult = await db.transaction(async (tx) => {
    const holdRows = await tx
      .select()
      .from(seatHolds)
      .where(eq(seatHolds.holdToken, input.holdToken))
      .for("update");

    const hold = holdRows[0];
    if (!hold || hold.releasedAt !== null || hold.expiresAt <= now) {
      return {
        ok: false as const,
        code: "HOLD_EXPIRED" as const,
        message:
          "Your 7-minute seat hold has expired. Select seats again to continue.",
      };
    }

    const tripRows = await tx
      .select({ trip: trips, route: routes, vehicle: vehicles })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(trips.id, hold.tripId))
      .limit(1);

    const tripRow = tripRows[0];
    if (!tripRow || tripRow.trip.status !== "SCHEDULED") {
      return {
        ok: false as const,
        code: "HOLD_EXPIRED" as const,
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
        ok: false as const,
        code: "INVALID_STOPS" as const,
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
        ok: false as const,
        code: "HOLD_EXPIRED" as const,
        message:
          "Your held seats do not match this checkout session. Please re-select seats.",
      };
    }

    const seatById = new Map(heldSeats.map((s) => [s.id, s]));
    for (const pax of input.passengers) {
      const seat = seatById.get(pax.tripSeatId);
      if (!seat) {
        return {
          ok: false as const,
          code: "HOLD_EXPIRED" as const,
          message: "One or more seats in this form are no longer held by you.",
        };
      }
      if (seat.isLadiesOnly && pax.passengerGender !== "FEMALE") {
        return {
          ok: false as const,
          code: "LADIES_ONLY_VIOLATION" as const,
          message: `Seat ${seat.seatNumber} is reserved for female passengers only.`,
        };
      }
    }

    let resolvedBrokerId: string | null = actorContext?.brokerId ?? null;
    let brokerRateBps: number | null = null;
    let brokerCommissionPaise: number | null = null;
    let brokerRazorpayAccountId: string | null = null;
    let brokerReferralCode: string | null = null;

    if (!resolvedBrokerId && input.referralCode) {
      const refRows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.referralCode, input.referralCode))
        .limit(1);
      const refBroker = refRows[0];
      if (!refBroker || refBroker.status !== "APPROVED") {
        return {
          ok: false as const,
          code: "INVALID_REFERRAL" as const,
          message: "Referral code is invalid or inactive.",
        };
      }
      resolvedBrokerId = refBroker.id;
    }

    if (resolvedBrokerId) {
      const brokerRows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.id, resolvedBrokerId))
        .limit(1);
      const broker = brokerRows[0];
      if (!broker || broker.status !== "APPROVED") {
        return {
          ok: false as const,
          code: "INVALID_REFERRAL" as const,
          message: "Broker account is not approved.",
        };
      }
      const defaultRateRows = await tx
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, "default_broker_commission_bps"))
        .limit(1);
      const defaultRateBps =
        defaultRateRows[0]?.valueInt ??
        SITE_CONFIG.bookingRules.defaultBrokerCommissionBps;

      brokerRateBps = broker.commissionRateBps ?? defaultRateBps;
      brokerCommissionPaise = computeBrokerCommission(
        hold.quotedSubtotalPaise,
        brokerRateBps,
      ).commissionPaise;
      brokerRazorpayAccountId = broker.razorpayAccountId ?? null;
      brokerReferralCode = broker.referralCode;
    }

    const pnr = generatePnr(now);
    const baseFareTotalPaise =
      tripRow.vehicle.bookingMode === "FULL_VEHICLE"
        ? tripRow.trip.baseFarePaise
        : heldSeats.reduce((sum, s) => sum + s.seatFarePaise, 0);

    // Recompute gross subtotal server-side if Adult / Child mix was chosen or adjusted at checkout
    const hasCustomMix =
      tripRow.vehicle.bookingMode === "PER_SEAT" &&
      (input.adultCount !== undefined ||
        input.childWithSeatCount !== undefined ||
        input.childWithoutSeatCount !== undefined);

    let effectiveGrossSubtotalPaise = hold.quotedSubtotalPaise;
    let updatedMixLabel: string | null = null;
    if (hasCustomMix) {
      const tariff = resolvePassengerTariff(
        tripRow.route.code,
        tripRow.vehicle.name,
        tripRow.trip.baseFarePaise,
      );
      const maxChildWithSeat = Math.max(0, heldSeats.length - 1);
      const childWithSeatCount = Math.min(
        maxChildWithSeat,
        Math.max(0, input.childWithSeatCount ?? 0),
      );
      const adultCount = Math.max(1, heldSeats.length - childWithSeatCount);
      const childWithoutSeatCount = Math.min(
        20,
        Math.max(0, input.childWithoutSeatCount ?? 0),
      );
      const mixBreakdown = computePassengerFareBreakdown({
        adultCount,
        childWithSeatCount,
        childWithoutSeatCount,
        adultUnitBasePaise: tariff.adultBasePaise,
        childWithSeatUnitBasePaise: tariff.childWithSeatBasePaise,
        childWithoutSeatUnitBasePaise: tariff.childWithoutSeatBasePaise,
        discountBps: SITE_CONFIG.bookingRules.universalDiscountBps,
        gstRateBps: 0,
      });
      effectiveGrossSubtotalPaise = mixBreakdown.baseTotalPaise;
      updatedMixLabel = mixBreakdown.summaryLabel;
    }

    // Apply ₹500 instant discount on EVERY seat booked for both direct and broker bookings
    const checkoutTotals = computeCheckoutTotals({
      subtotalPaise: effectiveGrossSubtotalPaise,
      seatCount: heldSeats.length,
      hasBrokerCoupon: Boolean(resolvedBrokerId),
      gstRateBps:
        hold.quotedGstPaise > 0 ? SITE_CONFIG.bookingRules.gstRateBps : 0,
    });
    const finalSubtotalPaise = checkoutTotals.netSubtotalPaise;
    const finalGstPaise = checkoutTotals.gstPaise;
    const finalTotalPaise = checkoutTotals.totalPayablePaise;

    const finalAppliedRules = (hold.appliedPricingRules ?? []).filter(
      (r) => !(updatedMixLabel && r.name.startsWith("Travellers: ")),
    );
    if (updatedMixLabel) {
      finalAppliedRules.push({
        ruleId: null,
        name: `Travellers: ${updatedMixLabel}`,
        ruleType: "FLAT_ADJUSTMENT" as const,
        priority: 99997,
        multiplierBps: 0,
        flatAdjustmentPaise: 0,
        deltaPaise: 0,
      });
    }
    if (checkoutTotals.instantDiscountPaise > 0) {
      finalAppliedRules.push({
        ruleId: null,
        name: `Instant Seat Discount (₹${Math.round(SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100)} × ${heldSeats.length} seat${heldSeats.length === 1 ? "" : "s"} = -₹${Math.round(checkoutTotals.instantDiscountPaise / 100)})`,
        ruleType: "FLAT_ADJUSTMENT" as const,
        priority: 99998,
        multiplierBps: 0,
        flatAdjustmentPaise: -checkoutTotals.instantDiscountPaise,
        deltaPaise: -checkoutTotals.instantDiscountPaise,
      });
    }
    if (checkoutTotals.couponDiscountPaise > 0) {
      finalAppliedRules.push({
        ruleId: null,
        name: `Broker Coupon${brokerReferralCode ? ` (${brokerReferralCode})` : ""} -${checkoutTotals.couponDiscountBps / 100}%`,
        ruleType: "FLAT_ADJUSTMENT" as const,
        priority: 99999,
        multiplierBps: -checkoutTotals.couponDiscountBps,
        flatAdjustmentPaise: -checkoutTotals.couponDiscountPaise,
        deltaPaise: -checkoutTotals.couponDiscountPaise,
      });
    }

    // If a customer applies a broker's 5-char code OR a broker books directly,
    // mark the transaction as broker-attributed ("BROKER_PORTAL") for commission split.
    const resolvedChannel = resolvedBrokerId
      ? "BROKER_PORTAL"
      : (actorContext?.channel ?? "GUEST_WEB");

    const insertedBookings = await tx
      .insert(bookings)
      .values({
        pnr,
        idempotencyKey: input.idempotencyKey,
        holdId: hold.id,
        tripId: hold.tripId,
        boardingStopId: input.boardingStopId,
        droppingStopId: input.droppingStopId,
        channel: resolvedChannel,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        brokerId: resolvedBrokerId,
        bookedByUserId: actorContext?.bookedByUserId ?? null,
        baseFareTotalPaise,
        pricingAdjustmentPaise: finalSubtotalPaise - baseFareTotalPaise,
        gstPaise: finalGstPaise,
        totalAmountPaise: finalTotalPaise,
        appliedPricingRules: finalAppliedRules,
        brokerCommissionRateBps: brokerRateBps,
        brokerCommissionPaise,
        status: "PENDING_PAYMENT",
      })
      .returning();

    const booking = insertedBookings[0];
    if (!booking) {
      throw new Error("Failed to insert booking");
    }

    const perSeatBase = Math.floor(
      finalTotalPaise / input.passengers.length,
    );
    const remainder = finalTotalPaise % input.passengers.length;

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

    const canRouteSplit =
      Boolean(brokerRazorpayAccountId) &&
      brokerCommissionPaise !== null &&
      brokerCommissionPaise > 0 &&
      brokerCommissionPaise < finalTotalPaise;

    const insertedPayments = await tx
      .insert(payments)
      .values({
        bookingId: booking.id,
        idempotencyKey: `pay_${input.idempotencyKey}`,
        gatewayName: gateway.name,
        amountPaise: finalTotalPaise,
        currency: SITE_CONFIG.currency,
        status: "CREATED",
        routeTransferAccountId: canRouteSplit ? brokerRazorpayAccountId : null,
        routeTransferAmountPaise: canRouteSplit ? brokerCommissionPaise : null,
        routeTransferStatus: canRouteSplit
          ? "PENDING"
          : resolvedBrokerId
            ? "SKIPPED_NO_LINKED_ACCOUNT"
            : null,
      })
      .returning();

    const payment = insertedPayments[0];
    if (!payment) {
      throw new Error("Failed to insert payment");
    }

    return {
      ok: true as const,
      booking,
      payment,
      routeTransfer:
        canRouteSplit && brokerRazorpayAccountId && brokerCommissionPaise
          ? {
              account: brokerRazorpayAccountId,
              amountPaise: brokerCommissionPaise,
              referralCode: brokerReferralCode ?? "",
            }
          : null,
    };
  });

  if (!txResult.ok) {
    return txResult;
  }

  try {
    const order = await gateway.createOrder({
      amountPaise: txResult.booking.totalAmountPaise,
      receipt: txResult.booking.pnr,
      notes: {
        bookingId: txResult.booking.id,
        pnr: txResult.booking.pnr,
        ...(txResult.booking.brokerId
          ? { brokerId: txResult.booking.brokerId }
          : {}),
      },
      transfers: txResult.routeTransfer
        ? [
            {
              account: txResult.routeTransfer.account,
              amountPaise: txResult.routeTransfer.amountPaise,
              currency: SITE_CONFIG.currency,
              notes: {
                bookingId: txResult.booking.id,
                pnr: txResult.booking.pnr,
                brokerCode: txResult.routeTransfer.referralCode,
                settlementMode: "INSTANT_NO_HOLD",
              },
            },
          ]
        : undefined,
    });

    await db
      .update(payments)
      .set({
        gatewayOrderId: order.orderId,
        routeTransferId: order.routeTransferIds?.[0] ?? null,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, txResult.payment.id));

    logInfo("booking_order_created", {
      pnr: txResult.booking.pnr,
      tripId: txResult.booking.tripId,
      orderId: order.orderId,
      amountPaise: txResult.booking.totalAmountPaise,
      channel: txResult.booking.channel,
      routeSplitAccount: txResult.routeTransfer?.account,
      routeSplitPaise: txResult.routeTransfer?.amountPaise,
    });

    return {
      ok: true,
      bookingId: txResult.booking.id,
      pnr: txResult.booking.pnr,
      orderId: order.orderId,
      amountPaise: txResult.booking.totalAmountPaise,
      publicKeyId: order.publicKeyId,
      gatewayName: order.gatewayName,
    };
  } catch (err) {
    logError("checkout_gateway_order_failed", err, {
      pnr: txResult.booking.pnr,
      tripId: txResult.booking.tripId,
      amountPaise: txResult.booking.totalAmountPaise,
      channel: txResult.booking.channel,
    });
    return {
      ok: false,
      code: "GATEWAY_ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Payment gateway order creation failed.",
    };
  }
}

export interface FinalizePaymentParams {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature?: string;
  webhookEventId?: string;
  rawWebhookPayload?: Record<string, unknown>;
}

export type FinalizePaymentOutcome =
  | {
      ok: true;
      status: "CONFIRMED" | "AUTO_REFUNDED";
      pnr: string;
      phone: string;
      alreadyProcessed: boolean;
    }
  | {
      ok: false;
      message: string;
    };

export async function finalizeCapturedPayment(
  db: Database,
  gateway: PaymentGateway,
  params: FinalizePaymentParams,
): Promise<FinalizePaymentOutcome> {
  const now = new Date();
  let createdAutoRefundId: string | null = null;

  const outcome = await db.transaction(async (tx) => {
    const paymentRows = await tx
      .select()
      .from(payments)
      .where(eq(payments.gatewayOrderId, params.gatewayOrderId))
      .for("update");

    const payment = paymentRows[0];
    if (!payment) {
      return {
        ok: false as const,
        message: `No payment found for order ${params.gatewayOrderId}`,
      };
    }

    const bookingRows = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, payment.bookingId))
      .for("update");
    const booking = bookingRows[0];
    if (!booking) {
      return { ok: false as const, message: "Booking not found for payment" };
    }

    if (booking.status === "CONFIRMED" && payment.status === "CAPTURED") {
      return {
        ok: true as const,
        status: "CONFIRMED" as const,
        pnr: booking.pnr,
        phone: booking.customerPhone,
        alreadyProcessed: true,
      };
    }

    if (booking.status === "FAILED_EXPIRED_AUTO_REFUND") {
      return {
        ok: true as const,
        status: "AUTO_REFUNDED" as const,
        pnr: booking.pnr,
        phone: booking.customerPhone,
        alreadyProcessed: true,
      };
    }

    const tripRows = await tx
      .select({ trip: trips, route: routes })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .where(eq(trips.id, booking.tripId))
      .limit(1);
    const tripRow = tripRows[0];

    const holdRows = booking.holdId
      ? await tx
          .select()
          .from(seatHolds)
          .where(eq(seatHolds.id, booking.holdId))
          .for("update")
      : [];
    const hold = holdRows[0];

    const bSeats = await tx
      .select()
      .from(bookingSeats)
      .where(eq(bookingSeats.bookingId, booking.id))
      .orderBy(asc(bookingSeats.tripSeatId));

    const seatIds = bSeats.map((bs) => bs.tripSeatId);
    const lockedTripSeats = await tx
      .select()
      .from(tripSeats)
      .where(inArray(tripSeats.id, seatIds))
      .orderBy(asc(tripSeats.id))
      .for("update");

    const tripOpen =
      tripRow !== undefined &&
      tripRow.trip.status === "SCHEDULED" &&
      tripRow.trip.departureTime > now;

    const holdValid =
      hold !== undefined && hold.releasedAt === null && hold.expiresAt > now;

    const seatsStillClaimable =
      tripOpen &&
      holdValid &&
      lockedTripSeats.length === seatIds.length &&
      lockedTripSeats.every(
        (seat) => seat.status === "HELD" && seat.heldByToken === hold.holdToken,
      );

    if (!seatsStillClaimable) {
      await tx
        .update(payments)
        .set({
          status: "REFUND_PENDING",
          gatewayPaymentId: params.gatewayPaymentId,
          gatewaySignature: params.gatewaySignature ?? payment.gatewaySignature,
          webhookEventId: params.webhookEventId ?? payment.webhookEventId,
          rawWebhookPayload: params.rawWebhookPayload ?? payment.rawWebhookPayload,
          capturedAt: now,
          updatedAt: now,
        })
        .where(eq(payments.id, payment.id));

      await tx
        .update(bookings)
        .set({
          status: "FAILED_EXPIRED_AUTO_REFUND",
          cancelledAt: now,
          cancellationReason:
            "Hold expired and seat became unavailable before payment capture.",
          updatedAt: now,
        })
        .where(eq(bookings.id, booking.id));

      await tx
        .update(bookingSeats)
        .set({ isActive: false })
        .where(eq(bookingSeats.bookingId, booking.id));

      if (hold) {
        await tx
          .update(tripSeats)
          .set({
            status: "AVAILABLE",
            heldByToken: null,
            heldUntil: null,
            version: sql`${tripSeats.version} + 1`,
          })
          .where(
            and(
              inArray(tripSeats.id, seatIds),
              eq(tripSeats.status, "HELD"),
              eq(tripSeats.heldByToken, hold.holdToken),
            ),
          );

        if (hold.releasedAt === null) {
          await tx
            .update(seatHolds)
            .set({ releasedAt: now })
            .where(eq(seatHolds.id, hold.id));
        }
      }

      const insertedRefunds = await tx
        .insert(refunds)
        .values({
          bookingId: booking.id,
          paymentId: payment.id,
          idempotencyKey: `ref_expired_${booking.id}`,
          amountPaise: payment.amountPaise,
          reason: "HOLD_EXPIRED_AFTER_PAYMENT",
          status: "FLAGGED",
        })
        .onConflictDoNothing()
        .returning({ id: refunds.id });

      createdAutoRefundId = insertedRefunds[0]?.id ?? null;

      const seatListLabel = bSeats.map((s) => s.seatNumber).join(", ");
      await enqueueNotification(tx, {
        eventType: "HOLD_EXPIRED_AUTO_REFUND",
        channel: "EMAIL",
        recipient: booking.customerEmail,
        subject: `Auto-Refund Initiated — Seats ${seatListLabel} (${SITE_CONFIG.brandName})`,
        payload: {
          customerName: booking.customerName,
          seats: bSeats.map((s) => s.seatNumber),
          refundAmountPaise: payment.amountPaise,
          reason:
            "Your 7-minute seat hold expired before payment completion, so an automatic refund has been initiated.",
        },
      });

      return {
        ok: true as const,
        status: "AUTO_REFUNDED" as const,
        pnr: booking.pnr,
        phone: booking.customerPhone,
        alreadyProcessed: false,
      };
    }

    await tx
      .update(tripSeats)
      .set({
        status: "BOOKED",
        heldByToken: null,
        heldUntil: null,
        version: sql`${tripSeats.version} + 1`,
      })
      .where(inArray(tripSeats.id, seatIds));

    if (hold && hold.releasedAt === null) {
      await tx
        .update(seatHolds)
        .set({ releasedAt: now })
        .where(eq(seatHolds.id, hold.id));
    }

    await tx
      .update(payments)
      .set({
        status: "CAPTURED",
        gatewayPaymentId: params.gatewayPaymentId,
        gatewaySignature: params.gatewaySignature ?? payment.gatewaySignature,
        webhookEventId: params.webhookEventId ?? payment.webhookEventId,
        rawWebhookPayload: params.rawWebhookPayload ?? payment.rawWebhookPayload,
        capturedAt: now,
        updatedAt: now,
      })
      .where(eq(payments.id, payment.id));

    await tx
      .update(bookings)
      .set({
        status: "CONFIRMED",
        updatedAt: now,
      })
      .where(eq(bookings.id, booking.id));

    if (
      payment.gatewayName !== "BROKER_WALLET" &&
      booking.brokerId &&
      booking.brokerCommissionPaise !== null &&
      booking.brokerCommissionPaise > 0
    ) {
      await tx
        .insert(brokerCommissionLedger)
        .values({
          brokerId: booking.brokerId,
          bookingId: booking.id,
          entryType: "EARNED",
          amountPaise: booking.brokerCommissionPaise,
          rateBpsSnapshot: booking.brokerCommissionRateBps,
          note: `Commission earned on seats ${bSeats.map((s) => s.seatNumber).join(", ")}`,
        })
        .onConflictDoNothing();
    }

    const stopRows = await tx
      .select()
      .from(routeStops)
      .where(eq(routeStops.id, booking.boardingStopId))
      .limit(1);

    const confirmedSeatList = bSeats.map((s) => s.seatNumber).join(", ");
    await enqueueNotification(tx, {
      eventType: "BOOKING_CONFIRMED",
      channel: "EMAIL",
      recipient: booking.customerEmail,
      subject: `Seats Confirmed (${confirmedSeatList}) — ${SITE_CONFIG.brandName}`,
      payload: {
        customerName: booking.customerName,
        routeName: tripRow?.route.nameEn,
        departureTimeIso: tripRow?.trip.departureTime.toISOString(),
        boardingPoint: stopRows[0]?.stopNameEn,
        seats: bSeats.map((s) => s.seatNumber),
        totalAmountPaise: booking.totalAmountPaise,
      },
    });

    await enqueueNotification(tx, {
      eventType: "BOOKING_CONFIRMED",
      channel: "SMS",
      recipient: booking.customerPhone,
      payload: {
        customerName: booking.customerName,
        seats: bSeats.map((s) => s.seatNumber),
        totalAmountPaise: booking.totalAmountPaise,
      },
    });

    return {
      ok: true as const,
      status: "CONFIRMED" as const,
      pnr: booking.pnr,
      phone: booking.customerPhone,
      alreadyProcessed: false,
    };
  });

  if (createdAutoRefundId) {
    logWarn("hold_expired_auto_refund", {
      pnr: outcome.ok ? outcome.pnr : undefined,
      orderId: params.gatewayOrderId,
      paymentId: params.gatewayPaymentId,
      refundId: createdAutoRefundId,
    });
    await processSingleRefund(db, gateway, createdAutoRefundId);
  } else if (outcome.ok && !outcome.alreadyProcessed) {
    logInfo("booking_confirmed", {
      pnr: outcome.pnr,
      orderId: params.gatewayOrderId,
      paymentId: params.gatewayPaymentId,
      status: outcome.status,
    });
  } else if (!outcome.ok) {
    logWarn("payment_finalization_not_matched", {
      orderId: params.gatewayOrderId,
      paymentId: params.gatewayPaymentId,
      reason: outcome.message,
    });
  }

  await dispatchOutboxBatch(db).catch((err) => {
    logWarn("outbox_inline_dispatch_failed", {
      orderId: params.gatewayOrderId,
      pnr: outcome.ok ? outcome.pnr : undefined,
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
  });

  return outcome;
}

export type CancelBookingOutcome =
  | {
      ok: true;
      pnr: string;
      refundAmountPaise: number;
    }
  | {
      ok: false;
      code: "NOT_FOUND" | "NOT_CANCELLABLE" | "PAST_CUTOFF";
      message: string;
    };

export async function cancelGuestBooking(
  db: Database,
  gateway: PaymentGateway,
  input: CancelGuestBookingInput,
): Promise<CancelBookingOutcome> {
  const now = new Date();
  let createdRefundId: string | null = null;

  const result = await db.transaction(async (tx) => {
    const bookingRows = await tx
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.pnr, input.pnr),
          eq(bookings.customerPhone, input.phone),
        ),
      )
      .for("update");

    const booking = bookingRows[0];
    if (!booking) {
      return {
        ok: false as const,
        code: "NOT_FOUND" as const,
        message: "No booking found for that reference and phone number.",
      };
    }

    if (booking.status !== "CONFIRMED") {
      return {
        ok: false as const,
        code: "NOT_CANCELLABLE" as const,
        message: `This booking is ${booking.status.toLowerCase()} and cannot be cancelled.`,
      };
    }

    const tripRows = await tx
      .select()
      .from(trips)
      .where(eq(trips.id, booking.tripId))
      .limit(1);
    const trip = tripRows[0];
    if (!trip) {
      return {
        ok: false as const,
        code: "NOT_CANCELLABLE" as const,
        message: "Associated trip record was not found.",
      };
    }

    const cutoffMs =
      SITE_CONFIG.bookingRules.cancellationCutoffHours * 3600 * 1000;
    if (trip.departureTime.getTime() - now.getTime() < cutoffMs) {
      return {
        ok: false as const,
        code: "PAST_CUTOFF" as const,
        message: `Self-service cancellation closes ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours before departure. Contact ${SITE_CONFIG.supportPhone} for assistance.`,
      };
    }

    const bSeats = await tx
      .select()
      .from(bookingSeats)
      .where(
        and(
          eq(bookingSeats.bookingId, booking.id),
          eq(bookingSeats.isActive, true),
        ),
      );
    const seatIds = bSeats.map((s) => s.tripSeatId);

    const paymentRows = await tx
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.bookingId, booking.id),
          eq(payments.status, "CAPTURED"),
        ),
      )
      .limit(1);
    const payment = paymentRows[0];
    if (!payment) {
      return {
        ok: false as const,
        code: "NOT_CANCELLABLE" as const,
        message: "Captured payment record not found for refund.",
      };
    }

    const hoursBeforeDeparture =
      (trip.departureTime.getTime() - now.getTime()) / (3600 * 1000);
    const refundPctBps =
      hoursBeforeDeparture >=
      SITE_CONFIG.bookingRules.cancellationFullRefundHours
        ? SITE_CONFIG.bookingRules.cancellationRefundPctBps
        : Math.max(
            0,
            10000 - SITE_CONFIG.bookingRules.cancellationPartialDeductionBps,
          );
    const refundBasePaise =
      payment.gatewayName === "BROKER_WALLET"
        ? payment.amountPaise
        : booking.totalAmountPaise;
    const refundAmountPaise = Math.round(
      (refundBasePaise * refundPctBps) / 10000,
    );

    await tx
      .update(bookings)
      .set({
        status: "CANCELLED_BY_USER",
        cancelledAt: now,
        cancellationReason: input.reason || "Cancelled by customer",
        updatedAt: now,
      })
      .where(eq(bookings.id, booking.id));

    await tx
      .update(bookingSeats)
      .set({ isActive: false })
      .where(eq(bookingSeats.bookingId, booking.id));

    if (seatIds.length > 0) {
      await tx
        .update(tripSeats)
        .set({
          status: "AVAILABLE",
          heldByToken: null,
          heldUntil: null,
          version: sql`${tripSeats.version} + 1`,
        })
        .where(inArray(tripSeats.id, seatIds));
    }

    if (
      payment.gatewayName !== "BROKER_WALLET" &&
      booking.brokerId &&
      booking.brokerCommissionPaise !== null &&
      booking.brokerCommissionPaise > 0
    ) {
      await tx
        .insert(brokerCommissionLedger)
        .values({
          brokerId: booking.brokerId,
          bookingId: booking.id,
          entryType: "REVERSED",
          amountPaise: booking.brokerCommissionPaise,
          rateBpsSnapshot: booking.brokerCommissionRateBps,
          note: `Commission reversed on customer cancellation of seats ${bSeats.map((s) => s.seatNumber).join(", ")}`,
        })
        .onConflictDoNothing();
    }

    const insertedRefunds = await tx
      .insert(refunds)
      .values({
        bookingId: booking.id,
        paymentId: payment.id,
        idempotencyKey: `ref_user_${booking.id}_${crypto.randomBytes(4).toString("hex")}`,
        amountPaise: refundAmountPaise,
        reason: "CUSTOMER_CANCELLATION",
        status: "FLAGGED",
      })
      .onConflictDoNothing()
      .returning({ id: refunds.id });

    createdRefundId = insertedRefunds[0]?.id ?? null;

    await enqueueNotification(tx, {
      eventType: "BOOKING_CANCELLED_BY_USER",
      channel: "EMAIL",
      recipient: booking.customerEmail,
      subject: `Booking Cancelled — Seats ${bSeats.map((s) => s.seatNumber).join(", ")}`,
      payload: {
        customerName: booking.customerName,
        seats: bSeats.map((s) => s.seatNumber),
        refundAmountPaise,
      },
    });

    return {
      ok: true as const,
      pnr: booking.pnr,
      refundAmountPaise,
    };
  });

  if (result.ok && createdRefundId) {
    await processSingleRefund(db, gateway, createdRefundId);
    await dispatchOutboxBatch(db).catch(() => undefined);
  }

  return result;
}
