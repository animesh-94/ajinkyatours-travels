import { eq, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { bookings, payments, refunds } from "@/db/schema";
import { enqueueNotification } from "@/lib/notifications/outbox";
import type { PaymentGateway } from "@/lib/payments/gateway";

export interface ProcessRefundResult {
  refundId: string;
  status: "FLAGGED" | "REFUND_INITIATED" | "REFUNDED" | "REFUND_FAILED";
  gatewayRefundId: string | null;
  error: string | null;
}

export async function processSingleRefund(
  db: Database,
  gateway: PaymentGateway,
  refundId: string,
  initiatedByUserId?: string | null,
): Promise<ProcessRefundResult> {
  const locked = await db.transaction(async (tx) => {
    const rows = await tx
      .select({
        refund: refunds,
        payment: payments,
        booking: bookings,
      })
      .from(refunds)
      .innerJoin(payments, eq(refunds.paymentId, payments.id))
      .innerJoin(bookings, eq(refunds.bookingId, bookings.id))
      .where(eq(refunds.id, refundId))
      .for("update");

    const row = rows[0];
    if (!row) {
      throw new Error(`Refund ${refundId} not found`);
    }

    if (row.refund.status === "REFUNDED") {
      return { skip: true as const, row };
    }

    if (!row.payment.gatewayPaymentId) {
      await tx
        .update(refunds)
        .set({
          status: "REFUND_FAILED",
          attemptCount: sql`${refunds.attemptCount} + 1`,
          lastError: "Missing gatewayPaymentId on payment record",
          updatedAt: new Date(),
        })
        .where(eq(refunds.id, refundId));
      return { skip: true as const, missingPaymentId: true as const, row };
    }

    await tx
      .update(refunds)
      .set({
        status: "REFUND_INITIATED",
        attemptCount: sql`${refunds.attemptCount} + 1`,
        initiatedByUserId: initiatedByUserId ?? row.refund.initiatedByUserId,
        initiatedAt: row.refund.initiatedAt ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(refunds.id, refundId));

    return { skip: false as const, row };
  });

  if (locked.skip) {
    if ("missingPaymentId" in locked && locked.missingPaymentId) {
      return {
        refundId,
        status: "REFUND_FAILED",
        gatewayRefundId: null,
        error: "Missing gatewayPaymentId on payment record",
      };
    }
    return {
      refundId,
      status: locked.row.refund.status,
      gatewayRefundId: locked.row.refund.gatewayRefundId,
      error: locked.row.refund.lastError,
    };
  }

  try {
    const gatewayResult = await gateway.initiateRefund({
      paymentId: locked.row.payment.gatewayPaymentId as string,
      amountPaise: locked.row.refund.amountPaise,
      receipt: locked.row.refund.idempotencyKey,
      notes: {
        bookingId: locked.row.booking.id,
        pnr: locked.row.booking.pnr,
        reason: locked.row.refund.reason,
      },
    });

    const isProcessed = gatewayResult.status !== "failed";
    const nextStatus = isProcessed ? "REFUNDED" : "REFUND_FAILED";

    await db.transaction(async (tx) => {
      await tx
        .update(refunds)
        .set({
          status: nextStatus,
          gatewayRefundId: gatewayResult.refundId,
          completedAt: isProcessed ? new Date() : null,
          lastError: isProcessed ? null : "Gateway returned failed refund status",
          updatedAt: new Date(),
        })
        .where(eq(refunds.id, refundId));

      if (isProcessed) {
        await tx
          .update(payments)
          .set({ status: "REFUNDED", updatedAt: new Date() })
          .where(eq(payments.id, locked.row.payment.id));

        await enqueueNotification(tx, {
          eventType: "REFUND_COMPLETED",
          channel: "EMAIL",
          recipient: locked.row.booking.customerEmail,
          subject: `Refund Processed — PNR ${locked.row.booking.pnr}`,
          payload: {
            pnr: locked.row.booking.pnr,
            customerName: locked.row.booking.customerName,
            refundAmountPaise: locked.row.refund.amountPaise,
          },
        });
      }
    });

    return {
      refundId,
      status: nextStatus,
      gatewayRefundId: gatewayResult.refundId,
      error: isProcessed ? null : "Gateway returned failed refund status",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Refund gateway error";
    await db
      .update(refunds)
      .set({
        status: "REFUND_FAILED",
        lastError: message,
        updatedAt: new Date(),
      })
      .where(eq(refunds.id, refundId));

    return {
      refundId,
      status: "REFUND_FAILED",
      gatewayRefundId: null,
      error: message,
    };
  }
}

