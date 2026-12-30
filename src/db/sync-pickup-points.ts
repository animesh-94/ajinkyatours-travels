import { asc, eq, inArray, or } from "drizzle-orm";
import {
  buildBoardingRouteStops,
  buildDroppingRouteStops,
} from "@/config/pickup-points";
import { getDb, getPool } from "./index";
import { bookings, routeStops, routes, seatHolds } from "./schema";

async function syncMumbaiPickupPoints() {
  const db = getDb();
  const targetCodes = [
    "MUM-ASHTA-01",
    "MUM-SHASTROKTA-01",
    "MUM-ASHTA-2D",
  ] as const;

  const targetRoutes = await db
    .select()
    .from(routes)
    .where(inArray(routes.code, [...targetCodes]));

  if (targetRoutes.length === 0) {
    process.stdout.write("No official Mumbai Ashtavinayak routes found.\n");
    return;
  }

  const boardingStops = buildBoardingRouteStops(true);
  const droppingStops = buildDroppingRouteStops(3400);

  for (const route of targetRoutes) {
    await db.transaction(async (tx) => {
      const existingStops = await tx
        .select()
        .from(routeStops)
        .where(eq(routeStops.routeId, route.id))
        .orderBy(asc(routeStops.stopOrder));

      const existingIds = existingStops.map((s) => s.id);
      const referencedIds = new Set<string>();

      if (existingIds.length > 0) {
        const [bookingRefs, holdRefs] = await Promise.all([
          tx
            .select({
              b: bookings.boardingStopId,
              d: bookings.droppingStopId,
            })
            .from(bookings)
            .where(
              or(
                inArray(bookings.boardingStopId, existingIds),
                inArray(bookings.droppingStopId, existingIds),
              ),
            ),
          tx
            .select({
              b: seatHolds.boardingStopId,
              d: seatHolds.droppingStopId,
            })
            .from(seatHolds)
            .where(
              or(
                inArray(seatHolds.boardingStopId, existingIds),
                inArray(seatHolds.droppingStopId, existingIds),
              ),
            ),
        ]);

        for (const r of [...bookingRefs, ...holdRefs]) {
          referencedIds.add(r.b);
          referencedIds.add(r.d);
        }
      }

      const templeStops = existingStops.filter(
        (s) => !s.isBoardingPoint && !s.isDroppingPoint && s.templeNameEn !== null,
      );
      const legacyBoardingOrDropping = existingStops.filter(
        (s) => s.isBoardingPoint || s.isDroppingPoint || s.templeNameEn === null,
      );

      // 1. Shift ALL existing rows temporarily into high non-colliding stopOrder range (1000+)
      for (let i = 0; i < existingStops.length; i++) {
        const row = existingStops[i];
        if (!row) continue;
        await tx
          .update(routeStops)
          .set({ stopOrder: 1000 + i })
          .where(eq(routeStops.id, row.id));
      }

      // 2. Delete unreferenced old boarding/dropping rows; archive referenced ones safely
      let archiveOrder = 900;
      for (const oldStop of legacyBoardingOrDropping) {
        if (referencedIds.has(oldStop.id)) {
          await tx
            .update(routeStops)
            .set({
              isBoardingPoint: false,
              isDroppingPoint: false,
              stopOrder: archiveOrder++,
            })
            .where(eq(routeStops.id, oldStop.id));
        } else {
          await tx.delete(routeStops).where(eq(routeStops.id, oldStop.id));
        }
      }

      // 3. Re-index preserved temple stops safely after boarding stops
      const templeBaseOrder = boardingStops.length + 5;
      for (let i = 0; i < templeStops.length; i++) {
        const t = templeStops[i];
        if (!t) continue;
        await tx
          .update(routeStops)
          .set({ stopOrder: templeBaseOrder + i })
          .where(eq(routeStops.id, t.id));
      }

      // 4. Insert all official boarding stops and return dropping stops
      const dropBaseOrder = templeBaseOrder + templeStops.length + 5;
      await tx.insert(routeStops).values([
        ...boardingStops.map((b, idx) => ({
          routeId: route.id,
          stopOrder: idx + 1,
          cityName: b.cityName,
          stopNameEn: b.stopNameEn,
          stopNameMr: b.stopNameMr,
          templeNameEn: null,
          templeNameMr: null,
          isBoardingPoint: true,
          isDroppingPoint: false,
          offsetMinutes: b.offsetMinutes,
        })),
        ...droppingStops.map((d, idx) => ({
          routeId: route.id,
          stopOrder: dropBaseOrder + idx,
          cityName: d.cityName,
          stopNameEn: d.stopNameEn,
          stopNameMr: d.stopNameMr,
          templeNameEn: null,
          templeNameMr: null,
          isBoardingPoint: false,
          isDroppingPoint: true,
          offsetMinutes: d.offsetMinutes,
        })),
      ]);
    });

    process.stdout.write(
      `Synced ${boardingStops.length} boarding + ${droppingStops.length} dropping points for ${route.code}\n`,
    );
  }
}

syncMumbaiPickupPoints()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("Pickup point sync failed:", err);
    await getPool().end();
    process.exit(1);
  });
