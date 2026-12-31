import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  OFFICIAL_MUMBAI_DROPPING_POINTS,
  OFFICIAL_MUMBAI_PICKUP_POINTS,
} from "@/config/pickup-points";
import { generatePdfBytesCheck } from "./pdf-helper";
import { computeCheckoutTotals } from "@/lib/booking/passenger-pricing";
import { generatePnr } from "@/lib/booking/pnr";
import {
  ASHTAVINAYAK_2D_ADMIN_SEATS,
  ASHTAVINAYAK_2D_ROUTE_CODE,
  isDefaultAdminFrontQuotaSeat,
} from "@/lib/fleet/seat-layouts";
import { RazorpayGateway } from "@/lib/payments/razorpay";
import { calculateTripFare, type PricingRuleInput } from "@/lib/pricing/engine";
import {
  checkoutFormSchema,
  holdSeatsInputSchema,
  trackBookingInputSchema,
} from "@/lib/validation/booking";

describe("Phase 2 pricing engine", () => {
  const baseDate = new Date("2026-11-22T00:00:00.000Z"); // Sunday 05:30 IST

  const rules: PricingRuleInput[] = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Weekend Yatra Surcharge",
      ruleType: "WEEKEND_SURCHARGE",
      isEnabled: true,
      priority: 10,
      validFrom: null,
      validUntil: null,
      thresholdPct: null,
      multiplierBps: 1000,
      flatAdjustmentPaise: 0,
      appliesToRouteId: null,
      appliesToVehicleType: null,
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Low Inventory Surge",
      ruleType: "LOW_INVENTORY_SURGE",
      isEnabled: true,
      priority: 20,
      validFrom: null,
      validUntil: null,
      thresholdPct: 10,
      multiplierBps: 2000,
      flatAdjustmentPaise: 0,
      appliesToRouteId: null,
      appliesToVehicleType: null,
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Festive Surge",
      ruleType: "FESTIVE_MULTIPLIER",
      isEnabled: true,
      priority: 30,
      validFrom: new Date("2026-11-20T00:00:00.000Z"),
      validUntil: new Date("2026-11-25T00:00:00.000Z"),
      thresholdPct: null,
      multiplierBps: 3000,
      flatAdjustmentPaise: 0,
      appliesToRouteId: null,
      appliesToVehicleType: null,
    },
  ];

  it("applies rules in priority order, clamps to max cap, applies explicit broker discount, and adds tax when configured", () => {
    // Base = 200000 paise (Rs 2,000)
    // +10% weekend -> 220000
    // +20% low inventory (3/36 = 8% <= 10%) -> 264000
    // +30% festive -> 343200
    // Clamped to 15000 bps (150% of 200000 = 300000)
    // Explicit 5% broker coupon discount on 300000 = 15000 -> discounted subtotal 285000
    // Tax 5% on 285000 = 14250 -> total 299250
    const res = calculateTripFare({
      baseFarePaise: 200000,
      routeId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      vehicleType: "LUXURY_BUS",
      totalSeats: 36,
      availableSeats: 3,
      departureTime: baseDate,
      evaluatedAt: baseDate,
      maxMultiplierBps: 15000,
      gstRateBps: 500,
      discountBps: 500,
      rules,
    });

    expect(res.discountPaise).toBe(15000);
    expect(res.subtotalBeforeGstPaise).toBe(285000);
    expect(res.gstPaise).toBe(14250);
    expect(res.finalInclusivePaise).toBe(299250);
    expect(res.appliedRules.at(-1)?.ruleType).toBe("CAP_CLAMP");
  });

  it("charges exact flat base fare with 0% default discount and 0% GST when no rules match", () => {
    const res = calculateTripFare({
      baseFarePaise: 650000,
      routeId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      vehicleType: "LUXURY_BUS",
      totalSeats: 49,
      availableSeats: 40,
      departureTime: baseDate,
      evaluatedAt: baseDate,
      maxMultiplierBps: 15000,
      gstRateBps: 0,
      rules: [],
    });

    expect(res.discountPaise).toBe(0);
    expect(res.subtotalBeforeGstPaise).toBe(650000);
    expect(res.gstPaise).toBe(0);
    expect(res.finalInclusivePaise).toBe(650000);
  });

  it("skips low-inventory rule when more than 10% seats remain", () => {
    const res = calculateTripFare({
      baseFarePaise: 200000,
      routeId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      vehicleType: "LUXURY_BUS",
      totalSeats: 36,
      availableSeats: 10,
      departureTime: baseDate,
      evaluatedAt: baseDate,
      maxMultiplierBps: 15000,
      gstRateBps: 0,
      rules: rules.slice(0, 2),
    });

    // 220000 with 0% universal discount and 0% GST = 220000
    expect(res.discountPaise).toBe(0);
    expect(res.subtotalBeforeGstPaise).toBe(220000);
    expect(res.gstPaise).toBe(0);
    expect(res.finalInclusivePaise).toBe(220000);
    expect(res.appliedRules).toHaveLength(1);
    expect(res.appliedRules[0]?.ruleType).toBe("WEEKEND_SURCHARGE");
  });

  it("applies Rs 500 instant discount on every seat booked for both direct and broker bookings", () => {
    const directSingle = computeCheckoutTotals({
      subtotalPaise: 600000, // 1 seat x Rs 6,000
      seatCount: 1,
      hasBrokerCoupon: false,
      gstRateBps: 0,
    });
    expect(directSingle.instantDiscountPaise).toBe(50000); // -Rs 500
    expect(directSingle.couponDiscountPaise).toBe(0);
    expect(directSingle.totalPayablePaise).toBe(550000); // Rs 5,500

    const directThree = computeCheckoutTotals({
      subtotalPaise: 1800000, // 3 seats x Rs 6,000
      seatCount: 3,
      hasBrokerCoupon: false,
      gstRateBps: 0,
    });
    expect(directThree.instantDiscountPaise).toBe(150000); // -Rs 1,500 (Rs 500 x 3)
    expect(directThree.totalPayablePaise).toBe(1650000); // Rs 16,500

    const withBroker = computeCheckoutTotals({
      subtotalPaise: 1200000, // 2 seats x Rs 6,000 = Rs 12,000
      seatCount: 2,
      hasBrokerCoupon: true,
      gstRateBps: 0,
    });
    expect(withBroker.instantDiscountPaise).toBe(100000); // -Rs 1,000 (Rs 500 x 2)
    expect(withBroker.couponDiscountPaise).toBe(0);
    expect(withBroker.totalPayablePaise).toBe(1100000); // Rs 11,000
  });

  it("marks A–L, 1, 2 as admin-only front seats on Ashtavinayak 2 Days and includes updated pickup/drop points", () => {
    for (const seat of ASHTAVINAYAK_2D_ADMIN_SEATS) {
      expect(isDefaultAdminFrontQuotaSeat(ASHTAVINAYAK_2D_ROUTE_CODE, seat)).toBe(
        true,
      );
      expect(isDefaultAdminFrontQuotaSeat("MUM-ASHTA-01", seat)).toBe(false);
    }
    expect(isDefaultAdminFrontQuotaSeat(ASHTAVINAYAK_2D_ROUTE_CODE, "M")).toBe(
      false,
    );
    expect(isDefaultAdminFrontQuotaSeat(ASHTAVINAYAK_2D_ROUTE_CODE, "3")).toBe(
      false,
    );

    expect(OFFICIAL_MUMBAI_PICKUP_POINTS[0]?.stopNameEn).toBe(
      "Borivali – Gokul Hotel, Chamunda Circle",
    );
    expect(OFFICIAL_MUMBAI_PICKUP_POINTS[0]?.timing).toBe("4:45 AM");
    expect(OFFICIAL_MUMBAI_DROPPING_POINTS.map((d) => d.stopNameEn)).toEqual([
      "Sion",
      "Bandra",
      "Borivali / Anywhere along Western Expressway (till Borivali)",
      "Anywhere along Eastern Expressway",
    ]);
  });
});

