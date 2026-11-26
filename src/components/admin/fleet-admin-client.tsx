"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  createRecurringTripsAction,
  createTripAction,
  deleteVehicleAction,
  getTripSeatsForAdminAction,
  toggleTripSeatBlockAction,
  upsertRouteAction,
  upsertVehicleAction,
} from "@/actions/admin";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  vehicleSeatLayoutSchema,
  type SeatLayoutCell,
  type VehicleSeatLayout,
} from "@/db/types";
import { buildOfficial49SeatBusLayout } from "@/lib/fleet/seat-layouts";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export interface AdminRouteRow {
  id: string;
  code: string;
  originCity: "MUMBAI" | "PUNE" | "NASHIK";
  nameEn: string;
  nameMr: string;
  descriptionEn: string;
  descriptionMr: string;
  durationHours: number;
  distanceKm: number;
  isActive: boolean;
  stops: Array<{
    stopOrder: number;
    cityName: string;
    stopNameEn: string;
    stopNameMr: string;
    templeNameEn: string | null;
    templeNameMr: string | null;
    isBoardingPoint: boolean;
    isDroppingPoint: boolean;
    offsetMinutes: number;
  }>;
}

export interface AdminVehicleRow {
  id: string;
  registrationNumber: string;
  name: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  includedRooms: number;
  packagePersonCount: number | null;
  totalSeats: number;
  amenities: string[];
  seatLayout: VehicleSeatLayout;
  status: "ACTIVE" | "DECOMMISSIONED";
  decommissionedAtIso: string | null;
  decommissionEffectiveDateIso: string | null;
}

export interface AdminTripRow {
  id: string;
  routeId: string;
  vehicleId: string;
  routeCode: string;
  routeName: string;
  vehicleName: string;
  registrationNumber: string;
  vehicleStatus: "ACTIVE" | "DECOMMISSIONED";
  departureTimeIso: string;
  arrivalTimeIso: string;
  baseFarePaise: number;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  seatCounts: {
    available: number;
    booked: number;
    held: number;
    total: number;
  };
}

interface FleetAdminClientProps {
  routes: AdminRouteRow[];
  vehicles: AdminVehicleRow[];
  trips: AdminTripRow[];
}

interface ManagedTripSeat {
  id: string;
  seatNumber: string;
  deck: "LOWER" | "UPPER";
  seatType: "SEATER" | "SLEEPER";
  rowIndex: number;
  colIndex: number;
  isLadiesOnly: boolean;
  status: "AVAILABLE" | "HELD" | "BOOKED" | "BLOCKED";
}

function buildBusSeaterLayout(): VehicleSeatLayout {
  return buildOfficial49SeatBusLayout();
}

function buildBusSleeperLayout(): VehicleSeatLayout {
  const seats: SeatLayoutCell[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col + 1;
      seats.push({
        seatNumber: `L${idx}`,
        deck: "LOWER",
        seatType: "SLEEPER",
        rowIndex: row,
        colIndex: col,
        isLadiesOnly: row === 0 && col === 0,
        fareDeltaPaise: 0,
      });
      seats.push({
        seatNumber: `U${idx}`,
        deck: "UPPER",
        seatType: "SLEEPER",
        rowIndex: row,
        colIndex: col,
        isLadiesOnly: false,
        fareDeltaPaise: 15000,
      });
    }
  }
  return {
    rows: 5,
    cols: 3,
    hasUpperDeck: true,
    aisleAfterCol: 0,
    seats,
  };
}

function buildPrivateCarLayout(seatCount: 4 | 6): VehicleSeatLayout {
  const seats: SeatLayoutCell[] = [];
  for (let i = 0; i < seatCount; i++) {
    seats.push({
      seatNumber: `C${i + 1}`,
      deck: "LOWER",
      seatType: "SEATER",
      rowIndex: Math.floor(i / 2),
      colIndex: i % 2,
      isLadiesOnly: false,
      fareDeltaPaise: 0,
    });
  }
  return {
    rows: Math.ceil(seatCount / 2),
    cols: 2,
    hasUpperDeck: false,
    aisleAfterCol: null,
    seats,
  };
}

const WEEKDAY_LABELS = [
  { val: 0, label: "Sun" },
  { val: 1, label: "Mon" },
  { val: 2, label: "Tue" },
  { val: 3, label: "Wed" },
  { val: 4, label: "Thu" },
  { val: 5, label: "Fri" },
  { val: 6, label: "Sat" },
];

