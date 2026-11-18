import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { getDb, getPool } from "@/db";
import {
  bookings,
  refunds,
  routeStops,
  routes,
  seatHolds,
  tripSeats,
  trips,
  users,
  vehicles,
} from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { executeVehicleDecommission } from "@/lib/admin/decommission";
import {
  createPendingBookingAndOrder,
  finalizeCapturedPayment,
} from "@/lib/booking/checkout";
import { acquireSeatHold } from "@/lib/booking/holds";
import type { PaymentGateway } from "@/lib/payments/gateway";

const runLiveDb =
  process.env.RUN_LIVE_DB_TESTS === "true" && Boolean(process.env.DATABASE_URL);

function createMockGateway(): PaymentGateway {
  let seq = 1;
  return {
    name: "MOCK_RAZORPAY",
    async createOrder({ amountPaise }) {
      const id = `order_test_${seq++}_${crypto.randomUUID().slice(0, 8)}`;
      return {
        gatewayName: "MOCK_RAZORPAY",
        orderId: id,
        amountPaise,
        currency: "INR",
        publicKeyId: "rzp_test_mock",
      };
    },
    verifyCheckoutSignature() {
      return true;
    },
    verifyWebhookSignature() {
      return true;
    },
    async initiateRefund() {
      const refundId = `rfnd_test_${seq++}_${crypto.randomUUID().slice(0, 8)}`;
      return { refundId, status: "processed" };
    },
  };
}

