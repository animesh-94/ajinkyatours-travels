"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import {
  confirmPaymentAction,
  initiateCheckoutAction,
  releaseHoldAction,
  validateReferralCodeAction,
} from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SITE_CONFIG } from "@/config/site";
import { formatMessage } from "@/i18n";
import type { CheckoutHoldView } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import {
  checkoutFormSchema,
  type CheckoutFormInput,
} from "@/lib/validation/booking";
import { cn } from "@/lib/utils";
import { HoldCountdown } from "./hold-countdown";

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

interface WindowWithRazorpay extends Window {
  Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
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
  const [isSubmitting, setIsSubmitting] = React.useState(false);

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
  const watchedContact = form.watch(["customerName", "customerPhone", "customerEmail"]);
  const passengersReady = watchedPassengers.every(
    (p) => p.passengerName.trim().length >= 2,
  );
  const contactReady =
    watchedContact[0].trim().length >= 2 &&
    /^[6-9]\d{9}$/.test(watchedContact[1].trim()) &&
    watchedContact[2].includes("@");

  const activeStep = !passengersReady ? 1 : !contactReady ? 2 : 3;

  const handleExpire = React.useCallback(() => {
    setExpired(true);
    void releaseHoldAction(hold.holdToken);
  }, [hold.holdToken]);

