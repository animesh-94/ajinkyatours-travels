import { Resend } from "resend";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmailBody(msg: NotificationMessage): {
  subject: string;
  html: string;
  text: string;
} {
  const p = msg.payload;
  const seatSummary =
    p.seats && p.seats.length > 0 ? p.seats.join(", ") : undefined;
  const subject =
    msg.subject ??
    `${SITE_CONFIG.brandName} — Booking Update${seatSummary ? ` (Seats: ${seatSummary})` : ""}`;

  const lines: string[] = [];
  if (p.customerName) lines.push(`Namaskar ${p.customerName},`);
  if (msg.eventType === "BOOKING_CONFIRMED") {
    lines.push(
      `Your Yatra seats${seatSummary ? ` (${seatSummary})` : ""} are confirmed.`,
    );
  } else if (msg.eventType === "HOLD_EXPIRED_AUTO_REFUND") {
    lines.push(
      `Your 7-minute seat hold expired before payment verification${seatSummary ? ` for seats ${seatSummary}` : ""}. A full refund has been initiated.`,
    );
  } else if (msg.eventType === "BOOKING_CANCELLED_BY_USER") {
    lines.push(
      `Your seat booking${seatSummary ? ` (${seatSummary})` : ""} has been cancelled and queued for refund.`,
    );
  } else if (msg.eventType === "BOOKING_CANCELLED_DECOMMISSION") {
    lines.push(
      `Important service update: Your scheduled trip has been cancelled due to vehicle maintenance (${p.reason ?? "vehicle decommissioned"}). A full refund has been queued.`,
    );
  } else if (p.reason) {
    lines.push(p.reason);
  }

  if (p.routeName) lines.push(`Route: ${p.routeName}`);
  if (p.departureTimeIso) {
    lines.push(`Departure: ${formatIstDateTime(p.departureTimeIso)}`);
  }
  if (p.boardingPoint) lines.push(`Boarding: ${p.boardingPoint}`);
  if (p.seats && p.seats.length > 0) {
    lines.push(`Seats: ${p.seats.join(", ")}`);
  }
  if (p.totalAmountPaise !== undefined) {
    lines.push(`Total Paid: ${formatInrFromPaise(p.totalAmountPaise)}`);
  }
  if (p.refundAmountPaise !== undefined) {
    lines.push(`Refund Amount: ${formatInrFromPaise(p.refundAmountPaise)}`);
  }

  lines.push(
    `Helpline: ${SITE_CONFIG.supportPhone} | Emergency: ${SITE_CONFIG.emergencyPhone}`,
  );
  lines.push(`${SITE_CONFIG.brandName} (${SITE_CONFIG.officeAddressEn})`);

  const text = lines.join("\n\n");
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827;">${lines
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("")}</div>`;

  return { subject, html, text };
}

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
      const rendered = renderEmailBody(message);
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
