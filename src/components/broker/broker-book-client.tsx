"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  CheckCircle2,
  MapPin,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import {
  brokerConfirmPaymentAction,
  brokerGetTripSeatsAction,
  brokerHoldSeatsAction,
  brokerInitiateCheckoutAction,
} from "@/actions/broker";
import {
  PaymentConfirmationOverlay,
  type PaymentOverlayPhase,
} from "@/components/booking/payment-confirmed-overlay";
import {
  DepartureCalendar,
  type CalendarDateSlot,
} from "@/components/shared/departure-calendar";
import { Drawer } from "@/components/shared/drawer";
import { SeatMap } from "@/components/shared/seat-map";
import type { TripCardItem } from "@/components/shared/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SITE_CONFIG } from "@/config/site";
import type { TripDetailData } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, formatIstDateTime, toIstDateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  checkoutFormSchema,
  type CheckoutFormInput,
} from "@/lib/validation/booking";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface WindowWithRazorpay extends Window {
  Razorpay?: new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { name: string; email: string; contact: string };
    handler: (res: RazorpayHandlerResponse) => void;
    modal?: { ondismiss?: () => void };
  }) => {
    open: () => void;
    on?: (
      event: "payment.failed",
      cb: (res: RazorpayFailureResponse) => void,
    ) => void;
  };
}

