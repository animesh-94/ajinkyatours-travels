"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import {
  createCancelOtpChallenge,
  renderCancelOtpEmail,
  verifyCancelOtpChallenge,
} from "@/lib/booking/cancel-otp";
import {
  calculateCancellationQuote,
  maskEmailAddress,
} from "@/lib/booking/cancellation-policy";
import {
  cancelGuestBooking,
  createPendingBookingAndOrder,
  finalizeCapturedPayment,
  validateReferralCode,
} from "@/lib/booking/checkout";
import { acquireSeatHold, releaseHoldByToken } from "@/lib/booking/holds";
import { getBookingTicket, type BookingTicketView } from "@/lib/booking/queries";
import { logError, logInfo, logWarn } from "@/lib/logger";
import {
  isSmtpConfigured,
  sendRawSmtpEmail,
} from "@/lib/notifications/smtp-notifier";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatIstDateTime } from "@/lib/time";
import {
  cancelGuestBookingInputSchema,
  checkoutFormSchema,
  confirmPaymentInputSchema,
  holdSeatsInputSchema,
  requestCancelOtpInputSchema,
  trackBookingInputSchema,
  verifyCancelOtpInputSchema,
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

export async function requestCancelOtpAction(rawInput: unknown): Promise<
  | {
      ok: true;
      challengeToken: string;
      maskedEmail: string;
      expiresAtIso: string;
      feePaise: number;
      refundPaise: number;
    }
  | { ok: false; code: string; message: string }
> {
  const parsed = requestCancelOtpInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ??
        "Enter a valid booking reference and WhatsApp number.",
    };
  }

  try {
    const db = getDb();
    const ip = await getClientIp();
    const rl = await checkRateLimit(db, {
      bucket: "cancel_otp_send",
      identifier: `${ip}:${parsed.data.pnr}`,
      limit: 3,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        message:
          "Too many OTP requests for this booking. Please wait 15 minutes or call our helpline.",
      };
    }

    const ticket = await getBookingTicket(db, parsed.data.pnr, parsed.data.phone);
    if (!ticket) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "No booking matches that reference and WhatsApp number.",
      };
    }

    if (ticket.status !== "CONFIRMED") {
      return {
        ok: false,
        code: "NOT_CANCELLABLE",
        message: `This booking is already in status ${ticket.status.replace(/_/g, " ")} and cannot be cancelled online.`,
      };
    }

    const quote = calculateCancellationQuote({
      departureTime: ticket.departureTimeIso,
      totalPaidPaise: ticket.totalAmountPaise,
    });

    if (quote.isWithinCutoff) {
      return {
        ok: false,
        code: "PAST_CUTOFF",
        message: `Self-service cancellation closes ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours before departure (non-refundable within ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours). Call ${SITE_CONFIG.supportPhone} for support.`,
      };
    }

    if (!ticket.customerEmail?.trim()) {
      return {
        ok: false,
        code: "NO_EMAIL",
        message: `No email address is registered on this booking. Call ${SITE_CONFIG.supportPhone} to cancel.`,
      };
    }

    const challenge = createCancelOtpChallenge({
      pnr: ticket.pnr,
      phone: parsed.data.phone,
      ttlSeconds: 300,
    });

    const emailDoc = renderCancelOtpEmail({
      customerName: ticket.customerName,
      otp: challenge.otp,
      routeName: ticket.routeNameEn,
      departureDateLabel: formatIstDateTime(ticket.departureTimeIso),
      seats: ticket.passengers.map((p) => p.seatNumber),
      feePaise: quote.feePaise,
      refundPaise: quote.refundPaise,
    });

    let delivered = false;
    let deliveryError = "Email service is not configured.";

    if (isSmtpConfigured()) {
      const smtpRes = await sendRawSmtpEmail({
        to: ticket.customerEmail.trim(),
        subject: emailDoc.subject,
        text: emailDoc.text,
        html: emailDoc.html,
      });
      delivered = smtpRes.ok;
      if (!smtpRes.ok) deliveryError = smtpRes.error ?? deliveryError;
    } else if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const from =
        process.env.RESEND_FROM_EMAIL ??
        `${SITE_CONFIG.brandName} <${SITE_CONFIG.supportEmail}>`;
      const { error } = await resend.emails.send({
        from,
        to: ticket.customerEmail.trim(),
        subject: emailDoc.subject,
        html: emailDoc.html,
        text: emailDoc.text,
      });
      delivered = !error;
      if (error) deliveryError = error.message;
    }

    if (!delivered) {
      logWarn("cancel_otp_email_failed", {
        route: "action:requestCancelOtpAction",
        pnr: ticket.pnr,
        error: deliveryError,
      });
      return {
        ok: false,
        code: "EMAIL_DELIVERY_FAILED",
        message: `Could not send verification OTP email right now. Please try again shortly or call ${SITE_CONFIG.supportPhone}.`,
      };
    }

    logInfo("cancel_otp_sent", {
      route: "action:requestCancelOtpAction",
      pnr: ticket.pnr,
    });

    return {
      ok: true,
      challengeToken: challenge.challengeToken,
      maskedEmail: maskEmailAddress(ticket.customerEmail),
      expiresAtIso: challenge.expiresAtIso,
      feePaise: quote.feePaise,
      refundPaise: quote.refundPaise,
    };
  } catch (err) {
    logError("request_cancel_otp_exception", err, {
      route: "action:requestCancelOtpAction",
      pnr: parsed.data.pnr,
    });
    return {
      ok: false,
      code: "SERVER_ERROR",
      message: `Unable to send OTP right now. Please call ${SITE_CONFIG.supportPhone}.`,
    };
  }
}

