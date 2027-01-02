import { describe, expect, it } from "vitest";
import { SITE_CONFIG } from "@/config/site";
import {
  createCancelOtpChallenge,
  renderCancelOtpEmail,
  verifyCancelOtpChallenge,
} from "@/lib/booking/cancel-otp";
import {
  calculateCancellationQuote,
  maskEmailAddress,
} from "@/lib/booking/cancellation-policy";
import { verifyCancelOtpInputSchema } from "@/lib/validation/booking";

describe("72-Hour Cancellation Policy & Email OTP Self-Service Refund", () => {
  it("aligns supportEmail with active Hostinger domain", () => {
    expect(SITE_CONFIG.supportEmail).toBe("bookings@bookashtavinayakyatra.com");
  });

  it("applies 20% fee (80% refund) when cancelling more than 72 hours before departure", () => {
    const now = new Date("2027-01-01T00:00:00.000Z");
    const dep = new Date("2027-01-05T00:00:00.000Z"); // 96 hours away
    const quote = calculateCancellationQuote({
      departureTime: dep,
      totalPaidPaise: 550000, // ₹5,500
      now,
    });

    expect(quote.isWithinCutoff).toBe(false);
    expect(quote.feePct).toBe(20);
    expect(quote.refundPct).toBe(80);
    expect(quote.feePaise).toBe(110000); // ₹1,100
    expect(quote.refundPaise).toBe(440000); // ₹4,400
    expect(quote.eligibleForRefund).toBe(true);
  });

  it("applies non-refundable (₹0 refund) within 72 hours of departure", () => {
    const now = new Date("2027-01-02T00:00:00.000Z");
    const dep = new Date("2027-01-04T00:00:00.000Z"); // 48 hours away
    const quote = calculateCancellationQuote({
      departureTime: dep,
      totalPaidPaise: 550000,
      now,
    });

    expect(quote.isWithinCutoff).toBe(true);
    expect(quote.feePct).toBe(100);
    expect(quote.refundPct).toBe(0);
    expect(quote.feePaise).toBe(550000);
    expect(quote.refundPaise).toBe(0);
    expect(quote.eligibleForRefund).toBe(false);
  });

  it("applies 100% full refund for operator cancellation regardless of cutoff", () => {
    const now = new Date("2027-01-03T18:00:00.000Z");
    const dep = new Date("2027-01-04T00:00:00.000Z"); // 6 hours away
    const quote = calculateCancellationQuote({
      departureTime: dep,
      totalPaidPaise: 550000,
      now,
      mode: "OPERATOR",
    });

    expect(quote.feePct).toBe(0);
    expect(quote.refundPct).toBe(100);
    expect(quote.feePaise).toBe(0);
    expect(quote.refundPaise).toBe(550000);
    expect(quote.eligibleForRefund).toBe(true);
  });

  it("creates and verifies HMAC-signed 6-digit OTP challenges and rejects tampered/expired codes", () => {
    const baseMs = Date.UTC(2027, 0, 2, 12, 0, 0);
    const challenge = createCancelOtpChallenge({
      pnr: "AT261229C219AC",
      phone: "9820112345",
      otp: "482913",
      ttlSeconds: 300,
      nowMs: baseMs,
    });

    // Valid OTP within 5 minutes
    expect(
      verifyCancelOtpChallenge({
        challengeToken: challenge.challengeToken,
        pnr: "at261229c219ac",
        phone: "9820112345",
        otp: "482913",
        nowMs: baseMs + 60_000,
      }),
    ).toEqual({ ok: true });

    // Wrong OTP
    expect(
      verifyCancelOtpChallenge({
        challengeToken: challenge.challengeToken,
        pnr: "AT261229C219AC",
        phone: "9820112345",
        otp: "000000",
        nowMs: baseMs + 60_000,
      }),
    ).toEqual({ ok: false, code: "INVALID_OTP" });

    // Wrong phone binding
    expect(
      verifyCancelOtpChallenge({
        challengeToken: challenge.challengeToken,
        pnr: "AT261229C219AC",
        phone: "9820199999",
        otp: "482913",
        nowMs: baseMs + 60_000,
      }),
    ).toEqual({ ok: false, code: "INVALID_OTP" });

    // Expired (>5 min)
    expect(
      verifyCancelOtpChallenge({
        challengeToken: challenge.challengeToken,
        pnr: "AT261229C219AC",
        phone: "9820112345",
        otp: "482913",
        nowMs: baseMs + 301_000,
      }),
    ).toEqual({ ok: false, code: "EXPIRED" });
  });

  it("masks email addresses and renders clear OTP email content", () => {
    expect(maskEmailAddress("rajesh.sharma@gmail.com")).toBe(
      "r***a@gmail.com",
    );
    expect(maskEmailAddress("ab@example.com")).toBe("a***@example.com");

    const doc = renderCancelOtpEmail({
      customerName: "Rajesh Sharma",
      otp: "482913",
      routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
      departureDateLabel: "15 Jan 2027, 4:45 am IST",
      seats: ["A", "B"],
      feePaise: 220000,
      refundPaise: 880000,
    });

    expect(doc.subject).toContain("482913");
    expect(doc.html).toContain("482913");
    expect(doc.html).toContain("bookings@bookashtavinayakyatra.com");
    expect(doc.text).toContain("482913");
  });

  it("validates 6-digit OTP verification payload with Zod", () => {
    const ok = verifyCancelOtpInputSchema.safeParse({
      pnr: "AT261229C219AC",
      phone: "9820112345",
      otp: "482913",
      challengeToken: "v1.1799999999999.abcdef1234567890.0000000000000000",
    });
    expect(ok.success).toBe(true);

    const badOtp = verifyCancelOtpInputSchema.safeParse({
      pnr: "AT261229C219AC",
      phone: "9820112345",
      otp: "123",
      challengeToken: "v1.1799999999999.abcdef1234567890.0000000000000000",
    });
    expect(badOtp.success).toBe(false);
  });
});
