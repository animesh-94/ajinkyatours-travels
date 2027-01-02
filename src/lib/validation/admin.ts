import { z } from "zod";
import { vehicleSeatLayoutSchema } from "@/db/types";

export const brokerStatusUpdateSchema = z
  .object({
    brokerId: z.string().uuid(),
    action: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
    reason: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.action === "REJECT" || data.action === "SUSPEND") &&
      (!data.reason || data.reason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "A clear reason (at least 5 characters) is required when rejecting or suspending a broker.",
      });
    }
  });

export const brokerCommissionOverrideSchema = z.object({
  brokerId: z.string().uuid(),
  commissionRateBps: z.number().int().min(0).max(5000).nullable(),
  reason: z.string().trim().min(3, "Reason is required").max(300),
});

export const globalCommissionSchema = z.object({
  defaultCommissionBps: z.number().int().min(0).max(5000),
});

export const brokerPayoutSchema = z.object({
  brokerId: z.string().uuid(),
  amountPaise: z.number().int().min(100, "Minimum payout is Rs. 1 (100 paise)"),
  note: z.string().trim().min(3, "Payout reference/note is required").max(240),
});

export const routeStopInputSchema = z.object({
  stopOrder: z.number().int().min(1),
  cityName: z.string().trim().min(2).max(80),
  stopNameEn: z.string().trim().min(2).max(120),
  stopNameMr: z.string().trim().min(1).max(120),
  templeNameEn: z.string().trim().max(120).nullable().optional(),
  templeNameMr: z.string().trim().max(120).nullable().optional(),
  isBoardingPoint: z.boolean(),
  isDroppingPoint: z.boolean(),
  offsetMinutes: z.number().int().min(0).max(20000),
});

export const upsertRouteSchema = z
  .object({
    id: z.string().uuid().optional(),
    code: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[A-Za-z0-9-]+$/, "Route code must contain only letters, numbers, or hyphens"),
    originCity: z.enum(["MUMBAI", "PUNE", "NASHIK"]),
    nameEn: z.string().trim().min(3).max(120),
    nameMr: z.string().trim().min(2).max(120),
    descriptionEn: z.string().trim().min(5).max(500),
    descriptionMr: z.string().trim().min(2).max(500),
    durationHours: z.number().int().min(1).max(240),
    distanceKm: z.number().int().min(1).max(5000),
    isActive: z.boolean(),
    stops: z.array(routeStopInputSchema).min(2, "At least 2 stops are required"),
  })
  .superRefine((data, ctx) => {
    const hasBoarding = data.stops.some((s) => s.isBoardingPoint);
    const hasDropping = data.stops.some((s) => s.isDroppingPoint);
    if (!hasBoarding) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stops"],
        message: "At least one stop must be marked as a boarding point.",
      });
    }
    if (!hasDropping) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stops"],
        message: "At least one stop must be marked as a dropping point.",
      });
    }
  });

export const upsertVehicleSchema = z
  .object({
    id: z.string().uuid().optional(),
    registrationNumber: z
      .string()
      .trim()
      .min(4)
      .max(20)
      .transform((val) => val.toUpperCase().replace(/\s+/g, "")),
    name: z.string().trim().min(2).max(100),
    vehicleType: z.enum(["LUXURY_BUS", "PRIVATE_CAR"]),
    acType: z.enum(["AC", "NON_AC"]),
    bookingMode: z.enum(["PER_SEAT", "FULL_VEHICLE"]),
    includedRooms: z.number().int().min(0).max(20),
    packagePersonCount: z.number().int().min(1).max(60).nullable(),
    amenities: z.array(z.string().trim().min(1).max(60)).max(20),
    seatLayout: vehicleSeatLayoutSchema,
  })
  .superRefine((data, ctx) => {
    const seatNums = new Set(data.seatLayout.seats.map((s) => s.seatNumber));
    if (seatNums.size !== data.seatLayout.seats.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["seatLayout"],
        message: "Seat numbers inside seatLayout must be unique.",
      });
    }
  });

