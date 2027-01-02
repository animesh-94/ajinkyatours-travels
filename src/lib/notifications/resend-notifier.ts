import { Resend } from "resend";
import { SITE_CONFIG } from "@/config/site";
import { renderNotificationEmail } from "./smtp-notifier";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

export class ResendEmailNotifier implements Notifier {
  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const apiKey = process.env.RESEND_API_KEY;
    const from =
      process.env.RESEND_FROM_EMAIL ??
      `${SITE_CONFIG.brandName} <${SITE_CONFIG.supportEmail}>`;

    if (!apiKey) {
      return {
        ok: false,
        error: "RESEND_API_KEY is not configured",
      };
    }

    try {
      const resend = new Resend(apiKey);
      const rendered = renderNotificationEmail(message);
      const { data, error } = await resend.emails.send({
        from,
        to: message.recipient,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      if (error || !data) {
        return {
          ok: false,
          error: error?.message ?? "Resend delivery failed",
        };
      }

      return {
        ok: true,
        providerMessageId: data.id,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Unknown Resend error",
      };
    }
  }
}
