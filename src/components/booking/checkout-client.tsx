"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mail,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Tag,
  User,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import {
  confirmPaymentAction,
  initiateCheckoutAction,
  releaseHoldAction,
  validateReferralCodeAction,
} from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { RedBusChairSvg } from "@/components/shared/seatchart-deck";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import {
  computeCheckoutTotals,
  computePassengerFareBreakdown,
  resolvePassengerTariff,
} from "@/lib/booking/passenger-pricing";
import type { CheckoutHoldView } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import {
  checkoutFormSchema,
  type CheckoutFormInput,
} from "@/lib/validation/booking";
import { cn } from "@/lib/utils";
import { HoldCountdown } from "./hold-countdown";
import {
  PaymentConfirmationOverlay,
  type PaymentOverlayPhase,
} from "./payment-confirmed-overlay";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on?: (
    event: "payment.failed",
    handler: (response: RazorpayFailedResponse) => void,
  ) => void;
}

interface WindowWithRazorpay extends Window {
  Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const win = window as WindowWithRazorpay;
    if (win.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient({ hold }: { hold: CheckoutHoldView }) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const [expired, setExpired] = React.useState(hold.expired);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [referralNote, setReferralNote] = React.useState<{
    valid: boolean;
    text: string;
  } | null>(null);
  const [appliedBrokerCode, setAppliedBrokerCode] = React.useState<string | null>(
    null,
  );
  const [childWithSeatCount, setChildWithSeatCount] = React.useState<number>(
    () => hold.initialChildWithSeatCount,
  );
  const [childWithoutSeatCount, setChildWithoutSeatCount] =
    React.useState<number>(() => hold.initialChildWithoutSeatCount);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [paymentOverlayPhase, setPaymentOverlayPhase] =
    React.useState<PaymentOverlayPhase | null>(null);

  const idempotencyKeyRef = React.useRef(crypto.randomUUID());

  const form = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      holdToken: hold.holdToken,
      idempotencyKey: idempotencyKeyRef.current,
      boardingStopId: hold.boardingStopId,
      droppingStopId: hold.droppingStopId,
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      referralCode: "",
      passengers: hold.heldSeats.map((s) => ({
        tripSeatId: s.id,
        seatNumber: s.seatNumber,
        passengerName: "",
        passengerAge: 30,
        passengerGender: s.isLadiesOnly ? "FEMALE" : "MALE",
      })),
    },
  });

  const watchedPassengers = form.watch("passengers");
  const watchedReferralCode = form.watch("referralCode") ?? "";

  React.useEffect(() => {
    if (
      appliedBrokerCode &&
      watchedReferralCode.trim().toUpperCase() !== appliedBrokerCode
    ) {
      setAppliedBrokerCode(null);
      setReferralNote(null);
    }
  }, [watchedReferralCode, appliedBrokerCode]);

  const tariff = React.useMemo(
    () =>
      resolvePassengerTariff(
        hold.routeCode,
        hold.vehicleName,
        hold.baseFarePaise,
      ),
    [hold.routeCode, hold.vehicleName, hold.baseFarePaise],
  );

  const maxChildWithSeat =
    hold.bookingMode === "PER_SEAT"
      ? Math.max(0, hold.heldSeats.length - 1)
      : 0;
  const effectiveChildWithSeat = Math.min(childWithSeatCount, maxChildWithSeat);
  const adultCount = Math.max(1, hold.heldSeats.length - effectiveChildWithSeat);
  const effectiveChildWithoutSeat =
    hold.bookingMode === "PER_SEAT" ? Math.max(0, childWithoutSeatCount) : 0;

  const mixBreakdown = React.useMemo(() => {
    if (hold.bookingMode !== "PER_SEAT") {
      return null;
    }
    return computePassengerFareBreakdown({
      adultCount,
      childWithSeatCount: effectiveChildWithSeat,
      childWithoutSeatCount: effectiveChildWithoutSeat,
      adultUnitBasePaise: tariff.adultBasePaise,
      childWithSeatUnitBasePaise: tariff.childWithSeatBasePaise,
      childWithoutSeatUnitBasePaise: tariff.childWithoutSeatBasePaise,
      discountBps: SITE_CONFIG.bookingRules.universalDiscountBps,
      gstRateBps: 0,
    });
  }, [
    hold.bookingMode,
    adultCount,
    effectiveChildWithSeat,
    effectiveChildWithoutSeat,
    tariff,
  ]);

  const effectiveGrossSubtotalPaise =
    mixBreakdown ? mixBreakdown.baseTotalPaise : hold.quotedSubtotalPaise;

  const checkoutTotals = computeCheckoutTotals({
    subtotalPaise: effectiveGrossSubtotalPaise,
    seatCount: hold.heldSeats.length,
    hasBrokerCoupon: Boolean(appliedBrokerCode),
    gstRateBps:
      hold.quotedGstPaise > 0 ? SITE_CONFIG.bookingRules.gstRateBps : 0,
  });
  const instantDiscountPaise = checkoutTotals.instantDiscountPaise;
  const couponDiscountPaise = checkoutTotals.couponDiscountPaise;
  const effectiveGstPaise = checkoutTotals.gstPaise;
  const payableTotalPaise = checkoutTotals.totalPayablePaise;

  const handleExpire = React.useCallback(() => {
    setExpired(true);
    void releaseHoldAction(hold.holdToken);
  }, [hold.holdToken]);

  async function handleCheckReferral() {
    const code = form.getValues("referralCode") ?? "";
    if (!code.trim()) {
      setAppliedBrokerCode(null);
      setReferralNote(null);
      return;
    }
    const res = await validateReferralCodeAction(code);
    if (!res.ok) {
      setAppliedBrokerCode(null);
      setReferralNote({
        valid: false,
        text: res.message ?? messages.checkout.referralInvalid,
      });
      return;
    }
    if (res.valid && res.agencyName) {
      const normalized = code.trim().toUpperCase();
      setAppliedBrokerCode(normalized);
      setReferralNote({
        valid: true,
        text: formatMessage(messages.checkout.referralValid, {
          agency: res.agencyName,
        }),
      });
    } else {
      setAppliedBrokerCode(null);
      setReferralNote({
        valid: false,
        text: messages.checkout.referralInvalid,
      });
    }
  }

  async function onSubmit(values: CheckoutFormInput) {
    setServerError(null);
    setIsSubmitting(true);

    try {
      const orderRes = await initiateCheckoutAction({
        ...values,
        ...(hold.bookingMode === "PER_SEAT"
          ? {
              adultCount,
              childWithSeatCount: effectiveChildWithSeat,
              childWithoutSeatCount: effectiveChildWithoutSeat,
            }
          : {}),
      });
      if (!orderRes.ok) {
        if (orderRes.code === "HOLD_EXPIRED") {
          setExpired(true);
        }
        setServerError(orderRes.message);
        return;
      }

      const loaded = await loadRazorpayScript();
      const win = window as WindowWithRazorpay;
      if (!loaded || !win.Razorpay) {
        setServerError(
          "Could not load Razorpay checkout script. Verify network access and retry.",
        );
        return;
      }

      const rzp = new win.Razorpay({
        key: orderRes.publicKeyId,
        amount: orderRes.amountPaise,
        currency: "INR",
        name: SITE_CONFIG.brandName,
        description: `${hold.routeNameEn} (Seats: ${hold.heldSeats.map((s) => s.seatNumber).join(", ")})`,
        order_id: orderRes.orderId,
        prefill: {
          name: values.customerName,
          email: values.customerEmail,
          contact: values.customerPhone,
        },
        handler: async (paymentResponse) => {
          setPaymentOverlayPhase("verifying");
          const confirmRes = await confirmPaymentAction({
            bookingId: orderRes.bookingId,
            gatewayOrderId: paymentResponse.razorpay_order_id,
            gatewayPaymentId: paymentResponse.razorpay_payment_id,
            gatewaySignature: paymentResponse.razorpay_signature,
          });
          if (!confirmRes.ok) {
            setPaymentOverlayPhase(null);
            setServerError(confirmRes.message);
            return;
          }
          setPaymentOverlayPhase("confirmed");
          window.setTimeout(() => {
            router.push(
              `/ticket/${confirmRes.pnr}?phone=${encodeURIComponent(confirmRes.phone)}`,
            );
          }, 1150);
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
          },
        },
      });
      rzp.on?.("payment.failed", (failedRes) => {
        setPaymentOverlayPhase(null);
        setIsSubmitting(false);
        setServerError(
          failedRes.error?.description ??
            "Payment failed or was declined. Please try another payment method.",
        );
      });
      rzp.open();
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Unable to initiate payment right now. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (expired) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-zinc-200 bg-white p-6 text-center shadow-xs">
        <h1 className="text-xl font-bold text-zinc-950">
          {messages.checkout.holdExpiredTitle}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {messages.checkout.holdExpiredBody}
        </p>
        <Link
          href={`/trips/${hold.tripId}`}
          className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-[#D84E55] px-5 text-sm font-bold text-white no-underline hover:bg-[#C43C43]"
        >
          {messages.checkout.backToSeatMap}
        </Link>
      </div>
    );
  }

  const routeName = locale === "mr" ? hold.routeNameMr : hold.routeNameEn;
  const errorMessages: string[] = [];
  if (form.formState.errors.customerName?.message) {
    errorMessages.push(form.formState.errors.customerName.message);
  }
  if (form.formState.errors.customerPhone?.message) {
    errorMessages.push(form.formState.errors.customerPhone.message);
  }
  if (form.formState.errors.customerEmail?.message) {
    errorMessages.push(form.formState.errors.customerEmail.message);
  }
  const passengerErrors = form.formState.errors.passengers;
  if (Array.isArray(passengerErrors)) {
    passengerErrors.forEach((p, idx) => {
      if (p?.passengerName?.message) {
        errorMessages.push(
          `Seat ${hold.heldSeats[idx]?.seatNumber ?? idx + 1}: ${p.passengerName.message}`,
        );
      }
    });
  }

  return (
    <div className="space-y-5">
      <PaymentConfirmationOverlay
        phase={paymentOverlayPhase}
        amountPaise={payableTotalPaise}
        seatNumbers={hold.heldSeats.map((s) => s.seatNumber)}
      />
      {/* RedBus Top Progress Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-2xs sm:flex-row sm:items-center">
        <ol
          aria-label="Booking progress"
          className="flex flex-wrap items-center gap-2 text-xs font-semibold sm:gap-4"
        >
          <li className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>{locale === "mr" ? "१. सीट निवड" : "1. Select Seats"}</span>
          </li>
          <span aria-hidden="true" className="text-zinc-300">
            /
          </span>
          <li className="inline-flex items-center gap-1.5 text-[#D84E55]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D84E55] text-[11px] font-bold text-white">
              2
            </span>
            <span>
              {locale === "mr" ? "२. प्रवासी तपशील" : "2. Passenger Details"}
            </span>
          </li>
          <span aria-hidden="true" className="text-zinc-300">
            /
          </span>
          <li className="inline-flex items-center gap-1.5 text-zinc-400">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-zinc-300 text-[11px] font-bold text-zinc-400">
              3
            </span>
            <span>
              {locale === "mr" ? "३. पेमेंट व पावती" : "3. Payment & Receipt"}
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={async () => {
            await releaseHoldAction(hold.holdToken);
            router.push(`/trips/${hold.tripId}`);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:text-[#D84E55]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === "mr" ? "सीट बदला" : "Change Seats"}</span>
        </button>
      </div>

      {/* Seat Lock Countdown Strip */}
      <HoldCountdown
        expiresAtIso={hold.expiresAtIso}
        label={messages.checkout.holdBanner}
        onExpire={handleExpire}
      />

      {serverError ? (
        <ErrorState title="Checkout Error" description={serverError} />
      ) : null}

      {form.formState.isSubmitted && errorMessages.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950"
        >
          <p className="font-bold">Please fix the following fields:</p>
          <ul className="mt-1 list-disc pl-5">
            {errorMessages.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        {/* Left RedBus Form Stack */}
        <div className="space-y-5 lg:col-span-8">
          {/* Card 1: Contact Details (RedBus places Contact top so ticket delivery is clear) */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="border-b border-zinc-100 pb-4">
              <h2 className="text-base font-bold text-zinc-950">
                {messages.checkout.contactHeading}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Your digital e-ticket, booked seat details, and boarding updates
                will be sent here.
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-contact-name"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700"
                >
                  {messages.checkout.fullName}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="checkout-contact-name"
                    {...form.register("customerName")}
                    placeholder="e.g. Rajesh Kulkarni"
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white pr-3.5 pl-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#D84E55] focus:outline-none focus:ring-2 focus:ring-[#D84E55]/20"
                  />
                </div>
                {form.formState.errors.customerName ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {form.formState.errors.customerName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="checkout-contact-phone"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700"
                >
                  {messages.checkout.phone}
                </label>
                <div className="flex overflow-hidden rounded-lg border border-zinc-300 bg-white focus-within:border-[#D84E55] focus-within:ring-2 focus-within:ring-[#D84E55]/20">
                  <span className="inline-flex items-center gap-1 border-r border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-600">
                    <Phone className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                    +91
                  </span>
                  <input
                    id="checkout-contact-phone"
                    {...form.register("customerPhone")}
                    placeholder="9822045123"
                    className="h-11 w-full bg-white px-3 text-sm tabular-nums text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                {form.formState.errors.customerPhone ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {form.formState.errors.customerPhone.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="checkout-contact-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700"
                >
                  {messages.checkout.email}
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="checkout-contact-email"
                    type="email"
                    {...form.register("customerEmail")}
                    placeholder="pilgrim@example.com"
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white pr-3.5 pl-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#D84E55] focus:outline-none focus:ring-2 focus:ring-[#D84E55]/20"
                  />
                </div>
                {form.formState.errors.customerEmail ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {form.formState.errors.customerEmail.message}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          {/* Card 1B: Traveller Count (Adults / Child with seat / Child without seat) */}
          {hold.bookingMode === "PER_SEAT" ? (
            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-zinc-950">
                    <Users
                      className="h-4 w-4 text-[#9A0606]"
                      aria-hidden="true"
                    />
                    <span>Passenger Count (Adult / Child)</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Set adults, children (with bus seat), and children (without
                    seat &amp; bed) — fare updates live.
                  </p>
                </div>
                <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-xs font-bold text-zinc-700">
                  {mixBreakdown?.summaryLabel ??
                    `${hold.heldSeats.length} Seat${hold.heldSeats.length === 1 ? "" : "s"}`}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {/* Adults */}
                <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-zinc-950">
                      Adult <span className="text-[#9A0606]">*</span>
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium tabular-nums text-zinc-600">
                      {formatInrFromPaise(tariff.adultBasePaise)} / seat
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-zinc-500">Auto-synced</span>
                    <span className="inline-flex h-8 min-w-[44px] items-center justify-center rounded-md border border-zinc-300 bg-white px-2.5 text-sm font-extrabold tabular-nums text-zinc-950">
                      {adultCount}
                    </span>
                  </div>
                </div>

                {/* Child (with seat) */}
                <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-zinc-950">
                      Child (with seat)
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium tabular-nums text-zinc-600">
                      {formatInrFromPaise(
                        tariff.childWithSeatBasePaise ?? tariff.adultBasePaise,
                      )}{" "}
                      / seat
                      {hold.heldSeats.length < 2
                        ? " · needs 2+ seats"
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      aria-label="Decrease child with seat"
                      disabled={effectiveChildWithSeat <= 0}
                      onClick={() =>
                        setChildWithSeatCount((c) => Math.max(0, c - 1))
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-sm font-extrabold tabular-nums text-zinc-950">
                      {effectiveChildWithSeat}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase child with seat"
                      disabled={effectiveChildWithSeat >= maxChildWithSeat}
                      onClick={() =>
                        setChildWithSeatCount((c) =>
                          Math.min(maxChildWithSeat, c + 1),
                        )
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Child (without seat) */}
                <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-zinc-950">
                      Child (without seat)
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium tabular-nums text-zinc-600">
                      {formatInrFromPaise(
                        tariff.childWithoutSeatBasePaise ?? 150000,
                      )}{" "}
                      · no seat needed
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      aria-label="Decrease child without seat"
                      disabled={effectiveChildWithoutSeat <= 0}
                      onClick={() =>
                        setChildWithoutSeatCount((c) => Math.max(0, c - 1))
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-sm font-extrabold tabular-nums text-zinc-950">
                      {effectiveChildWithoutSeat}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase child without seat"
                      disabled={effectiveChildWithoutSeat >= 10}
                      onClick={() =>
                        setChildWithoutSeatCount((c) => Math.min(10, c + 1))
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-800 hover:border-[#9A0606] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* Card 2: Passenger Details (RedBus per-seat rows with Gender toggle pills) */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  Passenger Details
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Enter traveller names as shown on government photo ID.
                </p>
              </div>
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-xs font-bold text-zinc-700">
                {hold.heldSeats.length}{" "}
                {hold.heldSeats.length === 1 ? "Seat" : "Seats"}
              </span>
            </div>

            <div className="mt-4 divide-y divide-zinc-100">
              {hold.heldSeats.map((seat, idx) => {
                const currentGender =
                  watchedPassengers[idx]?.passengerGender ?? "MALE";
                const genderChoices: Array<{
                  value: "MALE" | "FEMALE" | "OTHER";
                  label: string;
                }> = seat.isLadiesOnly
                  ? [{ value: "FEMALE", label: messages.checkout.female }]
                  : [
                      { value: "MALE", label: messages.checkout.male },
                      { value: "FEMALE", label: messages.checkout.female },
                      { value: "OTHER", label: messages.checkout.other },
                    ];

                return (
                  <div
                    key={seat.id}
                    className="space-y-3.5 py-4 first:pt-1 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <RedBusChairSvg
                          tone={seat.isLadiesOnly ? "ladies" : "selected"}
                          label={seat.seatNumber}
                          size="sm"
                        />
                        <span className="text-sm font-bold text-zinc-900">
                          Passenger {idx + 1} · Seat {seat.seatNumber}
                        </span>
                      </div>
                      {seat.isLadiesOnly ? (
                        <Badge tone="ladies">
                          {messages.checkout.ladiesOnlyBadge}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label
                          htmlFor={`pax-name-${idx}`}
                          className="mb-1 block text-xs font-semibold text-zinc-600"
                        >
                          {messages.checkout.fullName}
                        </label>
                        <input
                          id={`pax-name-${idx}`}
                          {...form.register(`passengers.${idx}.passengerName`)}
                          placeholder="Full Name"
                          className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#D84E55] focus:outline-none focus:ring-2 focus:ring-[#D84E55]/20"
                        />
                        {form.formState.errors.passengers?.[idx]
                          ?.passengerName ? (
                          <p className="mt-1 text-xs font-medium text-rose-600">
                            {
                              form.formState.errors.passengers[idx]
                                ?.passengerName?.message
                            }
                          </p>
                        ) : null}
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`pax-age-${idx}`}
                          className="mb-1 block text-xs font-semibold text-zinc-600"
                        >
                          {messages.checkout.passengerAge}
                        </label>
                        <input
                          id={`pax-age-${idx}`}
                          type="number"
                          min={1}
                          max={120}
                          {...form.register(`passengers.${idx}.passengerAge`)}
                          className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm tabular-nums text-zinc-950 focus:border-[#D84E55] focus:outline-none focus:ring-2 focus:ring-[#D84E55]/20"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <span className="mb-1 block text-xs font-semibold text-zinc-600">
                          {messages.checkout.passengerGender}
                        </span>
                        <div className="flex h-11 items-center gap-1.5">
                          {genderChoices.map((g) => {
                            const active = currentGender === g.value;
                            return (
                              <button
                                key={g.value}
                                type="button"
                                onClick={() =>
                                  form.setValue(
                                    `passengers.${idx}.passengerGender`,
                                    g.value,
                                    { shouldValidate: true },
                                  )
                                }
                                className={cn(
                                  "flex-1 cursor-pointer rounded-lg border py-2.5 text-xs font-semibold transition-colors",
                                  active
                                    ? "border-[#D84E55] bg-[#FEF2F2] text-[#C43C43]"
                                    : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50",
                                )}
                              >
                                {g.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Card 3: Optional 5-Char Broker Code */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#D84E55]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-zinc-950">
                {messages.checkout.referralLabel}
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Booking through a travel agent? Enter their 5-character Broker
              Code for agency attribution. Your ₹
              {SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100}/seat
              instant discount is already applied.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="referral-code-input"
                {...form.register("referralCode")}
                placeholder="e.g. A7K2M (5-char Broker Code)"
                maxLength={12}
                className="h-11 flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm uppercase tracking-wider text-zinc-950 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-400 focus:border-[#D84E55] focus:outline-none focus:ring-2 focus:ring-[#D84E55]/20"
              />
              <button
                type="button"
                onClick={handleCheckReferral}
                className="h-11 cursor-pointer rounded-lg border border-zinc-300 bg-zinc-50 px-5 text-xs font-bold uppercase tracking-wider text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-100"
              >
                {messages.checkout.referralVerify}
              </button>
            </div>
            {referralNote ? (
              <p
                className={cn(
                  "mt-2 text-xs font-semibold",
                  referralNote.valid ? "text-emerald-700" : "text-rose-600",
                )}
              >
                {referralNote.text}
              </p>
            ) : null}
          </section>
        </div>

        {/* Sticky Right Trip & Fare Summary Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs">
            <div className="border-b border-zinc-100 bg-zinc-50/70 px-5 py-4">
              <p className="text-xs font-semibold text-zinc-500">
                Trip Summary
              </p>
              <h2 className="mt-1 text-base font-bold leading-snug tracking-tight text-zinc-950">
                {routeName}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">{hold.vehicleName}</p>
            </div>

            <div className="space-y-4 p-5">
              {/* RedBus Vertical Dotted Boarding → Dropping Timeline */}
              <div className="relative space-y-4 pl-5 text-xs">
                <span
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 left-[5px] w-[1.5px] border-l border-dashed border-zinc-300"
                />
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-5 h-2.5 w-2.5 rounded-full border-2 border-emerald-600 bg-white"
                  />
                  <p className="font-semibold text-zinc-900">
                    {hold.boardingStopName}
                  </p>
                  <p className="mt-0.5 tabular-nums text-zinc-500">
                    Departs {formatIstDateTime(hold.departureTimeIso)}
                  </p>
                </div>

                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-5 h-2.5 w-2.5 rounded-full border-2 border-[#D84E55] bg-white"
                  />
                  <p className="font-semibold text-zinc-900">
                    {hold.droppingStopName}
                  </p>
                  <p className="mt-0.5 text-zinc-500">Return drop point</p>
                </div>
              </div>

              {/* Selected Seat Chips */}
              <div className="space-y-2 border-t border-zinc-100 pt-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-zinc-500">Selected Seats</span>
                  <div className="flex flex-wrap gap-1.5">
                    {hold.heldSeats.map((s) => (
                      <span
                        key={s.id}
                        className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800"
                      >
                        {s.seatNumber}
                      </span>
                    ))}
                  </div>
                </div>
                {(mixBreakdown?.summaryLabel ?? hold.passengerMixSummary) ? (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5">
                    <span className="font-medium text-zinc-600">Travellers</span>
                    <span className="font-bold text-zinc-900">
                      {mixBreakdown?.summaryLabel ?? hold.passengerMixSummary}
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Fare Breakdown */}
              <div className="space-y-2 border-t border-zinc-100 pt-3.5 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>{messages.checkout.subtotal}</span>
                  <span className="font-medium tabular-nums text-zinc-900">
                    {formatInrFromPaise(effectiveGrossSubtotalPaise)}
                  </span>
                </div>
                {instantDiscountPaise > 0 ? (
                  <div className="flex justify-between text-xs font-semibold text-emerald-700">
                    <span>
                      Instant Discount (₹
                      {SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise /
                        100}{" "}
                      × {hold.heldSeats.length}{" "}
                      {hold.heldSeats.length === 1 ? "seat" : "seats"})
                    </span>
                    <span className="tabular-nums">
                      −{formatInrFromPaise(instantDiscountPaise)}
                    </span>
                  </div>
                ) : null}
                {couponDiscountPaise > 0 ? (
                  <div className="flex justify-between text-xs text-emerald-700">
                    <span>
                      Broker Coupon Discount (
                      {SITE_CONFIG.bookingRules.brokerCouponDiscountBps / 100}%)
                    </span>
                    <span className="font-semibold tabular-nums">
                      −{formatInrFromPaise(couponDiscountPaise)}
                    </span>
                  </div>
                ) : null}
                {effectiveGstPaise > 0 ? (
                  <div className="flex justify-between text-zinc-600">
                    <span>{messages.checkout.gst}</span>
                    <span className="font-medium tabular-nums text-zinc-900">
                      {formatInrFromPaise(effectiveGstPaise)}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-baseline justify-between border-t border-dashed border-zinc-200 pt-3">
                  <span className="text-sm font-bold text-zinc-950">
                    {messages.checkout.totalPayable}
                  </span>
                  <span className="text-xl font-bold tracking-tight tabular-nums text-zinc-950">
                    {formatInrFromPaise(payableTotalPaise)}
                  </span>
                </div>
              </div>

              {/* Proceed to Pay CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="group/pay inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D84E55] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#C43C43] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span className="tabular-nums">
                  {isSubmitting
                    ? "Opening Razorpay..."
                    : formatMessage(messages.checkout.payButton, {
                        total: formatInrFromPaise(payableTotalPaise),
                      })}
                </span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/pay:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
