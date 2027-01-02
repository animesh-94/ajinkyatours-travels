import { and, asc, eq, lte } from "drizzle-orm";
import type { Database } from "@/db";
import { notificationOutbox } from "@/db/schema";
import type { OutboxPayload } from "@/db/types";
import type { Notifier } from "./notifier";
import { notifyOperatorAlert } from "./operator-alerts";
import { ResendEmailNotifier } from "./resend-notifier";
import {
  HttpSmsGatewayNotifier,
  isSmsGatewayConfigured,
} from "./sms-gateway-notifier";
import { isSmtpConfigured, SmtpEmailNotifier } from "./smtp-notifier";
import { StubSmsWhatsappNotifier } from "./stub-notifier";
import {
  isWhatsAppCloudConfigured,
  MetaWhatsAppCloudNotifier,
} from "./whatsapp-cloud-notifier";
import { logWarn } from "@/lib/logger";

type DbOrTx = Pick<Database, "insert" | "select" | "update">;

export interface EnqueueNotificationInput {
  eventType: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  recipient: string;
  subject?: string;
  payload: OutboxPayload;
}

export async function enqueueNotification(
  dbOrTx: DbOrTx,
  input: EnqueueNotificationInput,
): Promise<void> {
  await dbOrTx.insert(notificationOutbox).values({
    eventType: input.eventType,
    channel: input.channel,
    recipient: input.recipient,
    subject: input.subject ?? null,
    payload: input.payload,
    status: "PENDING",
  });
}

export interface OutboxDispatchSummary {
  processed: number;
  sent: number;
  failed: number;
}

export async function dispatchOutboxBatch(
  db: Database,
  options?: {
    limit?: number;
    emailNotifier?: Notifier;
    smsWhatsappNotifier?: Notifier;
    whatsappNotifier?: Notifier;
    smsNotifier?: Notifier;
  },
): Promise<OutboxDispatchSummary> {
  const limit = options?.limit ?? 20;
  const emailNotifier =
    options?.emailNotifier ??
    (isSmtpConfigured() ? new SmtpEmailNotifier() : new ResendEmailNotifier());
  const fallbackStub = new StubSmsWhatsappNotifier();
  const whatsappNotifier =
    options?.whatsappNotifier ??
    options?.smsWhatsappNotifier ??
    (isWhatsAppCloudConfigured()
      ? new MetaWhatsAppCloudNotifier()
      : fallbackStub);
  const smsNotifier =
    options?.smsNotifier ??
    options?.smsWhatsappNotifier ??
    (isSmsGatewayConfigured() ? new HttpSmsGatewayNotifier() : fallbackStub);
  const now = new Date();

  const pending = await db
    .select()
    .from(notificationOutbox)
    .where(
      and(
        eq(notificationOutbox.status, "PENDING"),
        lte(notificationOutbox.nextAttemptAt, now),
      ),
    )
    .orderBy(asc(notificationOutbox.createdAt))
    .limit(limit);

  let sent = 0;
  let failed = 0;

  for (const row of pending) {
    const notifier =
      row.channel === "EMAIL"
        ? emailNotifier
        : row.channel === "WHATSAPP"
          ? whatsappNotifier
          : smsNotifier;
    const result = await notifier.send({
      id: row.id,
      eventType: row.eventType,
      channel: row.channel,
      recipient: row.recipient,
      subject: row.subject,
      payload: row.payload,
    });

    const nextAttempts = row.attemptCount + 1;

    if (result.ok) {
      sent += 1;
      await db
        .update(notificationOutbox)
        .set({
          status: "SENT",
          attemptCount: nextAttempts,
          providerMessageId: result.providerMessageId ?? null,
          sentAt: new Date(),
          lastError: null,
          updatedAt: new Date(),
        })
        .where(eq(notificationOutbox.id, row.id));
    } else {
      failed += 1;
      const exhausted = nextAttempts >= 5;
      const backoffSeconds = Math.min(3600, 30 * 2 ** nextAttempts);
      const errorMessage = result.error ?? "Delivery failed";

      await db
        .update(notificationOutbox)
        .set({
          status: exhausted ? "FAILED" : "PENDING",
          attemptCount: nextAttempts,
          lastError: errorMessage,
          nextAttemptAt: new Date(Date.now() + backoffSeconds * 1000),
          updatedAt: new Date(),
        })
        .where(eq(notificationOutbox.id, row.id));

      const pnr =
        typeof row.payload?.pnr === "string" ? row.payload.pnr : undefined;

      if (exhausted) {
        await notifyOperatorAlert({
          event: "outbox_retries_exhausted",
          subject: `Notification Outbox Failed (${row.eventType})`,
          message: `Outbox item ${row.id} (${row.channel} to ${row.recipient}) exhausted all ${nextAttempts} retry attempts: ${errorMessage}`,
          context: {
            outboxId: row.id,
            eventType: row.eventType,
            channel: row.channel,
            recipient: row.recipient,
            attemptCount: nextAttempts,
            pnr,
            lastError: errorMessage,
          },
        });
      } else {
        logWarn("outbox_delivery_retry_scheduled", {
          outboxId: row.id,
          eventType: row.eventType,
          channel: row.channel,
          attemptCount: nextAttempts,
          backoffSeconds,
          pnr,
          lastError: errorMessage,
        });
      }
    }
  }

  return {
    processed: pending.length,
    sent,
    failed,
  };
}