function loadRazorpay(): Promise<boolean> {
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

interface HeldBrokerSummary {
  holdToken: string;
  expiresAtIso: string;
  quotedSubtotalPaise: number;
  quotedGstPaise: number;
  quotedTotalPaise: number;
  effectiveRateBps: number;
  commissionPaise: number;
  wholesaleNetPaise: number;
  walletDebitPaise: number;
  walletBalancePaise: number;
  boardingStopId: string;
  droppingStopId: string;
  seats: { id: string; seatNumber: string; isLadiesOnly: boolean }[];
}

const ROUTE_TABS = [
  { id: "ALL", label: "All Routes" },
  { id: "MUM-ASHTA-01", label: "Ashtavinayak–Jejuri–Balaji (3D)" },
  { id: "MUM-SHASTROKTA-01", label: "Shastrokta Ashtavinayak (3D)" },
  { id: "MUM-ASHTA-2D", label: "Ashtavinayak (2 Days)" },
] as const;

export function BrokerBookClient({
  initialTrips,
  effectiveRateBps: _effectiveRateBps,
  razorpayAccountId,
}: {
  initialTrips: TripCardItem[];
  effectiveRateBps: number;
  razorpayAccountId: string | null;
}) {
  void _effectiveRateBps;
  const router = useRouter();
  const [trips] = React.useState<TripCardItem[]>(initialTrips);
  const [routeFilter, setRouteFilter] = React.useState<string>("ALL");
  const [activeTrip, setActiveTrip] = React.useState<TripDetailData | null>(
    null,
  );
  const [boardingStopId, setBoardingStopId] = React.useState("");
  const [droppingStopId, setDroppingStopId] = React.useState("");
  const [selectedSeatIds, setSelectedSeatIds] = React.useState<string[]>([]);
  const [heldSummary, setHeldSummary] =
    React.useState<HeldBrokerSummary | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [pendingValues, setPendingValues] =
    React.useState<CheckoutFormInput | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [checkoutBusy, setCheckoutBusy] = React.useState(false);
  const [paymentOverlayPhase, setPaymentOverlayPhase] =
    React.useState<PaymentOverlayPhase | null>(null);
  const idempotencyKeyRef = React.useRef<string>(crypto.randomUUID());

  const routeFilteredTrips = React.useMemo(
    () =>
      trips.filter((t) => routeFilter === "ALL" || t.routeCode === routeFilter),
    [trips, routeFilter],
  );

  const calendarSlots = React.useMemo<CalendarDateSlot[]>(() => {
    const byDate = new Map<string, { avail: number; count: number }>();
    for (const t of routeFilteredTrips) {
      const dk = toIstDateKey(t.departureTimeIso);
      const prev = byDate.get(dk) ?? { avail: 0, count: 0 };
      prev.avail += t.seatsAvailable;
      prev.count += 1;
      byDate.set(dk, prev);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, agg]) => ({
        dateKey,
        badge: agg.avail > 0 ? `${agg.avail} left` : "Full",
        isSoldOut: agg.avail <= 0,
      }));
  }, [routeFilteredTrips]);

  const [selectedDateKey, setSelectedDateKey] = React.useState<string | null>(
    () => calendarSlots[0]?.dateKey ?? null,
  );

  React.useEffect(() => {
    if (
      calendarSlots.length > 0 &&
      (!selectedDateKey ||
        !calendarSlots.some((c) => c.dateKey === selectedDateKey))
    ) {
      setSelectedDateKey(calendarSlots[0]!.dateKey);
    }
  }, [calendarSlots, selectedDateKey]);

  const tripsForSelectedDate = React.useMemo(() => {
    if (!selectedDateKey) return routeFilteredTrips;
    return routeFilteredTrips.filter(
      (t) => toIstDateKey(t.departureTimeIso) === selectedDateKey,
    );
  }, [routeFilteredTrips, selectedDateKey]);

  const form = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      holdToken: "",
      idempotencyKey: idempotencyKeyRef.current,
      boardingStopId: "",
      droppingStopId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      passengers: [],
    },
  });

  function openTripSeats(tripId: string) {
    setErrorMsg(null);
    setHeldSummary(null);
    startTransition(async () => {
      const res = await brokerGetTripSeatsAction(tripId);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      setActiveTrip(res.trip);
      setBoardingStopId(res.trip.boardingStops[0]?.id ?? "");
      setDroppingStopId(
        res.trip.droppingStops[res.trip.droppingStops.length - 1]?.id ?? "",
      );
      setSelectedSeatIds(
        res.trip.bookingMode === "FULL_VEHICLE" &&
          res.trip.seats.every((s) => s.status === "AVAILABLE")
          ? res.trip.seats.map((s) => s.id)
          : [],
      );
    });
  }

  function handleHoldSeats(seatIds: string[]) {
    if (!activeTrip) return;
    setErrorMsg(null);
    startTransition(async () => {
      const res = await brokerHoldSeatsAction({
        tripId: activeTrip.tripId,
        seatIds,
        boardingStopId,
        droppingStopId,
      });
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      const seatSet = new Set(seatIds);
      const heldSeatObjs = activeTrip.seats
        .filter((s) => seatSet.has(s.id))
        .map((s) => ({
          id: s.id,
          seatNumber: s.seatNumber,
          isLadiesOnly: s.isLadiesOnly,
        }));

      idempotencyKeyRef.current = crypto.randomUUID();
      form.reset({
        holdToken: res.holdToken,
        idempotencyKey: idempotencyKeyRef.current,
        boardingStopId,
        droppingStopId,
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        passengers: heldSeatObjs.map((s) => ({
          tripSeatId: s.id,
          seatNumber: s.seatNumber,
          passengerName: "",
          passengerAge: 30,
          passengerGender: s.isLadiesOnly ? "FEMALE" : "MALE",
        })),
      });

      setHeldSummary({
        holdToken: res.holdToken,
        expiresAtIso: res.expiresAtIso,
        quotedSubtotalPaise: res.quotedSubtotalPaise,
        quotedGstPaise: res.quotedGstPaise,
        quotedTotalPaise: res.quotedTotalPaise,
        effectiveRateBps: res.effectiveRateBps,
        commissionPaise: res.commissionPaise,
        wholesaleNetPaise: res.wholesaleNetPaise,
        walletDebitPaise: res.walletDebitPaise,
        walletBalancePaise: res.walletBalancePaise,
        boardingStopId,
        droppingStopId,
        seats: heldSeatObjs,
      });
    });
  }

  function handleReviewCommission(values: CheckoutFormInput) {
    setErrorMsg(null);
    setPendingValues(values);
    setConfirmOpen(true);
  }

  async function handleConfirmAndPay() {
    if (!pendingValues || !activeTrip || checkoutBusy) return;
    setErrorMsg(null);
    setCheckoutBusy(true);
    try {
      const orderRes = await brokerInitiateCheckoutAction(pendingValues);
      if (!orderRes.ok) {
        setConfirmOpen(false);
        setErrorMsg(orderRes.message);
        return;
      }

      const loaded = await loadRazorpay();
      const win = window as WindowWithRazorpay;
      if (!loaded || !win.Razorpay) {
        setConfirmOpen(false);
        setErrorMsg("Could not load Razorpay checkout script.");
        return;
      }

      const rzp = new win.Razorpay({
        key: orderRes.publicKeyId,
        amount: orderRes.amountPaise,
        currency: "INR",
        name: SITE_CONFIG.brandName,
        description: `Broker Booking (Seats: ${heldSummary ? heldSummary.seats.map((s) => s.seatNumber).join(", ") : ""})`,
        order_id: orderRes.orderId,
        prefill: {
          name: pendingValues.customerName,
          email: pendingValues.customerEmail,
          contact: pendingValues.customerPhone,
        },
        handler: async (paymentResponse) => {
          setConfirmOpen(false);
          setPaymentOverlayPhase("verifying");
          const confirmRes = await brokerConfirmPaymentAction({
            bookingId: orderRes.bookingId,
            gatewayOrderId: paymentResponse.razorpay_order_id,
            gatewayPaymentId: paymentResponse.razorpay_payment_id,
            gatewaySignature: paymentResponse.razorpay_signature,
          });
          if (!confirmRes.ok) {
            setPaymentOverlayPhase(null);
            setErrorMsg(confirmRes.message);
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
            setCheckoutBusy(false);
          },
        },
      });
      rzp.on?.("payment.failed", (failedRes) => {
        setConfirmOpen(false);
        setPaymentOverlayPhase(null);
        setCheckoutBusy(false);
        setErrorMsg(
          failedRes.error?.description ??
            "Payment failed or was declined. Please try another payment method.",
        );
      });
      rzp.open();
    } catch (err) {
      setConfirmOpen(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to initiate payment right now. Please try again.",
      );
    } finally {
      setCheckoutBusy(false);
    }
  }

  const currentStep = !activeTrip ? 1 : !heldSummary ? 2 : 3;

  return (
    <div className="space-y-5">
      <PaymentConfirmationOverlay
        phase={paymentOverlayPhase}
        amountPaise={heldSummary?.quotedTotalPaise ?? 0}
        seatNumbers={heldSummary?.seats.map((s) => s.seatNumber) ?? []}
      />

      {/* Stepper Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-bold sm:gap-3 sm:text-sm">
          {[
            { num: 1, label: "1. Friday Date & Bus" },
            { num: 2, label: "2. Select Seats" },
            { num: 3, label: "3. Passenger & Pay" },
          ].map((s) => {
            const done = currentStep > s.num;
            const active = currentStep === s.num;
            return (
              <li
                key={s.num}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1",
                  active
                    ? "bg-[#9A0606] text-white"
                    : done
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-zinc-100 text-zinc-500",
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                <span>{s.label}</span>
              </li>
            );
          })}
        </ol>

        {activeTrip ? (
          <button
            type="button"
            onClick={() => {
              if (heldSummary) {
                setHeldSummary(null);
              } else {
                setActiveTrip(null);
              }
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-800 transition-colors hover:border-zinc-500 hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{heldSummary ? "Back to Seats" : "Change Date / Bus"}</span>
          </button>
        ) : (
          <span className="text-xs font-semibold text-emerald-700">
            ₹500 Instant Customer Discount + ₹500 Partner Commission
          </span>
        )}
      </div>

      {errorMsg ? (
        <ErrorState title="Booking Action Error" description={errorMsg} />
      ) : null}

      {/* STEP 1: Friday Departure Calendar + Departing Buses */}
      {!activeTrip ? (
        <div className="space-y-4">
          {/* Route Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {ROUTE_TABS.map((tab) => {
              const active = routeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRouteFilter(tab.id)}
                  className={cn(
                    "cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm",
                    active
                      ? "border-[#9A0606] bg-[#9A0606] text-white shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {routeFilteredTrips.length === 0 ? (
            <EmptyState
              title="No upcoming departures found"
              description="Switch route filter or ask Ajinkya operations desk to publish upcoming Friday departures."
            />
          ) : (
            <div className="grid gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <DepartureCalendar
                  dates={calendarSlots}
                  selectedDateKey={selectedDateKey}
                  onSelectDate={setSelectedDateKey}
                  title="Select Friday Travel Date"
                  subtitle="Pick any upcoming Friday to view available coaches & seats."
                />
              </div>

              <div className="space-y-3 xl:col-span-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Coaches Departing On
                    </p>
                    <h2 className="text-lg font-bold text-zinc-950">
                      {selectedDateKey
                        ? formatIstDate(`${selectedDateKey}T05:30:00.000+05:30`)
                        : "All Upcoming Fridays"}
                    </h2>
                  </div>
                  <span className="rounded-full bg-zinc-200/80 px-2.5 py-1 text-xs font-bold text-zinc-800 tabular-nums">
                    {tripsForSelectedDate.length} coach
                    {tripsForSelectedDate.length === 1 ? "" : "es"}
                  </span>
                </div>

                {tripsForSelectedDate.length === 0 ? (
                  <EmptyState
                    title="No coach on this date"
                    description="Select a highlighted Friday on the calendar to see available coaches."
                  />
                ) : (
                  <div className="space-y-3">
                    {tripsForSelectedDate.map((trip) => (
                      <div
                        key={trip.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors hover:border-[#9A0606]/40 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {trip.routeCode ? (
                              <Badge
                                tone={
                                  trip.routeCode === "MUM-SHASTROKTA-01"
                                    ? "amber"
                                    : "emerald"
                                }
                              >
                                {trip.routeCode}
                              </Badge>
                            ) : null}
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tabular-nums">
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                              {trip.seatsAvailable}/{trip.totalSeats} seats open
                            </span>
                          </div>
                          <p className="text-base font-bold text-zinc-950">
                            {trip.routeNameEn}
                          </p>
                          <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                            <Bus className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
                            <span>
                              {trip.vehicleName} ·{" "}
                              {formatIstDateTime(trip.departureTimeIso)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-4 border-t border-zinc-100 pt-3 sm:border-t-0 sm:pt-0 sm:justify-end">
                          <div className="text-left tabular-nums sm:text-right">
                            <p className="text-lg font-extrabold text-zinc-950">
                              {formatInrFromPaise(trip.finalPriceInclusivePaise)}
                            </p>
                            <p className="text-[11px] font-semibold text-emerald-700">
                              +₹500 Partner Split
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={trip.seatsAvailable === 0 || isPending}
                            onClick={() => openTripSeats(trip.id)}
                            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#9A0606] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#7D0505] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                          >
                            <span>Select Seats</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : !heldSummary ? (
        /* STEP 2: Boarding/Dropping + Live 49-Seat Bus Map */
        <div className="space-y-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
              <div>
                <p className="text-base font-bold text-zinc-950">
                  {activeTrip.routeNameEn}
                </p>
                <p className="text-xs font-semibold text-zinc-600 tabular-nums">
                  {formatIstDateTime(activeTrip.departureTimeIso)} ·{" "}
                  {activeTrip.vehicleName}
                </p>
              </div>
              <Badge tone="emerald">2×2 AC Luxury Coach</Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-700">
                  <MapPin className="h-3.5 w-3.5 text-[#9A0606]" aria-hidden="true" />
                  <span>Mumbai Boarding Point</span>
                </label>
                <select
                  value={boardingStopId}
                  onChange={(e) => setBoardingStopId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-950"
                >
                  {activeTrip.boardingStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-700">
                  <MapPin className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                  <span>Return Dropping Point</span>
                </label>
                <select
                  value={droppingStopId}
                  onChange={(e) => setDroppingStopId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-950"
                >
                  {activeTrip.droppingStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
            <SeatMap
              seats={activeTrip.seats}
              rows={activeTrip.rows}
              cols={activeTrip.cols}
              aisleAfterCol={activeTrip.aisleAfterCol}
              hasUpperDeck={activeTrip.hasUpperDeck}
              bookingMode={activeTrip.bookingMode}
              fullVehiclePricePaise={activeTrip.fullVehiclePricePaise}
              selectedSeatIds={selectedSeatIds}
              onSelectionChange={setSelectedSeatIds}
              onHoldConfirm={handleHoldSeats}
              isSubmitting={isPending}
            />
          </div>
        </div>
      ) : (
        /* STEP 3: Customer Contact + Passenger Details */
        <form
          onSubmit={form.handleSubmit(handleReviewCommission)}
          className="space-y-5"
        >
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  Customer Contact Details
                </h2>
                <p className="text-xs text-zinc-500">
                  Digital e-ticket &amp; boarding SMS/email will be sent here.
                </p>
              </div>
              <Badge tone="amber">
                Held Seats:{" "}
                {heldSummary.seats.map((s) => s.seatNumber).join(", ")}
              </Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Customer Name
                </label>
                <Input {...form.register("customerName")} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  WhatsApp Number
                </label>
                <Input
                  {...form.register("customerPhone")}
                  className="tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Email Address
                </label>
                <Input type="email" {...form.register("customerEmail")} />
              </div>
            </div>
          </div>

          {heldSummary.seats.map((seat, idx) => (
            <div
              key={seat.id}
              className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold tabular-nums text-zinc-950">
                  Passenger — Seat {seat.seatNumber}
                </h3>
                {seat.isLadiesOnly ? (
                  <Badge tone="ladies">Ladies only</Badge>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-6">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Full Name
                  </label>
                  <Input
                    {...form.register(`passengers.${idx}.passengerName`)}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Age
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
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Gender
                  </label>
                  <select
                    {...form.register(`passengers.${idx}.passengerGender`)}
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950"
                  >
                    {!seat.isLadiesOnly ? <option value="MALE">Male</option> : null}
                    <option value="FEMALE">Female</option>
                    {!seat.isLadiesOnly ? <option value="OTHER">Other</option> : null}
                  </select>
                </div>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setHeldSummary(null)}
            >
              Change seats
            </Button>
            <Button
              type="submit"
              className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
            >
              Review Commission &amp; Pay →
            </Button>
          </div>
        </form>
      )}

      <Drawer
        open={confirmOpen && heldSummary !== null}
        onClose={() => setConfirmOpen(false)}
        title="Razorpay Route Booking Confirmation"
        subtitle="Instant ₹500 broker commission split on payment capture (no settlement hold)"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmAndPay}
              disabled={checkoutBusy}
              className="bg-[#9A0606] tabular-nums text-white hover:bg-[#7D0505]"
            >
              {checkoutBusy
                ? "Opening Razorpay..."
                : `Pay via Razorpay ${
                    heldSummary
                      ? formatInrFromPaise(heldSummary.quotedTotalPaise)
                      : ""
                  }`}
            </Button>
          </div>
        }
      >
        {heldSummary ? (
          <div className="space-y-4 text-sm">
            <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex justify-between">
                <span className="text-zinc-600">
                  Net Fare (₹{SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100} ×{" "}
                  {heldSummary.seats.length} seat
                  {heldSummary.seats.length === 1 ? "" : "s"} Instant Discount)
                </span>
                <span className="font-semibold tabular-nums text-zinc-950">
                  {formatInrFromPaise(heldSummary.quotedSubtotalPaise)}
                </span>
              </div>
              {heldSummary.quotedGstPaise > 0 ? (
                <div className="flex justify-between">
                  <span className="text-zinc-600">Tax</span>
                  <span className="font-semibold tabular-nums text-zinc-950">
                    {formatInrFromPaise(heldSummary.quotedGstPaise)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-zinc-200 pt-2 font-bold text-zinc-950">
                <span>Customer Payable</span>
                <span className="tabular-nums">
                  {formatInrFromPaise(heldSummary.quotedTotalPaise)}
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex justify-between">
                <span className="text-zinc-700">Partner Commission</span>
                <span className="font-bold tabular-nums text-emerald-800">
                  {formatInrFromPaise(heldSummary.commissionPaise)} Fixed
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-700">Razorpay Route Account</span>
                <span className="font-mono text-xs font-semibold text-zinc-900">
                  {razorpayAccountId ?? "Pending Admin Link"}
                </span>
              </div>
              <p className="pt-1 text-xs text-zinc-600">
                {razorpayAccountId
                  ? "₹500 transfers automatically to your linked bank account on payment capture."
                  : "Commission will be recorded in your Settlement Ledger until Admin links your Route account."}
              </p>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
