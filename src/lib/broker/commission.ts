import crypto from "node:crypto";
import { SITE_CONFIG } from "@/config/site";

export interface BrokerCommissionCalculation {
  effectiveRateBps: number;
  commissionPaise: number;
  wholesaleNetPaise: number;
}

const BROKER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates an unambiguous 5-character uppercase alphanumeric broker code (e.g. "A7K2M").
 */
export function generateBrokerCode5Char(): string {
  const bytes = crypto.randomBytes(5);
  let code = "";
  for (let i = 0; i < 5; i++) {
    const idx = (bytes[i] ?? 0) % BROKER_CODE_ALPHABET.length;
    code += BROKER_CODE_ALPHABET[idx];
  }
  return code;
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

/**
 * Fixed Rs. 500 (50,000 paise) broker commission per booking transaction,
 * safely capped at the booking pre-GST subtotal.
 */
export function computeBrokerCommission(
  subtotalBeforeGstPaise: number,
  effectiveRateBps: number,
): BrokerCommissionCalculation {
  const commissionPaise = Math.min(
    SITE_CONFIG.bookingRules.fixedBrokerCommissionPaise,
    Math.max(0, subtotalBeforeGstPaise),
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
