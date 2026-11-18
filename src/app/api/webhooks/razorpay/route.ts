import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { finalizeCapturedPayment } from "@/lib/booking/checkout";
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
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id");
  const rawBody = await request.text();

  if (!signature) {
    return NextResponse.json(
      { error: "Missing webhook signature" },
      { status: 400 },
    );
  }

  const gateway = getPaymentGateway();
  if (!gateway.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 },
    );
  }

  const parsed = JSON.parse(rawBody) as RazorpayWebhookBody;
  if (parsed.event !== "payment.captured") {
    return NextResponse.json({ ok: true, ignored: parsed.event ?? "unknown" });
  }

  const paymentEntity = parsed.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;
  if (!orderId || !paymentId) {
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
    return NextResponse.json({ error: outcome.message }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    status: outcome.status,
    pnr: outcome.pnr,
  });
}

