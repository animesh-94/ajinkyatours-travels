import { z } from "zod";

export const seatLayoutCellSchema = z.object({
  seatNumber: z.string().min(1).max(12),
  deck: z.enum(["LOWER", "UPPER"]),
  seatType: z.enum(["SEATER", "SLEEPER"]),
  rowIndex: z.number().int().min(0).max(20),
  colIndex: z.number().int().min(0).max(10),
  isLadiesOnly: z.boolean().default(false),
  fareDeltaPaise: z.number().int().min(-500000).max(500000).default(0),
});

export const vehicleSeatLayoutSchema = z.object({
  rows: z.number().int().min(1).max(20),
  cols: z.number().int().min(1).max(10),
  hasUpperDeck: z.boolean(),
  aisleAfterCol: z.number().int().min(0).max(9).nullable(),
  seats: z.array(seatLayoutCellSchema).min(1).max(60),
});

export type SeatLayoutCell = z.infer<typeof seatLayoutCellSchema>;
export type VehicleSeatLayout = z.infer<typeof vehicleSeatLayoutSchema>;

export const appliedPricingRuleSnapshotSchema = z.object({
  ruleId: z.string().uuid().nullable(),
  name: z.string().min(1),
  ruleType: z.enum([
    "LOW_INVENTORY_SURGE",
    "FESTIVE_MULTIPLIER",
    "WEEKEND_SURCHARGE",
    "FLAT_ADJUSTMENT",
    "CAP_CLAMP",
  ]),
  priority: z.number().int(),
  multiplierBps: z.number().int(),
  flatAdjustmentPaise: z.number().int(),
  deltaPaise: z.number().int(),
});

export type AppliedPricingRuleSnapshot = z.infer<
  typeof appliedPricingRuleSnapshotSchema
>;

export type OutboxPayload = {
  pnr?: string;
  customerName?: string;
  routeName?: string;
  departureTimeIso?: string;
  boardingPoint?: string;
  droppingPoint?: string;
  pickupTime?: string;
  seats?: string[];
  totalAmountPaise?: number;
  refundAmountPaise?: number;
  reason?: string;
  brokerName?: string;
  status?: string;
  busNumber?: string;
  driverName?: string;
  driverPhone?: string;
  tourManagerName?: string;
  tourManagerPhone?: string;
  timingShiftMinutes?: number;
  customMessage?: string;
  renderedMessage?: string;
};

