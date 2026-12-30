"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bus,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  TicketCheck,
  Unlock,
  Users,
  X,
} from "lucide-react";
import {
  adminBookSeatsAction,
  adminHoldSeatsAction,
  adminLoadTripConsoleAction,
  adminReleaseHoldAction,
  adminToggleQuotaSeatsAction,
} from "@/actions/admin-booking";
import {
  DepartureCalendar,
  type CalendarDateSlot,
} from "@/components/shared/departure-calendar";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SITE_CONFIG } from "@/config/site";
import type {
  AdminBookableTripItem,
  AdminPaymentMethod,
  AdminSeatHoldItem,
  AdminTripConsoleData,
  AdminTripConsoleSeat,
} from "@/lib/admin/admin-booking";
import {
  ASHTAVINAYAK_2D_ROUTE_CODE,
  isDefaultAdminFrontQuotaSeat,
} from "@/lib/fleet/seat-layouts";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

const ROUTE_TABS = [
  { id: "ALL", label: "All Routes" },
  { id: "MUM-ASHTA-01", label: "Ashtavinayak – Jejuri – Balaji" },
  { id: "MUM-SHASTROKTA-01", label: "Shastrokta (3 Days)" },
  { id: "MUM-ASHTA-2D", label: "Ashtavinayak (2 Days)" },
] as const;

const PAYMENT_OPTIONS: Array<{ value: AdminPaymentMethod; label: string }> = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "POS_CARD", label: "POS Machine / Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "OTHER", label: "Other" },
];

interface PassengerDraft {
  tripSeatId: string;
  seatNumber: string;
  passengerName: string;
  passengerAge: number;
  passengerGender: "MALE" | "FEMALE" | "OTHER";
}

interface AdminBookClientProps {
  initialTrips: AdminBookableTripItem[];
  initialActiveHolds: AdminSeatHoldItem[];
}

