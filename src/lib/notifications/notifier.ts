import type { OutboxPayload } from "@/db/types";

export interface NotificationMessage {
  id: string;
  eventType: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  recipient: string;
  subject: string | null;
  payload: OutboxPayload;
}

export interface NotificationSendResult {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface Notifier {
  send(message: NotificationMessage): Promise<NotificationSendResult>;
}

