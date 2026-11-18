import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { finalizeCapturedPayment } from "@/lib/booking/checkout";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getPaymentGateway } from "@/lib/payments/razorpay";

interface RazorpayWebhookBody {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  const route = "/api/webhooks/razorpay";
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id");
  const rawBody = await request.text();

  if (!signature) {
    logWarn("razorpay_webhook_missing_signature", { route, eventId: eventId ?? undefined });
    return NextResponse.json(
      { error: "Missing webhook signature" },
      { status: 400 },
    );
  }

  try {
    const gateway = getPaymentGateway();
    if (!gateway.verifyWebhookSignature(rawBody, signature)) {
      logWarn("razorpay_webhook_invalid_signature", { route, eventId: eventId ?? undefined });
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 },
      );
    }

    const parsed = JSON.parse(rawBody) as RazorpayWebhookBody;
    if (parsed.event !== "payment.captured") {
      logInfo("razorpay_webhook_ignored_event", {
        route,
        webhookEvent: parsed.event ?? "unknown",
        eventId: eventId ?? undefined,
      });
      return NextResponse.json({ ok: true, ignored: parsed.event ?? "unknown" });
    }

    const paymentEntity = parsed.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;
    if (!orderId || !paymentId) {
      logWarn("razorpay_webhook_missing_ids", {
        route,
        orderId: orderId ?? undefined,
        paymentId: paymentId ?? undefined,
      });
      return NextResponse.json(
        { error: "Missing order_id or payment id" },
        { status: 400 },
      );
    }

    const db = getDb();
    if (eventId) {
      const existing = await db
        .select({ id: payments.id })
        .from(payments)
        .where(eq(payments.webhookEventId, eventId))
        .limit(1);
      if (existing.length > 0) {
        logInfo("razorpay_webhook_deduplicated", {
          route,
          orderId,
          paymentId,
          eventId,
        });
        return NextResponse.json({ ok: true, deduplicated: true });
      }
    }

    const outcome = await finalizeCapturedPayment(db, gateway, {
      gatewayOrderId: orderId,
      gatewayPaymentId: paymentId,
      webhookEventId: eventId ?? undefined,
      rawWebhookPayload: parsed as Record<string, unknown>,
    });

    if (!outcome.ok) {
      logWarn("razorpay_webhook_order_not_found", {
        route,
        orderId,
        paymentId,
        reason: outcome.message,
      });
      return NextResponse.json({ error: outcome.message }, { status: 404 });
    }

    logInfo("razorpay_webhook_processed", {
      route,
      orderId,
      paymentId,
      pnr: outcome.pnr,
      status: outcome.status,
      alreadyProcessed: outcome.alreadyProcessed,
    });

    return NextResponse.json({
      ok: true,
      status: outcome.status,
      pnr: outcome.pnr,
    });
  } catch (err) {
    logError("razorpay_webhook_exception", err, {
      route,
      eventId: eventId ?? undefined,
    });
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}

