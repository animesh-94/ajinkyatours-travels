"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bus,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  TicketCheck,
} from "lucide-react";
import { adminCreateOnDemandBusAction } from "@/actions/admin-booking";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import type {
  AdminBookableTripItem,
  AdminOnDemandRouteOption,
  AdminOnDemandVehicleOption,
  AdminPaymentMethod,
} from "@/lib/admin/admin-booking";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type OnDemandMode = "ADDITIONAL_SERVICE" | "DIRECT_FULL_BUS" | "HOLD_WHOLE_BUS";

const MODE_CARDS: Array<{
  id: OnDemandMode;
  title: string;
  description: string;
  icon: typeof CalendarPlus;
  accent: string;
}> = [
  {
    id: "ADDITIONAL_SERVICE",
    title: "Add Additional Bus Service",
    description:
      "Publish an extra bus on any date (extra Friday coach, festival special, or custom date) open for online & broker booking.",
    icon: CalendarPlus,
    accent: "border-emerald-600 bg-emerald-50/70 text-emerald-950",
  },
  {
    id: "DIRECT_FULL_BUS",
    title: "Book Full Bus Directly",
    description:
      "Create an on-demand private bus on any date and immediately confirm the full bus with Cash, UPI, POS Card, or Bank Transfer.",
    icon: TicketCheck,
    accent: "border-[#9A0606] bg-rose-50/70 text-zinc-950",
  },
  {
    id: "HOLD_WHOLE_BUS",
    title: "Reserve / Hold Extra Bus",
    description:
      "Add a separate on-demand bus and place an immediate Admin Hold on all seats until final group payment is collected.",
    icon: Lock,
    accent: "border-purple-600 bg-purple-50/70 text-purple-950",
  },
];

const PAYMENT_OPTIONS: Array<{ value: AdminPaymentMethod; label: string }> = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "POS_CARD", label: "POS Machine / Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "OTHER", label: "Other" },
];

function resolveDefaultFareRupees(
  routeCode: string | undefined,
  vehicleName: string | undefined,
): number {
  const pkg = MUMBAI_YATRA_PACKAGES.find((p) => p.routeCode === routeCode);
  if (!pkg) return 6000;
  const lower = (vehicleName ?? "").toLowerCase();
  const isNonAc = lower.includes("non-ac") || lower.includes("non ac");
  const tier = isNonAc
    ? pkg.tiers.find((t) => t.name.toLowerCase().includes("non-ac"))
    : pkg.tiers.find(
        (t) =>
          !t.name.toLowerCase().includes("non-ac") &&
          t.name.toLowerCase().includes("ac"),
      );
  return Math.round((tier?.perAdultPaise ?? pkg.startingPricePaise) / 100);
}

