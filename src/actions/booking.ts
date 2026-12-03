"use server";

import { headers } from "next/headers";
import { getDb } from "@/db";
import {
  cancelGuestBooking,
  createPendingBookingAndOrder,
  finalizeCapturedPayment,
  validateReferralCode,
} from "@/lib/booking/checkout";
import { acquireSeatHold, releaseHoldByToken } from "@/lib/booking/holds";
import { getBookingTicket, type BookingTicketView } from "@/lib/booking/queries";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  cancelGuestBookingInputSchema,
  checkoutFormSchema,
  confirmPaymentInputSchema,
  holdSeatsInputSchema,
  trackBookingInputSchema,
} from "@/lib/validation/booking";

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip") ?? "unknown";
}

export async function holdSeatsAction(rawInput: unknown) {
  const parsed = holdSeatsInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      code: "VALIDATION_ERROR" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid seat hold request.",
    };
  }

  try {
    const db = getDb();
    const ip = await getClientIp();
    const rl = await checkRateLimit(db, {
      bucket: "hold",
      identifier: ip,
      limit: 20,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      logWarn("hold_rate_limited", {
        route: "action:holdSeatsAction",
        tripId: parsed.data.tripId,
      });
      return {
        ok: false as const,
        code: "RATE_LIMITED" as const,
        message: "Too many seat hold attempts. Wait one minute and try again.",
      };
    }

    const outcome = await acquireSeatHold(db, parsed.data);
    if (outcome.ok) {
      logInfo("hold_acquired", {
        route: "action:holdSeatsAction",
        tripId: parsed.data.tripId,
        holdToken: outcome.holdToken,
        seatCount: parsed.data.seatIds.length,
      });
    } else {
      logWarn("hold_rejected", {
        route: "action:holdSeatsAction",
        tripId: parsed.data.tripId,
        code: outcome.code,
      });
    }
    return outcome;
  } catch (err) {
    logError("hold_seats_exception", err, {
      route: "action:holdSeatsAction",
      tripId: parsed.data.tripId,
    });
    throw err;
  }
}

export async function releaseHoldAction(holdToken: string) {
  if (!holdToken || holdToken.length < 16) {
    return { released: false };
  }
  const db = getDb();
  return releaseHoldByToken(db, holdToken);
}

export async function validateReferralCodeAction(code: string) {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) {
    return { ok: true as const, valid: false };
  }

  const db = getDb();
  const ip = await getClientIp();
  const rl = await checkRateLimit(db, {
    bucket: "referral",
    identifier: ip,
    limit: 15,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return {
      ok: false as const,
      valid: false,
      message: "Too many referral checks. Wait a moment and retry.",
    };
  }

  const res = await validateReferralCode(db, trimmed);
  return {
    ok: true as const,
    valid: res.valid,
    agencyName: res.agencyName,
  };
}

export async function initiateCheckoutAction(rawInput: unknown) {
  const parsed = checkoutFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      code: "VALIDATION_ERROR" as const,
      message:
        parsed.error.issues[0]?.message ?? "Check passenger and contact details.",
    };
  }

  try {
    const db = getDb();
    const ip = await getClientIp();
    const rl = await checkRateLimit(db, {
      bucket: "booking",
      identifier: ip,
      limit: 12,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      logWarn("checkout_rate_limited", {
        route: "action:initiateCheckoutAction",
        holdToken: parsed.data.holdToken,
      });
      return {
        ok: false as const,
        code: "RATE_LIMITED" as const,
        message: "Too many booking requests. Wait one minute before retrying.",
      };
    }

    const gateway = getPaymentGateway();
    return await createPendingBookingAndOrder(db, gateway, parsed.data, {
      channel: "GUEST_WEB",
    });
  } catch (err) {
    logError("initiate_checkout_exception", err, {
      route: "action:initiateCheckoutAction",
      holdToken: parsed.data.holdToken,
    });
    throw err;
  }
}

export async function confirmPaymentAction(rawInput: unknown) {
  const parsed = confirmPaymentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message: "Invalid payment verification payload.",
    };
  }

  try {
    const gateway = getPaymentGateway();
    const validSig = gateway.verifyCheckoutSignature({
      orderId: parsed.data.gatewayOrderId,
      paymentId: parsed.data.gatewayPaymentId,
      signature: parsed.data.gatewaySignature,
    });

    if (!validSig) {
      logWarn("confirm_payment_invalid_signature", {
        route: "action:confirmPaymentAction",
        orderId: parsed.data.gatewayOrderId,
        paymentId: parsed.data.gatewayPaymentId,
      });
      return {
        ok: false as const,
        message: "Payment signature verification failed.",
      };
    }

    const db = getDb();
    return await finalizeCapturedPayment(db, gateway, {
      gatewayOrderId: parsed.data.gatewayOrderId,
      gatewayPaymentId: parsed.data.gatewayPaymentId,
      gatewaySignature: parsed.data.gatewaySignature,
    });
  } catch (err) {
    logError("confirm_payment_exception", err, {
      route: "action:confirmPaymentAction",
      orderId: parsed.data.gatewayOrderId,
      paymentId: parsed.data.gatewayPaymentId,
    });
    throw err;
  }
}

export async function trackBookingAction(rawInput: unknown): Promise<
  | { ok: true; ticket: BookingTicketView }
  | { ok: false; message: string }
> {
  const parsed = trackBookingInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Enter a valid booking reference and phone.",
    };
  }

  const db = getDb();
  const ip = await getClientIp();
  const rl = await checkRateLimit(db, {
    bucket: "track",
    identifier: ip,
    limit: 20,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Too many lookup attempts. Wait one minute and try again.",
    };
  }

  const ticket = await getBookingTicket(db, parsed.data.pnr, parsed.data.phone);
  if (!ticket) {
    return {
      ok: false,
      message: "No booking matches that reference and phone number.",
    };
  }

  return { ok: true, ticket };
}

export async function cancelGuestBookingAction(rawInput: unknown) {
  const parsed = cancelGuestBookingInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      code: "VALIDATION_ERROR" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid cancellation request.",
    };
  }

  try {
    const db = getDb();
    const ip = await getClientIp();
    const rl = await checkRateLimit(db, {
      bucket: "cancel",
      identifier: ip,
      limit: 10,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return {
        ok: false as const,
        code: "RATE_LIMITED" as const,
        message: "Too many cancellation attempts. Wait one minute.",
      };
    }

    const gateway = getPaymentGateway();
    const result = await cancelGuestBooking(db, gateway, parsed.data);
    if (result.ok) {
      logInfo("guest_booking_cancelled", {
        route: "action:cancelGuestBookingAction",
        pnr: parsed.data.pnr,
      });
    } else {
      logWarn("guest_booking_cancel_rejected", {
        route: "action:cancelGuestBookingAction",
        pnr: parsed.data.pnr,
        code: result.code,
      });
    }
    return result;
  } catch (err) {
    logError("cancel_guest_booking_exception", err, {
      route: "action:cancelGuestBookingAction",
      pnr: parsed.data.pnr,
    });
    throw err;
  }
}

