"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { brokerWalletTopupRequests, seatHolds } from "@/db/schema";
import { requireApprovedBrokerAction } from "@/lib/auth/guards";
import {
  createPendingBookingAndOrder,
  finalizeCapturedPayment,
} from "@/lib/booking/checkout";
import { acquireSeatHold } from "@/lib/booking/holds";
import { getTripDetailWithSeats, searchPublicTrips } from "@/lib/booking/queries";
import {
  computeBrokerCommission,
  computeBrokerWalletPayable,
} from "@/lib/broker/commission";
import { getBrokerEffectiveRateBps } from "@/lib/broker/queries";
import { bookWithBrokerWallet } from "@/lib/broker/wallet";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import {
  checkoutFormSchema,
  confirmPaymentInputSchema,
  holdSeatsInputSchema,
  tripSearchSchema,
} from "@/lib/validation/booking";
import { brokerWalletTopupRequestSchema } from "@/lib/validation/broker";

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

  const couponDiscountBps = SITE_CONFIG.bookingRules.brokerCouponDiscountBps;
  const couponDiscountPaise =
    couponDiscountBps > 0
      ? Math.round((hold.quotedSubtotalPaise * couponDiscountBps) / 10000)
      : 0;
  const discountedSubtotalPaise = Math.max(
    100,
    hold.quotedSubtotalPaise - couponDiscountPaise,
  );
  const effectiveGstPaise =
    SITE_CONFIG.bookingRules.gstRateBps > 0 && hold.quotedGstPaise > 0
      ? Math.round(
          (discountedSubtotalPaise * SITE_CONFIG.bookingRules.gstRateBps) /
            10000,
        )
      : 0;
  const effectiveTotalPaise = discountedSubtotalPaise + effectiveGstPaise;

  const effectiveRateBps = await getBrokerEffectiveRateBps(
    db,
    ctx.commissionRateBps,
  );
  const commission = computeBrokerCommission(
    discountedSubtotalPaise,
    effectiveRateBps,
  );
  const walletDebitPaise = computeBrokerWalletPayable(
    effectiveTotalPaise,
    commission.commissionPaise,
  );

  return {
    ok: true as const,
    holdToken: holdRes.holdToken,
    expiresAtIso: holdRes.expiresAtIso,
    quotedSubtotalPaise: discountedSubtotalPaise,
    quotedGstPaise: effectiveGstPaise,
    quotedTotalPaise: effectiveTotalPaise,
    effectiveRateBps: commission.effectiveRateBps,
    commissionPaise: commission.commissionPaise,
    wholesaleNetPaise: commission.wholesaleNetPaise,
    walletDebitPaise,
    walletBalancePaise: ctx.walletBalancePaise,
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

export async function brokerBookWithWalletAction(rawInput: unknown) {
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
  const res = await bookWithBrokerWallet(db, parsed.data, {
    brokerId: ctx.brokerId,
    bookedByUserId: ctx.userId,
  });

  if (res.ok) {
    revalidatePath("/broker");
    revalidatePath("/broker/wallet");
    revalidatePath("/broker/bookings");
    revalidatePath("/broker/book");
  }

  return res;
}

export async function brokerRequestWalletTopupAction(rawInput: unknown) {
  const ctx = await requireApprovedBrokerAction();
  const parsed = brokerWalletTopupRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message:
        parsed.error.issues[0]?.message ?? "Check top-up amount and UTR details.",
    };
  }

  const db = getDb();
  await db.insert(brokerWalletTopupRequests).values({
    brokerId: ctx.brokerId,
    amountPaise: parsed.data.amountPaise,
    paymentMethod: parsed.data.paymentMethod,
    utrReference: parsed.data.utrReference,
    note: parsed.data.note?.trim() || null,
    status: "PENDING",
  });

  revalidatePath("/broker/wallet");
  revalidatePath("/admin/brokers");

  return { ok: true as const };
}

