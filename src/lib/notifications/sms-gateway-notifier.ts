import { formatIndianWhatsAppPhone } from "./bus-dispatch";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

export interface SmsGatewayConfig {
  url: string;
  token: string | null;
}

export function getSmsGatewayConfig(): SmsGatewayConfig | null {
  const url = process.env.SMS_GATEWAY_URL?.trim();
  if (!url) return null;
  return {
    url,
    token: process.env.SMS_GATEWAY_TOKEN?.trim() || null,
  };
}

export function isSmsGatewayConfigured(): boolean {
  return getSmsGatewayConfig() !== null;
}

/**
 * Generic HTTP SMS Gateway adapter compatible with zero-cost self-hosted Android
 * SIM SMS Gateways (e.g. Traccar SMS Gateway / Android SMS Gateway) as well as
 * custom webhook SMS relays.
 */
export class HttpSmsGatewayNotifier implements Notifier {
  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const cfg = getSmsGatewayConfig();
    if (!cfg) {
      return {
        ok: false,
        error: "SMS_GATEWAY_URL is not configured",
      };
    }

    const digits = formatIndianWhatsAppPhone(message.recipient);
    if (digits.length < 10) {
      return {
        ok: false,
        error: `Invalid SMS phone number: ${message.recipient}`,
      };
    }

    const text =
      message.payload.renderedMessage?.trim() ||
      message.payload.reason?.trim() ||
      "Ajinkya Tours booking update.";

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (cfg.token) {
      headers.Authorization = cfg.token.startsWith("Bearer ") || cfg.token.startsWith("Basic ")
        ? cfg.token
        : `Bearer ${cfg.token}`;
    }

    try {
      const response = await fetch(cfg.url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: `+${digits}`,
          phoneNumbers: [`+${digits}`],
          message: text,
          text,
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => "");
        return {
          ok: false,
          error: `SMS Gateway failed (${response.status}): ${bodyText.slice(0, 160)}`,
        };
      }

      const data = (await response.json().catch(() => null)) as {
        id?: string;
        messageId?: string;
      } | null;

      return {
        ok: true,
        providerMessageId: data?.id ?? data?.messageId ?? undefined,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Unknown SMS gateway error",
      };
    }
  }
}
