CREATE TYPE "public"."vehicle_booking_mode" AS ENUM('PER_SEAT', 'FULL_VEHICLE');--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "booking_mode" "vehicle_booking_mode" DEFAULT 'PER_SEAT' NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "included_rooms" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "package_person_count" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_included_rooms_chk" CHECK ("vehicles"."included_rooms" >= 0);--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_package_person_count_chk" CHECK ("vehicles"."package_person_count" IS NULL OR ("vehicles"."package_person_count" >= 1 AND "vehicles"."package_person_count" <= 60));