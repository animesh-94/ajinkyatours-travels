import { eq, inArray, notInArray } from "drizzle-orm";
import { getDb, getPool } from "./index";
import { bookings, routes, seatHolds, trips, vehicles } from "./schema";

const OFFICIAL_ROUTE_CODES = [
  "MUM-ASHTA-01",
  "MUM-SHASTROKTA-01",
  "MUM-ASHTA-2D",
] as const;

async function cleanupLegacyRoutesAndCars() {
  const db = getDb();

  // 1. Clean up non-official routes (Pandharpur, Nashik, Pune, etc.)
  const legacyRoutes = await db
    .select({ id: routes.id, code: routes.code })
    .from(routes)
    .where(notInArray(routes.code, [...OFFICIAL_ROUTE_CODES]));

  let deletedRoutes = 0;
  let deactivatedRoutes = 0;

  for (const r of legacyRoutes) {
    const rTrips = await db
      .select({ id: trips.id })
      .from(trips)
      .where(eq(trips.routeId, r.id));
    const tripIds = rTrips.map((t) => t.id);

    let hasRefs = false;
    if (tripIds.length > 0) {
      const [bRefs, hRefs] = await Promise.all([
        db
          .select({ id: bookings.id })
          .from(bookings)
          .where(inArray(bookings.tripId, tripIds))
          .limit(1),
        db
          .select({ id: seatHolds.id })
          .from(seatHolds)
          .where(inArray(seatHolds.tripId, tripIds))
          .limit(1),
      ]);
      hasRefs = bRefs.length > 0 || hRefs.length > 0;
    }

    if (!hasRefs) {
      if (tripIds.length > 0) {
        await db.delete(trips).where(inArray(trips.id, tripIds));
      }
      await db.delete(routes).where(eq(routes.id, r.id));
      deletedRoutes += 1;
    } else {
      await db
        .update(routes)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(routes.id, r.id));
      deactivatedRoutes += 1;
    }
  }

  // 2. Clean up PRIVATE_CAR vehicles (Innova Crysta MH14AT3003, Sedan MH02AT4004, etc.)
  const legacyCars = await db
    .select({ id: vehicles.id, name: vehicles.name })
    .from(vehicles)
    .where(eq(vehicles.vehicleType, "PRIVATE_CAR"));

  let deletedCars = 0;
  let decommissionedCars = 0;

  for (const v of legacyCars) {
    const vTrips = await db
      .select({ id: trips.id })
      .from(trips)
      .where(eq(trips.vehicleId, v.id));
    const tripIds = vTrips.map((t) => t.id);

    let hasRefs = false;
    if (tripIds.length > 0) {
      const [bRefs, hRefs] = await Promise.all([
        db
          .select({ id: bookings.id })
          .from(bookings)
          .where(inArray(bookings.tripId, tripIds))
          .limit(1),
        db
          .select({ id: seatHolds.id })
          .from(seatHolds)
          .where(inArray(seatHolds.tripId, tripIds))
          .limit(1),
      ]);
      hasRefs = bRefs.length > 0 || hRefs.length > 0;
    }

    if (!hasRefs) {
      if (tripIds.length > 0) {
        await db.delete(trips).where(inArray(trips.id, tripIds));
      }
      await db.delete(vehicles).where(eq(vehicles.id, v.id));
      deletedCars += 1;
    } else {
      await db
        .update(vehicles)
        .set({ status: "DECOMMISSIONED", updatedAt: new Date() })
        .where(eq(vehicles.id, v.id));
      decommissionedCars += 1;
    }
  }

  process.stdout.write(
    `LEGACY_CLEANUP_OK: deletedRoutes=${deletedRoutes}, deactivatedRoutes=${deactivatedRoutes}, deletedCars=${deletedCars}, decommissionedCars=${decommissionedCars}\n`,
  );
}

cleanupLegacyRoutesAndCars()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("Legacy cleanup failed:", err);
    await getPool().end();
    process.exit(1);
  });
