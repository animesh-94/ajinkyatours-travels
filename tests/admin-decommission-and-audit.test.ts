import { describe, expect, it } from "vitest";
import {
  adminCreateOnDemandBusSchema,
  adminDirectBookSchema,
  adminHoldSeatsSchema,
  adminReleaseHoldSchema,
  adminToggleQuotaSeatsSchema,
} from "@/lib/admin/admin-booking";
import { partitionTripsByEffectiveDate } from "@/lib/admin/decommission";
import { calculateTripFare } from "@/lib/pricing/engine";
import {
  brokerStatusUpdateSchema,
  decommissionConfirmSchema,
  upsertPricingRuleSchema,
  upsertVehicleSchema,
} from "@/lib/validation/admin";

describe("partitionTripsByEffectiveDate", () => {
  it("cancels scheduled trips at or after effectiveDate while keeping earlier and already-finalized trips untouched", () => {
    const cutoff = new Date("2026-11-25T00:00:00.000Z");
    const trips = [
      {
        id: "t-before",
        departureTime: new Date("2026-11-24T23:59:59.000Z"),
        status: "SCHEDULED",
      },
      {
        id: "t-exact",
        departureTime: new Date("2026-11-25T00:00:00.000Z"),
        status: "SCHEDULED",
      },
      {
        id: "t-after",
        departureTime: new Date("2026-11-26T05:30:00.000Z"),
        status: "SCHEDULED",
      },
      {
        id: "t-completed",
        departureTime: new Date("2026-11-25T10:00:00.000Z"),
        status: "COMPLETED",
      },
      {
        id: "t-cancelled",
        departureTime: new Date("2026-11-27T10:00:00.000Z"),
        status: "CANCELLED",
      },
    ];

    const { affected, untouched } = partitionTripsByEffectiveDate(trips, cutoff);
    expect(affected.map((t) => t.id)).toEqual(["t-exact", "t-after"]);
    expect(untouched.map((t) => t.id)).toEqual([
      "t-before",
      "t-completed",
      "t-cancelled",
    ]);
  });
});

describe("admin Zod validation invariants", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111";

  it("requires a clear reason for REJECT or SUSPEND broker decisions, but allows APPROVE without one", () => {
    expect(
      brokerStatusUpdateSchema.safeParse({
        brokerId: validUuid,
        action: "REJECT",
        reason: "",
      }).success,
    ).toBe(false);

    expect(
      brokerStatusUpdateSchema.safeParse({
        brokerId: validUuid,
        action: "SUSPEND",
        reason: "abc",
      }).success,
    ).toBe(false);

    expect(
      brokerStatusUpdateSchema.safeParse({
        brokerId: validUuid,
        action: "REJECT",
        reason: "PAN scan unreadable",
      }).success,
    ).toBe(true);

    expect(
      brokerStatusUpdateSchema.safeParse({
        brokerId: validUuid,
        action: "APPROVE",
      }).success,
    ).toBe(true);
  });

  it("normalizes registration number during decommission confirmation", () => {
    const parsed = decommissionConfirmSchema.parse({
      vehicleId: validUuid,
      effectiveDateIso: "2026-11-25T00:00:00.000Z",
      confirmationRegNumber: " mh 12 at 1001 ",
      reason: "Annual RTO fitness renewal",
    });
    expect(parsed.confirmationRegNumber).toBe("MH12AT1001");
  });

  it("rejects inverted validity windows on pricing rules", () => {
    const invalid = upsertPricingRuleSchema.safeParse({
      name: "Diwali Surge",
      ruleType: "FESTIVE_MULTIPLIER",
      isEnabled: true,
      priority: 10,
      validFromIso: "2026-11-28T00:00:00.000Z",
      validUntilIso: "2026-11-25T00:00:00.000Z",
      multiplierBps: 1500,
      flatAdjustmentPaise: 0,
    });
    expect(invalid.success).toBe(false);
  });

  it("rejects duplicate seat numbers inside vehicle seatLayout", () => {
    const res = upsertVehicleSchema.safeParse({
      registrationNumber: "MH12AT1002",
      name: "Test Coach",
      vehicleType: "LUXURY_BUS",
      acType: "AC",
      bookingMode: "PER_SEAT",
      includedRooms: 0,
      packagePersonCount: null,
      amenities: ["AC"],
      seatLayout: {
        rows: 1,
        cols: 2,
        hasUpperDeck: false,
        aisleAfterCol: null,
        seats: [
          {
            seatNumber: "S1",
            deck: "LOWER",
            seatType: "SEATER",
            rowIndex: 0,
            colIndex: 0,
            isLadiesOnly: false,
            fareDeltaPaise: 0,
          },
          {
            seatNumber: "S1",
            deck: "LOWER",
            seatType: "SEATER",
            rowIndex: 0,
            colIndex: 1,
            isLadiesOnly: false,
            fareDeltaPaise: 0,
          },
        ],
      },
    });
    expect(res.success).toBe(false);
  });
});

