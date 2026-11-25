import { eq, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { bookings, brokerCommissionLedger, payments } from "@/db/schema";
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
    transfer?: {
      entity?: {
        id?: string;
        source?: string;
        recipient?: string;
        amount?: number;
        status?: string;
        notes?: {
          bookingId?: string;
          pnr?: string;
        };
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
    logWarn("razorpay_webhook_missing_signature", {
      route,
      eventId: eventId ?? undefined,
    });
    return NextResponse.json(
      { error: "Missing webhook signature" },
      { status: 400 },
    );
  }

  try {
    const gateway = getPaymentGateway();
    if (!gateway.verifyWebhookSignature(rawBody, signature)) {
      logWarn("razorpay_webhook_invalid_signature", {
        route,
        eventId: eventId ?? undefined,
      });
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 },
      );
    }

    const parsed = JSON.parse(rawBody) as RazorpayWebhookBody;
    const db = getDb();

    // Handle Razorpay Route instant broker transfer webhooks (no settlement hold)
    if (
      parsed.event === "transfer.processed" ||
      parsed.event === "transfer.failed" ||
      parsed.event === "transfer.reversed"
    ) {
      const transfer = parsed.payload?.transfer?.entity;
      const transferId = transfer?.id;
      const sourceId = transfer?.source;
      const bookingIdNote = transfer?.notes?.bookingId;

      if (!transferId) {
        return NextResponse.json(
          { error: "Missing transfer id" },
          { status: 400 },
        );
      }

      const conditions = [eq(payments.routeTransferId, transferId)];
      if (sourceId) {
        conditions.push(eq(payments.gatewayPaymentId, sourceId));
        conditions.push(eq(payments.gatewayOrderId, sourceId));
      }
      if (bookingIdNote) {
        conditions.push(eq(payments.bookingId, bookingIdNote));
      }

      const matched = await db
        .select({
          payment: payments,
          booking: bookings,
        })
        .from(payments)
        .innerJoin(bookings, eq(payments.bookingId, bookings.id))
        .where(or(...conditions))
        .limit(1);

      const row = matched[0];
      if (!row) {
        logWarn("razorpay_route_transfer_unmatched", {
          route,
          webhookEvent: parsed.event,
          transferId,
          sourceId: sourceId ?? undefined,
        });
        return NextResponse.json({ ok: true, unmatched: true });
      }

      const nextTransferStatus =
        parsed.event === "transfer.processed"
          ? "PROCESSED"
          : parsed.event === "transfer.reversed"
            ? "REVERSED"
            : "FAILED";

      const now = new Date();
      await db.transaction(async (tx) => {
        await tx
          .update(payments)
          .set({
            routeTransferId: transferId,
            routeTransferAccountId:
              transfer.recipient ?? row.payment.routeTransferAccountId,
            routeTransferAmountPaise:
              typeof transfer.amount === "number" && transfer.amount > 0
                ? transfer.amount
                : row.payment.routeTransferAmountPaise,
            routeTransferStatus: nextTransferStatus,
            updatedAt: now,
          })
          .where(eq(payments.id, row.payment.id));

        if (
          parsed.event === "transfer.processed" &&
          row.booking.brokerId &&
          (row.booking.brokerCommissionPaise ?? 0) > 0
        ) {
          await tx
            .insert(brokerCommissionLedger)
            .values({
              brokerId: row.booking.brokerId,
              bookingId: row.booking.id,
              entryType: "PAID",
              amountPaise:
                typeof transfer.amount === "number" && transfer.amount > 0
                  ? transfer.amount
                  : (row.booking.brokerCommissionPaise ?? 50000),
              rateBpsSnapshot: row.booking.brokerCommissionRateBps,
              note: `Razorpay Route instant settlement (${transferId}) — PNR ${row.booking.pnr}`,
            })
            .onConflictDoNothing();
        } else if (
          parsed.event === "transfer.reversed" &&
          row.booking.brokerId &&
          (row.booking.brokerCommissionPaise ?? 0) > 0
        ) {
          await tx
            .insert(brokerCommissionLedger)
            .values({
              brokerId: row.booking.brokerId,
              bookingId: row.booking.id,
              entryType: "REVERSED",
              amountPaise:
                typeof transfer.amount === "number" && transfer.amount > 0
                  ? transfer.amount
                  : (row.booking.brokerCommissionPaise ?? 50000),
              rateBpsSnapshot: row.booking.brokerCommissionRateBps,
              note: `Razorpay Route transfer reversed (${transferId}) — PNR ${row.booking.pnr}`,
            })
            .onConflictDoNothing();
        }
      });

      logInfo("razorpay_route_transfer_synced", {
        route,
        webhookEvent: parsed.event,
        transferId,
        pnr: row.booking.pnr,
        status: nextTransferStatus,
      });

      return NextResponse.json({
        ok: true,
        transferId,
        routeTransferStatus: nextTransferStatus,
        pnr: row.booking.pnr,
      });
    }

    if (parsed.event !== "payment.captured") {
      logInfo("razorpay_webhook_ignored_event", {
        route,
        webhookEvent: parsed.event ?? "unknown",
        eventId: eventId ?? undefined,
      });
      return NextResponse.json({
        ok: true,
        ignored: parsed.event ?? "unknown",
      });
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
