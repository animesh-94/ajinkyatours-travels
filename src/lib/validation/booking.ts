import { z } from "zod";
import { SITE_CONFIG } from "@/config/site";

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const tripSearchSchema = z.object({
  city: z.enum(["MUMBAI", "PUNE", "NASHIK"]).default("MUMBAI"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid travel date")
    .optional(),
  vehicleType: z
    .enum(["ALL", "LUXURY_BUS", "PRIVATE_CAR"])
    .default("ALL"),
  acType: z.enum(["ALL", "AC", "NON_AC"]).default("ALL"),
});

export const holdSeatsInputSchema = z.object({
  tripId: z.string().uuid("Invalid trip identifier"),
  seatIds: z
    .array(z.string().uuid("Invalid seat identifier"))
    .min(1, "Select at least one seat")
    .max(SITE_CONFIG.bookingRules.maxSeatsPerBooking),
  boardingStopId: z.string().uuid("Select a boarding point"),
  droppingStopId: z.string().uuid("Select a dropping point"),
  quotedTotalPaise: z.number().int().positive().optional(),
  adultCount: z.number().int().min(1).max(60).optional(),
  childWithSeatCount: z.number().int().min(0).max(60).optional(),
  childWithoutSeatCount: z.number().int().min(0).max(20).optional(),
});

export const passengerInputSchema = z.object({
  tripSeatId: z.string().uuid(),
  seatNumber: z.string().min(1),
  passengerName: z
    .string()
    .trim()
    .min(2, "Enter full passenger name")
    .max(80, "Name is too long"),
  passengerAge: z.coerce
    .number()
    .int()
    .min(1, "Age must be at least 1")
    .max(120, "Age cannot exceed 120"),
  passengerGender: z.enum(["MALE", "FEMALE", "OTHER"]),
});

export const checkoutFormSchema = z.object({
  holdToken: z.string().min(16),
  idempotencyKey: z.string().uuid(),
  boardingStopId: z.string().uuid("Select a boarding point"),
  droppingStopId: z.string().uuid("Select a dropping point"),
  customerName: z
    .string()
    .trim()
    .min(2, "Enter contact full name")
    .max(80),
  customerPhone: indianPhoneSchema,
  customerEmail: z.string().trim().email("Enter a valid email address"),
  referralCode: z
    .string()
    .trim()
    .max(24)
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : undefined)),
  adultCount: z.number().int().min(1).max(60).optional(),
  childWithSeatCount: z.number().int().min(0).max(60).optional(),
  childWithoutSeatCount: z.number().int().min(0).max(20).optional(),
  passengers: z
    .array(passengerInputSchema)
    .min(1)
    .max(SITE_CONFIG.bookingRules.maxSeatsPerBooking),
});

export const confirmPaymentInputSchema = z.object({
  bookingId: z.string().uuid(),
  gatewayOrderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1),
  gatewaySignature: z.string().min(1),
});

export const trackBookingInputSchema = z.object({
  pnr: z
    .string()
    .trim()
    .min(6, "Enter a valid booking reference")
    .max(20)
    .transform((v) => v.toUpperCase()),
  phone: indianPhoneSchema,
});

export const cancelGuestBookingInputSchema = trackBookingInputSchema.extend({
  reason: z.string().trim().max(240).optional(),
});

export const requestCancelOtpInputSchema = trackBookingInputSchema;

export const verifyCancelOtpInputSchema = trackBookingInputSchema.extend({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your email"),
  challengeToken: z.string().min(20, "OTP session expired. Request a new OTP."),
  reason: z.string().trim().max(240).optional(),
});

export type TripSearchInput = z.infer<typeof tripSearchSchema>;
export type HoldSeatsInput = z.infer<typeof holdSeatsInputSchema>;
export type CheckoutFormInput = z.infer<typeof checkoutFormSchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentInputSchema>;
export type TrackBookingInput = z.infer<typeof trackBookingInputSchema>;
export type CancelGuestBookingInput = z.infer<
  typeof cancelGuestBookingInputSchema
>;
export type RequestCancelOtpInput = z.infer<typeof requestCancelOtpInputSchema>;
export type VerifyCancelOtpInput = z.infer<typeof verifyCancelOtpInputSchema>;