describe("Phase 2 validation, PNR, Razorpay signatures & PDF", () => {
  it("validates hold and checkout inputs with Zod (no 6-seat cap)", () => {
    const tenSeatsOk = holdSeatsInputSchema.safeParse({
      tripId: "11111111-1111-4111-8111-111111111111",
      seatIds: Array.from(
        { length: 10 },
        () => "22222222-2222-4222-8222-222222222222",
      ),
      boardingStopId: "33333333-3333-4333-8333-333333333333",
      droppingStopId: "44444444-4444-4444-8444-444444444444",
    });
    expect(tenSeatsOk.success).toBe(true);

    const badPhone = trackBookingInputSchema.safeParse({
      pnr: "at261116abc123",
      phone: "12345",
    });
    expect(badPhone.success).toBe(false);

    const validCheckout = checkoutFormSchema.safeParse({
      holdToken: "a".repeat(32),
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
      boardingStopId: "33333333-3333-4333-8333-333333333333",
      droppingStopId: "44444444-4444-4444-8444-444444444444",
      customerName: "Rajesh Kulkarni",
      customerPhone: "9822045123",
      customerEmail: "rajesh@example.com",
      referralCode: "ajk-sharma01",
      passengers: [
        {
          tripSeatId: "22222222-2222-4222-8222-222222222222",
          seatNumber: "L1",
          passengerName: "Sunita Kulkarni",
          passengerAge: "48",
          passengerGender: "FEMALE",
        },
      ],
    });
    expect(validCheckout.success).toBe(true);
    if (validCheckout.success) {
      expect(validCheckout.data.referralCode).toBe("AJK-SHARMA01");
      expect(validCheckout.data.passengers[0]?.passengerAge).toBe(48);
    }
  });

  it("generates AT-prefixed IST PNRs", () => {
    const pnr = generatePnr(new Date("2026-11-22T00:00:00.000Z"));
    expect(pnr).toMatch(/^AT261122[0-9A-F]{6}$/);
  });

  it("verifies Razorpay checkout and webhook HMAC-SHA256 signatures", () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_unit";
    process.env.RAZORPAY_KEY_SECRET = "secret_unit";
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_unit";

    const gw = new RazorpayGateway();
    const sig = crypto
      .createHmac("sha256", "secret_unit")
      .update("order_123|pay_456")
      .digest("hex");

    expect(
      gw.verifyCheckoutSignature({
        orderId: "order_123",
        paymentId: "pay_456",
        signature: sig,
      }),
    ).toBe(true);
    expect(
      gw.verifyCheckoutSignature({
        orderId: "order_123",
        paymentId: "pay_456",
        signature: "0".repeat(64),
      }),
    ).toBe(false);

    const body = JSON.stringify({ event: "payment.captured" });
    const whSig = crypto
      .createHmac("sha256", "whsec_unit")
      .update(body)
      .digest("hex");
    expect(gw.verifyWebhookSignature(body, whSig)).toBe(true);
  });

  it("generates a valid PDF document for a confirmed ticket", async () => {
    const bytes = await generatePdfBytesCheck();
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });
});

