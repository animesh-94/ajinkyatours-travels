import { eq, inArray } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import type { Database } from "@/db";
import { pricingRules, systemSettings } from "@/db/schema";
import type { PricingRuleInput } from "./engine";

export interface LoadedPricingConfig {
  rules: PricingRuleInput[];
  maxMultiplierBps: number;
  gstRateBps: number;
}

export async function loadPricingConfig(
  db: Database,
): Promise<LoadedPricingConfig> {
  const [rules, settings] = await Promise.all([
    db.select().from(pricingRules).where(eq(pricingRules.isEnabled, true)),
    db
      .select()
      .from(systemSettings)
      .where(
        inArray(systemSettings.key, ["max_surge_multiplier_bps", "gst_rate_bps"]),
      ),
  ]);

  const maxSetting = settings.find((s) => s.key === "max_surge_multiplier_bps");
  const gstSetting = settings.find((s) => s.key === "gst_rate_bps");

  return {
    rules,
    maxMultiplierBps:
      maxSetting?.valueInt ?? SITE_CONFIG.bookingRules.maxSurgeMultiplierBps,
    gstRateBps: gstSetting?.valueInt ?? SITE_CONFIG.bookingRules.gstRateBps,
  };
}

