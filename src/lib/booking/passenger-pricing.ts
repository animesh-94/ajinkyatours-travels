import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";

export interface RoutePassengerTariff {
  adultBasePaise: number;
  childWithSeatBasePaise: number | null;
  childWithSeatLabel: string;
  childWithoutSeatBasePaise: number | null;
  childWithoutSeatLabel: string;
}

/**
 * Resolves the official published Adult, Child-with-Seat, and Child-without-Seat
 * base tariffs (before 5% online discount and 5% GST) for a given route and bus/room tier.
 */
export function resolvePassengerTariff(
  routeCode: string | undefined,
  vehicleName: string,
  fallbackAdultBasePaise: number,
): RoutePassengerTariff {
  const pkg = routeCode
    ? MUMBAI_YATRA_PACKAGES.find((p) => p.routeCode === routeCode)
    : undefined;

  if (!pkg) {
    return {
      adultBasePaise: fallbackAdultBasePaise,
      childWithSeatBasePaise: null,
      childWithSeatLabel: "Child (3–8 yrs · with seat)",
      childWithoutSeatBasePaise: null,
      childWithoutSeatLabel: "Child (3–5 yrs · without seat)",
    };
  }

  const lower = vehicleName.toLowerCase();
  const isNonAc = lower.includes("non-ac") || lower.includes("non ac");

  const matchedTier = isNonAc
    ? pkg.tiers.find(
        (t) =>
          t.roomTypeLabel.toLowerCase().includes("non-ac") ||
          t.name.toLowerCase().includes("non-ac"),
      )
    : pkg.tiers.find(
        (t) =>
          !t.roomTypeLabel.toLowerCase().includes("non-ac") &&
          (t.roomTypeLabel.toLowerCase().includes("ac") ||
            t.name.toLowerCase().includes("ac room")),
      );

  const tier = matchedTier ?? pkg.tiers[0];
  const childNoSeatPolicy = pkg.extraPolicies.find((pol) =>
    pol.label.toLowerCase().includes("without seat"),
  );

  return {
    adultBasePaise: tier?.perAdultPaise ?? fallbackAdultBasePaise,
    childWithSeatBasePaise:
      typeof tier?.child3To8Paise === "number" ? tier.child3To8Paise : null,
    childWithSeatLabel:
      pkg.routeCode === "MUM-SHASTROKTA-01"
        ? "Child (3–8 yrs · with seat, no bed)"
        : "Child (3–8 yrs · with bus seat)",
    childWithoutSeatBasePaise: childNoSeatPolicy?.amountPaise ?? null,
    childWithoutSeatLabel:
      childNoSeatPolicy?.label ?? "Child (3–5 yrs · without seat & bed)",
  };
}

export interface PassengerFareSummary {
  adultCount: number;
  childWithSeatCount: number;
  childWithoutSeatCount: number;
  adultBaseSubtotalPaise: number;
  childWithSeatBaseSubtotalPaise: number;
  childWithoutSeatBaseSubtotalPaise: number;
  baseTotalPaise: number;
  discountPaise: number;
  subtotalAfterDiscountPaise: number;
  gstPaise: number;
  totalPayablePaise: number;
  summaryLabel: string;
}

export function formatPassengerMixLabel(
  adultCount: number,
  childWithSeatCount: number,
  childWithoutSeatCount: number,
): string {
  const parts: string[] = [
    `${adultCount} Adult${adultCount === 1 ? "" : "s"}`,
  ];
  if (childWithSeatCount > 0) {
    parts.push(
      `${childWithSeatCount} Child${childWithSeatCount === 1 ? "" : "ren"} (with seat)`,
    );
  }
  if (childWithoutSeatCount > 0) {
    parts.push(
      `${childWithoutSeatCount} Child${childWithoutSeatCount === 1 ? "" : "ren"} (no seat)`,
    );
  }
  return parts.join(" · ");
}

export function computePassengerFareBreakdown(input: {
  adultCount: number;
  childWithSeatCount: number;
  childWithoutSeatCount: number;
  adultUnitBasePaise: number;
  childWithSeatUnitBasePaise: number | null;
  childWithoutSeatUnitBasePaise: number | null;
  discountBps?: number;
  gstRateBps?: number;
}): PassengerFareSummary {
  const adultCount = Math.max(0, input.adultCount);
  const childWithSeatCount = Math.max(0, input.childWithSeatCount);
  const childWithoutSeatCount = Math.max(0, input.childWithoutSeatCount);

  const adultBaseSubtotalPaise = adultCount * input.adultUnitBasePaise;
  const childWithSeatBaseSubtotalPaise =
    childWithSeatCount *
    (input.childWithSeatUnitBasePaise ?? input.adultUnitBasePaise);
  const childWithoutSeatBaseSubtotalPaise =
    childWithoutSeatCount * (input.childWithoutSeatUnitBasePaise ?? 0);

  const baseTotalPaise =
    adultBaseSubtotalPaise +
    childWithSeatBaseSubtotalPaise +
    childWithoutSeatBaseSubtotalPaise;

  const discountBps =
    input.discountBps ?? SITE_CONFIG.bookingRules.universalDiscountBps;
  const gstRateBps = input.gstRateBps ?? SITE_CONFIG.bookingRules.gstRateBps;

  const discountPaise =
    baseTotalPaise > 0 && discountBps > 0
      ? Math.round((baseTotalPaise * discountBps) / 10000)
      : 0;
  const subtotalAfterDiscountPaise = Math.max(0, baseTotalPaise - discountPaise);
  const gstPaise =
    subtotalAfterDiscountPaise > 0
      ? Math.round((subtotalAfterDiscountPaise * gstRateBps) / 10000)
      : 0;
  const totalPayablePaise = subtotalAfterDiscountPaise + gstPaise;

  return {
    adultCount,
    childWithSeatCount,
    childWithoutSeatCount,
    adultBaseSubtotalPaise,
    childWithSeatBaseSubtotalPaise,
    childWithoutSeatBaseSubtotalPaise,
    baseTotalPaise,
    discountPaise,
    subtotalAfterDiscountPaise,
    gstPaise,
    totalPayablePaise,
    summaryLabel: formatPassengerMixLabel(
      adultCount,
      childWithSeatCount,
      childWithoutSeatCount,
    ),
  };
}