describe.runIf(runLiveDb)("Live PostgreSQL concurrency & transaction invariants", () => {
  afterAll(async () => {
    await getPool().end();
  });

  it("seeds database idempotently across consecutive runs", async () => {
    const db = getDb();
    const first = await seedDatabase(db);
    const second = await seedDatabase(db);

    expect(first.routesCount).toBeGreaterThanOrEqual(3);
    expect(second.tripsCreated).toBe(0);
  });

  it("allows only one winner when two requests race to hold the same seat", async () => {
    const db = getDb();
    await seedDatabase(db);

    const sampleTripRows = await db
      .select({ trip: trips, route: routes, vehicle: vehicles })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(
        and(
          eq(trips.status, "SCHEDULED"),
          eq(vehicles.bookingMode, "PER_SEAT"),
        ),
      )
      .limit(1);

    const sample = sampleTripRows[0];
    expect(sample).toBeDefined();
    if (!sample) return;

    const stops = await db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, sample.route.id));
    const boarding = stops.find((s) => s.isBoardingPoint);
    const dropping = stops.find((s) => s.isDroppingPoint);
    expect(boarding && dropping).toBeTruthy();
    if (!boarding || !dropping) return;

    const availSeat = await db
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, sample.trip.id),
          eq(tripSeats.status, "AVAILABLE"),
          eq(tripSeats.isLadiesOnly, false),
        ),
      )
      .limit(1);
    const seat = availSeat[0];
    expect(seat).toBeDefined();
    if (!seat) return;

    const [resA, resB] = await Promise.all([
      acquireSeatHold(db, {
        tripId: sample.trip.id,
        seatIds: [seat.id],
        boardingStopId: boarding.id,
        droppingStopId: dropping.id,
      }),
      acquireSeatHold(db, {
        tripId: sample.trip.id,
        seatIds: [seat.id],
        boardingStopId: boarding.id,
        droppingStopId: dropping.id,
      }),
    ]);

    const winners = [resA, resB].filter((r) => r.ok);
    const losers = [resA, resB].filter((r) => !r.ok);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    expect(losers[0] && !losers[0].ok ? losers[0].code : "").toBe(
      "SEAT_CONFLICT",
    );
  });

  it("auto-refunds and frees seat if hold expires before payment capture", async () => {
    const db = getDb();
    const gateway = createMockGateway();

    const sampleTripRows = await db
      .select({ trip: trips, vehicle: vehicles })
      .from(trips)
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(
        and(
          eq(trips.status, "SCHEDULED"),
          eq(vehicles.bookingMode, "PER_SEAT"),
        ),
      )
      .limit(1);
    const sample = sampleTripRows[0];
    expect(sample).toBeDefined();
    if (!sample) return;

    const stops = await db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, sample.trip.routeId));
    const boarding = stops.find((s) => s.isBoardingPoint);
    const dropping = stops.find((s) => s.isDroppingPoint);
    if (!boarding || !dropping) return;

    const availSeat = await db
      .select()
      .from(tripSeats)
      .where(
        and(
          eq(tripSeats.tripId, sample.trip.id),
          eq(tripSeats.status, "AVAILABLE"),
          eq(tripSeats.isLadiesOnly, false),
        ),
      )
      .limit(1);
    const seat = availSeat[0];
    if (!seat) return;

    const hold = await acquireSeatHold(db, {
      tripId: sample.trip.id,
      seatIds: [seat.id],
      boardingStopId: boarding.id,
      droppingStopId: dropping.id,
    });
    expect(hold.ok).toBe(true);
    if (!hold.ok) return;

    const created = await createPendingBookingAndOrder(db, gateway, {
      holdToken: hold.holdToken,
      idempotencyKey: crypto.randomUUID(),
      customerName: "Test Yatri",
      customerPhone: "9876543210",
      customerEmail: "yatri@example.com",
      boardingStopId: boarding.id,
      droppingStopId: dropping.id,
      passengers: [
        {
          tripSeatId: seat.id,
          seatNumber: seat.seatNumber,
          passengerName: "Test Yatri",
          passengerAge: 42,
          passengerGender: "MALE",
        },
      ],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Force hold expiration prior to payment capture
    await db
      .update(seatHolds)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(seatHolds.holdToken, hold.holdToken));

    const finalized = await finalizeCapturedPayment(db, gateway, {
      gatewayOrderId: created.orderId,
      gatewayPaymentId: `pay_test_${crypto.randomUUID().slice(0, 8)}`,
    });
    expect(finalized.ok).toBe(true);
    if (finalized.ok) {
      expect(finalized.status).toBe("AUTO_REFUNDED");
    }

    const updatedBooking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, created.bookingId))
      .limit(1);
    expect(updatedBooking[0]?.status).toBe("FAILED_EXPIRED_AUTO_REFUND");

    const updatedRefund = await db
      .select()
      .from(refunds)
      .where(eq(refunds.bookingId, created.bookingId))
      .limit(1);
    expect(updatedRefund[0]?.status).toBe("REFUNDED");
  });

  it("cancels only trips >= effectiveDate and processes decommission refunds cleanly", async () => {
    const db = getDb();
    const gateway = createMockGateway();

    const routeRows = await db.select().from(routes).limit(1);
    const route = routeRows[0];
    expect(route).toBeDefined();
    if (!route) return;

    const reg = `MH99DE${Math.floor(1000 + Math.random() * 8999)}`;
    const [veh] = await db
      .insert(vehicles)
      .values({
        registrationNumber: reg,
        name: "Decommission Integration Coach",
        vehicleType: "LUXURY_BUS",
        acType: "AC",
        bookingMode: "PER_SEAT",
        includedRooms: 0,
        packagePersonCount: null,
        totalSeats: 2,
        amenities: ["AC"],
        seatLayout: {
          rows: 1,
          cols: 2,
          hasUpperDeck: false,
          aisleAfterCol: null,
          seats: [
            {
              seatNumber: "D1",
              deck: "LOWER",
              seatType: "SEATER",
              rowIndex: 0,
              colIndex: 0,
              isLadiesOnly: false,
              fareDeltaPaise: 0,
            },
            {
              seatNumber: "D2",
              deck: "LOWER",
              seatType: "SEATER",
              rowIndex: 0,
              colIndex: 1,
              isLadiesOnly: false,
              fareDeltaPaise: 0,
            },
          ],
        },
      })
      .returning();
    expect(veh).toBeDefined();
    if (!veh) return;

    const now = Date.now();
    const earlierDep = new Date(now + 1 * 24 * 60 * 60 * 1000);
    const cutoffDate = new Date(now + 3 * 24 * 60 * 60 * 1000);
    const laterDep = new Date(now + 4 * 24 * 60 * 60 * 1000);

    const [earlyTrip] = await db
      .insert(trips)
      .values({
        routeId: route.id,
        vehicleId: veh.id,
        departureTime: earlierDep,
        arrivalTime: new Date(earlierDep.getTime() + 12 * 3600 * 1000),
        baseFarePaise: 200000,
        status: "SCHEDULED",
      })
      .returning();

    const [lateTrip] = await db
      .insert(trips)
      .values({
        routeId: route.id,
        vehicleId: veh.id,
        departureTime: laterDep,
        arrivalTime: new Date(laterDep.getTime() + 12 * 3600 * 1000),
        baseFarePaise: 200000,
        status: "SCHEDULED",
      })
      .returning();

    if (!earlyTrip || !lateTrip) return;

    const [seatOnLateTrip] = await db
      .insert(tripSeats)
      .values([
        {
          tripId: lateTrip.id,
          seatNumber: "D1",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 0,
          isLadiesOnly: false,
          seatFarePaise: 200000,
          status: "AVAILABLE",
        },
        {
          tripId: earlyTrip.id,
          seatNumber: "D1",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 0,
          isLadiesOnly: false,
          seatFarePaise: 200000,
          status: "AVAILABLE",
        },
      ])
      .returning();

    const stops = await db
      .select()
      .from(routeStops)
      .where(eq(routeStops.routeId, route.id));
    const boarding = stops.find((s) => s.isBoardingPoint);
    const dropping = stops.find((s) => s.isDroppingPoint);
    if (!seatOnLateTrip || !boarding || !dropping) return;

    const hold = await acquireSeatHold(db, {
      tripId: lateTrip.id,
      seatIds: [seatOnLateTrip.id],
      boardingStopId: boarding.id,
      droppingStopId: dropping.id,
    });
    expect(hold.ok).toBe(true);
    if (!hold.ok) return;

    const created = await createPendingBookingAndOrder(db, gateway, {
      holdToken: hold.holdToken,
      idempotencyKey: crypto.randomUUID(),
      customerName: "Decomm Pilgrim",
      customerPhone: "9811223344",
      customerEmail: "decomm@example.com",
      boardingStopId: boarding.id,
      droppingStopId: dropping.id,
      passengers: [
        {
          tripSeatId: seatOnLateTrip.id,
          seatNumber: seatOnLateTrip.seatNumber,
          passengerName: "Decomm Pilgrim",
          passengerAge: 50,
          passengerGender: "FEMALE",
        },
      ],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await finalizeCapturedPayment(db, gateway, {
      gatewayOrderId: created.orderId,
      gatewayPaymentId: `pay_decomm_${crypto.randomUUID().slice(0, 8)}`,
    });

    const adminRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "ADMIN"))
      .limit(1);
    const adminUserId = adminRows[0]?.id;
    expect(adminUserId).toBeDefined();
    if (!adminUserId) return;

    const decommResult = await executeVehicleDecommission(db, gateway, {
      vehicleId: veh.id,
      effectiveDate: cutoffDate,
      confirmationRegNumber: reg,
      reason: "Integration test maintenance cutoff",
      adminUserId,
    });

    expect(decommResult.cancelledTripsCount).toBe(1);
    const earlyCheck = await db
      .select()
      .from(trips)
      .where(eq(trips.id, earlyTrip.id))
      .limit(1);
    expect(earlyCheck[0]?.status).toBe("SCHEDULED");

    const bookingCheck = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, created.bookingId))
      .limit(1);
    expect(bookingCheck[0]?.status).toBe("CANCELLED_DECOMMISSION");

    const refundCheck = await db
      .select()
      .from(refunds)
      .where(eq(refunds.bookingId, created.bookingId))
      .limit(1);
    expect(refundCheck[0]?.status).toBe("REFUNDED");
  });
});
