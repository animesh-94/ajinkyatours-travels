import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["ADMIN", "BROKER"]);

export const brokerStatusEnum = pgEnum("broker_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
]);

export const kycDocTypeEnum = pgEnum("kyc_doc_type", [
  "PAN_CARD",
  "GST_CERTIFICATE",
  "ADDRESS_PROOF",
  "AADHAAR_CARD",
  "BANK_PROOF",
]);

export const boardingCityEnum = pgEnum("boarding_city", [
  "MUMBAI",
  "PUNE",
  "NASHIK",
]);

export const vehicleTypeEnum = pgEnum("vehicle_type", [
  "LUXURY_BUS",
  "PRIVATE_CAR",
]);

export const vehicleBookingModeEnum = pgEnum("vehicle_booking_mode", [
  "PER_SEAT",
  "FULL_VEHICLE",
]);

export const acTypeEnum = pgEnum("ac_type", ["AC", "NON_AC"]);

export const vehicleStatusEnum = pgEnum("vehicle_status", [
  "ACTIVE",
  "DECOMMISSIONED",
]);

export const tripStatusEnum = pgEnum("trip_status", [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

export const seatTypeEnum = pgEnum("seat_type", ["SEATER", "SLEEPER"]);

export const seatDeckEnum = pgEnum("seat_deck", ["LOWER", "UPPER"]);

export const tripSeatStatusEnum = pgEnum("trip_seat_status", [
  "AVAILABLE",
  "HELD",
  "BOOKED",
  "BLOCKED",
]);

export const bookingChannelEnum = pgEnum("booking_channel", [
  "GUEST_WEB",
  "BROKER_PORTAL",
  "ADMIN_DESK",
]);

export const adminHoldStatusEnum = pgEnum("admin_hold_status", [
  "ACTIVE",
  "CONVERTED",
  "RELEASED",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "CANCELLED_BY_USER",
  "CANCELLATION_FLAGGED",
  "CANCELLED_DECOMMISSION",
  "FAILED_EXPIRED_AUTO_REFUND",
]);

export const passengerGenderEnum = pgEnum("passenger_gender", [
  "MALE",
  "FEMALE",
  "OTHER",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "CREATED",
  "AUTHORIZED",
  "CAPTURED",
  "FAILED",
  "REFUND_PENDING",
  "REFUNDED",
]);

export const refundStatusEnum = pgEnum("refund_status", [
  "FLAGGED",
  "REFUND_INITIATED",
  "REFUNDED",
  "REFUND_FAILED",
]);

export const refundReasonEnum = pgEnum("refund_reason", [
  "VEHICLE_DECOMMISSION",
  "HOLD_EXPIRED_AFTER_PAYMENT",
  "CUSTOMER_CANCELLATION",
]);

export const ledgerEntryTypeEnum = pgEnum("ledger_entry_type", [
  "EARNED",
  "REVERSED",
  "PAID",
]);

export const pricingRuleTypeEnum = pgEnum("pricing_rule_type", [
  "LOW_INVENTORY_SURGE",
  "FESTIVE_MULTIPLIER",
  "WEEKEND_SURCHARGE",
  "FLAT_ADJUSTMENT",
]);

export const outboxChannelEnum = pgEnum("outbox_channel", [
  "EMAIL",
  "SMS",
  "WHATSAPP",
]);

export const outboxStatusEnum = pgEnum("outbox_status", [
  "PENDING",
  "PROCESSING",
  "SENT",
  "FAILED",
]);

export const auditEntityEnum = pgEnum("audit_entity", [
  "BROKER",
  "VEHICLE",
  "ROUTE",
  "TRIP",
  "PRICING_RULE",
  "BOOKING",
  "REFUND",
  "SYSTEM_CONFIG",
]);

export const walletTxTypeEnum = pgEnum("wallet_tx_type", [
  "TOPUP_ADMIN",
  "TOPUP_RAZORPAY",
  "DEBIT_BOOKING",
  "CREDIT_REFUND",
  "ADMIN_ADJUSTMENT",
]);

export const walletTopupStatusEnum = pgEnum("wallet_topup_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
]);

