import { SITE_CONFIG } from "@/config/site";
import type { AppliedPricingRuleSnapshot } from "@/db/types";

export interface PricingRuleInput {
  id: string;
  name: string;
  ruleType:
    | "LOW_INVENTORY_SURGE"
    | "FESTIVE_MULTIPLIER"
    | "WEEKEND_SURCHARGE"
    | "FLAT_ADJUSTMENT";
  isEnabled: boolean;
  priority: number;
  validFrom: Date | null;
  validUntil: Date | null;
  thresholdPct: number | null;
  multiplierBps: number;
  flatAdjustmentPaise: number;
  appliesToRouteId: string | null;
  appliesToVehicleType: "LUXURY_BUS" | "PRIVATE_CAR" | null;
}

export interface PriceCalculationContext {
  baseFarePaise: number;
  routeId: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  totalSeats: number;
  availableSeats: number;
  departureTime: Date;
  evaluatedAt: Date;
  maxMultiplierBps: number;
  gstRateBps: number;
  discountBps?: number;
  rules: PricingRuleInput[];
}

export interface CalculatedFare {
  baseFarePaise: number;
  discountPaise: number;
  subtotalBeforeGstPaise: number;
  pricingAdjustmentPaise: number;
  gstPaise: number;
  finalInclusivePaise: number;
  appliedRules: AppliedPricingRuleSnapshot[];
}

const WEEKEND_IST_DAYS = new Set(["Fri", "Sat", "Sun"]);

function isWeekendInIst(date: Date): boolean {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_CONFIG.timezone,
    weekday: "short",
  }).format(date);
  return WEEKEND_IST_DAYS.has(weekday);
}

function ruleMatchesContext(
  rule: PricingRuleInput,
  ctx: PriceCalculationContext,
): boolean {
  if (!rule.isEnabled) return false;
  if (rule.appliesToRouteId && rule.appliesToRouteId !== ctx.routeId) {
    return false;
  }
  if (
    rule.appliesToVehicleType &&
    rule.appliesToVehicleType !== ctx.vehicleType
  ) {
    return false;
  }
  if (rule.validFrom && ctx.departureTime < rule.validFrom) return false;
  if (rule.validUntil && ctx.departureTime > rule.validUntil) return false;

  if (rule.ruleType === "LOW_INVENTORY_SURGE") {
    if (ctx.totalSeats <= 0) return false;
    const thresholdPct =
      rule.thresholdPct ?? SITE_CONFIG.bookingRules.lowInventoryThresholdPct;
    const remainingPct = Math.floor((ctx.availableSeats * 100) / ctx.totalSeats);
    return remainingPct <= thresholdPct;
  }

  if (rule.ruleType === "WEEKEND_SURCHARGE") {
    return isWeekendInIst(ctx.departureTime);
  }

  return true;
}

export function calculateTripFare(ctx: PriceCalculationContext): CalculatedFare {
  const sortedRules = [...ctx.rules].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.id.localeCompare(b.id);
  });

  let runningPaise = ctx.baseFarePaise;
  const appliedRules: AppliedPricingRuleSnapshot[] = [];

  for (const rule of sortedRules) {
    if (!ruleMatchesContext(rule, ctx)) continue;

    const multiplierDelta = Math.round(
      (runningPaise * rule.multiplierBps) / 10000,
    );
    const totalDelta = multiplierDelta + rule.flatAdjustmentPaise;
    if (totalDelta === 0) continue;

    runningPaise = Math.max(100, runningPaise + totalDelta);
    appliedRules.push({
      ruleId: rule.id,
      name: rule.name,
      ruleType: rule.ruleType,
      priority: rule.priority,
      multiplierBps: rule.multiplierBps,
      flatAdjustmentPaise: rule.flatAdjustmentPaise,
      deltaPaise: totalDelta,
    });
  }

  const maxAllowedPaise = Math.round(
    (ctx.baseFarePaise * ctx.maxMultiplierBps) / 10000,
  );
  if (runningPaise > maxAllowedPaise) {
    const clampDelta = maxAllowedPaise - runningPaise;
    runningPaise = maxAllowedPaise;
    appliedRules.push({
      ruleId: null,
      name: "Maximum Surge Cap",
      ruleType: "CAP_CLAMP",
      priority: 99999,
      multiplierBps: ctx.maxMultiplierBps,
      flatAdjustmentPaise: 0,
      deltaPaise: clampDelta,
    });
  }

  const discountBps =
    ctx.discountBps ?? SITE_CONFIG.bookingRules.universalDiscountBps;
  const discountPaise =
    discountBps > 0 ? Math.round((runningPaise * discountBps) / 10000) : 0;
  const discountedSubtotalPaise = Math.max(100, runningPaise - discountPaise);

  const gstPaise = Math.round(
    (discountedSubtotalPaise * ctx.gstRateBps) / 10000,
  );
  const finalInclusivePaise = discountedSubtotalPaise + gstPaise;

  return {
    baseFarePaise: ctx.baseFarePaise,
    discountPaise,
    subtotalBeforeGstPaise: discountedSubtotalPaise,
    pricingAdjustmentPaise: discountedSubtotalPaise - ctx.baseFarePaise,
    gstPaise,
    finalInclusivePaise,
    appliedRules,
  };
}

