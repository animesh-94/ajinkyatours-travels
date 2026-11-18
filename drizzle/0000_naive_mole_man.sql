CREATE TYPE "public"."ac_type" AS ENUM('AC', 'NON_AC');--> statement-breakpoint
CREATE TYPE "public"."audit_entity" AS ENUM('BROKER', 'VEHICLE', 'ROUTE', 'TRIP', 'PRICING_RULE', 'BOOKING', 'REFUND', 'SYSTEM_CONFIG');--> statement-breakpoint
CREATE TYPE "public"."boarding_city" AS ENUM('MUMBAI', 'PUNE', 'NASHIK');--> statement-breakpoint
CREATE TYPE "public"."booking_channel" AS ENUM('GUEST_WEB', 'BROKER_PORTAL');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED_BY_USER', 'CANCELLATION_FLAGGED', 'CANCELLED_DECOMMISSION', 'FAILED_EXPIRED_AUTO_REFUND');--> statement-breakpoint
CREATE TYPE "public"."broker_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');--> statement-breakpoint
CREATE TYPE "public"."kyc_doc_type" AS ENUM('PAN_CARD', 'GST_CERTIFICATE', 'ADDRESS_PROOF');--> statement-breakpoint
CREATE TYPE "public"."ledger_entry_type" AS ENUM('EARNED', 'REVERSED', 'PAID');--> statement-breakpoint
CREATE TYPE "public"."outbox_channel" AS ENUM('EMAIL', 'SMS', 'WHATSAPP');--> statement-breakpoint
CREATE TYPE "public"."outbox_status" AS ENUM('PENDING', 'PROCESSING', 'SENT', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."passenger_gender" AS ENUM('MALE', 'FEMALE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUND_PENDING', 'REFUNDED');--> statement-breakpoint
CREATE TYPE "public"."pricing_rule_type" AS ENUM('LOW_INVENTORY_SURGE', 'FESTIVE_MULTIPLIER', 'WEEKEND_SURCHARGE', 'FLAT_ADJUSTMENT');--> statement-breakpoint
CREATE TYPE "public"."refund_reason" AS ENUM('VEHICLE_DECOMMISSION', 'HOLD_EXPIRED_AFTER_PAYMENT', 'CUSTOMER_CANCELLATION');--> statement-breakpoint
CREATE TYPE "public"."refund_status" AS ENUM('FLAGGED', 'REFUND_INITIATED', 'REFUNDED', 'REFUND_FAILED');--> statement-breakpoint
CREATE TYPE "public"."seat_deck" AS ENUM('LOWER', 'UPPER');--> statement-breakpoint
CREATE TYPE "public"."seat_type" AS ENUM('SEATER', 'SLEEPER');--> statement-breakpoint
CREATE TYPE "public"."trip_seat_status" AS ENUM('AVAILABLE', 'HELD', 'BOOKED', 'BLOCKED');--> statement-breakpoint
CREATE TYPE "public"."trip_status" AS ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('ADMIN', 'BROKER');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('ACTIVE', 'DECOMMISSIONED');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('LUXURY_BUS', 'PRIVATE_CAR');--> statement-breakpoint
CREATE TABLE "broker_kyc_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"broker_id" uuid NOT NULL,
	"doc_type" "kyc_doc_type" NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "broker_kyc_size_bytes_chk" CHECK ("broker_kyc_documents"."size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "brokers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"referral_code" text NOT NULL,
	"agency_name" text NOT NULL,
	"contact_person" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"gst_number" text NOT NULL,
	"pan_number" text NOT NULL,
	"address" text NOT NULL,
	"status" "broker_status" DEFAULT 'PENDING' NOT NULL,
	"rejection_reason" text,
	"commission_rate_bps" integer,
	"approved_at" timestamp with time zone,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "brokers_commission_rate_bps_chk" CHECK ("brokers"."commission_rate_bps" IS NULL OR ("brokers"."commission_rate_bps" >= 0 AND "brokers"."commission_rate_bps" <= 5000))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"role" "user_role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "route_stops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route_id" uuid NOT NULL,
	"stop_order" integer NOT NULL,
	"city_name" text NOT NULL,
	"stop_name_en" text NOT NULL,
	"stop_name_mr" text NOT NULL,
	"temple_name_en" text,
	"temple_name_mr" text,
	"is_boarding_point" boolean DEFAULT false NOT NULL,
	"is_dropping_point" boolean DEFAULT false NOT NULL,
	"offset_minutes" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "route_stops_stop_order_chk" CHECK ("route_stops"."stop_order" >= 1),
	CONSTRAINT "route_stops_offset_minutes_chk" CHECK ("route_stops"."offset_minutes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"origin_city" "boarding_city" NOT NULL,
	"name_en" text NOT NULL,
	"name_mr" text NOT NULL,
	"description_en" text NOT NULL,
	"description_mr" text NOT NULL,
	"duration_hours" integer NOT NULL,
	"distance_km" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "routes_duration_hours_chk" CHECK ("routes"."duration_hours" > 0),
	CONSTRAINT "routes_distance_km_chk" CHECK ("routes"."distance_km" > 0)
);
--> statement-breakpoint
CREATE TABLE "trip_seats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"seat_number" text NOT NULL,
	"deck" "seat_deck" NOT NULL,
	"seat_type" "seat_type" NOT NULL,
	"row_index" integer NOT NULL,
	"col_index" integer NOT NULL,
	"is_ladies_only" boolean DEFAULT false NOT NULL,
	"seat_fare_paise" integer NOT NULL,
	"status" "trip_seat_status" DEFAULT 'AVAILABLE' NOT NULL,
	"held_by_token" text,
	"held_until" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "trip_seats_seat_fare_paise_chk" CHECK ("trip_seats"."seat_fare_paise" > 0),
	CONSTRAINT "trip_seats_hold_consistency_chk" CHECK (("trip_seats"."status" = 'HELD' AND "trip_seats"."held_by_token" IS NOT NULL AND "trip_seats"."held_until" IS NOT NULL) OR ("trip_seats"."status" <> 'HELD'))
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"departure_time" timestamp with time zone NOT NULL,
	"arrival_time" timestamp with time zone NOT NULL,
	"base_fare_paise" integer NOT NULL,
	"status" "trip_status" DEFAULT 'SCHEDULED' NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancellation_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trips_base_fare_paise_chk" CHECK ("trips"."base_fare_paise" > 0),
	CONSTRAINT "trips_arrival_after_departure_chk" CHECK ("trips"."arrival_time" > "trips"."departure_time")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"registration_number" text NOT NULL,
	"name" text NOT NULL,
	"vehicle_type" "vehicle_type" NOT NULL,
	"ac_type" "ac_type" NOT NULL,
	"total_seats" integer NOT NULL,
	"amenities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seat_layout" jsonb NOT NULL,
	"status" "vehicle_status" DEFAULT 'ACTIVE' NOT NULL,
	"decommissioned_at" timestamp with time zone,
	"decommission_effective_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_total_seats_chk" CHECK ("vehicles"."total_seats" > 0 AND "vehicles"."total_seats" <= 60)
);
--> statement-breakpoint
CREATE TABLE "booking_seats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"trip_id" uuid NOT NULL,
	"trip_seat_id" uuid NOT NULL,
	"seat_number" text NOT NULL,
	"passenger_name" text NOT NULL,
	"passenger_age" integer NOT NULL,
	"passenger_gender" "passenger_gender" NOT NULL,
	"fare_paise" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "booking_seats_passenger_age_chk" CHECK ("booking_seats"."passenger_age" >= 1 AND "booking_seats"."passenger_age" <= 120),
	CONSTRAINT "booking_seats_fare_paise_chk" CHECK ("booking_seats"."fare_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pnr" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"hold_id" uuid,
	"trip_id" uuid NOT NULL,
	"boarding_stop_id" uuid NOT NULL,
	"dropping_stop_id" uuid NOT NULL,
	"channel" "booking_channel" NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_email" text NOT NULL,
	"broker_id" uuid,
	"booked_by_user_id" uuid,
	"base_fare_total_paise" integer NOT NULL,
	"pricing_adjustment_paise" integer DEFAULT 0 NOT NULL,
	"gst_paise" integer DEFAULT 0 NOT NULL,
	"total_amount_paise" integer NOT NULL,
	"applied_pricing_rules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"broker_commission_rate_bps" integer,
	"broker_commission_paise" integer,
	"status" "booking_status" DEFAULT 'PENDING_PAYMENT' NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancellation_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_base_fare_chk" CHECK ("bookings"."base_fare_total_paise" >= 0),
	CONSTRAINT "bookings_gst_chk" CHECK ("bookings"."gst_paise" >= 0),
	CONSTRAINT "bookings_total_amount_chk" CHECK ("bookings"."total_amount_paise" > 0),
	CONSTRAINT "bookings_broker_snapshot_consistency_chk" CHECK (("bookings"."broker_id" IS NULL AND "bookings"."broker_commission_rate_bps" IS NULL AND "bookings"."broker_commission_paise" IS NULL) OR ("bookings"."broker_id" IS NOT NULL AND "bookings"."broker_commission_rate_bps" IS NOT NULL AND "bookings"."broker_commission_paise" IS NOT NULL AND "bookings"."broker_commission_rate_bps" >= 0 AND "bookings"."broker_commission_paise" >= 0))
);
--> statement-breakpoint
CREATE TABLE "broker_commission_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"broker_id" uuid NOT NULL,
	"booking_id" uuid,
	"entry_type" "ledger_entry_type" NOT NULL,
	"amount_paise" integer NOT NULL,
	"rate_bps_snapshot" integer,
	"note" text NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "broker_ledger_amount_paise_chk" CHECK ("broker_commission_ledger"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"idempotency_key" text NOT NULL,
	"gateway_name" text NOT NULL,
	"gateway_order_id" text,
	"gateway_payment_id" text,
	"gateway_signature" text,
	"amount_paise" integer NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"status" "payment_status" DEFAULT 'CREATED' NOT NULL,
	"failure_reason" text,
	"webhook_event_id" text,
	"raw_webhook_payload" jsonb,
	"captured_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_amount_paise_chk" CHECK ("payments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"idempotency_key" text NOT NULL,
	"amount_paise" integer NOT NULL,
	"reason" "refund_reason" NOT NULL,
	"status" "refund_status" DEFAULT 'FLAGGED' NOT NULL,
	"gateway_refund_id" text,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"initiated_by_user_id" uuid,
	"initiated_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_amount_paise_chk" CHECK ("refunds"."amount_paise" > 0),
	CONSTRAINT "refunds_attempt_count_chk" CHECK ("refunds"."attempt_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "seat_holds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hold_token" text NOT NULL,
	"trip_id" uuid NOT NULL,
	"boarding_stop_id" uuid NOT NULL,
	"dropping_stop_id" uuid NOT NULL,
	"quoted_subtotal_paise" integer NOT NULL,
	"quoted_gst_paise" integer NOT NULL,
	"quoted_total_paise" integer NOT NULL,
	"applied_pricing_rules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"released_at" timestamp with time zone,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seat_holds_quoted_subtotal_chk" CHECK ("seat_holds"."quoted_subtotal_paise" >= 0),
	CONSTRAINT "seat_holds_quoted_gst_chk" CHECK ("seat_holds"."quoted_gst_paise" >= 0),
	CONSTRAINT "seat_holds_quoted_total_chk" CHECK ("seat_holds"."quoted_total_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "pricing_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"rule_type" "pricing_rule_type" NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"threshold_pct" integer,
	"multiplier_bps" integer DEFAULT 0 NOT NULL,
	"flat_adjustment_paise" integer DEFAULT 0 NOT NULL,
	"applies_to_route_id" uuid,
	"applies_to_vehicle_type" "vehicle_type",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pricing_rules_validity_window_chk" CHECK ("pricing_rules"."valid_until" IS NULL OR "pricing_rules"."valid_from" IS NULL OR "pricing_rules"."valid_until" > "pricing_rules"."valid_from"),
	CONSTRAINT "pricing_rules_threshold_pct_chk" CHECK ("pricing_rules"."threshold_pct" IS NULL OR ("pricing_rules"."threshold_pct" >= 0 AND "pricing_rules"."threshold_pct" <= 100))
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value_int" integer,
	"value_text" text,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid,
	"actor_role" text NOT NULL,
	"entity_type" "audit_entity" NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before_state" jsonb,
	"after_state" jsonb,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" text NOT NULL,
	"channel" "outbox_channel" NOT NULL,
	"recipient" text NOT NULL,
	"subject" text,
	"payload" jsonb NOT NULL,
	"status" "outbox_status" DEFAULT 'PENDING' NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"provider_message_id" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_outbox_attempt_count_chk" CHECK ("notification_outbox"."attempt_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rate_limits_count_chk" CHECK ("rate_limits"."count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "broker_kyc_documents" ADD CONSTRAINT "broker_kyc_documents_broker_id_brokers_id_fk" FOREIGN KEY ("broker_id") REFERENCES "public"."brokers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brokers" ADD CONSTRAINT "brokers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brokers" ADD CONSTRAINT "brokers_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_seats" ADD CONSTRAINT "trip_seats_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_seats" ADD CONSTRAINT "booking_seats_trip_seat_id_trip_seats_id_fk" FOREIGN KEY ("trip_seat_id") REFERENCES "public"."trip_seats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_hold_id_seat_holds_id_fk" FOREIGN KEY ("hold_id") REFERENCES "public"."seat_holds"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_boarding_stop_id_route_stops_id_fk" FOREIGN KEY ("boarding_stop_id") REFERENCES "public"."route_stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_dropping_stop_id_route_stops_id_fk" FOREIGN KEY ("dropping_stop_id") REFERENCES "public"."route_stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_broker_id_brokers_id_fk" FOREIGN KEY ("broker_id") REFERENCES "public"."brokers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_booked_by_user_id_users_id_fk" FOREIGN KEY ("booked_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_commission_ledger" ADD CONSTRAINT "broker_commission_ledger_broker_id_brokers_id_fk" FOREIGN KEY ("broker_id") REFERENCES "public"."brokers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_commission_ledger" ADD CONSTRAINT "broker_commission_ledger_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_commission_ledger" ADD CONSTRAINT "broker_commission_ledger_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_initiated_by_user_id_users_id_fk" FOREIGN KEY ("initiated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_holds" ADD CONSTRAINT "seat_holds_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_holds" ADD CONSTRAINT "seat_holds_boarding_stop_id_route_stops_id_fk" FOREIGN KEY ("boarding_stop_id") REFERENCES "public"."route_stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_holds" ADD CONSTRAINT "seat_holds_dropping_stop_id_route_stops_id_fk" FOREIGN KEY ("dropping_stop_id") REFERENCES "public"."route_stops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_holds" ADD CONSTRAINT "seat_holds_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_rules_applies_to_route_id_routes_id_fk" FOREIGN KEY ("applies_to_route_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "broker_kyc_broker_doc_type_uidx" ON "broker_kyc_documents" USING btree ("broker_id","doc_type");--> statement-breakpoint
CREATE UNIQUE INDEX "brokers_user_id_uidx" ON "brokers" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "brokers_referral_code_uidx" ON "brokers" USING btree ("referral_code");--> statement-breakpoint
CREATE INDEX "brokers_status_idx" ON "brokers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "brokers_agency_name_idx" ON "brokers" USING btree ("agency_name");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uidx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_active_idx" ON "users" USING btree ("role","is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "route_stops_route_order_uidx" ON "route_stops" USING btree ("route_id","stop_order");--> statement-breakpoint
CREATE INDEX "route_stops_route_boarding_idx" ON "route_stops" USING btree ("route_id","is_boarding_point");--> statement-breakpoint
CREATE UNIQUE INDEX "routes_code_uidx" ON "routes" USING btree ("code");--> statement-breakpoint
CREATE INDEX "routes_origin_active_idx" ON "routes" USING btree ("origin_city","is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "trip_seats_trip_seat_number_uidx" ON "trip_seats" USING btree ("trip_id","seat_number");--> statement-breakpoint
CREATE INDEX "trip_seats_trip_status_held_until_idx" ON "trip_seats" USING btree ("trip_id","status","held_until");--> statement-breakpoint
CREATE INDEX "trip_seats_held_by_token_idx" ON "trip_seats" USING btree ("held_by_token");--> statement-breakpoint
CREATE INDEX "trips_route_departure_status_idx" ON "trips" USING btree ("route_id","departure_time","status");--> statement-breakpoint
CREATE INDEX "trips_vehicle_departure_status_idx" ON "trips" USING btree ("vehicle_id","departure_time","status");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_registration_number_uidx" ON "vehicles" USING btree ("registration_number");--> statement-breakpoint
CREATE INDEX "vehicles_type_ac_status_idx" ON "vehicles" USING btree ("vehicle_type","ac_type","status");--> statement-breakpoint
CREATE UNIQUE INDEX "booking_seats_active_trip_seat_uidx" ON "booking_seats" USING btree ("trip_seat_id") WHERE "booking_seats"."is_active" = true;--> statement-breakpoint
CREATE INDEX "booking_seats_booking_id_idx" ON "booking_seats" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "booking_seats_trip_id_idx" ON "booking_seats" USING btree ("trip_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_pnr_uidx" ON "bookings" USING btree ("pnr");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_idempotency_key_uidx" ON "bookings" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "bookings_pnr_phone_idx" ON "bookings" USING btree ("pnr","customer_phone");--> statement-breakpoint
CREATE INDEX "bookings_trip_status_idx" ON "bookings" USING btree ("trip_id","status");--> statement-breakpoint
CREATE INDEX "bookings_broker_created_idx" ON "bookings" USING btree ("broker_id","created_at");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "broker_ledger_booking_entry_type_uidx" ON "broker_commission_ledger" USING btree ("booking_id","entry_type") WHERE "broker_commission_ledger"."booking_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "broker_ledger_broker_created_idx" ON "broker_commission_ledger" USING btree ("broker_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_idempotency_key_uidx" ON "payments" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_gateway_order_id_uidx" ON "payments" USING btree ("gateway_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_gateway_payment_id_uidx" ON "payments" USING btree ("gateway_payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_webhook_event_id_uidx" ON "payments" USING btree ("webhook_event_id");--> statement-breakpoint
CREATE INDEX "payments_booking_status_idx" ON "payments" USING btree ("booking_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_booking_id_uidx" ON "refunds" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_idempotency_key_uidx" ON "refunds" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_gateway_refund_id_uidx" ON "refunds" USING btree ("gateway_refund_id");--> statement-breakpoint
CREATE INDEX "refunds_status_created_idx" ON "refunds" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "seat_holds_hold_token_uidx" ON "seat_holds" USING btree ("hold_token");--> statement-breakpoint
CREATE INDEX "seat_holds_trip_expires_idx" ON "seat_holds" USING btree ("trip_id","expires_at");--> statement-breakpoint
CREATE INDEX "seat_holds_expires_released_idx" ON "seat_holds" USING btree ("expires_at","released_at");--> statement-breakpoint
CREATE INDEX "pricing_rules_enabled_priority_idx" ON "pricing_rules" USING btree ("is_enabled","priority");--> statement-breakpoint
CREATE INDEX "pricing_rules_validity_idx" ON "pricing_rules" USING btree ("valid_from","valid_until");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_created_idx" ON "audit_logs" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_created_idx" ON "audit_logs" USING btree ("actor_user_id","created_at");--> statement-breakpoint
CREATE INDEX "notification_outbox_status_next_attempt_idx" ON "notification_outbox" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits" USING btree ("expires_at");