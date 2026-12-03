import { eq, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import {
  bookings,
  brokerWalletTransactions,
  brokers,
  payments,
  refunds,
} from "@/db/schema";
import { logInfo } from "@/lib/logger";
import { notifyOperatorAlert } from "@/lib/notifications/operator-alerts";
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

    if (row.payment.gatewayName === "BROKER_WALLET") {
      if (!row.booking.brokerId) {
        await tx
          .update(refunds)
          .set({
            status: "REFUND_FAILED",
            attemptCount: sql`${refunds.attemptCount} + 1`,
            lastError: "Missing brokerId for BROKER_WALLET refund",
            updatedAt: new Date(),
          })
          .where(eq(refunds.id, refundId));
        return { skip: true as const, missingBrokerId: true as const, row };
      }

      const brokerRows = await tx
        .select()
        .from(brokers)
        .where(eq(brokers.id, row.booking.brokerId))
        .for("update");
      const broker = brokerRows[0];
      if (!broker) {
        throw new Error("Broker account not found for wallet refund");
      }

      const now = new Date();
      const walletRefundId = `WALLET_${refundId}`;
      const balanceBeforePaise = broker.walletBalancePaise;
      const balanceAfterPaise = balanceBeforePaise + row.refund.amountPaise;

      await tx
        .update(brokers)
        .set({
          walletBalancePaise: balanceAfterPaise,
          updatedAt: now,
        })
        .where(eq(brokers.id, broker.id));

      await tx.insert(brokerWalletTransactions).values({
        brokerId: broker.id,
        bookingId: row.booking.id,
        refundId,
        txType: "CREDIT_REFUND",
        deltaPaise: row.refund.amountPaise,
        balanceBeforePaise,
        balanceAfterPaise,
        idempotencyKey: `wallet_refund_${refundId}`,
        reference: row.booking.pnr,
        note: `Wallet refund credited (${row.refund.reason})`,
        createdByUserId: initiatedByUserId ?? row.refund.initiatedByUserId,
      });

      await tx
        .update(refunds)
        .set({
          status: "REFUNDED",
          gatewayRefundId: walletRefundId,
          attemptCount: sql`${refunds.attemptCount} + 1`,
          initiatedByUserId: initiatedByUserId ?? row.refund.initiatedByUserId,
          initiatedAt: row.refund.initiatedAt ?? now,
          completedAt: now,
          lastError: null,
          updatedAt: now,
        })
        .where(eq(refunds.id, refundId));

      await tx
        .update(payments)
        .set({ status: "REFUNDED", updatedAt: now })
        .where(eq(payments.id, row.payment.id));

      await enqueueNotification(tx, {
        eventType: "REFUND_COMPLETED",
        channel: "EMAIL",
        recipient: broker.email,
        subject: `Wallet Refund Credited — ${SITE_CONFIG.brandName}`,
        payload: {
          pnr: row.booking.pnr,
          customerName: broker.contactPerson,
          refundAmountPaise: row.refund.amountPaise,
        },
      });

      return {
        skip: true as const,
        walletRefunded: true as const,
        walletRefundId,
        row,
      };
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
    if ("walletRefunded" in locked && locked.walletRefunded) {
      logInfo("wallet_refund_processed", {
        refundId,
        pnr: locked.row.booking.pnr,
        brokerId: locked.row.booking.brokerId ?? undefined,
        amountPaise: locked.row.refund.amountPaise,
      });
      return {
        refundId,
        status: "REFUNDED",
        gatewayRefundId: locked.walletRefundId,
        error: null,
      };
    }
    if ("missingBrokerId" in locked && locked.missingBrokerId) {
      return {
        refundId,
        status: "REFUND_FAILED",
        gatewayRefundId: null,
        error: "Missing brokerId for BROKER_WALLET refund",
      };
    }
    if ("missingPaymentId" in locked && locked.missingPaymentId) {
      await notifyOperatorAlert({
        event: "refund_failed_missing_payment_id",
        subject: `Refund Failed — ${SITE_CONFIG.brandName}`,
        message: `Refund ${refundId} failed because payment ${locked.row.payment.id} has no gatewayPaymentId.`,
        context: {
          refundId,
          pnr: locked.row.booking.pnr,
          orderId: locked.row.payment.gatewayOrderId ?? undefined,
          amountPaise: locked.row.refund.amountPaise,
        },
      });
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
          subject: `Refund Processed — ${SITE_CONFIG.brandName}`,
          payload: {
            pnr: locked.row.booking.pnr,
            customerName: locked.row.booking.customerName,
            refundAmountPaise: locked.row.refund.amountPaise,
          },
        });
      }
    });

    if (isProcessed) {
      logInfo("refund_processed", {
        refundId,
        pnr: locked.row.booking.pnr,
        paymentId: locked.row.payment.gatewayPaymentId ?? undefined,
        gatewayRefundId: gatewayResult.refundId,
        amountPaise: locked.row.refund.amountPaise,
      });
    } else {
      await notifyOperatorAlert({
        event: "refund_failed_gateway_status",
        subject: `Refund Failed — ${SITE_CONFIG.brandName}`,
        message: `Razorpay refund ${refundId} for booking ${locked.row.booking.id} returned failed status.`,
        context: {
          refundId,
          pnr: locked.row.booking.pnr,
          paymentId: locked.row.payment.gatewayPaymentId ?? undefined,
          gatewayRefundId: gatewayResult.refundId,
          amountPaise: locked.row.refund.amountPaise,
        },
      });
    }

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

    await notifyOperatorAlert({
      event: "refund_failed_exception",
      subject: `Refund Exception — ${SITE_CONFIG.brandName}`,
      message: `Razorpay refund ${refundId} for booking ${locked.row.booking.id} threw an error: ${message}`,
      err,
      context: {
        refundId,
        pnr: locked.row.booking.pnr,
        paymentId: locked.row.payment.gatewayPaymentId ?? undefined,
        amountPaise: locked.row.refund.amountPaise,
      },
    });

    return {
      refundId,
      status: "REFUND_FAILED",
      gatewayRefundId: null,
      error: message,
    };
  }
}

