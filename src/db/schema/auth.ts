import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { brokerStatusEnum, kycDocTypeEnum, userRoleEnum } from "./enums";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    role: userRoleEnum("role").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("users_email_uidx").on(t.email),
    index("users_role_active_idx").on(t.role, t.isActive),
  ],
);

export const brokers = pgTable(
  "brokers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    referralCode: text("referral_code").notNull(),
    agencyName: text("agency_name").notNull(),
    contactPerson: text("contact_person").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    aadhaarNumber: text("aadhaar_number"),
    gstNumber: text("gst_number"),
    panNumber: text("pan_number"),
    address: text("address").notNull(),
    status: brokerStatusEnum("status").notNull().default("PENDING"),
    rejectionReason: text("rejection_reason"),
    commissionRateBps: integer("commission_rate_bps"),
    walletBalancePaise: integer("wallet_balance_paise").notNull().default(0),
    razorpayAccountId: text("razorpay_account_id"),
    bankAccountHolder: text("bank_account_holder"),
    bankAccountNumber: text("bank_account_number"),
    bankIfsc: text("bank_ifsc"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: uuid("approved_by").references(() => users.id, {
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
    uniqueIndex("brokers_user_id_uidx").on(t.userId),
    uniqueIndex("brokers_referral_code_uidx").on(t.referralCode),
    uniqueIndex("brokers_razorpay_account_id_uidx")
      .on(t.razorpayAccountId)
      .where(sql`${t.razorpayAccountId} IS NOT NULL`),
    index("brokers_status_idx").on(t.status),
    index("brokers_agency_name_idx").on(t.agencyName),
    check(
      "brokers_commission_rate_bps_chk",
      sql`${t.commissionRateBps} IS NULL OR (${t.commissionRateBps} >= 0 AND ${t.commissionRateBps} <= 5000)`,
    ),
    check(
      "brokers_wallet_balance_nonneg_chk",
      sql`${t.walletBalancePaise} >= 0`,
    ),
  ],
);

export const brokerKycDocuments = pgTable(
  "broker_kyc_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "cascade" }),
    docType: kycDocTypeEnum("doc_type").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key").notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("broker_kyc_broker_doc_type_uidx").on(t.brokerId, t.docType),
    check("broker_kyc_size_bytes_chk", sql`${t.sizeBytes} > 0`),
  ],
);