function getDefaultDateIso(): string {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export function OnDemandBusClient({
  routes,
  vehicles,
  upcomingTrips,
}: {
  routes: AdminOnDemandRouteOption[];
  vehicles: AdminOnDemandVehicleOption[];
  upcomingTrips: AdminBookableTripItem[];
}) {
  const router = useRouter();
  const [mode, setMode] = React.useState<OnDemandMode>("ADDITIONAL_SERVICE");
  const [routeId, setRouteId] = React.useState<string>(routes[0]?.id ?? "");
  const [vehicleId, setVehicleId] = React.useState<string>(
    vehicles[0]?.id ?? "",
  );
  const [departureDate, setDepartureDate] =
    React.useState<string>(getDefaultDateIso);
  const [departureTimeIst, setDepartureTimeIst] =
    React.useState<string>("04:45");
  const [durationHours, setDurationHours] = React.useState<string>(() =>
    String(routes[0]?.durationHours ?? 60),
  );
  const [fareRupees, setFareRupees] = React.useState<string>(() =>
    String(resolveDefaultFareRupees(routes[0]?.code, vehicles[0]?.name)),
  );
  const [openAllSeatsPublic, setOpenAllSeatsPublic] = React.useState(true);

  const selectedRoute = React.useMemo(
    () => routes.find((r) => r.id === routeId) ?? routes[0] ?? null,
    [routes, routeId],
  );
  const selectedVehicle = React.useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? vehicles[0] ?? null,
    [vehicles, vehicleId],
  );

  const [boardingStopId, setBoardingStopId] = React.useState<string>(
    () => routes[0]?.boardingStops[0]?.id ?? "",
  );
  const [droppingStopId, setDroppingStopId] = React.useState<string>(
    () => routes[0]?.droppingStops[0]?.id ?? "",
  );

  // Party / Charter Booking Fields
  const [groupLabel, setGroupLabel] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [paymentMethod, setPaymentMethod] =
    React.useState<AdminPaymentMethod>("CASH");
  const [paymentReference, setPaymentReference] = React.useState("");
  const [collectedRupees, setCollectedRupees] = React.useState<string>(() =>
    String(
      resolveDefaultFareRupees(routes[0]?.code, vehicles[0]?.name) *
        (vehicles[0]?.totalSeats ?? 45),
    ),
  );
  const [note, setNote] = React.useState("");

  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
    tripId?: string;
    pdfHref?: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleRouteChange(nextRouteId: string) {
    setRouteId(nextRouteId);
    const nextRoute = routes.find((r) => r.id === nextRouteId);
    if (nextRoute) {
      setDurationHours(String(nextRoute.durationHours));
      setBoardingStopId(nextRoute.boardingStops[0]?.id ?? "");
      setDroppingStopId(nextRoute.droppingStops[0]?.id ?? "");
      const suggestedFare = resolveDefaultFareRupees(
        nextRoute.code,
        selectedVehicle?.name,
      );
      setFareRupees(String(suggestedFare));
      setCollectedRupees(
        String(suggestedFare * (selectedVehicle?.totalSeats ?? 45)),
      );
    }
  }

  function handleVehicleChange(nextVehicleId: string) {
    setVehicleId(nextVehicleId);
    const nextVehicle = vehicles.find((v) => v.id === nextVehicleId);
    if (nextVehicle) {
      const suggestedFare = resolveDefaultFareRupees(
        selectedRoute?.code,
        nextVehicle.name,
      );
      setFareRupees(String(suggestedFare));
      setCollectedRupees(String(suggestedFare * nextVehicle.totalSeats));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const parsedFare = Number.parseFloat(fareRupees);
    if (!Number.isFinite(parsedFare) || parsedFare < 100) {
      setFeedback({
        type: "err",
        text: "Enter a valid per-seat fare (at least ₹100).",
      });
      return;
    }

    const parsedCollected =
      mode === "DIRECT_FULL_BUS"
        ? Number.parseFloat(collectedRupees)
        : undefined;
    if (
      mode === "DIRECT_FULL_BUS" &&
      (!parsedCollected || !Number.isFinite(parsedCollected) || parsedCollected < 1)
    ) {
      setFeedback({
        type: "err",
        text: "Enter a valid total charter amount collected (at least ₹1).",
      });
      return;
    }

    startTransition(async () => {
      const res = await adminCreateOnDemandBusAction({
        mode,
        routeId,
        vehicleId,
        departureDate,
        departureTimeIst,
        durationHours: Number.parseInt(durationHours, 10) || 60,
        baseFarePaise: Math.round(parsedFare * 100),
        openAllSeatsPublic,
        groupLabel,
        customerName,
        customerPhone,
        customerEmail,
        boardingStopId: boardingStopId || undefined,
        droppingStopId: droppingStopId || undefined,
        paymentMethod,
        paymentReference,
        collectedAmountPaise: parsedCollected
          ? Math.round(parsedCollected * 100)
          : undefined,
        note,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      if (res.mode === "DIRECT_FULL_BUS" && res.pnr && res.phone) {
        const pdfHref = `/api/tickets/${encodeURIComponent(res.pnr)}/pdf?phone=${encodeURIComponent(res.phone)}`;
        setFeedback({
          type: "ok",
          text: `On-demand full bus booked directly (${res.seatCount} seats confirmed via ${paymentMethod}).`,
          tripId: res.tripId,
          pdfHref,
        });
      } else if (res.mode === "HOLD_WHOLE_BUS") {
        setFeedback({
          type: "ok",
          text: `On-demand extra bus created and all ${res.seatCount} seats placed on Admin Hold. Manage or confirm it from Book & Hold Seats.`,
          tripId: res.tripId,
        });
      } else {
        setFeedback({
          type: "ok",
          text: `Additional bus service published live on the website (${departureDate} at ${departureTimeIst} IST). Passengers and brokers can now book seats immediately.`,
          tripId: res.tripId,
        });
      }

      setGroupLabel("");
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setPaymentReference("");
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        feedback.type === "err" ? (
          <ErrorState title="On-Demand Bus Error" description={feedback.text} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-950">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span>{feedback.text}</span>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {feedback.pdfHref ? (
                <a
                  href={feedback.pdfHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-700 px-3 text-xs font-bold text-white no-underline hover:bg-emerald-800"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF Ticket</span>
                </a>
              ) : null}
              {feedback.tripId ? (
                <Link
                  href={`/trips/${feedback.tripId}`}
                  target="_blank"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-400 bg-white px-3 text-xs font-bold text-emerald-900 no-underline hover:bg-emerald-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Live Seat Map</span>
                </Link>
              ) : null}
              <Link
                href="/admin/book"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#9A0606] px-3 text-xs font-bold text-white no-underline hover:bg-[#7D0505]"
              >
                <span>Open in Book &amp; Hold</span>
              </Link>
            </div>
          </div>
        )
      ) : null}

      {/* 3 On-Demand Action Modes */}
      <div className="grid gap-3 md:grid-cols-3">
        {MODE_CARDS.map((card) => {
          const active = mode === card.id;
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setMode(card.id);
                setFeedback(null);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-colors",
                active
                  ? card.accent
                  : "border-border bg-surface text-foreground hover:border-zinc-400",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {active ? (
                  <Badge tone="emerald">Selected</Badge>
                ) : null}
              </div>
              <p className="text-sm font-bold">{card.title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {card.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main On-Demand Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-bold text-foreground">
            {mode === "ADDITIONAL_SERVICE"
              ? "Configure Additional / Extra Bus Service"
              : mode === "DIRECT_FULL_BUS"
                ? "Direct On-Demand Full Bus Booking (Charter)"
                : "Create & Hold Extra Bus for Group"}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Schedule on any date (Friday, weekend, festival, or weekday) independent of regular weekly batches.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Tour Route *
            </label>
            <select
              value={routeId}
              onChange={(e) => handleRouteChange(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nameEn} ({r.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Coach / Room Package *
            </label>
            <select
              value={vehicleId}
              onChange={(e) => handleVehicleChange(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.registrationNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Departure Date (Any Day) *
            </label>
            <Input
              type="date"
              required
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              First Pickup Time (IST) *
            </label>
            <Input
              type="time"
              required
              value={departureTimeIst}
              onChange={(e) => setDepartureTimeIst(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Tour Duration (Hours) *
            </label>
            <Input
              type="number"
              min={12}
              max={168}
              required
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Per-Seat Fare (₹) *
            </label>
            <Input
              type="number"
              min={100}
              step="1"
              required
              value={fareRupees}
              onChange={(e) => setFareRupees(e.target.value)}
              className="font-mono font-bold tabular-nums"
            />
          </div>
        </div>

        {mode === "ADDITIONAL_SERVICE" ? (
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-raised px-3.5 py-2.5 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={openAllSeatsPublic}
              onChange={(e) => setOpenAllSeatsPublic(e.target.checked)}
              className="h-4 w-4 accent-[#9A0606]"
            />
            <span>
              Open all seats immediately on the public website (uncheck on 2-Day Ashtavinayak to keep front seats A–L, 1, 2 under Admin-Only control)
            </span>
          </label>
        ) : (
          <div className="space-y-4 rounded-lg border border-border bg-surface-raised p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {mode === "DIRECT_FULL_BUS"
                ? "Group / Charter Booking & Payment Details"
                : "Group / Inquiry Hold Details"}
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Group / Party Label *
                </label>
                <Input
                  required
                  value={groupLabel}
                  onChange={(e) => setGroupLabel(e.target.value)}
                  placeholder="e.g. Deshmukh Family Charter"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Lead Contact Name *
                </label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Rajesh Deshmukh"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  WhatsApp Number *
                </label>
                <Input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="9822045123"
                  className="tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Email (optional — sends e-ticket)
                </label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="group@example.com"
                />
              </div>

              {mode === "DIRECT_FULL_BUS" && selectedRoute ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Boarding Stop *
                    </label>
                    <select
                      value={boardingStopId}
                      onChange={(e) => setBoardingStopId(e.target.value)}
                      className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
                    >
                      {selectedRoute.boardingStops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Dropping Stop *
                    </label>
                    <select
                      value={droppingStopId}
                      onChange={(e) => setDroppingStopId(e.target.value)}
                      className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
                    >
                      {selectedRoute.droppingStops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : null}
            </div>

            {mode === "DIRECT_FULL_BUS" ? (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPaymentMethod(opt.value)}
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-bold transition-colors",
                        paymentMethod === opt.value
                          ? "border-[#9A0606] bg-[#9A0606] text-white"
                          : "border-border bg-surface text-foreground hover:bg-background",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Total Collected Amount (₹) *
                    </label>
                    <Input
                      required
                      type="number"
                      min={1}
                      step="1"
                      value={collectedRupees}
                      onChange={(e) => setCollectedRupees(e.target.value)}
                      className="font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Receipt / UTR / POS Ref (optional)
                    </label>
                    <Input
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="e.g. CASH-208 / UPI UTR"
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-foreground">
            Internal Dispatch Note (optional)
          </label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Extra holiday special bus / special pickup instructions"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <Button
            type="submit"
            disabled={isPending || !routeId || !vehicleId}
            className={cn(
              "h-11 px-6 text-sm font-bold text-white",
              mode === "ADDITIONAL_SERVICE"
                ? "bg-emerald-700 hover:bg-emerald-800"
                : mode === "HOLD_WHOLE_BUS"
                  ? "bg-purple-700 hover:bg-purple-800"
                  : "bg-[#9A0606] hover:bg-[#7D0505]",
            )}
          >
            {isPending
              ? "Saving..."
              : mode === "ADDITIONAL_SERVICE"
                ? "Publish Additional Bus Service"
                : mode === "DIRECT_FULL_BUS"
                  ? "Confirm Direct Full-Bus Booking"
                  : "Create & Hold Extra Bus"}
          </Button>
        </div>
      </form>

      {/* Live Upcoming Departures Snapshot */}
      <section className="space-y-3 rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Upcoming Scheduled &amp; On-Demand Buses ({upcomingTrips.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              Any additional service or direct charter added above appears here immediately.
            </p>
          </div>
          <Link
            href="/admin/book"
            className="text-xs font-bold text-[#9A0606] no-underline hover:underline"
          >
            Manage Seats in Book &amp; Hold →
          </Link>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingTrips.slice(0, 9).map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-background p-3.5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral">{t.routeCode}</Badge>
                  <span className="text-xs font-bold tabular-nums text-emerald-700">
                    {t.availableSeats} open
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    · {t.bookedSeats} booked
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground">
                  {t.routeNameEn}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Bus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {formatIstDateTime(t.departureTimeIso)}
                  </span>
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
                <span className="font-bold tabular-nums text-foreground">
                  {formatInrFromPaise(t.baseFarePaise)} / seat
                </span>
                <Link
                  href={`/trips/${t.id}`}
                  target="_blank"
                  className="font-semibold text-[#9A0606] no-underline hover:underline"
                >
                  Live Page →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