export const createTripSchema = z
  .object({
    routeId: z.string().uuid(),
    vehicleId: z.string().uuid(),
    departureTimeIso: z.string().min(1),
    arrivalTimeIso: z.string().min(1),
    baseFarePaise: z.number().int().min(100, "Minimum base fare is Rs. 1 (100 paise)"),
  })
  .superRefine((data, ctx) => {
    const dep = new Date(data.departureTimeIso);
    const arr = new Date(data.arrivalTimeIso);
    if (Number.isNaN(dep.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["departureTimeIso"],
        message: "Invalid departure date/time.",
      });
    }
    if (Number.isNaN(arr.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalTimeIso"],
        message: "Invalid arrival date/time.",
      });
    }
    if (!Number.isNaN(dep.getTime()) && !Number.isNaN(arr.getTime()) && arr <= dep) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalTimeIso"],
        message: "Arrival time must be after departure time.",
      });
    }
  });

export const decommissionPreviewSchema = z.object({
  vehicleId: z.string().uuid(),
  effectiveDateIso: z.string().min(1),
});

export const decommissionConfirmSchema = z.object({
  vehicleId: z.string().uuid(),
  effectiveDateIso: z.string().min(1),
  confirmationRegNumber: z
    .string()
    .trim()
    .min(2, "Type the vehicle registration number to confirm")
    .transform((val) => val.toUpperCase().replace(/\s+/g, "")),
  reason: z.string().trim().min(5, "Please provide a decommission reason").max(400),
});

export const retryRefundSchema = z.object({
  refundId: z.string().uuid(),
});

export const upsertPricingRuleSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(100),
    ruleType: z.enum([
      "LOW_INVENTORY_SURGE",
      "FESTIVE_MULTIPLIER",
      "WEEKEND_SURCHARGE",
      "FLAT_ADJUSTMENT",
    ]),
    isEnabled: z.boolean(),
    priority: z.number().int().min(1).max(10000),
    validFromIso: z.string().nullable().optional(),
    validUntilIso: z.string().nullable().optional(),
    thresholdPct: z.number().int().min(0).max(100).nullable().optional(),
    multiplierBps: z.number().int().min(-5000).max(10000),
    flatAdjustmentPaise: z.number().int().min(-500000).max(500000),
    appliesToRouteId: z.string().uuid().nullable().optional(),
    appliesToVehicleType: z
      .enum(["LUXURY_BUS", "PRIVATE_CAR"])
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    const from = data.validFromIso ? new Date(data.validFromIso) : null;
    const until = data.validUntilIso ? new Date(data.validUntilIso) : null;
    if (from && Number.isNaN(from.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validFromIso"],
        message: "Invalid valid-from date.",
      });
    }
    if (until && Number.isNaN(until.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validUntilIso"],
        message: "Invalid valid-until date.",
      });
    }
    if (from && until && until <= from) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validUntilIso"],
        message: "Valid-until date must be after valid-from date.",
      });
    }
  });

export const togglePricingRuleSchema = z.object({
  ruleId: z.string().uuid(),
  isEnabled: z.boolean(),
});

export const reorderPricingRuleSchema = z.object({
  ruleId: z.string().uuid(),
  priority: z.number().int().min(1).max(10000),
});

export const maxSurgeCapSchema = z.object({
  maxSurgeMultiplierBps: z
    .number()
    .int()
    .min(10000, "Ceiling cannot be less than 10000 bps (1.00x base fare)")
    .max(30000, "Ceiling cannot exceed 30000 bps (3.00x base fare)"),
});

export const createRecurringTripsSchema = z.object({
  routeId: z.string().uuid(),
  vehicleId: z.string().uuid(),
  startDateIst: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  departureTimeIst: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  durationHours: z.number().int().min(1).max(240),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1, "Select at least one weekday"),
  repeatWeeks: z.number().int().min(1).max(12),
  baseFarePaise: z.number().int().min(100, "Minimum base fare is Rs. 1"),
});