export async function verifyAndCancelGuestBookingAction(rawInput: unknown) {
  const parsed = verifyCancelOtpInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      code: "VALIDATION_ERROR" as const,
      message:
        parsed.error.issues[0]?.message ?? "Enter the 6-digit OTP to continue.",
    };
  }

  try {
    const db = getDb();
    const ip = await getClientIp();
    const rl = await checkRateLimit(db, {
      bucket: "cancel_otp_verify",
      identifier: `${ip}:${parsed.data.pnr}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return {
        ok: false as const,
        code: "RATE_LIMITED" as const,
        message:
          "Too many incorrect OTP attempts. Request a fresh OTP after 15 minutes or call our helpline.",
      };
    }

    const verification = verifyCancelOtpChallenge({
      challengeToken: parsed.data.challengeToken,
      pnr: parsed.data.pnr,
      phone: parsed.data.phone,
      otp: parsed.data.otp,
    });

    if (!verification.ok) {
      return {
        ok: false as const,
        code: verification.code,
        message:
          verification.code === "EXPIRED"
            ? "This OTP has expired (5-minute limit). Click 'Resend OTP' to get a fresh code."
            : "Incorrect 6-digit OTP. Please check your email inbox (or Spam folder) and retry.",
      };
    }

    const gateway = getPaymentGateway();
    const result = await cancelGuestBooking(db, gateway, {
      pnr: parsed.data.pnr,
      phone: parsed.data.phone,
      reason: parsed.data.reason || "Self-service cancellation (Email OTP verified)",
    });

    if (result.ok) {
      logInfo("guest_booking_cancelled_via_otp", {
        route: "action:verifyAndCancelGuestBookingAction",
        pnr: parsed.data.pnr,
      });
    } else {
      logWarn("guest_booking_otp_cancel_rejected", {
        route: "action:verifyAndCancelGuestBookingAction",
        pnr: parsed.data.pnr,
        code: result.code,
      });
    }

    return result;
  } catch (err) {
    logError("verify_cancel_otp_exception", err, {
      route: "action:verifyAndCancelGuestBookingAction",
      pnr: parsed.data.pnr,
    });
    throw err;
  }
}

