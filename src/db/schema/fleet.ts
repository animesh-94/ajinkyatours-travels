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
import type { VehicleSeatLayout } from "../types";
import {
  acTypeEnum,
  boardingCityEnum,
  seatDeckEnum,
  seatTypeEnum,
  tripSeatStatusEnum,
  tripStatusEnum,
  vehicleBookingModeEnum,
  vehicleStatusEnum,
  vehicleTypeEnum,
} from "./enums";

export const routes = pgTable(
  "routes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    originCity: boardingCityEnum("origin_city").notNull(),
    nameEn: text("name_en").notNull(),
    nameMr: text("name_mr").notNull(),
    descriptionEn: text("description_en").notNull(),
    descriptionMr: text("description_mr").notNull(),
    durationHours: integer("duration_hours").notNull(),
    distanceKm: integer("distance_km").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("routes_code_uidx").on(t.code),
    index("routes_origin_active_idx").on(t.originCity, t.isActive),
    check("routes_duration_hours_chk", sql`${t.durationHours} > 0`),
    check("routes_distance_km_chk", sql`${t.distanceKm} > 0`),
  ],
);

export const routeStops = pgTable(
  "route_stops",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    routeId: uuid("route_id")
      .notNull()
      .references(() => routes.id, { onDelete: "cascade" }),
    stopOrder: integer("stop_order").notNull(),
    cityName: text("city_name").notNull(),
    stopNameEn: text("stop_name_en").notNull(),
    stopNameMr: text("stop_name_mr").notNull(),
    templeNameEn: text("temple_name_en"),
    templeNameMr: text("temple_name_mr"),
    isBoardingPoint: boolean("is_boarding_point").notNull().default(false),
    isDroppingPoint: boolean("is_dropping_point").notNull().default(false),
    offsetMinutes: integer("offset_minutes").notNull().default(0),
  },
  (t) => [
    uniqueIndex("route_stops_route_order_uidx").on(t.routeId, t.stopOrder),
    index("route_stops_route_boarding_idx").on(t.routeId, t.isBoardingPoint),
    check("route_stops_stop_order_chk", sql`${t.stopOrder} >= 1`),
    check("route_stops_offset_minutes_chk", sql`${t.offsetMinutes} >= 0`),
  ],
);

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    registrationNumber: text("registration_number").notNull(),
    name: text("name").notNull(),
    vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
    acType: acTypeEnum("ac_type").notNull(),
    bookingMode: vehicleBookingModeEnum("booking_mode")
      .notNull()
      .default("PER_SEAT"),
    includedRooms: integer("included_rooms").notNull().default(0),
    packagePersonCount: integer("package_person_count"),
    totalSeats: integer("total_seats").notNull(),
    amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
    seatLayout: jsonb("seat_layout").$type<VehicleSeatLayout>().notNull(),
    status: vehicleStatusEnum("status").notNull().default("ACTIVE"),
    decommissionedAt: timestamp("decommissioned_at", { withTimezone: true }),
    decommissionEffectiveDate: timestamp("decommission_effective_date", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("vehicles_registration_number_uidx").on(t.registrationNumber),
    index("vehicles_type_ac_status_idx").on(
      t.vehicleType,
      t.acType,
      t.status,
    ),
    check(
      "vehicles_total_seats_chk",
      sql`${t.totalSeats} > 0 AND ${t.totalSeats} <= 60`,
    ),
    check("vehicles_included_rooms_chk", sql`${t.includedRooms} >= 0`),
    check(
      "vehicles_package_person_count_chk",
      sql`${t.packagePersonCount} IS NULL OR (${t.packagePersonCount} >= 1 AND ${t.packagePersonCount} <= 60)`,
    ),
  ],
);

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    routeId: uuid("route_id")
      .notNull()
      .references(() => routes.id, { onDelete: "restrict" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "restrict" }),
    departureTime: timestamp("departure_time", { withTimezone: true }).notNull(),
    arrivalTime: timestamp("arrival_time", { withTimezone: true }).notNull(),
    baseFarePaise: integer("base_fare_paise").notNull(),
    status: tripStatusEnum("status").notNull().default("SCHEDULED"),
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
    index("trips_route_departure_status_idx").on(
      t.routeId,
      t.departureTime,
      t.status,
    ),
    index("trips_vehicle_departure_status_idx").on(
      t.vehicleId,
      t.departureTime,
      t.status,
    ),
    check("trips_base_fare_paise_chk", sql`${t.baseFarePaise} > 0`),
    check(
      "trips_arrival_after_departure_chk",
      sql`${t.arrivalTime} > ${t.departureTime}`,
    ),
  ],
);

export const tripSeats = pgTable(
  "trip_seats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    seatNumber: text("seat_number").notNull(),
    deck: seatDeckEnum("deck").notNull(),
    seatType: seatTypeEnum("seat_type").notNull(),
    rowIndex: integer("row_index").notNull(),
    colIndex: integer("col_index").notNull(),
    isLadiesOnly: boolean("is_ladies_only").notNull().default(false),
    seatFarePaise: integer("seat_fare_paise").notNull(),
    status: tripSeatStatusEnum("status").notNull().default("AVAILABLE"),
    heldByToken: text("held_by_token"),
    heldUntil: timestamp("held_until", { withTimezone: true }),
    version: integer("version").notNull().default(1),
  },
  (t) => [
    uniqueIndex("trip_seats_trip_seat_number_uidx").on(t.tripId, t.seatNumber),
    index("trip_seats_trip_status_held_until_idx").on(
      t.tripId,
      t.status,
      t.heldUntil,
    ),
    index("trip_seats_held_by_token_idx").on(t.heldByToken),
    check("trip_seats_seat_fare_paise_chk", sql`${t.seatFarePaise} > 0`),
    check(
      "trip_seats_hold_consistency_chk",
      sql`(${t.status} = 'HELD' AND ${t.heldByToken} IS NOT NULL AND ${t.heldUntil} IS NOT NULL) OR (${t.status} <> 'HELD')`,
    ),
  ],
);

