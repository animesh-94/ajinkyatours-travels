import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { AppliedPricingRuleSnapshot } from "../types";
import { brokers, users } from "./auth";
import {
  adminHoldStatusEnum,
  bookingChannelEnum,
  bookingStatusEnum,
  ledgerEntryTypeEnum,
  passengerGenderEnum,
  paymentStatusEnum,
  refundReasonEnum,
  refundStatusEnum,
  walletTopupStatusEnum,
  walletTxTypeEnum,
} from "./enums";
import { routeStops, tripSeats, trips } from "./fleet";

export const seatHolds = pgTable(
  "seat_holds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    holdToken: text("hold_token").notNull(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    boardingStopId: uuid("boarding_stop_id")
      .notNull()
      .references(() => routeStops.id, { onDelete: "restrict" }),
    droppingStopId: uuid("dropping_stop_id")
      .notNull()
      .references(() => routeStops.id, { onDelete: "restrict" }),
    quotedSubtotalPaise: integer("quoted_subtotal_paise").notNull(),
    quotedGstPaise: integer("quoted_gst_paise").notNull(),
    quotedTotalPaise: integer("quoted_total_paise").notNull(),
    appliedPricingRules: jsonb("applied_pricing_rules")
      .$type<AppliedPricingRuleSnapshot[]>()
      .notNull()
      .default([]),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("seat_holds_hold_token_uidx").on(t.holdToken),
    index("seat_holds_trip_expires_idx").on(t.tripId, t.expiresAt),
    index("seat_holds_expires_released_idx").on(t.expiresAt, t.releasedAt),
    check("seat_holds_quoted_subtotal_chk", sql`${t.quotedSubtotalPaise} >= 0`),
    check("seat_holds_quoted_gst_chk", sql`${t.quotedGstPaise} >= 0`),
    check("seat_holds_quoted_total_chk", sql`${t.quotedTotalPaise} > 0`),
  ],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pnr: text("pnr").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    holdId: uuid("hold_id").references(() => seatHolds.id, {
      onDelete: "set null",
    }),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "restrict" }),
    boardingStopId: uuid("boarding_stop_id")
      .notNull()
      .references(() => routeStops.id, { onDelete: "restrict" }),
    droppingStopId: uuid("dropping_stop_id")
      .notNull()
      .references(() => routeStops.id, { onDelete: "restrict" }),
    channel: bookingChannelEnum("channel").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email").notNull(),
    brokerId: uuid("broker_id").references(() => brokers.id, {
      onDelete: "set null",
    }),
    bookedByUserId: uuid("booked_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    baseFareTotalPaise: integer("base_fare_total_paise").notNull(),
    pricingAdjustmentPaise: integer("pricing_adjustment_paise")
      .notNull()
      .default(0),
    gstPaise: integer("gst_paise").notNull().default(0),
    totalAmountPaise: integer("total_amount_paise").notNull(),
    appliedPricingRules: jsonb("applied_pricing_rules")
      .$type<AppliedPricingRuleSnapshot[]>()
      .notNull()
      .default([]),
    brokerCommissionRateBps: integer("broker_commission_rate_bps"),
    brokerCommissionPaise: integer("broker_commission_paise"),
    status: bookingStatusEnum("status").notNull().default("PENDING_PAYMENT"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancellationReason: text("cancellation_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("bookings_pnr_uidx").on(t.pnr),
    uniqueIndex("bookings_idempotency_key_uidx").on(t.idempotencyKey),
    index("bookings_pnr_phone_idx").on(t.pnr, t.customerPhone),
    index("bookings_trip_status_idx").on(t.tripId, t.status),
    index("bookings_broker_created_idx").on(t.brokerId, t.createdAt),
    index("bookings_status_idx").on(t.status),
    check("bookings_base_fare_chk", sql`${t.baseFareTotalPaise} >= 0`),
    check("bookings_gst_chk", sql`${t.gstPaise} >= 0`),
    check("bookings_total_amount_chk", sql`${t.totalAmountPaise} > 0`),
    check(
      "bookings_broker_snapshot_consistency_chk",
      sql`(${t.brokerId} IS NULL AND ${t.brokerCommissionRateBps} IS NULL AND ${t.brokerCommissionPaise} IS NULL) OR (${t.brokerId} IS NOT NULL AND ${t.brokerCommissionRateBps} IS NOT NULL AND ${t.brokerCommissionPaise} IS NOT NULL AND ${t.brokerCommissionRateBps} >= 0 AND ${t.brokerCommissionPaise} >= 0)`,
    ),
  ],
);

export const bookingSeats = pgTable(
  "booking_seats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "restrict" }),
    tripSeatId: uuid("trip_seat_id")
      .notNull()
      .references(() => tripSeats.id, { onDelete: "restrict" }),
    seatNumber: text("seat_number").notNull(),
    passengerName: text("passenger_name").notNull(),
    passengerAge: integer("passenger_age").notNull(),
    passengerGender: passengerGenderEnum("passenger_gender").notNull(),
    farePaise: integer("fare_paise").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    uniqueIndex("booking_seats_active_trip_seat_uidx")
      .on(t.tripSeatId)
      .where(sql`${t.isActive} = true`),
    index("booking_seats_booking_id_idx").on(t.bookingId),
    index("booking_seats_trip_id_idx").on(t.tripId),
    check(
      "booking_seats_passenger_age_chk",
      sql`${t.passengerAge} >= 1 AND ${t.passengerAge} <= 120`,
    ),
    check("booking_seats_fare_paise_chk", sql`${t.farePaise} > 0`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull(),
    gatewayName: text("gateway_name").notNull(),
    gatewayOrderId: text("gateway_order_id"),
    gatewayPaymentId: text("gateway_payment_id"),
    gatewaySignature: text("gateway_signature"),
    routeTransferId: text("route_transfer_id"),
    routeTransferAccountId: text("route_transfer_account_id"),
    routeTransferAmountPaise: integer("route_transfer_amount_paise"),
    routeTransferStatus: text("route_transfer_status"),
    amountPaise: integer("amount_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: paymentStatusEnum("status").notNull().default("CREATED"),
    failureReason: text("failure_reason"),
    webhookEventId: text("webhook_event_id"),
    rawWebhookPayload: jsonb("raw_webhook_payload").$type<Record<string, unknown>>(),
    capturedAt: timestamp("captured_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("payments_idempotency_key_uidx").on(t.idempotencyKey),
    uniqueIndex("payments_gateway_order_id_uidx").on(t.gatewayOrderId),
    uniqueIndex("payments_gateway_payment_id_uidx").on(t.gatewayPaymentId),
    uniqueIndex("payments_webhook_event_id_uidx").on(t.webhookEventId),
    index("payments_booking_status_idx").on(t.bookingId, t.status),
    check("payments_amount_paise_chk", sql`${t.amountPaise} > 0`),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    reason: refundReasonEnum("reason").notNull(),
    status: refundStatusEnum("status").notNull().default("FLAGGED"),
    gatewayRefundId: text("gateway_refund_id"),
    attemptCount: integer("attempt_count").notNull().default(0),
    lastError: text("last_error"),
    initiatedByUserId: uuid("initiated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    initiatedAt: timestamp("initiated_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("refunds_booking_id_uidx").on(t.bookingId),
    uniqueIndex("refunds_idempotency_key_uidx").on(t.idempotencyKey),
    uniqueIndex("refunds_gateway_refund_id_uidx").on(t.gatewayRefundId),
    index("refunds_status_created_idx").on(t.status, t.createdAt),
    check("refunds_amount_paise_chk", sql`${t.amountPaise} > 0`),
    check("refunds_attempt_count_chk", sql`${t.attemptCount} >= 0`),
  ],
);

export const brokerCommissionLedger = pgTable(
  "broker_commission_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "restrict" }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "restrict",
    }),
    entryType: ledgerEntryTypeEnum("entry_type").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    rateBpsSnapshot: integer("rate_bps_snapshot"),
    note: text("note").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("broker_ledger_booking_entry_type_uidx")
      .on(t.bookingId, t.entryType)
      .where(sql`${t.bookingId} IS NOT NULL`),
    index("broker_ledger_broker_created_idx").on(t.brokerId, t.createdAt),
    check("broker_ledger_amount_paise_chk", sql`${t.amountPaise} > 0`),
  ],
);

export const brokerWalletTransactions = pgTable(
  "broker_wallet_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "restrict" }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "restrict",
    }),
    refundId: uuid("refund_id").references(() => refunds.id, {
      onDelete: "restrict",
    }),
    txType: walletTxTypeEnum("tx_type").notNull(),
    deltaPaise: integer("delta_paise").notNull(),
    balanceBeforePaise: integer("balance_before_paise").notNull(),
    balanceAfterPaise: integer("balance_after_paise").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    reference: text("reference"),
    note: text("note").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("broker_wallet_tx_idempotency_uidx").on(t.idempotencyKey),
    index("broker_wallet_tx_broker_created_idx").on(t.brokerId, t.createdAt),
    check("broker_wallet_tx_nonzero_chk", sql`${t.deltaPaise} <> 0`),
    check(
      "broker_wallet_tx_balances_nonneg_chk",
      sql`${t.balanceBeforePaise} >= 0 AND ${t.balanceAfterPaise} >= 0 AND ${t.balanceAfterPaise} = ${t.balanceBeforePaise} + ${t.deltaPaise}`,
    ),
  ],
);