  async function handleCheckReferral() {
    const code = form.getValues("referralCode") ?? "";
    if (!code.trim()) {
      setReferralNote(null);
      return;
    }
    const res = await validateReferralCodeAction(code);
    if (!res.ok) {
      setReferralNote({
        valid: false,
        text: res.message ?? messages.checkout.referralInvalid,
      });
      return;
    }
    if (res.valid && res.agencyName) {
      setReferralNote({
        valid: true,
        text: formatMessage(messages.checkout.referralValid, {
          agency: res.agencyName,
        }),
      });
    } else {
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
      const orderRes = await initiateCheckoutAction(values);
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
        description: `${hold.routeNameEn} (${orderRes.pnr})`,
        order_id: orderRes.orderId,
        prefill: {
          name: values.customerName,
          email: values.customerEmail,
          contact: values.customerPhone,
        },
        handler: async (paymentResponse) => {
          const confirmRes = await confirmPaymentAction({
            bookingId: orderRes.bookingId,
            gatewayOrderId: paymentResponse.razorpay_order_id,
            gatewayPaymentId: paymentResponse.razorpay_payment_id,
            gatewaySignature: paymentResponse.razorpay_signature,
          });
          if (!confirmRes.ok) {
            setServerError(confirmRes.message);
            return;
          }
          router.push(
            `/ticket/${confirmRes.pnr}?phone=${encodeURIComponent(confirmRes.phone)}`,
          );
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
          },
        },
      });
      rzp.open();
    } finally {
      setIsSubmitting(false);
    }
  }

  if (expired) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-md border border-border bg-surface p-6">
        <h1 className="text-xl font-bold text-foreground">
          {messages.checkout.holdExpiredTitle}
        </h1>
        <p className="text-base text-text-secondary">
          {messages.checkout.holdExpiredBody}
        </p>
        <Link
          href={`/trips/${hold.tripId}`}
          className="inline-flex min-h-[44px] items-center rounded-sm border border-primary bg-primary px-4 py-2 text-base font-semibold text-primary-foreground hover:bg-saffron-hover"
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

  const steps = [
    { num: 1, label: locale === "mr" ? "प्रवासी" : "Passengers" },
    { num: 2, label: locale === "mr" ? "संपर्क व कोड" : "Contact & Referral" },
    { num: 3, label: locale === "mr" ? "तपासणी व पेमेंट" : "Review & Pay" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <ol
          aria-label="Checkout steps"
          className="grid grid-cols-3 gap-2 rounded-md border border-border bg-surface p-2"
        >
          {steps.map((step) => (
            <li
              key={step.num}
              className={cn(
                "flex items-center gap-2 rounded-sm px-3 py-2 text-sm font-semibold",
                activeStep >= step.num
                  ? "bg-surface-raised text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold tabular-nums",
                  activeStep === step.num
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-surface text-foreground",
                )}
              >
                {step.num}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          ))}
        </ol>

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
            className="rounded-md border border-danger/50 bg-[var(--danger-bg)] p-4 text-sm text-foreground"
          >
            <p className="font-bold">Please fix the following fields:</p>
            <ul className="mt-1 list-disc pl-5">
              {errorMessages.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <section className="space-y-4">
            {hold.heldSeats.map((seat, idx) => (
              <div
                key={seat.id}
                className="space-y-3 rounded-md border border-border bg-surface p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold tabular-nums text-foreground">
                    {formatMessage(messages.checkout.passengerHeading, {
                      seat: seat.seatNumber,
                    })}
                  </h2>
                  {seat.isLadiesOnly ? (
                    <Badge tone="ladies">
                      {messages.checkout.ladiesOnlyBadge}
                    </Badge>
                  ) : null}
                </div>

                <div className="grid gap-3 sm:grid-cols-6">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-sm font-semibold text-text-secondary">
                      {messages.checkout.fullName}
                    </label>
                    <Input
                      {...form.register(`passengers.${idx}.passengerName`)}
                    />
                    {form.formState.errors.passengers?.[idx]?.passengerName ? (
                      <p className="mt-1 text-sm text-danger">
                        {
                          form.formState.errors.passengers[idx]?.passengerName
                            ?.message
                        }
                      </p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-1">
                    <label className="mb-1 block text-sm font-semibold text-text-secondary">
                      {messages.checkout.passengerAge}
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={120}
                      className="tabular-nums"
                      {...form.register(`passengers.${idx}.passengerAge`)}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-semibold text-text-secondary">
                      {messages.checkout.passengerGender}
                    </label>
                    <select
                      {...form.register(`passengers.${idx}.passengerGender`)}
                      className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {!seat.isLadiesOnly ? (
                        <option value="MALE">{messages.checkout.male}</option>
                      ) : null}
                      <option value="FEMALE">{messages.checkout.female}</option>
                      {!seat.isLadiesOnly ? (
                        <option value="OTHER">{messages.checkout.other}</option>
                      ) : null}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-4 rounded-md border border-border bg-surface p-5">
            <h2 className="text-lg font-bold text-foreground">
              {messages.checkout.contactHeading}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  {messages.checkout.fullName}
                </label>
                <Input {...form.register("customerName")} />
                {form.formState.errors.customerName ? (
                  <p className="mt-1 text-sm text-danger">
                    {form.formState.errors.customerName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  {messages.checkout.phone}
                </label>
                <Input
                  {...form.register("customerPhone")}
                  placeholder="9822045123"
                  className="tabular-nums"
                />
                {form.formState.errors.customerPhone ? (
                  <p className="mt-1 text-sm text-danger">
                    {form.formState.errors.customerPhone.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  {messages.checkout.email}
                </label>
                <Input
                  type="email"
                  {...form.register("customerEmail")}
                  placeholder="pilgrim@example.com"
                />
                {form.formState.errors.customerEmail ? (
                  <p className="mt-1 text-sm text-danger">
                    {form.formState.errors.customerEmail.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <label
                htmlFor="referral-code-input"
                className="block text-sm font-semibold text-text-secondary"
              >
                {messages.checkout.referralLabel}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="referral-code-input"
                  {...form.register("referralCode")}
                  placeholder="A7K2M (5-char Broker Code)"
                  maxLength={12}
                  className="uppercase tabular-nums"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCheckReferral}
                >
                  {messages.checkout.referralVerify}
                </Button>
              </div>
              {referralNote ? (
                <p
                  className={
                    referralNote.valid
                      ? "text-sm font-semibold text-success"
                      : "text-sm font-semibold text-danger"
                  }
                >
                  {referralNote.text}
                </p>
              ) : null}
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                await releaseHoldAction(hold.holdToken);
                router.push(`/trips/${hold.tripId}`);
              }}
            >
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:-translate-x-1"
                aria-hidden="true"
              />
              <span>{messages.checkout.releaseHold}</span>
            </Button>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="tabular-nums shadow-sm"
            >
              <ShieldCheck className="h-4 w-4 opacity-90" aria-hidden="true" />
              <span>
                {formatMessage(messages.checkout.payButton, {
                  total: formatInrFromPaise(hold.quotedTotalPaise),
                })}
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-1"
                aria-hidden="true"
              />
            </Button>
          </div>
        </form>
      </div>

      <aside className="lg:col-span-4">
        <div className="sticky top-20 space-y-4 rounded-md border border-border bg-surface p-5">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            {routeName}
          </h2>
          <div className="space-y-1 text-sm text-text-secondary">
            <p>{hold.vehicleName}</p>
            <p className="tabular-nums">{formatIstDateTime(hold.departureTimeIso)}</p>
            <p>
              {messages.trip.boarding}: {hold.boardingStopName}
            </p>
            <p>
              {messages.trip.dropping}: {hold.droppingStopName}
            </p>
            <p className="tabular-nums">
              Seats: {hold.heldSeats.map((s) => s.seatNumber).join(", ")}
            </p>
          </div>

          <div className="space-y-2 border-t border-accent-gold/50 pt-3 text-base">
            <div className="flex justify-between text-text-secondary">
              <span>{messages.checkout.subtotal}</span>
              <span className="tabular-nums">
                {formatInrFromPaise(hold.quotedSubtotalPaise)}
              </span>
            </div>
            <div className="flex justify-between text-text-secondary">
              <span>{messages.checkout.gst}</span>
              <span className="tabular-nums">
                {formatInrFromPaise(hold.quotedGstPaise)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 font-bold text-foreground">
              <span>{messages.checkout.totalPayable}</span>
              <span className="tabular-nums">
                {formatInrFromPaise(hold.quotedTotalPaise)}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
