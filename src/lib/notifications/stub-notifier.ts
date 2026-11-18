import crypto from "node:crypto";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

export class StubSmsWhatsappNotifier implements Notifier {
  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const stubId = `${message.channel.toLowerCase()}_stub_${crypto.randomBytes(6).toString("hex")}`;
    return {
      ok: true,
      providerMessageId: stubId,
    };
  }
}

