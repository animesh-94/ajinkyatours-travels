import { and, asc, eq, lte } from "drizzle-orm";
import type { Database } from "@/db";
import { notificationOutbox } from "@/db/schema";
import type { OutboxPayload } from "@/db/types";
import type { Notifier } from "./notifier";
import { ResendEmailNotifier } from "./resend-notifier";
import { StubSmsWhatsappNotifier } from "./stub-notifier";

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
  },
): Promise<OutboxDispatchSummary> {
  const limit = options?.limit ?? 20;
  const emailNotifier = options?.emailNotifier ?? new ResendEmailNotifier();
  const smsWhatsappNotifier =
    options?.smsWhatsappNotifier ?? new StubSmsWhatsappNotifier();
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
      row.channel === "EMAIL" ? emailNotifier : smsWhatsappNotifier;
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
      await db
        .update(notificationOutbox)
        .set({
          status: exhausted ? "FAILED" : "PENDING",
          attemptCount: nextAttempts,
          lastError: result.error ?? "Delivery failed",
          nextAttemptAt: new Date(Date.now() + backoffSeconds * 1000),
          updatedAt: new Date(),
        })
        .where(eq(notificationOutbox.id, row.id));
    }
  }

  return {
    processed: pending.length,
    sent,
    failed,
  };
}

