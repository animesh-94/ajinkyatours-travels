import { and, eq, gte, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import {
  bookings,
  routes,
  seatHolds,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { SITE_CONFIG } from "@/config/site";
import {
  ADMIN_FRONT_QUOTA_TOKEN,
  isDefaultAdminFrontQuotaSeat,
} from "@/lib/fleet/seat-layouts";
import { getUpcomingFridaysIst, toIstDateKey } from "@/lib/time";

export interface FridaySchedulePlan {
  routeCode: string;
  reg: string;
  baseFarePaise: number;
  durationHours: number;
  cadence: "EVERY_FRIDAY" | "MONTHLY_FIRST_FRIDAY";
}

export const OFFICIAL_FRIDAY_PLANS: readonly FridaySchedulePlan[] = [
  // Route 1: Ashtavinayak – Jejuri – Prati Balaji (3 Days — Every Friday)
  {
    routeCode: "MUM-ASHTA-01",
    reg: "MH12AT1001",
    baseFarePaise: 600000, // ₹6,000 AC Bus + Non-AC Room
    durationHours: 60,
    cadence: "EVERY_FRIDAY",
  },
  {
    routeCode: "MUM-ASHTA-01",
    reg: "MH12AT2002",
    baseFarePaise: 650000, // ₹6,500 AC Bus + AC Room
    durationHours: 60,
    cadence: "EVERY_FRIDAY",
  },
  // Route 2: Shastrokta Ashtavinayak (3 Days — Every Friday)
  {
    routeCode: "MUM-SHASTROKTA-01",
    reg: "MH12AT1001",
    baseFarePaise: 700000, // ₹7,000 AC Bus + Non-AC Room
    durationHours: 60,
    cadence: "EVERY_FRIDAY",
  },
  {
    routeCode: "MUM-SHASTROKTA-01",
    reg: "MH12AT2002",
    baseFarePaise: 750000, // ₹7,500 AC Bus + AC Room
    durationHours: 60,
    cadence: "EVERY_FRIDAY",
  },
  // Route 3: Ashtavinayak (2 Days — Monthly)
  {
    routeCode: "MUM-ASHTA-2D",
    reg: "MH12AT1001",
    baseFarePaise: 470000, // ₹4,700 AC Bus + Non-AC Room
    durationHours: 40,
    cadence: "MONTHLY_FIRST_FRIDAY",
  },
  {
    routeCode: "MUM-ASHTA-2D",
    reg: "MH12AT2002",
    baseFarePaise: 490000, // ₹4,900 AC Bus + AC Room
    durationHours: 40,
    cadence: "MONTHLY_FIRST_FRIDAY",
  },
] as const;

export async function ensureUpcomingFridayTrips(
  db: Database,
  options?: { weeksCount?: number; now?: Date },
): Promise<{ tripsCreated: number; fridaysCovered: string[] }> {
  const weeksCount = Math.max(1, Math.min(24, options?.weeksCount ?? 8));
  const now = options?.now ?? new Date();
  const fridays = getUpcomingFridaysIst(weeksCount, now);
  if (fridays.length === 0) {
    return { tripsCreated: 0, fridaysCovered: [] };
  }

  const routeCodes = Array.from(
    new Set(OFFICIAL_FRIDAY_PLANS.map((p) => p.routeCode)),
  );
  const regNumbers = Array.from(
    new Set(OFFICIAL_FRIDAY_PLANS.map((p) => p.reg)),
  );

  const [routeRows, vehicleRows, existingTrips] = await Promise.all([
    db
      .select({ id: routes.id, code: routes.code })
      .from(routes)
      .where(inArray(routes.code, routeCodes)),
    db
      .select()
      .from(vehicles)
      .where(inArray(vehicles.registrationNumber, regNumbers)),
    db
      .select({
        id: trips.id,
        routeId: trips.routeId,
        vehicleId: trips.vehicleId,
        departureTime: trips.departureTime,
      })
      .from(trips)
      .where(and(eq(trips.status, "SCHEDULED"), gte(trips.departureTime, now))),
  ]);

  // Safely archive/remove any unbooked legacy non-Friday trips from old relative-day seeds
  const weekdayFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_CONFIG.timezone,
    weekday: "short",
  });
  const nonFridayIds = existingTrips
    .filter((t) => weekdayFmt.format(t.departureTime) !== "Fri")
    .map((t) => t.id);

  if (nonFridayIds.length > 0) {
    const [allBookingRows, confirmedBookingRows, heldTripRows] =
      await Promise.all([
        db
          .select({ tripId: bookings.tripId })
          .from(bookings)
          .where(inArray(bookings.tripId, nonFridayIds)),
        db
          .select({ tripId: bookings.tripId })
          .from(bookings)
          .where(
            and(
              inArray(bookings.tripId, nonFridayIds),
              eq(bookings.status, "CONFIRMED"),
            ),
          ),
        db
          .select({ tripId: seatHolds.tripId })
          .from(seatHolds)
          .where(inArray(seatHolds.tripId, nonFridayIds)),
      ]);
    const anyBookingIds = new Set(allBookingRows.map((r) => r.tripId));
    const confirmedBookingIds = new Set(
      confirmedBookingRows.map((r) => r.tripId),
    );
    const heldIds = new Set(heldTripRows.map((r) => r.tripId));

    const deletableIds = nonFridayIds.filter(
      (id) => !anyBookingIds.has(id) && !heldIds.has(id),
    );
    const cancellableIds = nonFridayIds.filter(
      (id) =>
        !confirmedBookingIds.has(id) &&
        (anyBookingIds.has(id) || heldIds.has(id)),
    );

    if (deletableIds.length > 0) {
      await db.delete(trips).where(inArray(trips.id, deletableIds));
    }
    if (cancellableIds.length > 0) {
      await db
        .update(trips)
        .set({ status: "CANCELLED", updatedAt: now })
        .where(inArray(trips.id, cancellableIds));
    }
  }

  const routeByCode = new Map(routeRows.map((r) => [r.code, r.id]));
  const vehicleByReg = new Map(
    vehicleRows.map((v) => [v.registrationNumber, v]),
  );

  const existingKeys = new Set(
    existingTrips.map(
      (t) => `${t.routeId}|${t.vehicleId}|${toIstDateKey(t.departureTime)}`,
    ),
  );

  // Pick one Friday per calendar month for MONTHLY_FIRST_FRIDAY plans
  const seenMonths = new Set<string>();
  const monthlyFridays: Date[] = [];
  for (const fri of fridays) {
    const monthKey = toIstDateKey(fri).slice(0, 7); // YYYY-MM
    if (!seenMonths.has(monthKey)) {
      seenMonths.add(monthKey);
      monthlyFridays.push(fri);
    }
  }

  let tripsCreated = 0;

  for (const plan of OFFICIAL_FRIDAY_PLANS) {
    const routeId = routeByCode.get(plan.routeCode);
    const vehicle = vehicleByReg.get(plan.reg);
    if (!routeId || !vehicle || vehicle.status !== "ACTIVE") continue;

    const targetDates =
      plan.cadence === "EVERY_FRIDAY" ? fridays : monthlyFridays;

    for (const departureTime of targetDates) {
      const dateKey = toIstDateKey(departureTime);
      const dedupKey = `${routeId}|${vehicle.id}|${dateKey}`;
      if (existingKeys.has(dedupKey)) continue;

      const arrivalTime = new Date(
        departureTime.getTime() + plan.durationHours * 60 * 60 * 1000,
      );

      const [createdTrip] = await db
        .insert(trips)
        .values({
          routeId,
          vehicleId: vehicle.id,
          departureTime,
          arrivalTime,
          baseFarePaise: plan.baseFarePaise,
          status: "SCHEDULED",
        })
        .returning({ id: trips.id });

      if (!createdTrip) continue;

      await db.insert(tripSeats).values(
        vehicle.seatLayout.seats.map((cell) => {
          const isAdminQuota = isDefaultAdminFrontQuotaSeat(
            plan.routeCode,
            cell.seatNumber,
          );
          return {
            tripId: createdTrip.id,
            seatNumber: cell.seatNumber,
            deck: cell.deck,
            seatType: cell.seatType,
            rowIndex: cell.rowIndex,
            colIndex: cell.colIndex,
            isLadiesOnly: cell.isLadiesOnly,
            seatFarePaise: Math.max(
              100,
              plan.baseFarePaise + cell.fareDeltaPaise,
            ),
            status: isAdminQuota ? ("BLOCKED" as const) : ("AVAILABLE" as const),
            heldByToken: isAdminQuota ? ADMIN_FRONT_QUOTA_TOKEN : null,
            heldUntil: null,
          };
        }),
      );

      existingKeys.add(dedupKey);
      tripsCreated += 1;
    }
  }

  return {
    tripsCreated,
    fridaysCovered: fridays.map((d) => toIstDateKey(d)),
  };
}
