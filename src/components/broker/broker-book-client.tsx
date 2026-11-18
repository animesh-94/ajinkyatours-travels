"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  brokerBookWithWalletAction,
  brokerConfirmPaymentAction,
  brokerGetTripSeatsAction,
  brokerHoldSeatsAction,
  brokerInitiateCheckoutAction,
  brokerSearchTripsAction,
} from "@/actions/broker";
import { Drawer } from "@/components/shared/drawer";
import { SearchBar, type SearchQueryValues } from "@/components/shared/search-bar";
import { SeatMap } from "@/components/shared/seat-map";
import type { TripCardItem } from "@/components/shared/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SITE_CONFIG } from "@/config/site";
import type { TripDetailData } from "@/lib/booking/queries";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import {
  checkoutFormSchema,
  type CheckoutFormInput,
} from "@/lib/validation/booking";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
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
  }) => { open: () => void };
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

export function BrokerBookClient({
  initialTrips,
  effectiveRateBps,
  walletBalancePaise,
}: {
  initialTrips: TripCardItem[];
  effectiveRateBps: number;
  walletBalancePaise: number;
}) {
  const router = useRouter();
  const [trips, setTrips] = React.useState<TripCardItem[]>(initialTrips);
  const [activeTrip, setActiveTrip] = React.useState<TripDetailData | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = React.useState<string[]>([]);
  const [boardingStopId, setBoardingStopId] = React.useState("");
  const [droppingStopId, setDroppingStopId] = React.useState("");
  const [heldSummary, setHeldSummary] = React.useState<HeldBrokerSummary | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [pendingValues, setPendingValues] =
    React.useState<CheckoutFormInput | null>(null);
  const [walletBusy, setWalletBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const idempotencyKeyRef = React.useRef(crypto.randomUUID());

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

  function handleSearch(values: SearchQueryValues) {
    setErrorMsg(null);
    setActiveTrip(null);
    setHeldSummary(null);
    startTransition(async () => {
      const res = await brokerSearchTripsAction(values);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      setTrips(res.trips);
    });
  }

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

  async function handleConfirmWithWallet() {
    if (!pendingValues || !activeTrip || walletBusy) return;
    setErrorMsg(null);
    setWalletBusy(true);
    try {
      const res = await brokerBookWithWalletAction(pendingValues);
      if (!res.ok) {
        setConfirmOpen(false);
        setErrorMsg(res.message);
        return;
      }
      router.push(
        `/ticket/${res.pnr}?phone=${encodeURIComponent(res.phone)}`,
      );
    } finally {
      setWalletBusy(false);
    }
  }

  async function handleConfirmAndPay() {
    if (!pendingValues || !activeTrip) return;
    setErrorMsg(null);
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
      description: `Broker Booking (${orderRes.pnr})`,
      order_id: orderRes.orderId,
      prefill: {
        name: pendingValues.customerName,
        email: pendingValues.customerEmail,
        contact: pendingValues.customerPhone,
      },
      handler: async (paymentResponse) => {
        const confirmRes = await brokerConfirmPaymentAction({
          bookingId: orderRes.bookingId,
          gatewayOrderId: paymentResponse.razorpay_order_id,
          gatewayPaymentId: paymentResponse.razorpay_payment_id,
          gatewaySignature: paymentResponse.razorpay_signature,
        });
        if (!confirmRes.ok) {
          setErrorMsg(confirmRes.message);
          return;
        }
        router.push(
          `/ticket/${confirmRes.pnr}?phone=${encodeURIComponent(confirmRes.phone)}`,
        );
      },
    });
    rzp.open();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Book for Customer
          </h1>
          <p className="text-sm text-muted-foreground">
            Your active commission rate:{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {formatCommissionPctFromBps(effectiveRateBps)}
            </span>{" "}
            on pre-GST fare.
          </p>
        </div>
        {activeTrip ? (
          <Button
            variant="secondary"
            onClick={() => {
              setActiveTrip(null);
              setHeldSummary(null);
            }}
          >
            Back to departures
          </Button>
        ) : null}
      </div>

      {errorMsg ? (
        <ErrorState title="Booking Action Error" description={errorMsg} />
      ) : null}

      {!activeTrip ? (
        <>
          <SearchBar
            initialValues={{
              city: "PUNE",
              date: "",
              vehicleType: "ALL",
              acType: "ALL",
            }}
            onSearch={handleSearch}
          />

          {trips.length === 0 ? (
            <EmptyState
              title="No scheduled departures found"
              description="Adjust city, date, or vehicle filters to load available departures."
            />
          ) : (
            <div className="space-y-3">
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="flex flex-col justify-between gap-4 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="font-serif text-xl font-semibold text-foreground">
                      {trip.routeNameEn}
                    </p>
                    <p className="text-sm tabular-nums text-text-secondary">
                      {formatIstDateTime(trip.departureTimeIso)} · {trip.vehicleName}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {trip.seatsAvailable} of {trip.totalSeats} seats open
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right tabular-nums">
                      <p className="text-lg font-bold text-foreground">
                        {formatInrFromPaise(trip.finalPriceInclusivePaise)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Retail GST-inclusive
                      </p>
                    </div>
                    <Button
                      disabled={trip.seatsAvailable === 0 || isPending}
                      onClick={() => openTripSeats(trip.id)}
                    >
                      Select seats
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : !heldSummary ? (
        <div className="space-y-5">
          <div className="grid gap-4 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-text-secondary">
                Boarding Stop
              </label>
              <select
                value={boardingStopId}
                onChange={(e) => setBoardingStopId(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground"
              >
                {activeTrip.boardingStops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-text-secondary">
                Dropping Stop
              </label>
              <select
                value={droppingStopId}
                onChange={(e) => setDroppingStopId(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground"
              >
                {activeTrip.droppingStops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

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
      ) : (
        <form
          onSubmit={form.handleSubmit(handleReviewCommission)}
          className="space-y-5"
        >
          <div className="rounded-md border border-border bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent-gold/50 pb-3">
              <h2 className="text-lg font-bold text-foreground">
                Customer Contact Details
              </h2>
              <Badge tone="amber">
                Held Seats:{" "}
                {heldSummary.seats.map((s) => s.seatNumber).join(", ")}
              </Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  Customer Name
                </label>
                <Input {...form.register("customerName")} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  Mobile Number
                </label>
                <Input
                  {...form.register("customerPhone")}
                  className="tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-text-secondary">
                  Email
                </label>
                <Input type="email" {...form.register("customerEmail")} />
              </div>
            </div>
          </div>

          {heldSummary.seats.map((seat, idx) => (
            <div
              key={seat.id}
              className="rounded-md border border-border bg-surface p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold tabular-nums text-foreground">
                  Passenger — Seat {seat.seatNumber}
                </h3>
                {seat.isLadiesOnly ? (
                  <Badge tone="ladies">Ladies only</Badge>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-6">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-sm font-semibold text-text-secondary">
                    Full Name
                  </label>
                  <Input
                    {...form.register(`passengers.${idx}.passengerName`)}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-sm font-semibold text-text-secondary">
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
                  <label className="mb-1 block text-sm font-semibold text-text-secondary">
                    Gender
                  </label>
                  <select
                    {...form.register(`passengers.${idx}.passengerGender`)}
                    className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground"
                  >
                    {!seat.isLadiesOnly ? <option value="MALE">Male</option> : null}
                    <option value="FEMALE">Female</option>
                    {!seat.isLadiesOnly ? <option value="OTHER">Other</option> : null}
                  </select>
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setHeldSummary(null)}
            >
              Change seats
            </Button>
            <Button type="submit">Review commission & confirm</Button>
          </div>
        </form>
      )}

      <Drawer
        open={confirmOpen && heldSummary !== null}
        onClose={() => setConfirmOpen(false)}
        title="Commission & Booking Confirmation"
        subtitle="Deduct wholesale fare from your wallet or pay full total via Razorpay"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={handleConfirmAndPay}
              disabled={walletBusy}
              className="tabular-nums"
            >
              Pay Razorpay{" "}
              {heldSummary
                ? formatInrFromPaise(heldSummary.quotedTotalPaise)
                : ""}
            </Button>
            <Button
              onClick={handleConfirmWithWallet}
              disabled={
                walletBusy ||
                !heldSummary ||
                heldSummary.walletBalancePaise < heldSummary.walletDebitPaise
              }
              className="tabular-nums"
            >
              {walletBusy
                ? "Confirming..."
                : `Pay via Wallet ${
                    heldSummary
                      ? formatInrFromPaise(heldSummary.walletDebitPaise)
                      : ""
                  }`}
            </Button>
          </div>
        }
      >
        {heldSummary ? (
          <div className="space-y-4 text-base">
            <div className="space-y-2 rounded-sm border border-border bg-surface-raised p-4">
              <div className="flex justify-between">
                <span className="text-text-secondary">Retail Subtotal</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatInrFromPaise(heldSummary.quotedSubtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">GST (5%)</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatInrFromPaise(heldSummary.quotedGstPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-bold text-foreground">
                <span>Customer Payable</span>
                <span className="tabular-nums">
                  {formatInrFromPaise(heldSummary.quotedTotalPaise)}
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-sm border border-accent-gold/60 bg-surface p-4">
              <div className="flex justify-between">
                <span className="text-text-secondary">Assigned Rate</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatCommissionPctFromBps(heldSummary.effectiveRateBps)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Instant Margin (Commission)</span>
                <span className="font-bold tabular-nums text-success">
                  {formatInrFromPaise(heldSummary.commissionPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-text-secondary">Net Wallet Deduction</span>
                <span className="font-bold tabular-nums text-foreground">
                  {formatInrFromPaise(heldSummary.walletDebitPaise)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Your Available Wallet</span>
                <span
                  className={
                    heldSummary.walletBalancePaise >=
                    heldSummary.walletDebitPaise
                      ? "font-mono font-semibold text-success"
                      : "font-mono font-semibold text-danger"
                  }
                >
                  {formatInrFromPaise(
                    heldSummary.walletBalancePaise || walletBalancePaise,
                  )}
                </span>
              </div>
            </div>

            {heldSummary.walletBalancePaise < heldSummary.walletDebitPaise ? (
              <div className="rounded-sm border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                Wallet balance is short by{" "}
                <strong>
                  {formatInrFromPaise(
                    heldSummary.walletDebitPaise -
                      heldSummary.walletBalancePaise,
                  )}
                </strong>
                .{" "}
                <Link
                  href="/broker/wallet"
                  className="font-semibold underline"
                >
                  Top up wallet
                </Link>{" "}
                or complete this booking using Razorpay below.
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

