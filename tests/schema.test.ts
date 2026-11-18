import { describe, expect, it } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import {
  appliedPricingRuleSnapshotSchema,
  vehicleSeatLayoutSchema,
} from "@/db/types";
import { SITE_CONFIG } from "@/config/site";

describe("Phase 0 schema and configuration invariants", () => {
  it("stores site config in a single module with integer rules", () => {
    expect(SITE_CONFIG.brandName).toBe("Ajinkya Tour & Travels");
    expect(SITE_CONFIG.timezone).toBe("Asia/Kolkata");
    expect(SITE_CONFIG.bookingRules.maxSeatsPerBooking).toBe(6);
    expect(SITE_CONFIG.bookingRules.holdDurationSeconds).toBe(420);
    expect(SITE_CONFIG.bookingRules.cancellationCutoffHours).toBe(24);
    expect(Number.isInteger(SITE_CONFIG.bookingRules.gstRateBps)).toBe(true);
  });

  it("enforces vehicle full-car package constraints", () => {
    const vehiclesCfg = getTableConfig(schema.vehicles);
    expect(
      vehiclesCfg.checks.some((c) => c.name === "vehicles_included_rooms_chk"),
    ).toBe(true);
    expect(
      vehiclesCfg.checks.some(
        (c) => c.name === "vehicles_package_person_count_chk",
      ),
    ).toBe(true);
  });

  it("enforces partial unique index for one active booking per trip-seat", () => {
    const config = getTableConfig(schema.bookingSeats);
    const activeIdx = config.indexes.find(
      (idx) => idx.config.name === "booking_seats_active_trip_seat_uidx",
    );
    expect(activeIdx).toBeDefined();
    expect(activeIdx?.config.unique).toBe(true);
    expect(activeIdx?.config.where).toBeDefined();
  });

  it("enforces check constraints on tripSeats, bookings, and brokerCommissionLedger", () => {
    const tripSeatsCfg = getTableConfig(schema.tripSeats);
    expect(
      tripSeatsCfg.checks.some(
        (c) => c.name === "trip_seats_hold_consistency_chk",
      ),
    ).toBe(true);

    const bookingsCfg = getTableConfig(schema.bookings);
    expect(
      bookingsCfg.checks.some(
        (c) => c.name === "bookings_broker_snapshot_consistency_chk",
      ),
    ).toBe(true);

    const ledgerCfg = getTableConfig(schema.brokerCommissionLedger);
    expect(
      ledgerCfg.checks.some((c) => c.name === "broker_ledger_amount_paise_chk"),
    ).toBe(true);

    const brokersCfg = getTableConfig(schema.brokers);
    expect(
      brokersCfg.checks.some((c) => c.name === "brokers_wallet_balance_nonneg_chk"),
    ).toBe(true);

    const walletTxCfg = getTableConfig(schema.brokerWalletTransactions);
    expect(
      walletTxCfg.checks.some((c) => c.name === "broker_wallet_tx_nonzero_chk"),
    ).toBe(true);
    expect(
      walletTxCfg.checks.some((c) => c.name === "broker_wallet_tx_balances_nonneg_chk"),
    ).toBe(true);

    const topupCfg = getTableConfig(schema.brokerWalletTopupRequests);
    expect(
      topupCfg.checks.some((c) => c.name === "broker_wallet_topup_amount_chk"),
    ).toBe(true);
  });

  it("validates vehicle seat layout JSON structure with Zod", () => {
    const parsed = vehicleSeatLayoutSchema.parse({
      rows: 2,
      cols: 3,
      hasUpperDeck: false,
      aisleAfterCol: 1,
      seats: [
        {
          seatNumber: "L1",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 0,
          isLadiesOnly: true,
          fareDeltaPaise: 0,
        },
      ],
    });
    expect(parsed.seats[0]?.seatNumber).toBe("L1");
  });

  it("rejects invalid pricing rule snapshot with float paise", () => {
    const result = appliedPricingRuleSnapshotSchema.safeParse({
      ruleId: null,
      name: "Ganesh Chaturthi Surge",
      ruleType: "FESTIVE_MULTIPLIER",
      priority: 10,
      multiplierBps: 2000,
      flatAdjustmentPaise: 100.5,
      deltaPaise: 50000,
    });
    expect(result.success).toBe(false);
  });
});

