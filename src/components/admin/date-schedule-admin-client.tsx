"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bus,
  CalendarPlus,
  CheckCircle2,
  Download,
  IndianRupee,
  Megaphone,
  Printer,
  Search,
  Users,
} from "lucide-react";
import {
  getTripSeatsForAdminAction,
  seedUpcomingFridaysAction,
  toggleTripSeatBlockAction,
} from "@/actions/admin";
import {
  BusDispatchDrawer,
  type DispatchChannelStatus,
} from "@/components/admin/bus-dispatch-drawer";
import {
  DepartureCalendar,
  type CalendarDateSlot,
} from "@/components/shared/departure-calendar";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  AdminDateManifestPassenger,
  AdminDateTripItem,
} from "@/lib/admin/queries";
import { groupManifestRowsByBooking } from "@/lib/notifications/bus-dispatch";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

interface DateScheduleAdminClientProps {
  todayDateKey: string;
  trips: AdminDateTripItem[];
  passengers: AdminDateManifestPassenger[];
  channelStatus?: DispatchChannelStatus;
}

interface SeatInspectorItem {
  id: string;
  seatNumber: string;
  deck: string;
  status: string;
  isLadiesOnly: boolean;
}

function statusTone(status: string) {
  if (status === "CONFIRMED") return "emerald" as const;
  if (status === "PENDING_PAYMENT") return "amber" as const;
  return "rose" as const;
}