export const brokerWalletTopupRequests = pgTable(
  "broker_wallet_topup_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "restrict" }),
    amountPaise: integer("amount_paise").notNull(),
    paymentMethod: text("payment_method").notNull(),
    utrReference: text("utr_reference").notNull(),
    note: text("note"),
    status: walletTopupStatusEnum("status").notNull().default("PENDING"),
    rejectionReason: text("rejection_reason"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("broker_wallet_topup_broker_created_idx").on(t.brokerId, t.createdAt),
    index("broker_wallet_topup_status_created_idx").on(t.status, t.createdAt),
    check("broker_wallet_topup_amount_chk", sql`${t.amountPaise} > 0`),
  ],
);

export const adminSeatHolds = pgTable(
  "admin_seat_holds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    groupLabel: text("group_label").notNull(),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    contactEmail: text("contact_email"),
    note: text("note"),
    seatIds: jsonb("seat_ids").$type<string[]>().notNull(),
    seatNumbers: jsonb("seat_numbers").$type<string[]>().notNull(),
    status: adminHoldStatusEnum("status").notNull().default("ACTIVE"),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("admin_seat_holds_trip_status_idx").on(t.tripId, t.status),
    index("admin_seat_holds_status_created_idx").on(t.status, t.createdAt),
  ],
);