export const toggleTripSeatBlockSchema = z.object({
  tripId: z.string().uuid(),
  seatId: z.string().uuid(),
  block: z.boolean(),
  reason: z.string().trim().max(240).optional(),
});

export const deleteVehicleSchema = z.object({
  vehicleId: z.string().uuid(),
});

export const adminCancelBookingSchema = z.object({
  bookingId: z.string().uuid(),
  cancellationFeePaise: z.number().int().min(0).max(5000000),
  reason: z.string().trim().min(5, "Cancellation reason must be at least 5 characters").max(400),
});

export const createStaffUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(15),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const toggleUserActiveSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export const sendTripAlertSchema = z.object({
  tripId: z.string().uuid(),
  channel: z.enum(["EMAIL", "SMS", "WHATSAPP"]),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(800),
});

export const broadcastBusDispatchSchema = z
  .object({
    tripId: z.string().uuid(),
    busNumber: z.string().trim().max(40).optional(),
    driverName: z.string().trim().max(80).optional(),
    driverPhone: z.string().trim().max(24).optional(),
    tourManagerName: z.string().trim().max(80).optional(),
    tourManagerPhone: z.string().trim().max(24).optional(),
    timingShiftMinutes: z.number().int().min(-180).max(360).default(0),
    customMessage: z.string().trim().max(800).optional(),
    subjectOverride: z.string().trim().max(140).optional(),
    sendEmail: z.boolean().default(true),
    sendWhatsappApi: z.boolean().default(false),
    sendSmsGateway: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.sendEmail && !data.sendWhatsappApi && !data.sendSmsGateway) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sendEmail"],
        message: "Select at least one automated channel to broadcast.",
      });
    }
    const hasAnyDetail = Boolean(
      data.busNumber?.trim() ||
        data.driverName?.trim() ||
        data.driverPhone?.trim() ||
        data.tourManagerName?.trim() ||
        data.tourManagerPhone?.trim() ||
        data.customMessage?.trim() ||
        data.timingShiftMinutes !== 0,
    );
    if (!hasAnyDetail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["busNumber"],
        message:
          "Enter at least a Bus Number, Driver/Manager contact, timing adjustment, or broadcast note.",
      });
    }
  });

export const updateAnnouncementSchema = z.object({
  announcementText: z.string().trim().max(300),
});

export const reviewBrokerWalletTopupSchema = z
  .object({
    requestId: z.string().uuid(),
    action: z.enum(["APPROVE", "REJECT"]),
    reason: z.string().trim().max(240).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.action === "REJECT" &&
      (!data.reason || data.reason.trim().length < 4)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "Provide a brief reason when rejecting a top-up request.",
      });
    }
  });

export const adjustBrokerWalletSchema = z.object({
  brokerId: z.string().uuid(),
  direction: z.enum(["CREDIT", "DEBIT"]),
  amountPaise: z
    .number()
    .int()
    .min(100, "Minimum adjustment is Rs. 1 (100 paise)")
    .max(50000000, "Maximum single adjustment is Rs. 5,00,000"),
  reference: z.string().trim().max(80).optional(),
  note: z.string().trim().min(3, "Reason/reference is required").max(240),
});

export const updateBrokerRouteAccountSchema = z.object({
  brokerId: z.string().uuid(),
  razorpayAccountId: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^acc_[A-Za-z0-9]{10,24}$/.test(v),
      "Enter a valid Razorpay Linked Account ID starting with acc_ (or leave empty to unlink).",
    ),
  bankAccountHolder: z.string().trim().max(120).optional(),
  bankAccountNumber: z.string().trim().max(32).optional(),
  bankIfsc: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(v),
      "IFSC must be 11 characters (e.g. HDFC0001234).",
    )
    .optional(),
});

export const provisionBrokerRouteAccountSchema = z.object({
  brokerId: z.string().uuid(),
  bankAccountHolder: z.string().trim().min(2, "Account holder name is required").max(120),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Bank account number must be 9–18 digits."),
  bankIfsc: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, "Valid 11-character IFSC is required (e.g. HDFC0001234)."),
});