export function DateScheduleAdminClient({
  todayDateKey,
  trips,
  passengers,
  channelStatus,
}: DateScheduleAdminClientProps) {
  const router = useRouter();
  const [showPastDates, setShowPastDates] = React.useState(false);
  const [selectedTripFilter, setSelectedTripFilter] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<string>("CONFIRMED");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  // Seat map inspector drawer state
  const [inspectTrip, setInspectTrip] = React.useState<AdminDateTripItem | null>(
    null,
  );
  const [inspectSeats, setInspectSeats] = React.useState<SeatInspectorItem[]>([]);
  const [loadingSeats, setLoadingSeats] = React.useState(false);

  // Personalized Bus Dispatch Broadcast drawer state
  const [broadcastTrip, setBroadcastTrip] =
    React.useState<AdminDateTripItem | null>(null);

  const broadcastRecipients = React.useMemo(() => {
    if (!broadcastTrip) return [];
    const tripRows = passengers.filter(
      (p) => p.tripId === broadcastTrip.tripId,
    );
    return groupManifestRowsByBooking(tripRows);
  }, [broadcastTrip, passengers]);

  const visibleTrips = React.useMemo(() => {
    return showPastDates
      ? trips
      : trips.filter((t) => t.dateKey >= todayDateKey);
  }, [trips, showPastDates, todayDateKey]);

  const calendarSlots = React.useMemo<CalendarDateSlot[]>(() => {
    const byDate = new Map<
      string,
      { booked: number; total: number; trips: number }
    >();
    for (const t of visibleTrips) {
      const prev = byDate.get(t.dateKey) ?? { booked: 0, total: 0, trips: 0 };
      prev.booked += t.bookedSeats;
      prev.total += t.totalSeats;
      prev.trips += 1;
      byDate.set(t.dateKey, prev);
    }

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, agg]) => ({
        dateKey,
        badge: `${agg.booked}/${agg.total}`,
        isSoldOut: agg.total > 0 && agg.booked >= agg.total,
        hasActivity: agg.booked > 0,
      }));
  }, [visibleTrips]);

  const [selectedDateKey, setSelectedDateKey] = React.useState<string | null>(
    () => {
      const nextUpcoming = trips.find((t) => t.dateKey >= todayDateKey)?.dateKey;
      return nextUpcoming ?? trips[0]?.dateKey ?? null;
    },
  );

  React.useEffect(() => {
    if (
      calendarSlots.length > 0 &&
      (!selectedDateKey || !calendarSlots.some((s) => s.dateKey === selectedDateKey))
    ) {
      setSelectedDateKey(calendarSlots[0]!.dateKey);
    }
  }, [calendarSlots, selectedDateKey]);

  React.useEffect(() => {
    setSelectedTripFilter("ALL");
  }, [selectedDateKey]);

  const dateTrips = React.useMemo(() => {
    if (!selectedDateKey) return [];
    return trips.filter((t) => t.dateKey === selectedDateKey);
  }, [trips, selectedDateKey]);

  const dateSummary = React.useMemo(() => {
    let totalSeats = 0;
    let bookedSeats = 0;
    let heldSeats = 0;
    let revenuePaise = 0;
    let brokerCommissionPaise = 0;
    let confirmedBookings = 0;
    let pendingBookings = 0;

    for (const t of dateTrips) {
      totalSeats += t.totalSeats;
      bookedSeats += t.bookedSeats;
      heldSeats += t.heldSeats;
      revenuePaise += t.confirmedRevenuePaise;
      brokerCommissionPaise += t.brokerCommissionPaise;
      confirmedBookings += t.confirmedBookingsCount;
      pendingBookings += t.pendingBookingsCount;
    }

    const occupancyPct =
      totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0;

    return {
      busCount: dateTrips.length,
      totalSeats,
      bookedSeats,
      heldSeats,
      occupancyPct,
      revenuePaise,
      brokerCommissionPaise,
      confirmedBookings,
      pendingBookings,
    };
  }, [dateTrips]);

  const filteredPassengers = React.useMemo(() => {
    if (!selectedDateKey) return [];
    const q = searchQuery.trim().toLowerCase();
    return passengers.filter((p) => {
      if (p.dateKey !== selectedDateKey) return false;
      if (selectedTripFilter !== "ALL" && p.tripId !== selectedTripFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && p.bookingStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        p.seatNumber,
        p.passengerName,
        p.customerName,
        p.customerPhone,
        p.boardingStopName,
        p.droppingStopName,
        p.routeCode,
        p.vehicleName,
        p.brokerAgencyName ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [
    passengers,
    selectedDateKey,
    selectedTripFilter,
    statusFilter,
    searchQuery,
  ]);

  function handleScheduleFridays(weeks: number) {
    setFeedback(null);
    startTransition(async () => {
      const res = await seedUpcomingFridaysAction(weeks);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setFeedback({
        type: "ok",
        text:
          res.tripsCreated > 0
            ? `Scheduled ${res.tripsCreated} new Friday departures across the next ${weeks} weeks.`
            : `All Friday departures for the next ${weeks} weeks are already scheduled.`,
      });
      router.refresh();
    });
  }

  async function openSeatInspector(trip: AdminDateTripItem) {
    setInspectTrip(trip);
    setLoadingSeats(true);
    try {
      const res = await getTripSeatsForAdminAction(trip.tripId);
      if (res.ok) {
        setInspectSeats(res.seats);
      } else {
        setInspectSeats([]);
      }
    } finally {
      setLoadingSeats(false);
    }
  }

  function handleToggleBlockSeat(seat: SeatInspectorItem) {
    if (!inspectTrip) return;
    if (seat.status !== "AVAILABLE" && seat.status !== "BLOCKED") return;
    const nextAction = seat.status === "AVAILABLE" ? "BLOCK" : "UNBLOCK";
    startTransition(async () => {
      const res = await toggleTripSeatBlockAction({
        tripId: inspectTrip.tripId,
        seatId: seat.id,
        action: nextAction,
      });
      if (res.ok) {
        setInspectSeats((prev) =>
          prev.map((s) =>
            s.id === seat.id ? { ...s, status: res.status } : s,
          ),
        );
        router.refresh();
      }
    });
  }

  function handleExportCsv() {
    if (!selectedDateKey) return;
    const header = [
      "Departure Date",
      "Route",
      "Bus",
      "Seat",
      "Passenger Name",
      "Age",
      "Gender",
      "Phone",
      "Boarding Point",
      "Dropping Point",
      "Channel / Broker",
      "Status",
      "Seat Fare (INR)",
      "Payment Ref",
    ];
    const lines = [header.join(",")];
    for (const p of filteredPassengers) {
      const row = [
        formatIstDate(p.departureTimeIso),
        p.routeCode,
        p.vehicleName,
        p.seatNumber,
        p.passengerName,
        String(p.passengerAge || ""),
        p.passengerGender,
        p.customerPhone,
        p.boardingStopName,
        p.droppingStopName,
        p.channel === "BROKER_PORTAL"
          ? `Broker: ${p.brokerAgencyName ?? "Partner"}`
          : p.channel === "ADMIN_DESK"
            ? "Admin Desk"
            : "Direct Website",
        p.bookingStatus,
        (p.farePaise / 100).toFixed(2),
        p.gatewayPaymentId ?? p.paymentStatus,
      ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`);
      lines.push(row.join(","));
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ajinkya-manifest-${selectedDateKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const selectedDateLabel = selectedDateKey
    ? formatIstDate(`${selectedDateKey}T05:30:00.000+05:30`)
    : "Select a Departure Date";

  return (
    <div className="space-y-5">
      {/* Compact Action Bar (Title lives in AdminShell header) */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setShowPastDates((prev) => !prev)}
        >
          {showPastDates ? "Showing Past + Upcoming" : "Include Past Dates"}
        </Button>
        <Button
          type="button"
          disabled={isPending}
          onClick={() => handleScheduleFridays(8)}
          className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          <span>
            {isPending ? "Scheduling..." : "Schedule Next 8 Fridays"}
          </span>
        </Button>
      </div>

      {feedback ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Interactive Date Calendar */}
        <div className="space-y-4 xl:col-span-4">
          <DepartureCalendar
            dates={calendarSlots}
            selectedDateKey={selectedDateKey}
            onSelectDate={setSelectedDateKey}
            title="Select Departure Date"
            subtitle="Numbers under each date show Booked / Total seats."
            variant="themed"
          />

          <Card>
            <CardContent className="space-y-2.5 p-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Quick Tips</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  Green dots mark Fridays that already have confirmed
                  passengers.
                </li>
                <li>
                  Click any bus card on the right to filter the passenger
                  manifest to that single coach, or inspect/block individual
                  seats.
                </li>
                <li>
                  Need a custom non-Friday special bus? Add it under{" "}
                  <Link
                    href="/admin/fleet"
                    className="font-semibold text-foreground underline"
                  >
                    Fleet &amp; Routes
                  </Link>
                  .
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Right: Complete Date Data */}
        <div className="space-y-5 xl:col-span-8">
          {/* Date Summary Header + KPIs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Selected Travel Date
              </p>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                {selectedDateLabel}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={filteredPassengers.length === 0}
                onClick={handleExportCsv}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Export Date CSV</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print Manifest</span>
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Bus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Departing Buses</span>
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground">
                  {dateSummary.busCount}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {dateSummary.totalSeats} total seats
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Seats Booked</span>
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground">
                  {dateSummary.bookedSeats}
                  <span className="text-sm font-medium text-muted-foreground">
                    {" "}
                    / {dateSummary.totalSeats}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {dateSummary.occupancyPct}% filled
                  {dateSummary.heldSeats > 0
                    ? ` · ${dateSummary.heldSeats} held`
                    : ""}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Date Revenue</span>
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground">
                  {formatInrFromPaise(dateSummary.revenuePaise)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {dateSummary.confirmedBookings} confirmed ·{" "}
                  {dateSummary.pendingBookings} pending
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Broker Commission
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground">
                  {formatInrFromPaise(dateSummary.brokerCommissionPaise)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Route split / ledger total
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Departing Bus Cards for Selected Date */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Buses &amp; Routes on {selectedDateLabel}
              </h4>
              {selectedTripFilter !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setSelectedTripFilter("ALL")}
                  className="cursor-pointer text-xs font-semibold text-[#9A0606] underline"
                >
                  Show all buses on this date
                </button>
              ) : null}
            </div>

            {dateTrips.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  No departures scheduled for this date. Click{" "}
                  <strong className="text-foreground">
                    Schedule Next 8 Fridays
                  </strong>{" "}
                  above to publish upcoming Friday trips automatically.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {dateTrips.map((trip) => {
                  const isFocused = selectedTripFilter === trip.tripId;
                  const pct =
                    trip.totalSeats > 0
                      ? Math.round((trip.bookedSeats / trip.totalSeats) * 100)
                      : 0;
                  return (
                    <div
                      key={trip.tripId}
                      className={cn(
                        "rounded-xl border bg-surface p-4 transition-colors",
                        isFocused
                          ? "border-[#9A0606] ring-1 ring-[#9A0606]"
                          : "border-border hover:border-foreground/30",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="emerald">{trip.routeCode}</Badge>
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-foreground">
                            {trip.routeName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {trip.vehicleName}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="text-sm font-bold text-foreground">
                            {formatInrFromPaise(trip.confirmedRevenuePaise)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Base {formatInrFromPaise(trip.baseFarePaise)}
                          </p>
                        </div>
                      </div>

                      {/* Occupancy Progress Bar */}
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="font-semibold text-foreground">
                            {trip.bookedSeats} booked · {trip.availableSeats}{" "}
                            open
                            {trip.blockedSeats > 0
                              ? ` · ${trip.blockedSeats} blocked`
                              : ""}
                          </span>
                          <span className="font-semibold text-muted-foreground">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-raised">
                          <div
                            className="h-full rounded-full bg-[#9A0606] transition-all"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={isFocused ? "primary" : "secondary"}
                          onClick={() =>
                            setSelectedTripFilter(
                              isFocused ? "ALL" : trip.tripId,
                            )
                          }
                        >
                          {isFocused ? "Filtered Manifest" : "Filter Manifest"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void openSeatInspector(trip)}
                        >
                          Inspect / Block Seats
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setBroadcastTrip(trip)}
                          className="bg-[#9A0606] text-white hover:bg-[#7D0505]"
                        >
                          <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Broadcast Bus Details</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Complete Passenger Manifest Table for Selected Date */}
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-bold text-foreground">
                    Passenger Manifest ({filteredPassengers.length})
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Complete seat, pickup point, contact, and broker breakdown
                    for {selectedDateLabel}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search seat, name, phone, pickup..."
                      className="h-9 w-56 rounded-lg border border-border bg-background pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]"
                    />
                  </div>
                  <select
                    aria-label="Filter booking status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground"
                  >
                    <option value="CONFIRMED">Confirmed Only</option>
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING_PAYMENT">Pending Payment</option>
                    <option value="CANCELLED_BY_USER">Cancelled</option>
                  </select>
                </div>
              </div>

              {filteredPassengers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  No passengers match this date and filter yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-surface-raised text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="px-3 py-2.5">Seat</th>
                        <th className="px-3 py-2.5">Passenger</th>
                        <th className="px-3 py-2.5">Pickup / Drop</th>
                        <th className="px-3 py-2.5">Route &amp; Bus</th>
                        <th className="px-3 py-2.5">Channel</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Fare</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredPassengers.map((p) => (
                        <tr
                          key={p.id}
                          className="transition-colors hover:bg-surface-raised/60"
                        >
                          <td className="px-3 py-2.5 font-mono text-sm font-bold tabular-nums text-foreground">
                            {p.seatNumber}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-foreground">
                              {p.passengerName}
                            </p>
                            <p className="tabular-nums text-muted-foreground">
                              {p.passengerAge > 0
                                ? `${p.passengerAge}y · ${p.passengerGender} · `
                                : ""}
                              {p.customerPhone}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-medium text-foreground">
                              {p.boardingStopName}
                            </p>
                            <p className="text-muted-foreground">
                              Drop: {p.droppingStopName}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-foreground">
                              {p.routeCode}
                            </p>
                            <p className="text-muted-foreground">
                              {p.vehicleName}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            {p.channel === "BROKER_PORTAL" ? (
                              <div>
                                <p className="font-semibold text-foreground">
                                  {p.brokerAgencyName ?? "Partner Agent"}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  Broker
                                </p>
                              </div>
                            ) : p.channel === "ADMIN_DESK" ? (
                              <span className="font-semibold text-[#9A0606]">
                                Admin Desk
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                Direct Web
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge tone={statusTone(p.bookingStatus)}>
                              {p.bookingStatus.replaceAll("_", " ")}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-foreground">
                            {formatInrFromPaise(p.farePaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Personalized Bus Dispatch Broadcaster Drawer */}
      <BusDispatchDrawer
        open={Boolean(broadcastTrip)}
        onClose={() => setBroadcastTrip(null)}
        trip={
          broadcastTrip
            ? {
                tripId: broadcastTrip.tripId,
                routeName: broadcastTrip.routeName,
                routeCode: broadcastTrip.routeCode,
                vehicleName: broadcastTrip.vehicleName,
                departureTimeIso: broadcastTrip.departureTimeIso,
              }
            : null
        }
        recipients={broadcastRecipients}
        channelStatus={channelStatus}
      />

      {/* Live Seat Inspector & Admin Block/Unblock Drawer */}
      <Drawer
        open={Boolean(inspectTrip)}
        onClose={() => setInspectTrip(null)}
        title={
          inspectTrip
            ? `${inspectTrip.routeCode} · ${formatIstDateTime(inspectTrip.departureTimeIso)}`
            : "Bus Seat Map"
        }
        subtitle={
          inspectTrip
            ? `${inspectTrip.vehicleName} — Click any Available or Blocked seat to toggle office hold.`
            : undefined
        }
      >
        {loadingSeats ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Loading live bus seat map...
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs border border-emerald-500/40 bg-emerald-500/15" />
                Available (click to block)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-[#9A0606]" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs border border-amber-500/40 bg-amber-500/20" />
                Held
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-zinc-500" />
                Office Blocked (click to unblock)
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
              {inspectSeats.map((seat) => {
                const interactive =
                  seat.status === "AVAILABLE" || seat.status === "BLOCKED";
                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={!interactive || isPending}
                    onClick={() => handleToggleBlockSeat(seat)}
                    title={`Seat ${seat.seatNumber} — ${seat.status}`}
                    className={cn(
                      "flex h-11 flex-col items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors",
                      seat.status === "AVAILABLE" &&
                        "cursor-pointer border-emerald-500/40 bg-emerald-500/10 text-foreground hover:border-emerald-600",
                      seat.status === "BOOKED" &&
                        "cursor-not-allowed border-[#9A0606] bg-[#9A0606] text-white",
                      seat.status === "HELD" &&
                        "cursor-not-allowed border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200",
                      seat.status === "BLOCKED" &&
                        "cursor-pointer border-zinc-500 bg-zinc-500 text-white hover:bg-zinc-600",
                    )}
                  >
                    <span>{seat.seatNumber}</span>
                    <span className="text-[9px] font-medium opacity-80">
                      {seat.status.slice(0, 4)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
