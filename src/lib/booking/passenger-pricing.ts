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
 * base tariffs for a given route and bus/room tier.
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
      childWithSeatBasePaise: fallbackAdultBasePaise,
      childWithSeatLabel: "Child (3–8 yrs · with seat)",
      childWithoutSeatBasePaise: 150000,
      childWithoutSeatLabel: "Child (3–5 yrs · without seat & bed)",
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
  const resolvedAdultBase = tier?.perAdultPaise ?? fallbackAdultBasePaise;

  return {
    adultBasePaise: resolvedAdultBase,
    childWithSeatBasePaise:
      typeof tier?.child3To8Paise === "number"
        ? tier.child3To8Paise
        : resolvedAdultBase,
    childWithSeatLabel:
      tier?.childColumnHint ?? "Child (3–8 yrs · with seat, without bed)",
    childWithoutSeatBasePaise: childNoSeatPolicy?.amountPaise ?? 150000,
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

export interface CheckoutTotals {
  grossSubtotalPaise: number;
  instantDiscountPaise: number;
  couponDiscountPaise: number;
  couponDiscountBps: number;
  netSubtotalPaise: number;
  gstPaise: number;
  totalPayablePaise: number;
}

/**
 * Single source of truth for checkout totals shared by the Checkout UI,
 * Broker Portal confirmation drawer, Broker Wallet bookings, and Razorpay order creation.
 * Applies ₹500 instant discount on EVERY seat booked (`₹500 × seatCount`) for both
 * individual customer bookings and broker bookings.
 */
export function computeCheckoutTotals(input: {
  subtotalPaise: number;
  seatCount?: number;
  hasBrokerCoupon: boolean;
  gstRateBps?: number;
  instantDiscountPaise?: number;
  brokerCouponDiscountBps?: number;
}): CheckoutTotals {
  const grossSubtotalPaise = Math.max(0, input.subtotalPaise);
  const effectiveSeatCount = Math.max(1, Math.floor(input.seatCount ?? 1));
  const configuredPerSeat =
    input.instantDiscountPaise ??
    SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise;
  const totalConfiguredInstant = configuredPerSeat * effectiveSeatCount;
  const instantDiscountPaise =
    grossSubtotalPaise > 100
      ? Math.min(totalConfiguredInstant, grossSubtotalPaise - 100)
      : 0;

  const couponDiscountBps = input.hasBrokerCoupon
    ? (input.brokerCouponDiscountBps ??
      SITE_CONFIG.bookingRules.brokerCouponDiscountBps)
    : 0;
  const rawCouponDiscountPaise =
    couponDiscountBps > 0
      ? Math.round((grossSubtotalPaise * couponDiscountBps) / 10000)
      : 0;
  const maxRemainingDiscount = Math.max(
    0,
    grossSubtotalPaise - instantDiscountPaise - 100,
  );
  const couponDiscountPaise = Math.min(
    rawCouponDiscountPaise,
    maxRemainingDiscount,
  );

  const netSubtotalPaise = Math.max(
    grossSubtotalPaise > 0 ? 100 : 0,
    grossSubtotalPaise - instantDiscountPaise - couponDiscountPaise,
  );
  const gstRateBps = input.gstRateBps ?? SITE_CONFIG.bookingRules.gstRateBps;
  const gstPaise =
    gstRateBps > 0 && netSubtotalPaise > 0
      ? Math.round((netSubtotalPaise * gstRateBps) / 10000)
      : 0;

  return {
    grossSubtotalPaise,
    instantDiscountPaise,
    couponDiscountPaise,
    couponDiscountBps,
    netSubtotalPaise,
    gstPaise,
    totalPayablePaise: netSubtotalPaise + gstPaise,
  };
}
