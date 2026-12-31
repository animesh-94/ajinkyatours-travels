import { and, eq, gte, inArray } from "drizzle-orm";
import {
  ADMIN_FRONT_QUOTA_TOKEN,
  ASHTAVINAYAK_2D_ADMIN_SEATS,
  ASHTAVINAYAK_2D_ROUTE_CODE,
} from "@/lib/fleet/seat-layouts";
import { getDb, getPool } from "./index";
import { routes, tripSeats, trips, vehicles } from "./schema";

async function sync2DayFrontQuotaAndCopy() {
  const db = getDb();
  const now = new Date();

  const route2d = await db
    .select({ id: routes.id })
    .from(routes)
    .where(eq(routes.code, ASHTAVINAYAK_2D_ROUTE_CODE))
    .limit(1);

  let seatsUpdated = 0;
  let tripsMatched = 0;
  if (route2d[0]) {
    const upcoming2dTrips = await db
      .select({ id: trips.id })
      .from(trips)
      .where(
        and(
          eq(trips.routeId, route2d[0].id),
          eq(trips.status, "SCHEDULED"),
          gte(trips.departureTime, now),
        ),
      );

    const tripIds = upcoming2dTrips.map((t) => t.id);
    tripsMatched = tripIds.length;
    if (tripIds.length > 0) {
      const updated = await db
        .update(tripSeats)
        .set({
          status: "BLOCKED",
          heldByToken: ADMIN_FRONT_QUOTA_TOKEN,
          heldUntil: null,
        })
        .where(
          and(
            inArray(tripSeats.tripId, tripIds),
            inArray(tripSeats.seatNumber, [...ASHTAVINAYAK_2D_ADMIN_SEATS]),
            eq(tripSeats.status, "AVAILABLE"),
          ),
        )
        .returning({ id: tripSeats.id });
      seatsUpdated = updated.length;
    }
  }

  process.stdout.write(
    `2-Day front quota locked: ${seatsUpdated} seat(s) across ${tripsMatched} upcoming trip(s)\n`,
  );

  const allVehicles = await db.select().from(vehicles);
  let vehiclesCleaned = 0;
  for (const v of allVehicles) {
    const amenities = v.amenities ?? [];
    if (amenities.some((a) => /49/i.test(a))) {
      const cleaned = amenities.map((a) =>
        /49/i.test(a) ? "Push-Back Recliner Seats" : a,
      );
      await db
        .update(vehicles)
        .set({ amenities: cleaned })
        .where(eq(vehicles.id, v.id));
      vehiclesCleaned += 1;
    }
  }
  process.stdout.write(`Vehicles amenities cleaned: ${vehiclesCleaned}\n`);

  await db
    .update(routes)
    .set({
      descriptionEn:
        "Every Friday 3-Day 2x2 AC Luxury Bus tour from Mumbai (Borivali – Gokul Hotel, Chamunda Circle 4:45 AM to Kalamboli 8:00 AM) covering Mahad, Pali, Ranjangaon, Theur, Siddhatek, Morgaon, Jejuri, Prati Balaji, Ozar & Lenyadri with 2 Nights Pune hotel stay.",
      descriptionMr:
        "दर शुक्रवारी मुंबईहून (बोरिवली – गोकुळ हॉटेल, चामुंडा सर्कल ते कळंबोली) सर्व अष्टविनायक मंदिरे, जेजुरी आणि प्रतिबालाजी दर्शनाची ३ दिवसांची २x२ एसी लक्झरी बस यात्रा (पुणे २ रात्री मुक्काम).",
    })
    .where(eq(routes.code, "MUM-ASHTA-01"));

  process.stdout.write("DB_SYNC_OK\n");
}

sync2DayFrontQuotaAndCopy()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("2-Day quota sync failed:", err);
    await getPool().end();
    process.exit(1);
  });
