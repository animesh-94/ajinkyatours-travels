import { SITE_CONFIG } from "@/config/site";

export interface BrokerCommissionCalculation {
  effectiveRateBps: number;
  commissionPaise: number;
  wholesaleNetPaise: number;
}

export function resolveEffectiveCommissionBps(
  brokerOverrideBps: number | null,
  globalDefaultBps: number | null | undefined,
): number {
  return (
    brokerOverrideBps ??
    globalDefaultBps ??
    SITE_CONFIG.bookingRules.defaultBrokerCommissionBps
  );
}

export function computeBrokerCommission(
  subtotalBeforeGstPaise: number,
  effectiveRateBps: number,
): BrokerCommissionCalculation {
  const commissionPaise = Math.round(
    (subtotalBeforeGstPaise * effectiveRateBps) / 10000,
  );
  return {
    effectiveRateBps,
    commissionPaise,
    wholesaleNetPaise: Math.max(0, subtotalBeforeGstPaise - commissionPaise),
  };
}

export function computeBrokerWalletPayable(
  quotedTotalPaise: number,
  commissionPaise: number,
): number {
  return Math.max(1, quotedTotalPaise - commissionPaise);
}

