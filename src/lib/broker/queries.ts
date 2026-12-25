import { asc, desc, eq, gte, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import {
  bookingSeats,
  brokerCommissionLedger,
  brokerKycDocuments,
  brokerWalletTopupRequests,
  brokerWalletTransactions,
  brokers,
  bookings,
  routes,
  systemSettings,
  tripSeats,
  trips,
  vehicles,
} from "@/db/schema";
import { calculateTripFare } from "@/lib/pricing/engine";
import { loadPricingConfig } from "@/lib/pricing/load-rules";
import {
  computeBrokerCommission,
  resolveEffectiveCommissionBps,
} from "./commission";

export async function getBrokerEffectiveRateBps(
  db: Database,
  brokerOverrideBps: number | null,
): Promise<number> {
  const rows = await db
    .select({ valueInt: systemSettings.valueInt })
    .from(systemSettings)
    .where(eq(systemSettings.key, "default_broker_commission_bps"))
    .limit(1);

  return resolveEffectiveCommissionBps(brokerOverrideBps, rows[0]?.valueInt);
}

export interface BrokerLedgerRow {
  id: string;
  bookingId: string | null;
  entryType: "EARNED" | "REVERSED" | "PAID";
  amountPaise: number;
  rateBpsSnapshot: number | null;
  note: string;
  createdAtIso: string;
}

export interface BrokerDashboardData {
  earnedThisMonthPaise: number;
  confirmedBookingsCount: number;
  unpaidBalancePaise: number;
  effectiveRateBps: number;
  recentLedger: BrokerLedgerRow[];
}

export async function getBrokerDashboardData(
  db: Database,
  brokerId: string,
  brokerOverrideBps: number | null,
): Promise<BrokerDashboardData> {
  const effectiveRateBps = await getBrokerEffectiveRateBps(db, brokerOverrideBps);

  const [ledgerRows, bookingRows] = await Promise.all([
    db
      .select()
      .from(brokerCommissionLedger)
      .where(eq(brokerCommissionLedger.brokerId, brokerId))
      .orderBy(desc(brokerCommissionLedger.createdAt)),
    db
      .select({ status: bookings.status })
      .from(bookings)
      .where(eq(bookings.brokerId, brokerId)),
  ]);

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  let totalEarned = 0;
  let totalReversed = 0;
  let totalPaid = 0;
  let earnedThisMonth = 0;

  for (const entry of ledgerRows) {
    if (entry.entryType === "EARNED") {
      totalEarned += entry.amountPaise;
      if (entry.createdAt >= monthStart) {
        earnedThisMonth += entry.amountPaise;
      }
    } else if (entry.entryType === "REVERSED") {
      totalReversed += entry.amountPaise;
    } else if (entry.entryType === "PAID") {
      totalPaid += entry.amountPaise;
    }
  }

  return {
    earnedThisMonthPaise: earnedThisMonth,
    confirmedBookingsCount: bookingRows.filter((b) => b.status === "CONFIRMED")
      .length,
    unpaidBalancePaise: Math.max(0, totalEarned - totalReversed - totalPaid),
    effectiveRateBps,
    recentLedger: ledgerRows.slice(0, 12).map((r) => ({
      id: r.id,
      bookingId: r.bookingId,
      entryType: r.entryType,
      amountPaise: r.amountPaise,
      rateBpsSnapshot: r.rateBpsSnapshot,
      note: r.note,
      createdAtIso: r.createdAt.toISOString(),
    })),
  };
}

export interface BrokerWalletTxRow {
  id: string;
  txType:
    | "TOPUP_ADMIN"
    | "TOPUP_RAZORPAY"
    | "DEBIT_BOOKING"
    | "CREDIT_REFUND"
    | "ADMIN_ADJUSTMENT";
  deltaPaise: number;
  balanceBeforePaise: number;
  balanceAfterPaise: number;
  reference: string | null;
  note: string;
  createdAtIso: string;
}

export interface BrokerWalletTopupRow {
  id: string;
  amountPaise: number;
  paymentMethod: string;
  utrReference: string;
  note: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  createdAtIso: string;
  reviewedAtIso: string | null;
}

export interface BrokerWalletData {
  walletBalancePaise: number;
  transactions: BrokerWalletTxRow[];
  topupRequests: BrokerWalletTopupRow[];
}

export async function getBrokerWalletData(
  db: Database,
  brokerId: string,
): Promise<BrokerWalletData> {
  const [brokerRows, txRows, reqRows] = await Promise.all([
    db
      .select({ walletBalancePaise: brokers.walletBalancePaise })
      .from(brokers)
      .where(eq(brokers.id, brokerId))
      .limit(1),
    db
      .select()
      .from(brokerWalletTransactions)
      .where(eq(brokerWalletTransactions.brokerId, brokerId))
      .orderBy(desc(brokerWalletTransactions.createdAt))
      .limit(50),
    db
      .select()
      .from(brokerWalletTopupRequests)
      .where(eq(brokerWalletTopupRequests.brokerId, brokerId))
      .orderBy(desc(brokerWalletTopupRequests.createdAt))
      .limit(25),
  ]);

  return {
    walletBalancePaise: brokerRows[0]?.walletBalancePaise ?? 0,
    transactions: txRows.map((tx) => ({
      id: tx.id,
      txType: tx.txType,
      deltaPaise: tx.deltaPaise,
      balanceBeforePaise: tx.balanceBeforePaise,
      balanceAfterPaise: tx.balanceAfterPaise,
      reference: tx.reference,
      note: tx.note,
      createdAtIso: tx.createdAt.toISOString(),
    })),
    topupRequests: reqRows.map((req) => ({
      id: req.id,
      amountPaise: req.amountPaise,
      paymentMethod: req.paymentMethod,
      utrReference: req.utrReference,
      note: req.note,
      status: req.status,
      rejectionReason: req.rejectionReason,
      createdAtIso: req.createdAt.toISOString(),
      reviewedAtIso: req.reviewedAt ? req.reviewedAt.toISOString() : null,
    })),
  };
}

export async function getBrokerLedger(
  db: Database,
  brokerId: string,
): Promise<BrokerLedgerRow[]> {
  const rows = await db
    .select()
    .from(brokerCommissionLedger)
    .where(eq(brokerCommissionLedger.brokerId, brokerId))
    .orderBy(desc(brokerCommissionLedger.createdAt));

  return rows.map((r) => ({
    id: r.id,
    bookingId: r.bookingId,
    entryType: r.entryType,
    amountPaise: r.amountPaise,
    rateBpsSnapshot: r.rateBpsSnapshot,
    note: r.note,
    createdAtIso: r.createdAt.toISOString(),
  }));
}

export interface BrokerBookingRow {
  id: string;
  pnr: string;
  seats: string[];
  channel: "GUEST_WEB" | "BROKER_PORTAL" | "ADMIN_DESK";
  customerName: string;
  customerPhone: string;
  routeNameEn: string;
  departureTimeIso: string;
  totalAmountPaise: number;
  commissionRateBps: number;
  commissionPaise: number;
  status: string;
  createdAtIso: string;
}

export async function getBrokerBookings(
  db: Database,
  brokerId: string,
): Promise<BrokerBookingRow[]> {
  const rows = await db
    .select({
      booking: bookings,
      trip: trips,
      route: routes,
    })
    .from(bookings)
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .where(eq(bookings.brokerId, brokerId))
    .orderBy(desc(bookings.createdAt));

  const bookingIds = rows.map((r) => r.booking.id);
  const seatsByBooking = new Map<string, string[]>();
  if (bookingIds.length > 0) {
    const seatRows = await db
      .select({
        bookingId: bookingSeats.bookingId,
        seatNumber: bookingSeats.seatNumber,
      })
      .from(bookingSeats)
      .where(inArray(bookingSeats.bookingId, bookingIds))
      .orderBy(asc(bookingSeats.seatNumber));

    for (const s of seatRows) {
      const list = seatsByBooking.get(s.bookingId) ?? [];
      list.push(s.seatNumber);
      seatsByBooking.set(s.bookingId, list);
    }
  }

  return rows.map((r) => ({
    id: r.booking.id,
    pnr: r.booking.pnr,
    seats: seatsByBooking.get(r.booking.id) ?? [],
    channel: r.booking.channel,
    customerName: r.booking.customerName,
    customerPhone: r.booking.customerPhone,
    routeNameEn: r.route.nameEn,
    departureTimeIso: r.trip.departureTime.toISOString(),
    totalAmountPaise: r.booking.totalAmountPaise,
    commissionRateBps: r.booking.brokerCommissionRateBps ?? 0,
    commissionPaise: r.booking.brokerCommissionPaise ?? 0,
    status: r.booking.status,
    createdAtIso: r.booking.createdAt.toISOString(),
  }));
}

export interface BrokerWholesaleTripRow {
  tripId: string;
  routeNameEn: string;
  vehicleName: string;
  vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "AC" | "NON_AC";
  bookingMode: "PER_SEAT" | "FULL_VEHICLE";
  departureTimeIso: string;
  seatsAvailable: number;
  totalSeats: number;
  retailSubtotalPaise: number;
  retailInclusivePaise: number;
  commissionPaise: number;
  wholesaleNetPaise: number;
}

export async function getBrokerWholesaleRates(
  db: Database,
  effectiveRateBps: number,
): Promise<BrokerWholesaleTripRow[]> {
  const now = new Date();
  const pricingConfig = await loadPricingConfig(db);

  const rows = await db
    .select({
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(gte(trips.departureTime, now))
    .orderBy(asc(trips.departureTime));

  const out: BrokerWholesaleTripRow[] = [];
  for (const row of rows) {
    if (row.trip.status !== "SCHEDULED" || row.vehicle.status !== "ACTIVE") {
      continue;
    }
    const seats = await db
      .select({ status: tripSeats.status })
      .from(tripSeats)
      .where(eq(tripSeats.tripId, row.trip.id));

    const available = seats.filter((s) => s.status === "AVAILABLE").length;
    const fare = calculateTripFare({
      baseFarePaise: row.trip.baseFarePaise,
      routeId: row.route.id,
      vehicleType: row.vehicle.vehicleType,
      totalSeats: row.vehicle.totalSeats,
      availableSeats: available,
      departureTime: row.trip.departureTime,
      evaluatedAt: now,
      maxMultiplierBps: pricingConfig.maxMultiplierBps,
      gstRateBps: pricingConfig.gstRateBps,
      rules: pricingConfig.rules,
    });

    const comm = computeBrokerCommission(
      fare.subtotalBeforeGstPaise,
      effectiveRateBps,
    );

    out.push({
      tripId: row.trip.id,
      routeNameEn: row.route.nameEn,
      vehicleName: row.vehicle.name,
      vehicleType: row.vehicle.vehicleType,
      acType: row.vehicle.acType,
      bookingMode: row.vehicle.bookingMode,
      departureTimeIso: row.trip.departureTime.toISOString(),
      seatsAvailable: available,
      totalSeats: row.vehicle.totalSeats,
      retailSubtotalPaise: fare.subtotalBeforeGstPaise,
      retailInclusivePaise: fare.finalInclusivePaise,
      commissionPaise: comm.commissionPaise,
      wholesaleNetPaise: comm.wholesaleNetPaise,
    });
  }

  return out;
}

export async function getBrokerProfileAndKyc(db: Database, brokerId: string) {
  const [brokerRows, kycRows] = await Promise.all([
    db.select().from(brokers).where(eq(brokers.id, brokerId)).limit(1),
    db
      .select()
      .from(brokerKycDocuments)
      .where(eq(brokerKycDocuments.brokerId, brokerId))
      .orderBy(asc(brokerKycDocuments.docType)),
  ]);

  const broker = brokerRows[0];
  if (!broker) return null;

  return {
    broker,
    kycDocuments: kycRows.map((d) => ({
      id: d.id,
      docType: d.docType,
      fileName: d.fileName,
      mimeType: d.mimeType,
      sizeBytes: d.sizeBytes,
      uploadedAtIso: d.uploadedAt.toISOString(),
    })),
  };
}

