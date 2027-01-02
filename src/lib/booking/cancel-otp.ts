import crypto from "node:crypto";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";

function getOtpSigningSecret(): string {
  const secret =
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to sign cancellation OTP tokens.");
  }
  return "dev-cancel-otp-signing-secret-ajinkya";
}

function computeOtpMac(input: {
  pnr: string;
  phone: string;
  otp: string;
  expiresAtMs: number;
  nonce: string;
}): string {
  const payload = [
    "ajinkya-cancel-otp-v1",
    input.pnr.trim().toUpperCase(),
    input.phone.trim(),
    input.otp.trim(),
    String(input.expiresAtMs),
    input.nonce,
  ].join("|");

  return crypto
    .createHmac("sha256", getOtpSigningSecret())
    .update(payload)
    .digest("hex");
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export interface CancelOtpChallenge {
  otp: string;
  challengeToken: string;
  expiresAtIso: string;
}

/**
 * Creates a stateless HMAC-SHA256 signed OTP challenge bound to PNR + phone + 6-digit OTP.
 * Token format: v1.<expiresAtMs>.<nonce>.<hmacHex>
 * Neither the OTP nor the signing secret is ever revealed inside `challengeToken`.
 */
export function createCancelOtpChallenge(input: {
  pnr: string;
  phone: string;
  otp?: string;
  ttlSeconds?: number;
  nowMs?: number;
}): CancelOtpChallenge {
  const otp = input.otp ?? generateSixDigitOtp();
  const ttlSeconds = input.ttlSeconds ?? 300; // 5 minutes
  const nowMs = input.nowMs ?? Date.now();
  const expiresAtMs = nowMs + ttlSeconds * 1000;
  const nonce = crypto.randomBytes(8).toString("hex");
  const mac = computeOtpMac({
    pnr: input.pnr,
    phone: input.phone,
    otp,
    expiresAtMs,
    nonce,
  });

  return {
    otp,
    challengeToken: `v1.${expiresAtMs}.${nonce}.${mac}`,
    expiresAtIso: new Date(expiresAtMs).toISOString(),
  };
}

export type VerifyCancelOtpResult =
  | { ok: true }
  | { ok: false; code: "EXPIRED" | "INVALID_OTP" | "MALFORMED" };

export function verifyCancelOtpChallenge(input: {
  challengeToken: string;
  pnr: string;
  phone: string;
  otp: string;
  nowMs?: number;
}): VerifyCancelOtpResult {
  const parts = input.challengeToken.trim().split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    return { ok: false, code: "MALFORMED" };
  }

  const expiresAtMs = Number.parseInt(parts[1]!, 10);
  const nonce = parts[2]!;
  const providedMacHex = parts[3]!;
  if (!Number.isFinite(expiresAtMs) || !nonce || !/^[0-9a-f]{64}$/i.test(providedMacHex)) {
    return { ok: false, code: "MALFORMED" };
  }

  const nowMs = input.nowMs ?? Date.now();
  if (nowMs > expiresAtMs) {
    return { ok: false, code: "EXPIRED" };
  }

  const expectedMacHex = computeOtpMac({
    pnr: input.pnr,
    phone: input.phone,
    otp: input.otp,
    expiresAtMs,
    nonce,
  });

  const a = Buffer.from(providedMacHex, "hex");
  const b = Buffer.from(expectedMacHex, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, code: "INVALID_OTP" };
  }

  return { ok: true };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderCancelOtpEmail(input: {
  customerName: string;
  otp: string;
  routeName: string;
  departureDateLabel: string;
  seats: string[];
  feePaise: number;
  refundPaise: number;
}): { subject: string; text: string; html: string } {
  const seatSummary =
    input.seats.length > 0 ? input.seats.join(", ") : "Confirmed";
  const subject = `${SITE_CONFIG.brandName} — ${input.otp} is your Cancellation Verification OTP`;
  const feeLabel = formatInrFromPaise(input.feePaise);
  const refundLabel = formatInrFromPaise(input.refundPaise);

  const text = [
    `Namaskar ${input.customerName} ji,`,
    `Your 6-digit verification code to confirm cancellation of your ${input.routeName} booking is:`,
    `${input.otp}`,
    `This code expires in 5 minutes. Do not share it with anyone.`,
    `Departure: ${input.departureDateLabel}`,
    `Booked Seats: ${seatSummary}`,
    `Cancellation Charge (20%): ${feeLabel}`,
    `Auto Razorpay Refund (80%): ${refundLabel} (credited in 5–7 business days)`,
    `If you did not request this cancellation, you can safely ignore this email — your seats remain confirmed.`,
    `Helpline: ${SITE_CONFIG.supportPhone} | ${SITE_CONFIG.supportEmail}`,
  ].join("\n\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #18181b; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9A0606;">
        ${escapeHtml(SITE_CONFIG.brandName)}
      </p>
      <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #18181b;">
        Confirm Booking Cancellation
      </h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #27272a;">
        Namaskar <strong>${escapeHtml(input.customerName)} ji</strong>, enter the 6-digit verification code below on the website to cancel your booking and trigger your automatic Razorpay refund:
      </p>
      <div style="margin: 0 0 18px; padding: 16px; text-align: center; background: #fafafa; border: 1px dashed #9A0606; border-radius: 10px;">
        <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.25em; color: #9A0606;">
          ${escapeHtml(input.otp)}
        </span>
        <p style="margin: 8px 0 0; font-size: 12px; color: #52525b;">
          Valid for 5 minutes · Do not share this code
        </p>
      </div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #e4e4e7; margin-bottom: 16px; font-size: 13px;">
        <tbody>
          <tr>
            <td style="padding: 8px 12px; color: #52525b; border-bottom: 1px solid #f4f4f5;">Tour</td>
            <td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #f4f4f5;">${escapeHtml(input.routeName)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; color: #52525b; border-bottom: 1px solid #f4f4f5;">Departure</td>
            <td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #f4f4f5;">${escapeHtml(input.departureDateLabel)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; color: #52525b; border-bottom: 1px solid #f4f4f5;">Seats</td>
            <td style="padding: 8px 12px; font-weight: 700; border-bottom: 1px solid #f4f4f5;">${escapeHtml(seatSummary)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; color: #52525b; border-bottom: 1px solid #f4f4f5;">Cancellation Fee (20%)</td>
            <td style="padding: 8px 12px; font-weight: 700; color: #b91c1c; border-bottom: 1px solid #f4f4f5;">${escapeHtml(feeLabel)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; color: #52525b;">Auto Razorpay Refund (80%)</td>
            <td style="padding: 8px 12px; font-weight: 700; color: #047857;">${escapeHtml(refundLabel)}</td>
          </tr>
        </tbody>
      </table>
      <p style="margin: 0 0 12px; font-size: 12px; color: #52525b;">
        If you did not request this cancellation, ignore this email — your seats remain confirmed.
      </p>
      <p style="margin: 0; font-size: 12px; color: #71717a;">
        Helpline: ${escapeHtml(SITE_CONFIG.supportPhone)} · ${escapeHtml(SITE_CONFIG.supportEmail)}
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}