describe("admin pricing preview & surge clamp behavior", () => {
  it("clamps stacked pricing rules at maxMultiplierBps", () => {
    const calc = calculateTripFare({
      baseFarePaise: 200000, // Rs. 2000
      routeId: "r1",
      vehicleType: "LUXURY_BUS",
      totalSeats: 40,
      availableSeats: 4, // exactly 10% left
      departureTime: new Date("2026-11-28T06:00:00+05:30"), // Saturday IST
      evaluatedAt: new Date(),
      maxMultiplierBps: 13000, // max 1.30x = Rs. 2600 before GST
      gstRateBps: 500,
      rules: [
        {
          id: "rule-low",
          name: "Low Inventory <= 10%",
          ruleType: "LOW_INVENTORY_SURGE",
          isEnabled: true,
          priority: 10,
          validFrom: null,
          validUntil: null,
          thresholdPct: 10,
          multiplierBps: 2500,
          flatAdjustmentPaise: 0,
          appliesToRouteId: null,
          appliesToVehicleType: null,
        },
        {
          id: "rule-weekend",
          name: "Weekend Surcharge",
          ruleType: "WEEKEND_SURCHARGE",
          isEnabled: true,
          priority: 20,
          validFrom: null,
          validUntil: null,
          thresholdPct: null,
          multiplierBps: 2000,
          flatAdjustmentPaise: 0,
          appliesToRouteId: null,
          appliesToVehicleType: null,
        },
      ],
    });

    // Capped at +30% (260,000p), 0% universal discount, +5% configured tax (13,000p) = 273,000p
    expect(calc.discountPaise).toBe(0);
    expect(calc.subtotalBeforeGstPaise).toBe(260000);
    expect(calc.gstPaise).toBe(13000);
    expect(calc.finalInclusivePaise).toBe(273000);
    expect(calc.appliedRules.some((r) => r.ruleType === "CAP_CLAMP")).toBe(
      true,
    );
  });

  it("validates admin whole-bus seat holds (49 seats) and offline payment modes (Cash/POS/UPI)", () => {
    const fortyNineSeatIds = Array.from(
      { length: 49 },
      (_, idx) => `11111111-1111-4111-8111-${String(idx + 1).padStart(12, "0")}`,
    );

    const holdOk = adminHoldSeatsSchema.safeParse({
      tripId: "22222222-2222-4222-8222-222222222222",
      seatIds: fortyNineSeatIds,
      groupLabel: "Full Bus Charter — Patil Group",
      contactName: "Rajesh Patil",
      contactPhone: "9822045123",
    });
    expect(holdOk.success).toBe(true);

    const bookOk = adminDirectBookSchema.safeParse({
      tripId: "22222222-2222-4222-8222-222222222222",
      seatIds: fortyNineSeatIds.slice(0, 2),
      boardingStopId: "33333333-3333-4333-8333-333333333333",
      droppingStopId: "44444444-4444-4444-8444-444444444444",
      customerName: "Rajesh Patil",
      customerPhone: "9822045123",
      paymentMethod: "POS_CARD",
      paymentReference: "POS-998811",
      collectedAmountPaise: 1150000,
      passengers: [
        {
          tripSeatId: fortyNineSeatIds[0]!,
          seatNumber: "A",
          passengerName: "Rajesh Patil",
          passengerAge: 42,
          passengerGender: "MALE",
        },
        {
          tripSeatId: fortyNineSeatIds[1]!,
          seatNumber: "B",
          passengerName: "Sunita Patil",
          passengerAge: 39,
          passengerGender: "FEMALE",
        },
      ],
    });
    expect(bookOk.success).toBe(true);

    const releaseAllOk = adminReleaseHoldSchema.safeParse({
      holdId: "55555555-5555-4555-8555-555555555555",
    });
    expect(releaseAllOk.success).toBe(true);

    const releaseSingleOk = adminReleaseHoldSchema.safeParse({
      holdId: "55555555-5555-4555-8555-555555555555",
      seatIdsToRelease: [fortyNineSeatIds[0]!],
    });
    expect(releaseSingleOk.success).toBe(true);

    const quotaOpenOk = adminToggleQuotaSeatsSchema.safeParse({
      tripId: "22222222-2222-4222-8222-222222222222",
      seatIds: fortyNineSeatIds.slice(0, 14),
      mode: "MAKE_PUBLIC",
    });
    expect(quotaOpenOk.success).toBe(true);

    const onDemandServiceOk = adminCreateOnDemandBusSchema.safeParse({
      mode: "ADDITIONAL_SERVICE",
      routeId: "22222222-2222-4222-8222-222222222222",
      vehicleId: "33333333-3333-4333-8333-333333333333",
      departureDate: "2027-01-12",
      departureTimeIst: "04:45",
      durationHours: 60,
      baseFarePaise: 600000,
      openAllSeatsPublic: true,
    });
    expect(onDemandServiceOk.success).toBe(true);
  });
});