export function AdminBookClient({
  initialTrips,
  initialActiveHolds,
}: AdminBookClientProps) {
  const router = useRouter();
  const [routeFilter, setRouteFilter] = React.useState<string>("ALL");
  const [selectedDateKey, setSelectedDateKey] = React.useState<string>(
    () => initialTrips[0]?.dateKey ?? "",
  );
  const [consoleData, setConsoleData] =
    React.useState<AdminTripConsoleData | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = React.useState<string[]>([]);
  const [activeHolds, setActiveHolds] =
    React.useState<AdminSeatHoldItem[]>(initialActiveHolds);
  const [highlightedHoldId, setHighlightedHoldId] = React.useState<
    string | null
  >(null);
  const [clickedHeldSeat, setClickedHeldSeat] = React.useState<{
    holdId: string;
    seatId: string;
    seatNumber: string;
  } | null>(null);

  // Hold Drawer state
  const [holdDrawerOpen, setHoldDrawerOpen] = React.useState(false);
  const [holdGroupLabel, setHoldGroupLabel] = React.useState("");
  const [holdContactName, setHoldContactName] = React.useState("");
  const [holdContactPhone, setHoldContactPhone] = React.useState("");
  const [holdContactEmail, setHoldContactEmail] = React.useState("");
  const [holdNote, setHoldNote] = React.useState("");

  // Book Drawer state
  const [bookDrawerOpen, setBookDrawerOpen] = React.useState(false);
  const [convertingHold, setConvertingHold] =
    React.useState<AdminSeatHoldItem | null>(null);
  const [bookBoardingId, setBookBoardingId] = React.useState("");
  const [bookDroppingId, setBookDroppingId] = React.useState("");
  const [bookCustomerName, setBookCustomerName] = React.useState("");
  const [bookCustomerPhone, setBookCustomerPhone] = React.useState("");
  const [bookCustomerEmail, setBookCustomerEmail] = React.useState("");
  const [bookPaymentMethod, setBookPaymentMethod] =
    React.useState<AdminPaymentMethod>("CASH");
  const [bookPaymentRef, setBookPaymentRef] = React.useState("");
  const [bookAmountRupees, setBookAmountRupees] = React.useState("");
  const [bookNote, setBookNote] = React.useState("");
  const [passengers, setPassengers] = React.useState<PassengerDraft[]>([]);

  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
    pdfHref?: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setActiveHolds(initialActiveHolds);
  }, [initialActiveHolds]);

  const routeFilteredTrips = React.useMemo(() => {
    if (routeFilter === "ALL") return initialTrips;
    return initialTrips.filter((t) => t.routeCode === routeFilter);
  }, [initialTrips, routeFilter]);

  const calendarSlots = React.useMemo<CalendarDateSlot[]>(() => {
    const byDate = new Map<string, AdminBookableTripItem[]>();
    for (const t of routeFilteredTrips) {
      const list = byDate.get(t.dateKey) ?? [];
      list.push(t);
      byDate.set(t.dateKey, list);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, list]) => {
        const openTotal = list.reduce((sum, x) => sum + x.availableSeats, 0);
        return {
          dateKey,
          badge: openTotal > 0 ? `${openTotal} open` : "Full",
          isSoldOut: openTotal <= 0,
        };
      });
  }, [routeFilteredTrips]);

  React.useEffect(() => {
    if (calendarSlots.length === 0) return;
    if (!calendarSlots.some((s) => s.dateKey === selectedDateKey)) {
      setSelectedDateKey(calendarSlots[0]!.dateKey);
    }
  }, [calendarSlots, selectedDateKey]);

  const tripsForSelectedDate = React.useMemo(() => {
    if (!selectedDateKey) return routeFilteredTrips;
    return routeFilteredTrips.filter((t) => t.dateKey === selectedDateKey);
  }, [routeFilteredTrips, selectedDateKey]);

  function loadTrip(tripId: string, onLoaded?: (data: AdminTripConsoleData) => void) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminLoadTripConsoleAction(tripId);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setConsoleData(res.data);
      setSelectedSeatIds([]);
      setHighlightedHoldId(null);
      setClickedHeldSeat(null);
      setBookBoardingId(res.data.boardingStops[0]?.id ?? "");
      setBookDroppingId(
        res.data.droppingStops[res.data.droppingStops.length - 1]?.id ??
          res.data.droppingStops[0]?.id ??
          "",
      );
      onLoaded?.(res.data);
    });
  }

  function toggleSeat(seat: AdminTripConsoleSeat) {
    if (seat.status === "BLOCKED" && !seat.isAdminQuotaBlocked) {
      setHighlightedHoldId(seat.adminHoldId);
      if (seat.adminHoldId) {
        setClickedHeldSeat({
          holdId: seat.adminHoldId,
          seatId: seat.id,
          seatNumber: seat.seatNumber,
        });
      }
      return;
    }
    if (seat.status !== "AVAILABLE" && !seat.isAdminQuotaBlocked) return;
    setClickedHeldSeat(null);
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id)
        ? prev.filter((id) => id !== seat.id)
        : [...prev, seat.id],
    );
  }

  function selectAllAvailable() {
    if (!consoleData) return;
    const allAvail = consoleData.seats
      .filter((s) => s.status === "AVAILABLE" || s.isAdminQuotaBlocked)
      .map((s) => s.id);
    setSelectedSeatIds(allAvail);
  }

  function handleToggleQuotaVisibility(
    seatIds: string[],
    mode: "MAKE_PUBLIC" | "MAKE_ADMIN_ONLY",
  ) {
    if (!consoleData || seatIds.length === 0) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await adminToggleQuotaSeatsAction({
        tripId: consoleData.tripId,
        seatIds,
        mode,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setSelectedSeatIds([]);
      setFeedback({
        type: "ok",
        text:
          res.mode === "MAKE_PUBLIC"
            ? `Seat(s) ${res.updatedSeatNumbers.join(", ")} are now Vacant / Open to all passengers on the website.`
            : `Seat(s) ${res.updatedSeatNumbers.join(", ")} are now Admin-Only (shown Blocked to passengers, Vacant in Admin Panel).`,
      });
      const reloaded = await adminLoadTripConsoleAction(consoleData.tripId);
      if (reloaded.ok) setConsoleData(reloaded.data);
      router.refresh();
    });
  }

  const selectedSeats = React.useMemo(() => {
    if (!consoleData) return [];
    const set = new Set(selectedSeatIds);
    return consoleData.seats.filter((s) => set.has(s.id));
  }, [consoleData, selectedSeatIds]);

  function openHoldDrawer() {
    if (selectedSeats.length === 0) return;
    setFeedback(null);
    setHoldGroupLabel(
      selectedSeats.length >= 20
        ? `Full Bus Group (${selectedSeats.length} Seats)`
        : "",
    );
    setHoldContactName("");
    setHoldContactPhone("");
    setHoldContactEmail("");
    setHoldNote("");
    setHoldDrawerOpen(true);
  }

  function openBookDrawerForSeats(
    targetConsole: AdminTripConsoleData,
    targetSeats: AdminTripConsoleSeat[],
    fromHold: AdminSeatHoldItem | null,
  ) {
    if (targetSeats.length === 0) return;
    setFeedback(null);
    setConvertingHold(fromHold);
    setBookBoardingId(targetConsole.boardingStops[0]?.id ?? "");
    setBookDroppingId(
      targetConsole.droppingStops[targetConsole.droppingStops.length - 1]?.id ??
        targetConsole.droppingStops[0]?.id ??
        "",
    );
    setBookCustomerName(fromHold?.contactName ?? "");
    setBookCustomerPhone(fromHold?.contactPhone ?? "");
    setBookCustomerEmail(fromHold?.contactEmail ?? "");
    setBookPaymentMethod("CASH");
    setBookPaymentRef("");
    setBookNote(fromHold?.note ?? "");

    const grossPaise = targetSeats.reduce((sum, s) => sum + s.seatFarePaise, 0);
    const rawInstantOff =
      SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise *
      targetSeats.length;
    const instantOff =
      grossPaise > 100 ? Math.min(rawInstantOff, grossPaise - 100) : 0;
    const defaultNetRupees = Math.max(
      1,
      Math.round((grossPaise - instantOff) / 100),
    );
    setBookAmountRupees(String(defaultNetRupees));

    setPassengers(
      targetSeats.map((s, idx) => ({
        tripSeatId: s.id,
        seatNumber: s.seatNumber,
        passengerName:
          idx === 0 && fromHold?.contactName ? fromHold.contactName : "",
        passengerAge: 35,
        passengerGender: s.isLadiesOnly ? "FEMALE" : "MALE",
      })),
    );
    setBookDrawerOpen(true);
  }

  function handleAutoFillGroupNames() {
    const baseName =
      bookCustomerName.trim() || convertingHold?.groupLabel || "Group Pilgrim";
    setPassengers((prev) =>
      prev.map((p, idx) => ({
        ...p,
        passengerName:
          p.passengerName.trim().length >= 2
            ? p.passengerName
            : idx === 0
              ? baseName
              : `${baseName} (Seat ${p.seatNumber})`,
      })),
    );
  }

  function handleSubmitHold(e: React.FormEvent) {
    e.preventDefault();
    if (!consoleData || selectedSeatIds.length === 0) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await adminHoldSeatsAction({
        tripId: consoleData.tripId,
        seatIds: selectedSeatIds,
        groupLabel: holdGroupLabel,
        contactName: holdContactName,
        contactPhone: holdContactPhone,
        contactEmail: holdContactEmail,
        note: holdNote,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setHoldDrawerOpen(false);
      setSelectedSeatIds([]);
      setFeedback({
        type: "ok",
        text: `Held ${res.seatNumbers.length} seat(s) (${res.seatNumbers.join(", ")}) in DB. They now appear as Booked to customers on the main website.`,
      });
      const reloaded = await adminLoadTripConsoleAction(consoleData.tripId);
      if (reloaded.ok) {
        setConsoleData(reloaded.data);
      }
      router.refresh();
    });
  }

  function handleReleaseHold(hold: AdminSeatHoldItem) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminReleaseHoldAction({ holdId: hold.id });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setClickedHeldSeat((prev) => (prev?.holdId === hold.id ? null : prev));
      setHighlightedHoldId((prev) => (prev === hold.id ? null : prev));
      setFeedback({
        type: "ok",
        text: `Released ${res.releasedSeatNumbers.length} held seat(s) (${res.releasedSeatNumbers.join(", ")}) from "${hold.groupLabel}". They are now Free / Available globally for every passenger on the website.`,
      });
      if (consoleData && consoleData.tripId === hold.tripId) {
        const reloaded = await adminLoadTripConsoleAction(consoleData.tripId);
        if (reloaded.ok) setConsoleData(reloaded.data);
      }
      router.refresh();
    });
  }

  function handleReleaseSingleSeat(
    hold: AdminSeatHoldItem,
    seatId: string,
    seatNumber: string,
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await adminReleaseHoldAction({
        holdId: hold.id,
        seatIdsToRelease: [seatId],
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setClickedHeldSeat((prev) =>
        prev?.seatId === seatId || res.remainingCount === 0 ? null : prev,
      );
      if (res.remainingCount === 0) {
        setHighlightedHoldId((prev) => (prev === hold.id ? null : prev));
      }
      setFeedback({
        type: "ok",
        text: `Released seat ${seatNumber} from "${hold.groupLabel}". It is now Free / Available globally for every passenger on the website.`,
      });
      if (consoleData && consoleData.tripId === hold.tripId) {
        const reloaded = await adminLoadTripConsoleAction(consoleData.tripId);
        if (reloaded.ok) setConsoleData(reloaded.data);
      }
      router.refresh();
    });
  }

  function handleConvertHoldClick(hold: AdminSeatHoldItem) {
    if (consoleData && consoleData.tripId === hold.tripId) {
      const seatSet = new Set(hold.seatIds);
      const targetSeats = consoleData.seats.filter((s) => seatSet.has(s.id));
      openBookDrawerForSeats(consoleData, targetSeats, hold);
      return;
    }
    loadTrip(hold.tripId, (loaded) => {
      const seatSet = new Set(hold.seatIds);
      const targetSeats = loaded.seats.filter((s) => seatSet.has(s.id));
      openBookDrawerForSeats(loaded, targetSeats, hold);
    });
  }

  function handleSubmitDirectBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!consoleData || passengers.length === 0) return;
    const parsedRupees = Number.parseFloat(bookAmountRupees);
    if (!Number.isFinite(parsedRupees) || parsedRupees < 1) {
      setFeedback({
        type: "err",
        text: "Enter a valid collected amount (at least ₹1).",
      });
      return;
    }

    const baseName = bookCustomerName.trim() || "Walk-in Pilgrim";
    const normalizedPassengers = passengers.map((p, idx) => ({
      ...p,
      passengerName:
        p.passengerName.trim().length >= 2
          ? p.passengerName.trim()
          : idx === 0
            ? baseName
            : `${baseName} (Seat ${p.seatNumber})`,
    }));

    setFeedback(null);
    startTransition(async () => {
      const res = await adminBookSeatsAction({
        tripId: consoleData.tripId,
        adminHoldId: convertingHold?.id ?? null,
        seatIds: normalizedPassengers.map((p) => p.tripSeatId),
        boardingStopId: bookBoardingId,
        droppingStopId: bookDroppingId,
        customerName: bookCustomerName,
        customerPhone: bookCustomerPhone,
        customerEmail: bookCustomerEmail,
        paymentMethod: bookPaymentMethod,
        paymentReference: bookPaymentRef,
        collectedAmountPaise: Math.round(parsedRupees * 100),
        note: bookNote,
        passengers: normalizedPassengers,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      setBookDrawerOpen(false);
      setConvertingHold(null);
      setSelectedSeatIds([]);
      const pdfHref = `/api/tickets/${encodeURIComponent(res.pnr)}/pdf?phone=${encodeURIComponent(res.phone)}`;
      setFeedback({
        type: "ok",
        text: `Confirmed booking for ${res.seats.length} seat(s): ${res.seats.join(", ")} (${bookPaymentMethod}).`,
        pdfHref,
      });

      const reloaded = await adminLoadTripConsoleAction(consoleData.tripId);
      if (reloaded.ok) setConsoleData(reloaded.data);
      router.refresh();
    });
  }

  // Group seats by row for clean 2x2 coach rendering
  const seatGridRows = React.useMemo(() => {
    if (!consoleData) return [];
    const byRow = new Map<number, AdminTripConsoleSeat[]>();
    for (const s of consoleData.seats) {
      const list = byRow.get(s.rowIndex) ?? [];
      list.push(s);
      byRow.set(s.rowIndex, list);
    }
    return Array.from(byRow.entries())
      .sort(([a], [b]) => a - b)
      .map(([rowIndex, rowSeats]) => ({
        rowIndex,
        seats: [...rowSeats].sort((a, b) => a.colIndex - b.colIndex),
      }));
  }, [consoleData]);

  const totalAdminHeldSeats = activeHolds.reduce(
    (sum, h) => sum + h.seatNumbers.length,
    0,
  );

  const visibleHolds = consoleData
    ? consoleData.activeHolds
    : activeHolds;

  const activeClickedHold = React.useMemo(() => {
    if (!clickedHeldSeat) return null;
    return visibleHolds.find((h) => h.id === clickedHeldSeat.holdId) ?? null;
  }, [clickedHeldSeat, visibleHolds]);

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      {feedback ? (
        feedback.type === "err" ? (
          <ErrorState title="Booking Console Error" description={feedback.text} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span>{feedback.text}</span>
            </span>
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
          </div>
        )
      ) : null}

      {/* Top KPI Row */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Scheduled Departures
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {initialTrips.length}
          </p>
          <p className="text-xs text-muted-foreground">
            Select any Friday bus to book or hold seats
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Active Admin Holds
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-purple-700">
            {activeHolds.length}{" "}
            <span className="text-sm font-semibold text-muted-foreground">
              ({totalAdminHeldSeats} seats)
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Shown as Booked to customers on public site
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Payment &amp; Fleet Mode
          </p>
          <p className="mt-1 text-base font-bold text-foreground">
            Cash · UPI · POS · Full Bus
          </p>
          <p className="text-xs text-muted-foreground">
            No 6-seat cap — book 1 seat or whole bus
          </p>
        </div>
      </div>

      {/* VIEW 1: Friday Calendar + Bus Selection */}
      {!consoleData ? (
        <div className="space-y-5">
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
                      ? "border-[#9A0606] bg-[#9A0606] text-white"
                      : "border-border bg-surface text-text-secondary hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {routeFilteredTrips.length === 0 ? (
            <EmptyState
              title="No upcoming departures scheduled"
              description="Publish upcoming Friday departures from Date Schedule or Fleet & Routes first."
            />
          ) : (
            <div className="grid gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <DepartureCalendar
                  dates={calendarSlots}
                  selectedDateKey={selectedDateKey}
                  onSelectDate={setSelectedDateKey}
                  title="Select Friday Departure Date"
                  subtitle="Pick any scheduled Friday to open the live bus seat map."
                />
              </div>

              <div className="space-y-3 xl:col-span-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Coaches Departing On
                    </p>
                    <h2 className="text-lg font-bold text-foreground">
                      {selectedDateKey
                        ? formatIstDate(`${selectedDateKey}T05:30:00.000+05:30`)
                        : "All Upcoming Fridays"}
                    </h2>
                  </div>
                  <Badge tone="neutral">
                    {tripsForSelectedDate.length} bus
                    {tripsForSelectedDate.length === 1 ? "" : "es"}
                  </Badge>
                </div>

                <div className="space-y-3">
                  {tripsForSelectedDate.map((trip) => (
                    <div
                      key={trip.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">{trip.routeCode}</Badge>
                          <span className="text-xs font-bold tabular-nums text-emerald-700">
                            {trip.availableSeats} open
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                            · {trip.bookedSeats} booked
                          </span>
                          {trip.adminHeldSeats > 0 ? (
                            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-purple-800">
                              {trip.adminHeldSeats} Admin Hold
                            </span>
                          ) : null}
                          {trip.adminQuotaSeats > 0 ? (
                            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-teal-800">
                              {trip.adminQuotaSeats} Admin-Only Vacant
                            </span>
                          ) : null}
                        </div>
                        <p className="text-base font-bold text-foreground">
                          {trip.routeNameEn}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Bus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {trip.vehicleName} ({trip.registrationNumber}) ·{" "}
                            {formatIstDateTime(trip.departureTimeIso)}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="text-left tabular-nums sm:text-right">
                          <p className="text-base font-extrabold text-foreground">
                            {formatInrFromPaise(trip.baseFarePaise)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            per seat
                          </p>
                        </div>
                        <Button
                          type="button"
                          disabled={isPending}
                          onClick={() => loadTrip(trip.id)}
                          className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
                        >
                          Open Seat Map
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* VIEW 2: Live Admin Booking & Hold Console */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{consoleData.routeCode}</Badge>
                <span className="text-xs font-semibold text-muted-foreground">
                  {formatIstDateTime(consoleData.departureTimeIso)}
                </span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-foreground">
                {consoleData.routeNameEn}
              </h2>
              <p className="text-xs text-muted-foreground">
                {consoleData.vehicleName} ({consoleData.registrationNumber}) ·{" "}
                {formatInrFromPaise(consoleData.baseFarePaise)} / seat
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setConsoleData(null);
                setSelectedSeatIds([]);
                setClickedHeldSeat(null);
                setHighlightedHoldId(null);
              }}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Change Bus / Date</span>
            </Button>
          </div>

          <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left: Interactive Bus Seat Matrix */}
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5 lg:col-span-7">
              {(consoleData.routeCode === ASHTAVINAYAK_2D_ROUTE_CODE ||
                consoleData.seats.some((s) => s.isAdminQuotaBlocked)) && (() => {
                const adminOnlySeats = consoleData.seats.filter(
                  (s) => s.isAdminQuotaBlocked,
                );
                const publicFrontSeats = consoleData.seats.filter(
                  (s) =>
                    s.status === "AVAILABLE" &&
                    isDefaultAdminFrontQuotaSeat(
                      consoleData.routeCode,
                      s.seatNumber,
                    ),
                );
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-teal-300 bg-teal-50/70 px-3.5 py-2.5">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-teal-950">
                        Front Seats Control (A–L, 1, 2)
                      </p>
                      <p className="text-[11px] text-teal-900">
                        <strong>{adminOnlySeats.length}</strong> Admin-Only
                        (Blocked for passengers, Vacant for Admin) ·{" "}
                        <strong>{publicFrontSeats.length}</strong> Open to
                        Passengers
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {adminOnlySeats.length > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleQuotaVisibility(
                              adminOnlySeats.map((s) => s.id),
                              "MAKE_PUBLIC",
                            )
                          }
                          className="h-8 bg-teal-700 px-2.5 text-xs text-white hover:bg-teal-800"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open All to Passengers</span>
                        </Button>
                      ) : null}
                      {publicFrontSeats.length > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleQuotaVisibility(
                              publicFrontSeats.map((s) => s.id),
                              "MAKE_ADMIN_ONLY",
                            )
                          }
                          className="h-8 px-2.5 text-xs"
                        >
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide Front Seats (Admin-Only)</span>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded border-2 border-emerald-600 bg-white" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded border-2 border-dashed border-teal-600 bg-teal-50" />
                    Admin-Only Vacant
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded border-2 border-purple-700 bg-purple-100" />
                    Admin Hold
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-zinc-300" />
                    Booked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded border border-amber-500 bg-amber-100" />
                    7m Hold
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={selectAllAvailable}
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Select Whole Bus</span>
                  </Button>
                  {selectedSeatIds.length > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedSeatIds([])}
                    >
                      Clear ({selectedSeatIds.length})
                    </Button>
                  ) : null}
                </div>
              </div>

              {/* Seat Matrix */}
              <div className="overflow-x-auto py-1">
                <div className="mx-auto w-fit space-y-2">
                  {seatGridRows.map((row) => {
                    const isRearBench = row.seats.length === 5;
                    return (
                      <div
                        key={row.rowIndex}
                        className="flex items-center justify-center gap-2"
                      >
                        {row.seats.map((seat, idx) => {
                          const isSelected = selectedSeatIds.includes(seat.id);
                          const addAisleGap =
                            !isRearBench &&
                            consoleData.aisleAfterCol !== null &&
                            idx === consoleData.aisleAfterCol;

                          const seatClass =
                            seat.status === "BOOKED"
                              ? "cursor-not-allowed border-zinc-300 bg-zinc-200 text-zinc-500"
                              : seat.status === "HELD"
                                ? "cursor-not-allowed border-amber-400 bg-amber-50 text-amber-800"
                                : seat.isAdminQuotaBlocked
                                  ? isSelected
                                    ? "cursor-pointer border-teal-700 bg-teal-600 text-white shadow-xs"
                                    : "cursor-pointer border-dashed border-teal-600 bg-teal-50 text-teal-950 hover:bg-teal-100"
                                  : seat.status === "BLOCKED"
                                    ? cn(
                                        "cursor-pointer border-purple-600 bg-purple-100 text-purple-900 hover:bg-purple-200",
                                        highlightedHoldId === seat.adminHoldId &&
                                          "ring-2 ring-purple-700",
                                      )
                                    : isSelected
                                      ? "cursor-pointer border-emerald-700 bg-emerald-600 text-white shadow-xs"
                                      : "cursor-pointer border-emerald-600 bg-white text-zinc-900 hover:bg-emerald-50";

                          return (
                            <React.Fragment key={seat.id}>
                              <button
                                type="button"
                                onClick={() => toggleSeat(seat)}
                                title={
                                  seat.isAdminQuotaBlocked
                                    ? `Seat ${seat.seatNumber} — Vacant for Admin (Blocked for public passengers until opened)`
                                    : seat.status === "BLOCKED"
                                      ? `Seat ${seat.seatNumber} — Admin Hold (${seat.adminHoldLabel ?? "Blocked"})`
                                      : `Seat ${seat.seatNumber} — ${seat.status}`
                                }
                                className={cn(
                                  "flex h-11 w-12 flex-col items-center justify-center rounded-md border-2 font-mono text-xs font-bold transition-colors",
                                  seatClass,
                                )}
                              >
                                <span>{seat.seatNumber}</span>
                                {seat.isAdminQuotaBlocked ? (
                                  <span className="text-[9px] font-semibold uppercase">
                                    Admin
                                  </span>
                                ) : seat.status === "BLOCKED" ? (
                                  <span className="text-[9px] font-semibold uppercase">
                                    Hold
                                  </span>
                                ) : null}
                              </button>
                              {addAisleGap ? (
                                <div className="w-6" aria-hidden="true" />
                              ) : null}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Selection Action Card + Hold / Book Buttons */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Selected Seats
                    </p>
                    <p className="text-lg font-bold tabular-nums text-foreground">
                      {selectedSeats.length} seat
                      {selectedSeats.length === 1 ? "" : "s"} chosen
                    </p>
                  </div>
                  {selectedSeats.length > 0 ? (
                    <span className="text-base font-extrabold tabular-nums text-[#9A0606]">
                      {formatInrFromPaise(
                        selectedSeats.reduce(
                          (sum, s) => sum + s.seatFarePaise,
                          0,
                        ),
                      )}
                    </span>
                  ) : null}
                </div>

                {selectedSeats.length > 0 ? (
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                    {selectedSeats.map((s) => (
                      <span
                        key={s.id}
                        className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900"
                      >
                        {s.seatNumber}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Click green seats on the bus map (or click{" "}
                    <strong>Select Whole Bus</strong>) to either{" "}
                    <strong>Hold</strong> them in the database or{" "}
                    <strong>Book &amp; Confirm</strong> directly.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Button
                    type="button"
                    disabled={selectedSeats.length === 0 || isPending}
                    onClick={openHoldDrawer}
                    className="h-11 bg-purple-700 text-white hover:bg-purple-800"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>Hold</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={selectedSeats.length === 0 || isPending}
                    onClick={() =>
                      openBookDrawerForSeats(consoleData, selectedSeats, null)
                    }
                    className="h-11 bg-[#9A0606] text-white hover:bg-[#7D0505]"
                  >
                    <TicketCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Book &amp; Confirm</span>
                  </Button>
                </div>

                {selectedSeats.some((s) => s.isAdminQuotaBlocked) ? (
                  <Button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      handleToggleQuotaVisibility(
                        selectedSeats
                          .filter((s) => s.isAdminQuotaBlocked)
                          .map((s) => s.id),
                        "MAKE_PUBLIC",
                      )
                    }
                    className="h-10 w-full bg-teal-700 text-xs text-white hover:bg-teal-800"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Show Selected ({selectedSeats.filter((s) => s.isAdminQuotaBlocked).length}) as Vacant to Passengers
                    </span>
                  </Button>
                ) : null}

                {selectedSeats.some((s) => s.status === "AVAILABLE") ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() =>
                      handleToggleQuotaVisibility(
                        selectedSeats
                          .filter((s) => s.status === "AVAILABLE")
                          .map((s) => s.id),
                        "MAKE_ADMIN_ONLY",
                      )
                    }
                    className="h-10 w-full text-xs"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Hide Selected ({selectedSeats.filter((s) => s.status === "AVAILABLE").length}) from Passengers (Admin-Only)
                    </span>
                  </Button>
                ) : null}

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  <strong>Hold:</strong> Locks seats in Supabase immediately and
                  marks them as <strong>Booked</strong> on the public website
                  for other passengers until you confirm or release them.
                </p>
              </div>

              {clickedHeldSeat && activeClickedHold ? (
                <div className="space-y-3 rounded-xl border-2 border-purple-400 bg-purple-50/70 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-800">
                        Admin Hold Selected · Seat {clickedHeldSeat.seatNumber}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-foreground">
                        {activeClickedHold.groupLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activeClickedHold.contactName} ·{" "}
                        <span className="font-mono tabular-nums">
                          {activeClickedHold.contactPhone}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClickedHeldSeat(null)}
                      aria-label="Close held seat panel"
                      className="cursor-pointer rounded p-1 text-purple-700 hover:bg-purple-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs text-purple-950">
                    Releasing frees the seat immediately in the database so
                    every passenger on the website sees it as{" "}
                    <strong>Free (Available)</strong>.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        handleReleaseSingleSeat(
                          activeClickedHold,
                          clickedHeldSeat.seatId,
                          clickedHeldSeat.seatNumber,
                        )
                      }
                      className="bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Release Seat {clickedHeldSeat.seatNumber} (Make Free)
                      </span>
                    </Button>
                    {activeClickedHold.seatIds.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() => handleReleaseHold(activeClickedHold)}
                      >
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          Release All ({activeClickedHold.seatIds.length} Seats)
                        </span>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleConvertHoldClick(activeClickedHold)}
                      className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
                    >
                      <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Confirm &amp; Book Hold</span>
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Active Admin Holds Ledger */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-foreground">
              {consoleData
                ? "Active Admin Holds on This Bus"
                : "All Active Admin Holds"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Seats listed here are blocked in the database and displayed as
              Booked to customers online. Click × on any seat or{" "}
              <strong>Release Hold</strong> to make seats Free globally for all
              passengers immediately.
            </p>
          </div>
          <Badge tone={visibleHolds.length > 0 ? "amber" : "neutral"}>
            {visibleHolds.length} active hold
            {visibleHolds.length === 1 ? "" : "s"}
          </Badge>
        </div>

        {visibleHolds.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            No active admin holds{" "}
            {consoleData ? "on this bus." : "across upcoming buses."}
          </p>
        ) : (
          <div className="space-y-3">
            {visibleHolds.map((hold) => (
              <div
                key={hold.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-lg border bg-background p-4 sm:flex-row sm:items-center",
                  highlightedHoldId === hold.id
                    ? "border-purple-600 ring-2 ring-purple-200"
                    : "border-border",
                )}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {hold.groupLabel}
                    </span>
                    <Badge tone="neutral">{hold.routeCode}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatIstDate(hold.departureTimeIso)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hold.contactName} ·{" "}
                    <span className="font-mono tabular-nums">
                      {hold.contactPhone}
                    </span>
                    {hold.note ? ` · Note: ${hold.note}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {hold.seatNumbers.map((sn, idx) => {
                      const seatId = hold.seatIds[idx];
                      return (
                        <span
                          key={seatId ?? sn}
                          className="inline-flex items-center gap-1 rounded border border-purple-300 bg-purple-50 pl-2 pr-1 py-0.5 font-mono text-[11px] font-bold text-purple-900"
                        >
                          <span>{sn}</span>
                          {seatId ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                handleReleaseSingleSeat(hold, seatId, sn)
                              }
                              title={`Release seat ${sn} back to Free globally`}
                              aria-label={`Release seat ${sn} back to Free`}
                              className="cursor-pointer rounded p-0.5 text-purple-700 transition-colors hover:bg-purple-200 hover:text-purple-950 disabled:opacity-50"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ) : null}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleConvertHoldClick(hold)}
                    className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
                  >
                    <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirm &amp; Book</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => handleReleaseHold(hold)}
                  >
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {hold.seatNumbers.length > 1
                        ? `Release All (${hold.seatNumbers.length})`
                        : "Release Hold"}
                    </span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DRAWER 1: Admin Hold Seats */}
      <Drawer
        open={holdDrawerOpen}
        onClose={() => setHoldDrawerOpen(false)}
        title={`Hold ${selectedSeats.length} Seat${selectedSeats.length === 1 ? "" : "s"} (Block on Website)`}
        subtitle="Marks seats as Booked on the main website immediately until you confirm or release"
      >
        <form onSubmit={handleSubmitHold} className="space-y-4">
          <div className="rounded-lg border border-purple-200 bg-purple-50/70 p-3">
            <p className="text-xs font-semibold text-purple-950">
              Seats to Hold ({selectedSeats.length}):
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-purple-900">
              {selectedSeats.map((s) => s.seatNumber).join(", ")}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Group / Party Label *
              </label>
              <Input
                required
                value={holdGroupLabel}
                onChange={(e) => setHoldGroupLabel(e.target.value)}
                placeholder="e.g. Patil Family Group (10 seats)"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Contact Person *
                </label>
                <Input
                  required
                  value={holdContactName}
                  onChange={(e) => setHoldContactName(e.target.value)}
                  placeholder="Rajesh Patil"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  WhatsApp Number *
                </label>
                <Input
                  required
                  value={holdContactPhone}
                  onChange={(e) => setHoldContactPhone(e.target.value)}
                  placeholder="9822045123"
                  className="tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Email (optional)
              </label>
              <Input
                type="email"
                value={holdContactEmail}
                onChange={(e) => setHoldContactEmail(e.target.value)}
                placeholder="customer@example.com"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Internal Note (optional)
              </label>
              <Input
                value={holdNote}
                onChange={(e) => setHoldNote(e.target.value)}
                placeholder="e.g. Advance ₹10,000 received by cash, balance by Thursday"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setHoldDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-purple-700 text-white hover:bg-purple-800"
            >
              {isPending ? "Holding..." : "Confirm Hold"}
            </Button>
          </div>
        </form>
      </Drawer>

      {/* DRAWER 2: Admin Direct Booking / Convert Hold */}
      <Drawer
        open={bookDrawerOpen}
        onClose={() => {
          setBookDrawerOpen(false);
          setConvertingHold(null);
        }}
        title={
          convertingHold
            ? `Confirm Held Seats — ${convertingHold.groupLabel}`
            : `Book ${passengers.length} Seat${passengers.length === 1 ? "" : "s"} (Admin Desk)`
        }
        subtitle="Record Cash, UPI, POS Machine, or Bank Transfer and issue official e-ticket"
      >
        <form onSubmit={handleSubmitDirectBooking} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Boarding Stop *
              </label>
              <select
                value={bookBoardingId}
                onChange={(e) => setBookBoardingId(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-foreground"
              >
                {(consoleData?.boardingStops ?? []).map((s) => (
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
                value={bookDroppingId}
                onChange={(e) => setBookDroppingId(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-foreground"
              >
                {(consoleData?.droppingStops ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Lead Contact Name *
              </label>
              <Input
                required
                value={bookCustomerName}
                onChange={(e) => setBookCustomerName(e.target.value)}
                placeholder="Rajesh Patil"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                10-Digit Mobile *
              </label>
              <Input
                required
                value={bookCustomerPhone}
                onChange={(e) => setBookCustomerPhone(e.target.value)}
                placeholder="9822045123"
                className="tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Customer Email (optional — sends e-ticket if provided)
            </label>
            <Input
              type="email"
              value={bookCustomerEmail}
              onChange={(e) => setBookCustomerEmail(e.target.value)}
              placeholder="customer@example.com"
            />
          </div>

          {/* Payment Method Pills */}
          <div className="space-y-2 rounded-lg border border-border bg-surface-raised p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Payment Mode *
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBookPaymentMethod(opt.value)}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-bold transition-colors",
                    bookPaymentMethod === opt.value
                      ? "border-[#9A0606] bg-[#9A0606] text-white"
                      : "border-border bg-surface text-foreground hover:bg-background",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Collected Amount (₹) *
                </label>
                <Input
                  required
                  type="number"
                  min={1}
                  step="1"
                  value={bookAmountRupees}
                  onChange={(e) => setBookAmountRupees(e.target.value)}
                  className="font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Receipt / UTR / POS Ref (optional)
                </label>
                <Input
                  value={bookPaymentRef}
                  onChange={(e) => setBookPaymentRef(e.target.value)}
                  placeholder="e.g. CASH-104 / UPI UTR"
                />
              </div>
            </div>
          </div>

          {/* Passengers Manifest */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Passengers ({passengers.length} seats)
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleAutoFillGroupNames}
              >
                Auto-fill Group Names
              </Button>
            </div>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {passengers.map((pax, idx) => (
                <div
                  key={pax.tripSeatId}
                  className="grid grid-cols-12 items-center gap-2 rounded-md border border-border bg-surface p-2"
                >
                  <span className="col-span-2 text-center font-mono text-xs font-bold text-[#9A0606]">
                    {pax.seatNumber}
                  </span>
                  <input
                    value={pax.passengerName}
                    onChange={(e) =>
                      setPassengers((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, passengerName: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Passenger Name"
                    className="col-span-5 h-8 rounded border border-border bg-background px-2 text-xs text-foreground"
                  />
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={pax.passengerAge}
                    onChange={(e) =>
                      setPassengers((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                passengerAge:
                                  Number.parseInt(e.target.value, 10) || 30,
                              }
                            : item,
                        ),
                      )
                    }
                    className="col-span-2 h-8 rounded border border-border bg-background px-1.5 text-xs tabular-nums text-foreground"
                  />
                  <select
                    value={pax.passengerGender}
                    onChange={(e) =>
                      setPassengers((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                passengerGender: e.target.value as
                                  | "MALE"
                                  | "FEMALE"
                                  | "OTHER",
                              }
                            : item,
                        ),
                      )
                    }
                    className="col-span-3 h-8 rounded border border-border bg-background px-1.5 text-xs text-foreground"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Note (optional)
            </label>
            <Input
              value={bookNote}
              onChange={(e) => setBookNote(e.target.value)}
              placeholder="Optional desk note"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setBookDrawerOpen(false);
                setConvertingHold(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
            >
              {isPending ? "Booking..." : "Confirm Booking"}
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
