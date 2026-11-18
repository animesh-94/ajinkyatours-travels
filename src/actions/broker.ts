"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { seatHolds } from "@/db/schema";
import { requireApprovedBrokerAction } from "@/lib/auth/guards";
import {
  createPendingBookingAndOrder,
  finalizeCapturedPayment,
} from "@/lib/booking/checkout";
import { acquireSeatHold } from "@/lib/booking/holds";
import { getTripDetailWithSeats, searchPublicTrips } from "@/lib/booking/queries";
import { computeBrokerCommission } from "@/lib/broker/commission";
import { getBrokerEffectiveRateBps } from "@/lib/broker/queries";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import {
  checkoutFormSchema,
  confirmPaymentInputSchema,
  holdSeatsInputSchema,
  tripSearchSchema,
} from "@/lib/validation/booking";

export async function brokerSearchTripsAction(rawInput: unknown) {
  const ctx = await requireApprovedBrokerAction();
  const parsed = tripSearchSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message: parsed.error.issues[0]?.message ?? "Invalid search parameters.",
    };
  }

  const db = getDb();
  const [trips, effectiveRateBps] = await Promise.all([
    searchPublicTrips(db, parsed.data),
    getBrokerEffectiveRateBps(db, ctx.commissionRateBps),
  ]);

  return { ok: true as const, trips, effectiveRateBps };
}

export async function brokerGetTripSeatsAction(tripId: string) {
  const ctx = await requireApprovedBrokerAction();
  const db = getDb();
  const [trip, effectiveRateBps] = await Promise.all([
    getTripDetailWithSeats(db, tripId),
    getBrokerEffectiveRateBps(db, ctx.commissionRateBps),
  ]);
  if (!trip) {
    return {
      ok: false as const,
      message: "Trip is no longer available for booking.",
    };
  }
  return { ok: true as const, trip, effectiveRateBps };
}

export async function brokerHoldSeatsAction(rawInput: unknown) {
  const ctx = await requireApprovedBrokerAction();
  const parsed = holdSeatsInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message: parsed.error.issues[0]?.message ?? "Invalid seat selection.",
    };
  }

  const db = getDb();
  const holdRes = await acquireSeatHold(db, {
    ...parsed.data,
    createdByUserId: ctx.userId,
  });

  if (!holdRes.ok) {
    return holdRes;
  }

  const holdRows = await db
    .select()
    .from(seatHolds)
    .where(eq(seatHolds.holdToken, holdRes.holdToken))
    .limit(1);
  const hold = holdRows[0];
  if (!hold) {
    return {
      ok: false as const,
      message: "Seat hold could not be loaded after creation.",
    };
  }

  const effectiveRateBps = await getBrokerEffectiveRateBps(
    db,
    ctx.commissionRateBps,
  );
  const commission = computeBrokerCommission(
    hold.quotedSubtotalPaise,
    effectiveRateBps,
  );

  return {
    ok: true as const,
    holdToken: holdRes.holdToken,
    expiresAtIso: holdRes.expiresAtIso,
    quotedSubtotalPaise: hold.quotedSubtotalPaise,
    quotedGstPaise: hold.quotedGstPaise,
    quotedTotalPaise: hold.quotedTotalPaise,
    effectiveRateBps: commission.effectiveRateBps,
    commissionPaise: commission.commissionPaise,
    wholesaleNetPaise: commission.wholesaleNetPaise,
  };
}

export async function brokerInitiateCheckoutAction(rawInput: unknown) {
  const ctx = await requireApprovedBrokerAction();
  const parsed = checkoutFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message:
        parsed.error.issues[0]?.message ?? "Check passenger and contact fields.",
    };
  }

  const db = getDb();
  const gateway = getPaymentGateway();
  return createPendingBookingAndOrder(db, gateway, parsed.data, {
    channel: "BROKER_PORTAL",
    brokerId: ctx.brokerId,
    bookedByUserId: ctx.userId,
  });
}

export async function brokerConfirmPaymentAction(rawInput: unknown) {
  await requireApprovedBrokerAction();
  const parsed = confirmPaymentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message: "Invalid payment verification payload.",
    };
  }

  const gateway = getPaymentGateway();
  const validSig = gateway.verifyCheckoutSignature({
    orderId: parsed.data.gatewayOrderId,
    paymentId: parsed.data.gatewayPaymentId,
    signature: parsed.data.gatewaySignature,
  });
  if (!validSig) {
    return {
      ok: false as const,
      message: "Payment signature verification failed.",
    };
  }

  const db = getDb();
  return finalizeCapturedPayment(db, gateway, {
    gatewayOrderId: parsed.data.gatewayOrderId,
    gatewayPaymentId: parsed.data.gatewayPaymentId,
    gatewaySignature: parsed.data.gatewaySignature,
  });
}

