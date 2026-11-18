import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { pricingRuleTypeEnum, vehicleTypeEnum } from "./enums";
import { routes } from "./fleet";

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  valueInt: integer("value_int"),
  valueText: text("value_text"),
  updatedBy: uuid("updated_by").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pricingRules = pgTable(
  "pricing_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    ruleType: pricingRuleTypeEnum("rule_type").notNull(),
    isEnabled: boolean("is_enabled").notNull().default(true),
    priority: integer("priority").notNull().default(100),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    thresholdPct: integer("threshold_pct"),
    multiplierBps: integer("multiplier_bps").notNull().default(0),
    flatAdjustmentPaise: integer("flat_adjustment_paise").notNull().default(0),
    appliesToRouteId: uuid("applies_to_route_id").references(() => routes.id, {
      onDelete: "cascade",
    }),
    appliesToVehicleType: vehicleTypeEnum("applies_to_vehicle_type"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("pricing_rules_enabled_priority_idx").on(t.isEnabled, t.priority),
    index("pricing_rules_validity_idx").on(t.validFrom, t.validUntil),
    check(
      "pricing_rules_validity_window_chk",
      sql`${t.validUntil} IS NULL OR ${t.validFrom} IS NULL OR ${t.validUntil} > ${t.validFrom}`,
    ),
    check(
      "pricing_rules_threshold_pct_chk",
      sql`${t.thresholdPct} IS NULL OR (${t.thresholdPct} >= 0 AND ${t.thresholdPct} <= 100)`,
    ),
  ],
);