export function FleetAdminClient({
  routes,
  vehicles,
  trips,
}: FleetAdminClientProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<
    "TRIPS" | "VEHICLES" | "ROUTES" | "STATIONS"
  >("TRIPS");
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Trip Drawer state (Single or Recurring)
  const [tripDrawerOpen, setTripDrawerOpen] = React.useState(false);
  const [scheduleMode, setScheduleMode] = React.useState<"SINGLE" | "RECURRING">(
    "SINGLE",
  );
  const [tripRouteId, setTripRouteId] = React.useState(routes[0]?.id ?? "");
  const [tripVehicleId, setTripVehicleId] = React.useState(
    vehicles.find((v) => v.status === "ACTIVE")?.id ?? "",
  );
  const [tripDepIst, setTripDepIst] = React.useState("2026-11-25T05:30");
  const [tripArrIst, setTripArrIst] = React.useState("2026-11-27T21:00");
  const [tripBaseFareRupees, setTripBaseFareRupees] = React.useState("2499");
  // Recurring fields
  const [recStartDate, setRecStartDate] = React.useState("2026-11-25");
  const [recDepTime, setRecDepTime] = React.useState("05:30");
  const [recDurationHours, setRecDurationHours] = React.useState("54");
  const [recDaysOfWeek, setRecDaysOfWeek] = React.useState<number[]>([5, 6]);
  const [recRepeatWeeks, setRecRepeatWeeks] = React.useState("4");

  // Trip Seat Availability Blocker Drawer state
  const [seatBlockTrip, setSeatBlockTrip] = React.useState<AdminTripRow | null>(
    null,
  );
  const [managedSeats, setManagedSeats] = React.useState<ManagedTripSeat[]>([]);
  const [seatsLoading, setSeatsLoading] = React.useState(false);

  // Vehicle Drawer state
  const [vehicleDrawerOpen, setVehicleDrawerOpen] = React.useState(false);
  const [editingVehicleId, setEditingVehicleId] = React.useState<string | null>(
    null,
  );
  const [vReg, setVReg] = React.useState("");
  const [vName, setVName] = React.useState("");
  const [vType, setVType] = React.useState<"LUXURY_BUS" | "PRIVATE_CAR">(
    "LUXURY_BUS",
  );
  const [vAc, setVAc] = React.useState<"AC" | "NON_AC">("AC");
  const [vMode, setVMode] = React.useState<"PER_SEAT" | "FULL_VEHICLE">(
    "PER_SEAT",
  );
  const [vRooms, setVRooms] = React.useState("0");
  const [vPersons, setVPersons] = React.useState("");
  const [vAmenities, setVAmenities] = React.useState(
    "Pushback Seats, Charging Port, GPS",
  );
  const [vLayoutJson, setVLayoutJson] = React.useState(() =>
    JSON.stringify(buildBusSeaterLayout(), null, 2),
  );
  const [showRawLayoutJson, setShowRawLayoutJson] = React.useState(false);

  const parsedDesignerLayout = React.useMemo(() => {
    try {
      const parsed = vehicleSeatLayoutSchema.safeParse(JSON.parse(vLayoutJson));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }, [vLayoutJson]);

  function toggleDesignerSeatLadies(seatNumber: string) {
    if (!parsedDesignerLayout) return;
    const updated: VehicleSeatLayout = {
      ...parsedDesignerLayout,
      seats: parsedDesignerLayout.seats.map((s) =>
        s.seatNumber === seatNumber ? { ...s, isLadiesOnly: !s.isLadiesOnly } : s,
      ),
    };
    setVLayoutJson(JSON.stringify(updated, null, 2));
  }

  // Route Drawer state
  const [routeDrawerOpen, setRouteDrawerOpen] = React.useState(false);
  const [editingRouteId, setEditingRouteId] = React.useState<string | null>(
    null,
  );
  const [rCode, setRCode] = React.useState("");
  const [rOrigin, setROrigin] = React.useState<"MUMBAI" | "PUNE" | "NASHIK">(
    "MUMBAI",
  );
  const [rNameEn, setRNameEn] = React.useState("");
  const [rNameMr, setRNameMr] = React.useState("");
  const [rDescEn, setRDescEn] = React.useState("");
  const [rDescMr, setRDescMr] = React.useState("");
  const [rHours, setRHours] = React.useState("48");
  const [rKm, setRKm] = React.useState("620");
  const [rActive, setRActive] = React.useState(true);
  const [rStops, setRStops] = React.useState<AdminRouteRow["stops"]>([
    {
      stopOrder: 1,
      cityName: "Mumbai",
      stopNameEn: "Dadar East — Pritam Hotel",
      stopNameMr: "दादर पूर्व — प्रीतम हॉटेल",
      templeNameEn: null,
      templeNameMr: null,
      isBoardingPoint: true,
      isDroppingPoint: false,
      offsetMinutes: 0,
    },
    {
      stopOrder: 2,
      cityName: "Morgaon",
      stopNameEn: "Shri Mayureshwar Darshan",
      stopNameMr: "श्री मयूरेश्वर दर्शन",
      templeNameEn: "Mayureshwar (Morgaon)",
      templeNameMr: "मयूरेश्वर (मोरगाव)",
      isBoardingPoint: false,
      isDroppingPoint: true,
      offsetMinutes: 270,
    },
  ]);

  const stationRows = React.useMemo(() => {
    const list: Array<{
      id: string;
      routeId: string;
      routeCode: string;
      cityName: string;
      stopNameEn: string;
      stopNameMr: string;
      roleLabel: string;
      offsetMinutes: number;
    }> = [];
    for (const r of routes) {
      for (const s of r.stops) {
        const roles: string[] = [];
        if (s.isBoardingPoint) roles.push("Boarding");
        if (s.isDroppingPoint) roles.push("Dropping");
        if (s.templeNameEn) roles.push("Temple Darshan");
        list.push({
          id: `${r.id}-${s.stopOrder}`,
          routeId: r.id,
          routeCode: r.code,
          cityName: s.cityName,
          stopNameEn: s.stopNameEn,
          stopNameMr: s.stopNameMr,
          roleLabel: roles.join(" · ") || "Transit Stop",
          offsetMinutes: s.offsetMinutes,
        });
      }
    }
    return list;
  }, [routes]);

  function openSeatBlocker(trip: AdminTripRow) {
    setFeedback(null);
    setSeatBlockTrip(trip);
    setManagedSeats([]);
    setSeatsLoading(true);
    getTripSeatsForAdminAction(trip.id).then((res) => {
      setSeatsLoading(false);
      if (res.ok) {
        setManagedSeats(res.seats);
      } else {
        setFeedback({ type: "err", text: res.error });
      }
    });
  }

  function handleToggleSeatBlock(seat: ManagedTripSeat) {
    if (!seatBlockTrip) return;
    if (seat.status === "BOOKED" || seat.status === "HELD") return;
    const block = seat.status === "AVAILABLE";
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleTripSeatBlockAction({
        tripId: seatBlockTrip.id,
        seatId: seat.id,
        block,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setManagedSeats((prev) =>
          prev.map((s) =>
            s.id === seat.id ? { ...s, status: res.status } : s,
          ),
        );
        router.refresh();
      }
    });
  }

  function openNewVehicle() {
    setEditingVehicleId(null);
    setVReg("");
    setVName("");
    setVType("LUXURY_BUS");
    setVAc("AC");
    setVMode("PER_SEAT");
    setVRooms("0");
    setVPersons("");
    setVAmenities("Pushback Seats, Charging Port, GPS");
    setVLayoutJson(JSON.stringify(buildBusSeaterLayout(), null, 2));
    setShowRawLayoutJson(false);
    setFeedback(null);
    setVehicleDrawerOpen(true);
  }

  function openEditVehicle(v: AdminVehicleRow) {
    setEditingVehicleId(v.id);
    setVReg(v.registrationNumber);
    setVName(v.name);
    setVType(v.vehicleType);
    setVAc(v.acType);
    setVMode(v.bookingMode);
    setVRooms(String(v.includedRooms));
    setVPersons(v.packagePersonCount ? String(v.packagePersonCount) : "");
    setVAmenities(v.amenities.join(", "));
    setVLayoutJson(JSON.stringify(v.seatLayout, null, 2));
    setShowRawLayoutJson(false);
    setFeedback(null);
    setVehicleDrawerOpen(true);
  }

  function openNewRoute() {
    setEditingRouteId(null);
    setRCode("");
    setROrigin("MUMBAI");
    setRNameEn("");
    setRNameMr("");
    setRDescEn("");
    setRDescMr("");
    setRHours("48");
    setRKm("620");
    setRActive(true);
    setRStops([
      {
        stopOrder: 1,
        cityName: "Mumbai",
        stopNameEn: "Dadar East",
        stopNameMr: "दादर पूर्व",
        templeNameEn: null,
        templeNameMr: null,
        isBoardingPoint: true,
        isDroppingPoint: false,
        offsetMinutes: 0,
      },
      {
        stopOrder: 2,
        cityName: "Morgaon",
        stopNameEn: "Mayureshwar Temple",
        stopNameMr: "मयूरेश्वर मंदिर",
        templeNameEn: "Mayureshwar",
        templeNameMr: "मयूरेश्वर",
        isBoardingPoint: false,
        isDroppingPoint: true,
        offsetMinutes: 270,
      },
    ]);
    setFeedback(null);
    setRouteDrawerOpen(true);
  }

  function openEditRoute(r: AdminRouteRow) {
    setEditingRouteId(r.id);
    setRCode(r.code);
    setROrigin(r.originCity);
    setRNameEn(r.nameEn);
    setRNameMr(r.nameMr);
    setRDescEn(r.descriptionEn);
    setRDescMr(r.descriptionMr);
    setRHours(String(r.durationHours));
    setRKm(String(r.distanceKm));
    setRActive(r.isActive);
    setRStops(r.stops.length > 0 ? r.stops : []);
    setFeedback(null);
    setRouteDrawerOpen(true);
  }

  function handleSaveTrip(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const fareRupees = Number.parseFloat(tripBaseFareRupees);
    if (Number.isNaN(fareRupees) || fareRupees < 1) {
      setFeedback({ type: "err", text: "Enter base fare of at least Rs. 1." });
      return;
    }

    if (scheduleMode === "RECURRING") {
      startTransition(async () => {
        const res = await createRecurringTripsAction({
          routeId: tripRouteId,
          vehicleId: tripVehicleId,
          startDateIst: recStartDate,
          departureTimeIst: recDepTime,
          durationHours: Number.parseInt(recDurationHours, 10) || 48,
          daysOfWeek: recDaysOfWeek,
          repeatWeeks: Number.parseInt(recRepeatWeeks, 10) || 2,
          baseFarePaise: Math.round(fareRupees * 100),
        });
        if (!res.ok) {
          setFeedback({ type: "err", text: res.error });
        } else {
          setFeedback({
            type: "ok",
            text: `Scheduled ${res.createdTripsCount} recurring departure(s).`,
          });
          setTripDrawerOpen(false);
          router.refresh();
        }
      });
      return;
    }

    const departureIso = new Date(`${tripDepIst}:00+05:30`).toISOString();
    const arrivalIso = new Date(`${tripArrIst}:00+05:30`).toISOString();

    startTransition(async () => {
      const res = await createTripAction({
        routeId: tripRouteId,
        vehicleId: tripVehicleId,
        departureTimeIso: departureIso,
        arrivalTimeIso: arrivalIso,
        baseFarePaise: Math.round(fareRupees * 100),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Trip scheduled with ${res.seatCount} seats materialized.`,
        });
        setTripDrawerOpen(false);
        router.refresh();
      }
    });
  }

  function handleSaveVehicle(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    let parsedLayout: unknown;
    try {
      parsedLayout = JSON.parse(vLayoutJson);
    } catch {
      setFeedback({ type: "err", text: "Seat layout JSON is malformed." });
      return;
    }
    const checkedLayout = vehicleSeatLayoutSchema.safeParse(parsedLayout);
    if (!checkedLayout.success) {
      setFeedback({
        type: "err",
        text: `Seat layout error: ${checkedLayout.error.issues[0]?.message ?? "invalid structure"}`,
      });
      return;
    }

    startTransition(async () => {
      const res = await upsertVehicleAction({
        id: editingVehicleId ?? undefined,
        registrationNumber: vReg,
        name: vName,
        vehicleType: vType,
        acType: vAc,
        bookingMode: vMode,
        includedRooms: Number.parseInt(vRooms || "0", 10) || 0,
        packagePersonCount: vPersons ? Number.parseInt(vPersons, 10) : null,
        amenities: vAmenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        seatLayout: checkedLayout.data,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({ type: "ok", text: "Vehicle saved cleanly." });
        setVehicleDrawerOpen(false);
        router.refresh();
      }
    });
  }

  function handleDeleteVehicle() {
    if (!editingVehicleId) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteVehicleAction({ vehicleId: editingVehicleId });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({ type: "ok", text: "Unused vehicle removed from fleet." });
        setVehicleDrawerOpen(false);
        router.refresh();
      }
    });
  }

  function handleSaveRoute(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertRouteAction({
        id: editingRouteId ?? undefined,
        code: rCode,
        originCity: rOrigin,
        nameEn: rNameEn,
        nameMr: rNameMr,
        descriptionEn: rDescEn,
        descriptionMr: rDescMr,
        durationHours: Number.parseInt(rHours, 10) || 24,
        distanceKm: Number.parseInt(rKm, 10) || 100,
        isActive: rActive,
        stops: rStops.map((s, idx) => ({
          ...s,
          stopOrder: idx + 1,
        })),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({ type: "ok", text: "Route and stops saved cleanly." });
        setRouteDrawerOpen(false);
        router.refresh();
      }
    });
  }

  const tripColumns: DataTableColumn<AdminTripRow>[] = [
    {
      key: "dep",
      header: "Departure (IST)",
      sortValue: (row) => row.departureTimeIso,
      render: (row) => (
        <div className="text-xs tabular-nums">
          <p className="font-semibold text-foreground">
            {formatIstDateTime(row.departureTimeIso)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {row.routeCode} · {row.routeName}
          </p>
        </div>
      ),
    },
    {
      key: "vehicle",
      header: "Vehicle",
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-foreground">{row.vehicleName}</p>
          <p className="tabular-nums text-muted-foreground">
            {row.registrationNumber}
          </p>
        </div>
      ),
    },
    {
      key: "seats",
      header: "Inventory",
      align: "right",
      render: (row) => (
        <span className="text-xs tabular-nums text-foreground">
          {row.seatCounts.available}/{row.seatCounts.total} avail
          {row.seatCounts.booked > 0 ? ` (${row.seatCounts.booked} booked)` : ""}
        </span>
      ),
    },
    {
      key: "fare",
      header: "Base Fare",
      align: "right",
      sortValue: (row) => row.baseFarePaise,
      render: (row) => (
        <span className="text-xs font-semibold tabular-nums text-foreground">
          {formatInrFromPaise(row.baseFarePaise)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge
            tone={
              row.status === "SCHEDULED"
                ? "emerald"
                : row.status === "CANCELLED"
                  ? "rose"
                  : "neutral"
            }
          >
            {row.status}
          </Badge>
          {row.status === "SCHEDULED" ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                openSeatBlocker(row);
              }}
            >
              Manage seats
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const vehicleColumns: DataTableColumn<AdminVehicleRow>[] = [
    {
      key: "reg",
      header: "Registration & Name",
      sortValue: (row) => row.registrationNumber,
      render: (row) => (
        <div>
          <p className="text-xs font-bold tabular-nums text-foreground">
            {row.registrationNumber}
          </p>
          <p className="text-xs text-text-secondary">{row.name}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Class",
      render: (row) => (
        <div className="text-xs text-muted-foreground">
          {row.vehicleType.replace("_", " ")} · {row.acType} ·{" "}
          {row.bookingMode === "FULL_VEHICLE" ? "Full Car" : "Per Seat"}
        </div>
      ),
    },
    {
      key: "cap",
      header: "Capacity",
      align: "right",
      render: (row) => (
        <span className="text-xs tabular-nums text-foreground">
          {row.totalSeats} seats
          {row.includedRooms > 0 ? ` + ${row.includedRooms} rooms` : ""}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "ACTIVE" ? "emerald" : "rose"}>
          {row.status}
        </Badge>
      ),
    },
  ];

  const routeColumns: DataTableColumn<AdminRouteRow>[] = [
    {
      key: "code",
      header: "Route",
      sortValue: (row) => row.code,
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {row.code} ({row.originCity})
          </p>
          <p className="font-semibold text-foreground">{row.nameEn}</p>
        </div>
      ),
    },
    {
      key: "stops",
      header: "Stops",
      align: "right",
      render: (row) => (
        <span className="text-xs tabular-nums text-foreground">
          {row.stops.length} stops · {row.durationHours}h · {row.distanceKm} km
        </span>
      ),
    },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <Badge tone={row.isActive ? "emerald" : "neutral"}>
          {row.isActive ? "Active" : "Paused"}
        </Badge>
      ),
    },
  ];

  const stationColumns: DataTableColumn<(typeof stationRows)[number]>[] = [
    {
      key: "city",
      header: "Station / Hub",
      sortValue: (row) => row.cityName,
      render: (row) => (
        <div>
          <p className="font-semibold text-foreground">{row.stopNameEn}</p>
          <p className="text-xs text-muted-foreground">{row.cityName}</p>
        </div>
      ),
    },
    {
      key: "route",
      header: "Assigned Route",
      sortValue: (row) => row.routeCode,
      render: (row) => (
        <span className="text-xs font-medium text-foreground">
          {row.routeCode}
        </span>
      ),
    },
    {
      key: "role",
      header: "Stop Type",
      render: (row) => (
        <span className="text-xs text-text-secondary">{row.roleLabel}</span>
      ),
    },
    {
      key: "offset",
      header: "Timing Offset",
      align: "right",
      render: (row) => (
        <span className="text-xs tabular-nums text-muted-foreground">
          +{row.offsetMinutes} min
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "TRIPS", label: `Trips (${trips.length})` },
              { key: "VEHICLES", label: `Vehicles (${vehicles.length})` },
              { key: "ROUTES", label: `Routes (${routes.length})` },
              { key: "STATIONS", label: `Stations & Hubs (${stationRows.length})` },
            ] as const
          ).map((item) => (
            <Button
              key={item.key}
              type="button"
              variant={tab === item.key ? "primary" : "secondary"}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div>
          {tab === "TRIPS" ? (
            <Button
              type="button"
              onClick={() => {
                setFeedback(null);
                setTripDrawerOpen(true);
              }}
              disabled={
                routes.length === 0 ||
                vehicles.every((v) => v.status !== "ACTIVE")
              }
            >
              Schedule trip
            </Button>
          ) : tab === "VEHICLES" ? (
            <Button type="button" onClick={openNewVehicle}>
              Add vehicle
            </Button>
          ) : tab === "ROUTES" ? (
            <Button type="button" onClick={openNewRoute}>
              Add route
            </Button>
          ) : null}
        </div>
      </div>

      {feedback &&
      !tripDrawerOpen &&
      !vehicleDrawerOpen &&
      !routeDrawerOpen &&
      !seatBlockTrip ? (
        <div
          className={
            feedback.type === "ok"
              ? "rounded-sm border border-emerald-700/35 bg-[var(--success-bg)] px-3 py-2 text-xs font-medium text-success"
              : "rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-danger"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {tab === "TRIPS" ? (
        <DataTable
          rows={trips}
          columns={tripColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search route or vehicle registration..."
          matchesSearch={(row, q) =>
            [
              row.routeCode,
              row.routeName,
              row.vehicleName,
              row.registrationNumber,
            ]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          emptyTitle="No trips scheduled"
          emptyDescription="Add a route and an active vehicle, then schedule single or recurring departures."
        />
      ) : null}

      {tab === "VEHICLES" ? (
        <DataTable
          rows={vehicles}
          columns={vehicleColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search registration or coach name..."
          matchesSearch={(row, q) =>
            [row.registrationNumber, row.name, row.vehicleType]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          onRowClick={openEditVehicle}
          emptyTitle="No vehicles in fleet"
          emptyDescription="Add a Luxury Bus or Private Car with visual seat-map configuration."
        />
      ) : null}

      {tab === "ROUTES" ? (
        <DataTable
          rows={routes}
          columns={routeColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search route code, origin city, or title..."
          matchesSearch={(row, q) =>
            [row.code, row.originCity, row.nameEn, row.nameMr]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          onRowClick={openEditRoute}
          emptyTitle="No routes configured"
          emptyDescription="Define a Yatra route with ordered temple, boarding, and dropping stops."
        />
      ) : null}

      {tab === "STATIONS" ? (
        <DataTable
          rows={stationRows}
          columns={stationColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search city, hub name, or route..."
          matchesSearch={(row, q) =>
            [row.cityName, row.stopNameEn, row.routeCode, row.roleLabel]
              .join(" ")
              .toLowerCase()
              .includes(q)
          }
          onRowClick={(row) => {
            const parent = routes.find((rt) => rt.id === row.routeId);
            if (parent) openEditRoute(parent);
          }}
          emptyTitle="No stations configured"
          emptyDescription="Boarding terminals, dropping hubs, and temple stops appear here."
        />
      ) : null}

      {/* Schedule Trip Drawer (Single + Recurring Weekly Builder) */}
      <Drawer
        open={tripDrawerOpen}
        onClose={() => setTripDrawerOpen(false)}
        title="Schedule Departure"
        subtitle="Create a single trip or generate recurring weekly departures."
      >
        <form onSubmit={handleSaveTrip} className="space-y-4">
          {feedback ? (
            <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs text-danger">
              {feedback.text}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant={scheduleMode === "SINGLE" ? "primary" : "secondary"}
              onClick={() => setScheduleMode("SINGLE")}
            >
              Single Departure
            </Button>
            <Button
              type="button"
              size="sm"
              variant={scheduleMode === "RECURRING" ? "primary" : "secondary"}
              onClick={() => setScheduleMode("RECURRING")}
            >
              Recurring Weekly
            </Button>
          </div>

          <div>
            <label
              htmlFor="trip-route"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Route
            </label>
            <select
              id="trip-route"
              value={tripRouteId}
              onChange={(e) => setTripRouteId(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {r.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="trip-vehicle"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Active Vehicle
            </label>
            <select
              id="trip-vehicle"
              value={tripVehicleId}
              onChange={(e) => setTripVehicleId(e.target.value)}
              className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
            >
              {vehicles
                .filter((v) => v.status === "ACTIVE")
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNumber} — {v.name} ({v.totalSeats} seats)
                  </option>
                ))}
            </select>
          </div>

          {scheduleMode === "SINGLE" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="trip-dep"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Departure (IST)
                </label>
                <Input
                  id="trip-dep"
                  type="datetime-local"
                  value={tripDepIst}
                  onChange={(e) => setTripDepIst(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="trip-arr"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Arrival (IST)
                </label>
                <Input
                  id="trip-arr"
                  type="datetime-local"
                  value={tripArrIst}
                  onChange={(e) => setTripArrIst(e.target.value)}
                  required
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-sm border border-border bg-surface-raised p-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-semibold text-foreground">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={recStartDate}
                    onChange={(e) => setRecStartDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-foreground">
                    Time (IST)
                  </label>
                  <Input
                    type="time"
                    value={recDepTime}
                    onChange={(e) => setRecDepTime(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-foreground">
                    Duration (h)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={240}
                    value={recDurationHours}
                    onChange={(e) => setRecDurationHours(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-foreground">
                  Operating Weekdays
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_LABELS.map((d) => {
                    const active = recDaysOfWeek.includes(d.val);
                    return (
                      <Button
                        key={d.val}
                        type="button"
                        size="sm"
                        variant={active ? "primary" : "secondary"}
                        onClick={() =>
                          setRecDaysOfWeek((prev) =>
                            active
                              ? prev.filter((x) => x !== d.val)
                              : [...prev, d.val],
                          )
                        }
                      >
                        {d.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Repeat for Weeks (1–12)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={recRepeatWeeks}
                  onChange={(e) => setRecRepeatWeeks(e.target.value)}
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="trip-fare"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Base Fare (Rs. per seat, or full-car package)
            </label>
            <Input
              id="trip-fare"
              type="number"
              min={1}
              step="1"
              value={tripBaseFareRupees}
              onChange={(e) => setTripBaseFareRupees(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending
              ? "Scheduling..."
              : scheduleMode === "RECURRING"
                ? "Generate recurring departures"
                : "Create trip & materialize seats"}
          </Button>
        </form>
      </Drawer>

      {/* Seat Availability Control Drawer */}
      <Drawer
        open={Boolean(seatBlockTrip)}
        onClose={() => setSeatBlockTrip(null)}
        title={
          seatBlockTrip
            ? `Seat Controls · ${seatBlockTrip.routeCode}`
            : "Seat Controls"
        }
        subtitle="Click an Available or Blocked seat to reserve/release offline counter quota."
      >
        {seatBlockTrip ? (
          <div className="space-y-4 text-xs">
            {feedback ? (
              <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-danger">
                {feedback.text}
              </p>
            ) : null}

            {seatsLoading ? (
              <p className="text-muted-foreground">Loading trip seats...</p>
            ) : managedSeats.length === 0 ? (
              <p className="text-muted-foreground">
                No seat records returned (database connection required to load
                live trip seat statuses).
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {managedSeats.map((s) => {
                  const locked = s.status === "BOOKED" || s.status === "HELD";
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={locked || isPending}
                      onClick={() => handleToggleSeatBlock(s)}
                      className={cn(
                        "flex min-h-[44px] flex-col items-center justify-center rounded-sm border px-2 py-1 text-xs font-semibold transition-colors",
                        s.status === "AVAILABLE" &&
                          "border-border bg-surface text-foreground hover:bg-surface-raised",
                        s.status === "BLOCKED" &&
                          "border-foreground bg-primary text-primary-foreground",
                        locked &&
                          "cursor-not-allowed border-border bg-surface-raised text-muted-foreground opacity-60",
                      )}
                    >
                      <span>{s.seatNumber}</span>
                      <span className="text-[10px] font-normal">
                        {s.status.toLowerCase()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </Drawer>

      {/* Vehicle Drawer with Visual Seat-Map Designer */}
      <Drawer
        open={vehicleDrawerOpen}
        onClose={() => setVehicleDrawerOpen(false)}
        title={editingVehicleId ? "Edit Vehicle" : "Add Vehicle"}
        subtitle="Design seat layout visually or load a coach preset."
      >
        <form onSubmit={handleSaveVehicle} className="space-y-4">
          {feedback ? (
            <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs text-danger">
              {feedback.text}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Registration Number
              </label>
              <Input
                value={vReg}
                onChange={(e) => setVReg(e.target.value)}
                placeholder="MH12AT1001"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Coach / Car Name
              </label>
              <Input
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Mayureshwar Volvo 9600"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Vehicle Type
              </label>
              <select
                value={vType}
                onChange={(e) =>
                  setVType(e.target.value as "LUXURY_BUS" | "PRIVATE_CAR")
                }
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="LUXURY_BUS">Luxury Bus</option>
                <option value="PRIVATE_CAR">Private Car</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Cooling
              </label>
              <select
                value={vAc}
                onChange={(e) => setVAc(e.target.value as "AC" | "NON_AC")}
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="AC">AC</option>
                <option value="NON_AC">Non-AC</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Booking Mode
              </label>
              <select
                value={vMode}
                onChange={(e) =>
                  setVMode(e.target.value as "PER_SEAT" | "FULL_VEHICLE")
                }
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="PER_SEAT">Per Seat</option>
                <option value="FULL_VEHICLE">Full Vehicle</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Included Hotel Rooms
              </label>
              <Input
                type="number"
                min={0}
                max={20}
                value={vRooms}
                onChange={(e) => setVRooms(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Package Persons (Private Car)
              </label>
              <Input
                type="number"
                min={1}
                max={60}
                value={vPersons}
                onChange={(e) => setVPersons(e.target.value)}
                placeholder="Optional (e.g. 4 or 6)"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Amenities (comma separated)
            </label>
            <Input
              value={vAmenities}
              onChange={(e) => setVAmenities(e.target.value)}
            />
          </div>

          <div className="space-y-3 rounded-sm border border-border bg-surface-raised p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Seat Layout Designer
              </span>
              <div className="flex flex-wrap gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setVLayoutJson(JSON.stringify(buildBusSeaterLayout(), null, 2))
                  }
                >
                  Official 2x2 Bus (49)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setVLayoutJson(
                      JSON.stringify(buildBusSleeperLayout(), null, 2),
                    )
                  }
                >
                  2+1 Sleeper
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setVLayoutJson(
                      JSON.stringify(buildPrivateCarLayout(4), null, 2),
                    )
                  }
                >
                  Car (4)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setVLayoutJson(
                      JSON.stringify(buildPrivateCarLayout(6), null, 2),
                    )
                  }
                >
                  SUV (6)
                </Button>
              </div>
            </div>

            {parsedDesignerLayout ? (
              <div className="space-y-2">
                <p className="text-[11px] text-muted-foreground">
                  Click any seat below to toggle <strong>Ladies Only</strong>{" "}
                  quota ({parsedDesignerLayout.seats.length} total seats ·{" "}
                  {parsedDesignerLayout.rows} rows × {parsedDesignerLayout.cols}{" "}
                  cols):
                </p>
                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${parsedDesignerLayout.cols}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from(
                    {
                      length:
                        parsedDesignerLayout.rows * parsedDesignerLayout.cols,
                    },
                    (_, cellIdx) => {
                      const r = Math.floor(cellIdx / parsedDesignerLayout.cols);
                      const c = cellIdx % parsedDesignerLayout.cols;
                      const seat = parsedDesignerLayout.seats.find(
                        (s) =>
                          s.deck === "LOWER" &&
                          s.rowIndex === r &&
                          s.colIndex === c,
                      );
                      if (!seat) {
                        return (
                          <div
                            key={`aisle-${r}-${c}`}
                            aria-hidden="true"
                            className="flex items-center justify-center text-[10px] text-muted-foreground/40"
                          >
                            ·
                          </div>
                        );
                      }
                      return (
                        <button
                          key={seat.seatNumber}
                          type="button"
                          onClick={() =>
                            toggleDesignerSeatLadies(seat.seatNumber)
                          }
                          className={cn(
                            "rounded-sm border px-2 py-1.5 text-[11px] font-semibold transition-colors",
                            seat.isLadiesOnly
                              ? "border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "border-border bg-surface text-foreground hover:bg-surface-raised",
                          )}
                        >
                          {seat.seatNumber}
                          {seat.isLadiesOnly ? " (L)" : ""}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShowRawLayoutJson((p) => !p)}
              className="text-xs font-medium text-text-secondary hover:text-foreground"
            >
              {showRawLayoutJson ? "Hide raw JSON" : "Edit raw layout JSON"}
            </button>

            {showRawLayoutJson ? (
              <textarea
                rows={7}
                value={vLayoutJson}
                onChange={(e) => setVLayoutJson(e.target.value)}
                className="w-full rounded-sm border border-border bg-surface p-2 text-xs text-foreground"
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save vehicle"}
            </Button>
            {editingVehicleId ? (
              <Button
                type="button"
                variant="destructive"
                disabled={isPending}
                onClick={handleDeleteVehicle}
                className="w-full"
              >
                Delete unused vehicle
              </Button>
            ) : null}
          </div>
        </form>
      </Drawer>

      {/* Route & Stops Drawer */}
      <Drawer
        open={routeDrawerOpen}
        onClose={() => setRouteDrawerOpen(false)}
        title={editingRouteId ? "Edit Route & Stops" : "Add Route & Stops"}
        subtitle="At least two stops with one boarding point and one dropping point are required."
      >
        <form onSubmit={handleSaveRoute} className="space-y-4">
          {feedback ? (
            <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs text-danger">
              {feedback.text}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Route Code
              </label>
              <Input
                value={rCode}
                onChange={(e) => setRCode(e.target.value)}
                placeholder="MUM-ASHTA-01"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Origin City
              </label>
              <select
                value={rOrigin}
                onChange={(e) =>
                  setROrigin(e.target.value as "MUMBAI" | "PUNE" | "NASHIK")
                }
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="MUMBAI">MUMBAI</option>
                <option value="PUNE">PUNE</option>
                <option value="NASHIK">NASHIK</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Route Title (English)
              </label>
              <Input
                value={rNameEn}
                onChange={(e) => setRNameEn(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Route Title (Marathi)
              </label>
              <Input
                value={rNameMr}
                onChange={(e) => setRNameMr(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Description (English)
              </label>
              <Input
                value={rDescEn}
                onChange={(e) => setRDescEn(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Description (Marathi)
              </label>
              <Input
                value={rDescMr}
                onChange={(e) => setRDescMr(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Duration (Hours)
              </label>
              <Input
                type="number"
                min={1}
                value={rHours}
                onChange={(e) => setRHours(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Distance (km)
              </label>
              <Input
                type="number"
                min={1}
                value={rKm}
                onChange={(e) => setRKm(e.target.value)}
                required
              />
            </div>
            <label className="flex min-h-[44px] items-center gap-2 pt-5 text-xs font-semibold text-foreground">
              <input
                type="checkbox"
                checked={rActive}
                onChange={(e) => setRActive(e.target.checked)}
              />
              Route active
            </label>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Ordered Route Stops ({rStops.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setRStops((prev) => [
                    ...prev,
                    {
                      stopOrder: prev.length + 1,
                      cityName: "",
                      stopNameEn: "",
                      stopNameMr: "",
                      templeNameEn: null,
                      templeNameMr: null,
                      isBoardingPoint: false,
                      isDroppingPoint: true,
                      offsetMinutes:
                        (prev[prev.length - 1]?.offsetMinutes ?? 0) + 90,
                    },
                  ])
                }
              >
                Add stop
              </Button>
            </div>

            <div className="space-y-2">
              {rStops.map((stop, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-sm border border-border bg-surface-raised p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">
                      Stop #{idx + 1}
                    </span>
                    {rStops.length > 2 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setRStops((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="City"
                      value={stop.cityName}
                      onChange={(e) =>
                        setRStops((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, cityName: e.target.value } : s,
                          ),
                        )
                      }
                    />
                    <Input
                      type="number"
                      placeholder="Offset mins"
                      value={stop.offsetMinutes}
                      onChange={(e) =>
                        setRStops((prev) =>
                          prev.map((s, i) =>
                            i === idx
                              ? {
                                  ...s,
                                  offsetMinutes:
                                    Number.parseInt(e.target.value, 10) || 0,
                                }
                              : s,
                          ),
                        )
                      }
                    />
                    <Input
                      placeholder="Stop Name (EN)"
                      value={stop.stopNameEn}
                      onChange={(e) =>
                        setRStops((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, stopNameEn: e.target.value } : s,
                          ),
                        )
                      }
                    />
                    <Input
                      placeholder="Stop Name (MR)"
                      value={stop.stopNameMr}
                      onChange={(e) =>
                        setRStops((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, stopNameMr: e.target.value } : s,
                          ),
                        )
                      }
                    />
                    <Input
                      placeholder="Temple Name (optional)"
                      value={stop.templeNameEn ?? ""}
                      onChange={(e) =>
                        setRStops((prev) =>
                          prev.map((s, i) =>
                            i === idx
                              ? { ...s, templeNameEn: e.target.value || null }
                              : s,
                          ),
                        )
                      }
                    />
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={stop.isBoardingPoint}
                          onChange={(e) =>
                            setRStops((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? { ...s, isBoardingPoint: e.target.checked }
                                  : s,
                              ),
                            )
                          }
                        />
                        Board
                      </label>
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={stop.isDroppingPoint}
                          onChange={(e) =>
                            setRStops((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? { ...s, isDroppingPoint: e.target.checked }
                                  : s,
                              ),
                            )
                          }
                        />
                        Drop
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Saving..." : "Save route & stops"}
          </Button>
        </form>
      </Drawer>
    </div>
  );
}
