import nodemailer, { type Transporter } from "nodemailer";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import type {
  NotificationMessage,
  NotificationSendResult,
  Notifier,
} from "./notifier";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

const globalForSmtp = globalThis as unknown as {
  smtpTransporter?: Transporter;
  smtpTransporterKey?: string;
};

export function getSmtpConfig(): SmtpConfig | null {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.hostinger.com";
  const parsedPort = Number.parseInt(process.env.SMTP_PORT ?? "465", 10);
  const port =
    Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === "true"
      : port === 465;
  const from =
    process.env.SMTP_FROM_EMAIL?.trim() ||
    `${SITE_CONFIG.brandName} <${user}>`;

  return { host, port, secure, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

function getTransporter(cfg: SmtpConfig): Transporter {
  const cacheKey = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (
    globalForSmtp.smtpTransporter &&
    globalForSmtp.smtpTransporterKey === cacheKey
  ) {
    return globalForSmtp.smtpTransporter;
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  globalForSmtp.smtpTransporter = transporter;
  globalForSmtp.smtpTransporterKey = cacheKey;
  return transporter;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderNotificationEmail(msg: NotificationMessage): {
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

  if (msg.eventType === "TRIP_BUS_DISPATCH") {
    const driverLine =
      p.driverName && p.driverPhone
        ? `${p.driverName} (${p.driverPhone})`
        : p.driverName || p.driverPhone;
    const managerLine =
      p.tourManagerName && p.tourManagerPhone
        ? `${p.tourManagerName} (${p.tourManagerPhone})`
        : p.tourManagerName || p.tourManagerPhone;

    const detailRows: Array<[string, string]> = [];
    if (p.routeName) detailRows.push(["Tour", p.routeName]);
    if (p.departureTimeIso) {
      detailRows.push(["Departure Date", formatIstDateTime(p.departureTimeIso)]);
    }
    if (seatSummary) detailRows.push(["Your Booked Seats", seatSummary]);
    if (p.boardingPoint) detailRows.push(["Your Pickup Point", p.boardingPoint]);
    if (p.pickupTime) {
      detailRows.push([
        "Your Pickup Time",
        `${p.pickupTime} (Please report 15 mins early)`,
      ]);
    }
    if (p.busNumber) detailRows.push(["Bus Number", p.busNumber]);
    if (driverLine) detailRows.push(["Driver", driverLine]);
    if (managerLine) detailRows.push(["Tour Manager", managerLine]);

    const textLines: string[] = [
      `Namaskar ${p.customerName ?? "Pilgrim"} ji,`,
      "Your boarding and bus dispatch details are ready:",
      ...detailRows.map(([k, v]) => `${k}: ${v}`),
    ];
    if (p.customMessage) {
      textLines.push(`Important Note: ${p.customMessage}`);
    }
    textLines.push(
      `Helpline: ${SITE_CONFIG.supportPhone} | Emergency: ${SITE_CONFIG.emergencyPhone}`,
    );
    textLines.push(`${SITE_CONFIG.brandName} (${SITE_CONFIG.officeAddressEn})`);

    const rowsHtml = detailRows
      .map(
        ([label, val]) => `
        <tr>
          <td style="padding: 8px 12px; font-size: 13px; font-weight: 600; color: #52525b; border-bottom: 1px solid #f4f4f5; width: 40%;">${escapeHtml(label)}</td>
          <td style="padding: 8px 12px; font-size: 14px; font-weight: 700; color: #18181b; border-bottom: 1px solid #f4f4f5;">${escapeHtml(val)}</td>
        </tr>`,
      )
      .join("");

    const noteHtml = p.customMessage
      ? `<div style="margin: 16px 0; padding: 12px 14px; background: #fff7ed; border-left: 3px solid #9A0606; border-radius: 6px; font-size: 14px; color: #27272a;">
          <strong style="color: #9A0606;">Important Note:</strong> ${escapeHtml(p.customMessage)}
        </div>`
      : "";

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; color: #18181b; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9A0606;">
          ${escapeHtml(SITE_CONFIG.brandName)}
        </p>
        <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #18181b;">
          Bus &amp; Boarding Details
        </h2>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #27272a;">
          Namaskar <strong>${escapeHtml(p.customerName ?? "Pilgrim")} ji</strong>, please review your assigned coach and personalized pickup timing below:
        </p>
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden; margin-bottom: 16px;">
          <tbody>${rowsHtml}</tbody>
        </table>
        ${noteHtml}
        <p style="margin: 16px 0 4px; font-size: 13px; color: #52525b;">
          Helpline: <strong>${escapeHtml(SITE_CONFIG.supportPhone)}</strong> | 24x7 Emergency: <strong>${escapeHtml(SITE_CONFIG.emergencyPhone)}</strong>
        </p>
        <p style="margin: 0; font-size: 12px; color: #71717a;">
          ${escapeHtml(SITE_CONFIG.brandName)} — ${escapeHtml(SITE_CONFIG.officeAddressEn)}
        </p>
      </div>
    `.trim();

    return { subject, html, text: textLines.join("\n\n") };
  }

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
  if (seatSummary) lines.push(`Booked Seats: ${seatSummary}`);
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
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #18181b; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px;">
      <p style="margin: 0 0 16px; font-size: 14px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #D84E55;">
        ${escapeHtml(SITE_CONFIG.brandName)}
      </p>
      ${lines
        .map(
          (line) =>
            `<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #27272a;">${escapeHtml(line)}</p>`,
        )
        .join("")}
    </div>
  `.trim();

  return { subject, html, text };
}

export async function sendRawSmtpEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}): Promise<NotificationSendResult> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    return {
      ok: false,
      error: "Hostinger SMTP (SMTP_USER, SMTP_PASS) is not configured",
    };
  }

  try {
    const transporter = getTransporter(cfg);
    const info = await transporter.sendMail({
      from: cfg.from,
      replyTo: input.replyTo ?? cfg.user,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    return {
      ok: true,
      providerMessageId: info.messageId,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown SMTP error",
    };
  }
}

export class SmtpEmailNotifier implements Notifier {
  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const rendered = renderNotificationEmail(message);
    return sendRawSmtpEmail({
      to: message.recipient,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });
  }
}
