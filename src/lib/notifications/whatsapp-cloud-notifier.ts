import { formatIndianWhatsAppPhone } from "./bus-dispatch";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

export interface WhatsAppCloudConfig {
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
  dispatchTemplateName: string | null;
  templateLanguage: string;
}

export function getWhatsAppCloudConfig(): WhatsAppCloudConfig | null {
  const accessToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) return null;

  return {
    accessToken,
    phoneNumberId,
    apiVersion: process.env.WHATSAPP_CLOUD_API_VERSION?.trim() || "v21.0",
    dispatchTemplateName:
      process.env.WHATSAPP_DISPATCH_TEMPLATE_NAME?.trim() || null,
    templateLanguage: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en",
  };
}

export function isWhatsAppCloudConfigured(): boolean {
  return getWhatsAppCloudConfig() !== null;
}

function buildFallbackText(msg: NotificationMessage): string {
  const p = msg.payload;
  if (p.renderedMessage?.trim()) {
    return p.renderedMessage.trim();
  }
  const lines: string[] = [];
  if (p.customerName) lines.push(`Namaskar ${p.customerName},`);
  if (p.reason) lines.push(p.reason);
  if (p.routeName) lines.push(`Tour: ${p.routeName}`);
  if (p.boardingPoint) lines.push(`Pickup: ${p.boardingPoint}`);
  if (p.pickupTime) lines.push(`Time: ${p.pickupTime}`);
  if (p.busNumber) lines.push(`Bus No: ${p.busNumber}`);
  if (p.seats && p.seats.length > 0) lines.push(`Seats: ${p.seats.join(", ")}`);
  return lines.join("\n") || "Ajinkya Tours booking update.";
}

/**
 * Official Meta WhatsApp Cloud API adapter (₹0/month subscription; pay-as-you-go
 * directly to Meta ~₹0.12 per Utility message in India).
 *
 * Activates automatically when WHATSAPP_CLOUD_TOKEN and WHATSAPP_PHONE_NUMBER_ID
 * are configured in environment variables.
 */
export class MetaWhatsAppCloudNotifier implements Notifier {
  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const cfg = getWhatsAppCloudConfig();
    if (!cfg) {
      return {
        ok: false,
        error:
          "Meta WhatsApp Cloud API (WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID) is not configured",
      };
    }

    const to = formatIndianWhatsAppPhone(message.recipient);
    if (to.length < 10) {
      return {
        ok: false,
        error: `Invalid WhatsApp phone number: ${message.recipient}`,
      };
    }

    const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;

    const isDispatchTemplate =
      message.eventType === "TRIP_BUS_DISPATCH" &&
      Boolean(cfg.dispatchTemplateName);

    const p = message.payload;
    const bodyPayload = isDispatchTemplate
      ? {
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: cfg.dispatchTemplateName,
            language: { code: cfg.templateLanguage },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: p.customerName || "Pilgrim" },
                  { type: "text", text: p.routeName || "Ashtavinayak Yatra" },
                  { type: "text", text: p.boardingPoint || "Scheduled Stop" },
                  { type: "text", text: p.pickupTime || "As scheduled" },
                  { type: "text", text: p.busNumber || "Assigned at boarding" },
                  {
                    type: "text",
                    text:
                      p.seats && p.seats.length > 0
                        ? p.seats.join(", ")
                        : "Confirmed",
                  },
                  {
                    type: "text",
                    text:
                      [
                        p.driverName && p.driverPhone
                          ? `Driver: ${p.driverName} (${p.driverPhone})`
                          : p.driverPhone || p.driverName || "",
                        p.tourManagerName && p.tourManagerPhone
                          ? `Manager: ${p.tourManagerName} (${p.tourManagerPhone})`
                          : p.tourManagerPhone || p.tourManagerName || "",
                        p.customMessage || "",
                      ]
                        .filter(Boolean)
                        .join(" | ") || "Please report 15 mins early.",
                  },
                ],
              },
            ],
          },
        }
      : {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: {
            preview_url: false,
            body: buildFallbackText(message),
          },
        };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });

      const data = (await response.json().catch(() => null)) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string; code?: number };
      } | null;

      if (!response.ok) {
        return {
          ok: false,
          error:
            data?.error?.message ??
            `WhatsApp Cloud API failed with HTTP ${response.status}`,
        };
      }

      return {
        ok: true,
        providerMessageId: data?.messages?.[0]?.id ?? undefined,
      };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unknown WhatsApp Cloud API error",
      };
    }
  }
}
