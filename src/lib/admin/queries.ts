import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { isSmsGatewayConfigured } from "@/lib/notifications/sms-gateway-notifier";
import { isSmtpConfigured } from "@/lib/notifications/smtp-notifier";
import { isWhatsAppCloudConfigured } from "@/lib/notifications/whatsapp-cloud-notifier";
import { toIstDateKey } from "@/lib/time";
import {
  auditLogs,
  bookingSeats,
  bookings,
  brokerCommissionLedger,
  brokerKycDocuments,
  brokerWalletTopupRequests,
  brokerWalletTransactions,
  brokers,
  notificationOutbox,
  payments,
  pricingRules,
  refunds,
  routeStops,
  routes,
  systemSettings,
  tripSeats,
  trips,
  users,
  vehicles,
} from "@/db/schema";

export async function getSystemSettingInt(
  key: string,
  fallback: number,
): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({ valueInt: systemSettings.valueInt })
    .from(systemSettings)
    .where(eq(systemSettings.key, key))
    .limit(1);
  return rows[0]?.valueInt ?? fallback;
}

export async function getAdminOverviewData() {
  const db = getDb();
  const now = new Date();
  const eightWeeksAgo = new Date(now.getTime() - 56 * 24 * 60 * 60 * 1000);

  const [
    brokerCounts,
    vehicleCounts,
    tripCounts,
    bookingStats,
    refundCounts,
    failedOutboxRows,
    recentAudits,
    recentBookings,
    upcomingTripRows,
    channelRows,
    recentPaymentRows,
  ] = await Promise.all([
    db
      .select({
        status: brokers.status,
        count: sql<number>`count(*)::int`,
      })
      .from(brokers)
      .groupBy(brokers.status),
    db
      .select({
        status: vehicles.status,
        count: sql<number>`count(*)::int`,
      })
      .from(vehicles)
      .groupBy(vehicles.status),
    db
      .select({
        status: trips.status,
        count: sql<number>`count(*)::int`,
      })
      .from(trips)
      .groupBy(trips.status),
    db
      .select({
        status: bookings.status,
        count: sql<number>`count(*)::int`,
        revenuePaise: sql<number>`coalesce(sum(${bookings.totalAmountPaise}), 0)::int`,
      })
      .from(bookings)
      .groupBy(bookings.status),
    db
      .select({
        status: refunds.status,
        count: sql<number>`count(*)::int`,
      })
      .from(refunds)
      .groupBy(refunds.status),
    db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(notificationOutbox)
      .where(eq(notificationOutbox.status, "FAILED")),
    db
      .select({
        id: auditLogs.id,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        action: auditLogs.action,
        reason: auditLogs.reason,
        beforeState: auditLogs.beforeState,
        afterState: auditLogs.afterState,
        createdAt: auditLogs.createdAt,
        actorName: users.name,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(25),
    db
      .select({
        status: bookings.status,
        totalAmountPaise: bookings.totalAmountPaise,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .where(gte(bookings.createdAt, eightWeeksAgo)),
    db
      .select({
        id: trips.id,
        departureTime: trips.departureTime,
        status: trips.status,
        routeCode: routes.code,
        routeName: routes.nameEn,
        vehicleName: vehicles.name,
        registrationNumber: vehicles.registrationNumber,
        vehicleType: vehicles.vehicleType,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(and(eq(trips.status, "SCHEDULED"), gte(trips.departureTime, now)))
      .orderBy(asc(trips.departureTime))
      .limit(4),
    db
      .select({
        channel: bookings.channel,
        count: sql<number>`count(*)::int`,
        revenuePaise: sql<number>`coalesce(sum(${bookings.totalAmountPaise}), 0)::int`,
      })
      .from(bookings)
      .where(eq(bookings.status, "CONFIRMED"))
      .groupBy(bookings.channel),
    db
      .select({
        id: payments.id,
        pnr: bookings.pnr,
        customerName: bookings.customerName,
        amountPaise: payments.amountPaise,
        status: payments.status,
        gatewayName: payments.gatewayName,
        gatewayPaymentId: payments.gatewayPaymentId,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .innerJoin(bookings, eq(payments.bookingId, bookings.id))
      .orderBy(desc(payments.createdAt))
      .limit(10),
  ]);

  const upcomingIds = upcomingTripRows.map((t) => t.id);
  const upcomingSeatRows =
    upcomingIds.length > 0
      ? await db
          .select({
            tripId: tripSeats.tripId,
            status: tripSeats.status,
            count: sql<number>`count(*)::int`,
          })
          .from(tripSeats)
          .where(inArray(tripSeats.tripId, upcomingIds))
          .groupBy(tripSeats.tripId, tripSeats.status)
      : [];

  const seatCountsByTrip = new Map<
    string,
    { booked: number; held: number; total: number }
  >();
  for (const row of upcomingSeatRows) {
    const cur = seatCountsByTrip.get(row.tripId) ?? {
      booked: 0,
      held: 0,
      total: 0,
    };
    if (row.status === "BOOKED") cur.booked += row.count;
    if (row.status === "HELD") cur.held += row.count;
    cur.total += row.count;
    seatCountsByTrip.set(row.tripId, cur);
  }

  const weekBuckets = Array.from({ length: 8 }, (_, idx) => {
    const bucketStart = new Date(
      now.getTime() - (7 - idx) * 7 * 24 * 60 * 60 * 1000 - 7 * 24 * 60 * 60 * 1000,
    );
    const label = new Intl.DateTimeFormat("en-IN", {
      timeZone: SITE_CONFIG.timezone,
      day: "2-digit",
      month: "short",
    }).format(bucketStart);
    return {
      week: label,
      startMs: bucketStart.getTime(),
      endMs: bucketStart.getTime() + 7 * 24 * 60 * 60 * 1000,
      confirmed: 0,
      cancelled: 0,
    };
  });

  const oneDayAgoMs = now.getTime() - 24 * 60 * 60 * 1000;
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgoMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;

  let todayBookings = 0;
  let weekBookings = 0;
  let monthBookings = 0;
  let todayRevenuePaise = 0;
  let weekRevenuePaise = 0;
  let monthRevenuePaise = 0;

  for (const b of recentBookings) {
    const ts = b.createdAt.getTime();
    const bucket = weekBuckets.find((w) => ts >= w.startMs && ts < w.endMs);
    if (bucket) {
      if (b.status === "CONFIRMED") {
        bucket.confirmed += 1;
      } else if (
        b.status === "CANCELLED_BY_USER" ||
        b.status === "CANCELLATION_FLAGGED" ||
        b.status === "CANCELLED_DECOMMISSION" ||
        b.status === "FAILED_EXPIRED_AUTO_REFUND"
      ) {
        bucket.cancelled += 1;
      }
    }
    if (b.status === "CONFIRMED") {
      if (ts >= oneDayAgoMs) {
        todayBookings += 1;
        todayRevenuePaise += b.totalAmountPaise;
      }
      if (ts >= sevenDaysAgoMs) {
        weekBookings += 1;
        weekRevenuePaise += b.totalAmountPaise;
      }
      if (ts >= thirtyDaysAgoMs) {
        monthBookings += 1;
        monthRevenuePaise += b.totalAmountPaise;
      }
    }
  }

  const toMap = (rows: Array<{ status: string; count: number }>) =>
    Object.fromEntries(rows.map((r) => [r.status, r.count]));

  const brokersByStatus = toMap(brokerCounts);
  const vehiclesByStatus = toMap(vehicleCounts);
  const tripsByStatus = toMap(tripCounts);
  const refundsByStatus = toMap(refundCounts);

  const confirmedStat = bookingStats.find((b) => b.status === "CONFIRMED");

  const webChannel = channelRows.find((c) => c.channel === "GUEST_WEB");
  const brokerChannel = channelRows.find((c) => c.channel === "BROKER_PORTAL");
  const adminChannel = channelRows.find((c) => c.channel === "ADMIN_DESK");

  return {
    pendingBrokersCount: brokersByStatus["PENDING"] ?? 0,
    approvedBrokersCount: brokersByStatus["APPROVED"] ?? 0,
    activeVehiclesCount: vehiclesByStatus["ACTIVE"] ?? 0,
    decommissionedVehiclesCount: vehiclesByStatus["DECOMMISSIONED"] ?? 0,
    scheduledTripsCount: tripsByStatus["SCHEDULED"] ?? 0,
    confirmedBookingsCount: confirmedStat?.count ?? 0,
    confirmedRevenuePaise: confirmedStat?.revenuePaise ?? 0,
    attentionRefundsCount:
      (refundsByStatus["FLAGGED"] ?? 0) +
      (refundsByStatus["REFUND_FAILED"] ?? 0),
    failedOutboxCount: failedOutboxRows[0]?.count ?? 0,
    periodStats: {
      todayBookings,
      weekBookings,
      monthBookings,
      todayRevenuePaise,
      weekRevenuePaise,
      monthRevenuePaise,
    },
    channelBreakdown: [
      {
        channel: "GUEST_WEB" as const,
        label: "Direct Website",
        bookingsCount: webChannel?.count ?? 0,
        revenuePaise: webChannel?.revenuePaise ?? 0,
      },
      {
        channel: "BROKER_PORTAL" as const,
        label: "Broker & Agent Portal",
        bookingsCount: brokerChannel?.count ?? 0,
        revenuePaise: brokerChannel?.revenuePaise ?? 0,
      },
      {
        channel: "ADMIN_DESK" as const,
        label: "Admin Office Desk",
        bookingsCount: adminChannel?.count ?? 0,
        revenuePaise: adminChannel?.revenuePaise ?? 0,
      },
    ],
    recentTransactions: recentPaymentRows.map((p) => ({
      id: p.id,
      pnr: p.pnr,
      customerName: p.customerName,
      amountPaise: p.amountPaise,
      status: p.status,
      gatewayName: p.gatewayName,
      gatewayPaymentId: p.gatewayPaymentId,
      createdAtIso: p.createdAt.toISOString(),
    })),
    weeklyThroughput: weekBuckets.map(({ week, confirmed, cancelled }) => ({
      week,
      confirmed,
      cancelled,
    })),
    upcomingDepartures: upcomingTripRows.map((t) => {
      const counts = seatCountsByTrip.get(t.id) ?? {
        booked: 0,
        held: 0,
        total: 0,
      };
      const occupancyPct =
        counts.total > 0 ? Math.round((counts.booked / counts.total) * 100) : 0;
      return {
        id: t.id,
        routeCode: t.routeCode,
        routeName: t.routeName,
        vehicleName: t.vehicleName,
        registrationNumber: t.registrationNumber,
        vehicleType: t.vehicleType,
        departureTimeIso: t.departureTime.toISOString(),
        bookedSeats: counts.booked,
        heldSeats: counts.held,
        totalSeats: counts.total,
        occupancyPct,
      };
    }),
    recentAudits: recentAudits.map((row) => ({
      ...row,
      createdAtIso: row.createdAt.toISOString(),
    })),
  };
}

export async function getAdminBrokersData() {
  const db = getDb();

  const [
    defaultCommissionBps,
    brokerRows,
    kycRows,
    ledgerTotals,
    auditRows,
    pendingTopupRows,
    walletTxRows,
  ] =
    await Promise.all([
      getSystemSettingInt(
        "default_broker_commission_bps",
        SITE_CONFIG.bookingRules.defaultBrokerCommissionBps,
      ),
      db
        .select()
        .from(brokers)
        .orderBy(desc(brokers.createdAt)),
      db.select().from(brokerKycDocuments),
      db
        .select({
          brokerId: brokerCommissionLedger.brokerId,
          entryType: brokerCommissionLedger.entryType,
          totalPaise: sql<number>`coalesce(sum(${brokerCommissionLedger.amountPaise}), 0)::int`,
        })
        .from(brokerCommissionLedger)
        .groupBy(
          brokerCommissionLedger.brokerId,
          brokerCommissionLedger.entryType,
        ),
      db
        .select({
          id: auditLogs.id,
          entityId: auditLogs.entityId,
          action: auditLogs.action,
          reason: auditLogs.reason,
          beforeState: auditLogs.beforeState,
          afterState: auditLogs.afterState,
          createdAt: auditLogs.createdAt,
          actorName: users.name,
        })
        .from(auditLogs)
        .leftJoin(users, eq(auditLogs.actorUserId, users.id))
        .where(eq(auditLogs.entityType, "BROKER"))
        .orderBy(desc(auditLogs.createdAt))
        .limit(100),
      db
        .select({
          id: brokerWalletTopupRequests.id,
          brokerId: brokerWalletTopupRequests.brokerId,
          amountPaise: brokerWalletTopupRequests.amountPaise,
          paymentMethod: brokerWalletTopupRequests.paymentMethod,
          utrReference: brokerWalletTopupRequests.utrReference,
          note: brokerWalletTopupRequests.note,
          status: brokerWalletTopupRequests.status,
          createdAt: brokerWalletTopupRequests.createdAt,
          agencyName: brokers.agencyName,
          referralCode: brokers.referralCode,
        })
        .from(brokerWalletTopupRequests)
        .innerJoin(brokers, eq(brokerWalletTopupRequests.brokerId, brokers.id))
        .where(eq(brokerWalletTopupRequests.status, "PENDING"))
        .orderBy(asc(brokerWalletTopupRequests.createdAt)),
      db
        .select()
        .from(brokerWalletTransactions)
        .orderBy(desc(brokerWalletTransactions.createdAt))
        .limit(150),
    ]);

  const docsByBroker = new Map<string, typeof kycRows>();
  for (const doc of kycRows) {
    const existing = docsByBroker.get(doc.brokerId) ?? [];
    existing.push(doc);
    docsByBroker.set(doc.brokerId, existing);
  }

  const ledgerByBroker = new Map<
    string,
    { earnedPaise: number; reversedPaise: number; paidPaise: number }
  >();
  for (const row of ledgerTotals) {
    const current = ledgerByBroker.get(row.brokerId) ?? {
      earnedPaise: 0,
      reversedPaise: 0,
      paidPaise: 0,
    };
    if (row.entryType === "EARNED") current.earnedPaise = row.totalPaise;
    if (row.entryType === "REVERSED") current.reversedPaise = row.totalPaise;
    if (row.entryType === "PAID") current.paidPaise = row.totalPaise;
    ledgerByBroker.set(row.brokerId, current);
  }

  const auditsByBroker = new Map<
    string,
    Array<{
      id: string;
      action: string;
      reason: string | null;
      actorName: string | null;
      createdAtIso: string;
      beforeState: Record<string, unknown> | null;
      afterState: Record<string, unknown> | null;
    }>
  >();
  for (const audit of auditRows) {
    const existing = auditsByBroker.get(audit.entityId) ?? [];
    existing.push({
      id: audit.id,
      action: audit.action,
      reason: audit.reason,
      actorName: audit.actorName,
      createdAtIso: audit.createdAt.toISOString(),
      beforeState: audit.beforeState,
      afterState: audit.afterState,
    });
    auditsByBroker.set(audit.entityId, existing);
  }

  const walletTxByBroker = new Map<
    string,
    Array<{
      id: string;
      txType: string;
      deltaPaise: number;
      balanceAfterPaise: number;
      reference: string | null;
      note: string;
      createdAtIso: string;
    }>
  >();
  for (const wtx of walletTxRows) {
    const existing = walletTxByBroker.get(wtx.brokerId) ?? [];
    if (existing.length < 15) {
      existing.push({
        id: wtx.id,
        txType: wtx.txType,
        deltaPaise: wtx.deltaPaise,
        balanceAfterPaise: wtx.balanceAfterPaise,
        reference: wtx.reference,
        note: wtx.note,
        createdAtIso: wtx.createdAt.toISOString(),
      });
      walletTxByBroker.set(wtx.brokerId, existing);
    }
  }

  return {
    defaultCommissionBps,
    pendingWalletTopups: pendingTopupRows.map((t) => ({
      id: t.id,
      brokerId: t.brokerId,
      agencyName: t.agencyName,
      referralCode: t.referralCode,
      amountPaise: t.amountPaise,
      paymentMethod: t.paymentMethod,
      utrReference: t.utrReference,
      note: t.note,
      createdAtIso: t.createdAt.toISOString(),
    })),
    brokers: brokerRows.map((b) => {
      const ledger = ledgerByBroker.get(b.id) ?? {
        earnedPaise: 0,
        reversedPaise: 0,
        paidPaise: 0,
      };
      return {
        id: b.id,
        referralCode: b.referralCode,
        agencyName: b.agencyName,
        contactPerson: b.contactPerson,
        phone: b.phone,
        email: b.email,
        aadhaarNumber: b.aadhaarNumber ?? null,
        gstNumber: b.gstNumber ?? null,
        panNumber: b.panNumber ?? null,
        address: b.address,
        status: b.status,
        rejectionReason: b.rejectionReason,
        commissionRateBps: b.commissionRateBps,
        effectiveCommissionBps: b.commissionRateBps ?? defaultCommissionBps,
        walletBalancePaise: b.walletBalancePaise,
        razorpayAccountId: b.razorpayAccountId ?? null,
        bankAccountHolder: b.bankAccountHolder ?? null,
        bankAccountNumber: b.bankAccountNumber ?? null,
        bankIfsc: b.bankIfsc ?? null,
        createdAtIso: b.createdAt.toISOString(),
        approvedAtIso: b.approvedAt ? b.approvedAt.toISOString() : null,
        earnedPaise: ledger.earnedPaise,
        reversedPaise: ledger.reversedPaise,
        paidPaise: ledger.paidPaise,
        payablePaise: Math.max(
          0,
          ledger.earnedPaise - ledger.reversedPaise - ledger.paidPaise,
        ),
        kycDocuments: (docsByBroker.get(b.id) ?? []).map((doc) => ({
          id: doc.id,
          docType: doc.docType,
          fileName: doc.fileName,
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
          uploadedAtIso: doc.uploadedAt.toISOString(),
        })),
        walletTransactions: walletTxByBroker.get(b.id) ?? [],
        auditHistory: auditsByBroker.get(b.id) ?? [],
      };
    }),
  };
}

export async function getAdminFleetData() {
  const db = getDb();
  const officialRouteCodes = [
    "MUM-ASHTA-01",
    "MUM-SHASTROKTA-01",
    "MUM-ASHTA-2D",
  ];

  const [routeRows, stopRows, vehicleRows, tripRows] = await Promise.all([
    db
      .select()
      .from(routes)
      .where(inArray(routes.code, officialRouteCodes))
      .orderBy(asc(routes.code)),
    db.select().from(routeStops).orderBy(asc(routeStops.stopOrder)),
    db
      .select()
      .from(vehicles)
      .where(eq(vehicles.vehicleType, "LUXURY_BUS"))
      .orderBy(asc(vehicles.name)),
    db
      .select({
        id: trips.id,
        routeId: trips.routeId,
        vehicleId: trips.vehicleId,
        departureTime: trips.departureTime,
        arrivalTime: trips.arrivalTime,
        baseFarePaise: trips.baseFarePaise,
        status: trips.status,
        routeCode: routes.code,
        routeName: routes.nameEn,
        vehicleName: vehicles.name,
        registrationNumber: vehicles.registrationNumber,
        vehicleStatus: vehicles.status,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(
        and(
          inArray(routes.code, officialRouteCodes),
          eq(vehicles.vehicleType, "LUXURY_BUS"),
        ),
      )
      .orderBy(desc(trips.departureTime))
      .limit(100),
  ]);

  const tripIds = tripRows.map((t) => t.id);
  const seatSummaryRows =
    tripIds.length > 0
      ? await db
          .select({
            tripId: tripSeats.tripId,
            status: tripSeats.status,
            count: sql<number>`count(*)::int`,
          })
          .from(tripSeats)
          .where(inArray(tripSeats.tripId, tripIds))
          .groupBy(tripSeats.tripId, tripSeats.status)
      : [];

  const seatCountsByTrip = new Map<
    string,
    { available: number; booked: number; held: number; total: number }
  >();
  for (const row of seatSummaryRows) {
    const cur = seatCountsByTrip.get(row.tripId) ?? {
      available: 0,
      booked: 0,
      held: 0,
      total: 0,
    };
    if (row.status === "AVAILABLE") cur.available += row.count;
    if (row.status === "BOOKED") cur.booked += row.count;
    if (row.status === "HELD") cur.held += row.count;
    cur.total += row.count;
    seatCountsByTrip.set(row.tripId, cur);
  }

  const stopsByRoute = new Map<string, typeof stopRows>();
  for (const stop of stopRows) {
    const arr = stopsByRoute.get(stop.routeId) ?? [];
    arr.push(stop);
    stopsByRoute.set(stop.routeId, arr);
  }

  return {
    routes: routeRows.map((r) => ({
      ...r,
      stops: stopsByRoute.get(r.id) ?? [],
    })),
    vehicles: vehicleRows.map((v) => ({
      id: v.id,
      registrationNumber: v.registrationNumber,
      name: v.name,
      vehicleType: v.vehicleType,
      acType: v.acType,
      bookingMode: v.bookingMode,
      includedRooms: v.includedRooms,
      packagePersonCount: v.packagePersonCount,
      totalSeats: v.totalSeats,
      amenities: v.amenities,
      seatLayout: v.seatLayout,
      status: v.status,
      decommissionedAtIso: v.decommissionedAt
        ? v.decommissionedAt.toISOString()
        : null,
      decommissionEffectiveDateIso: v.decommissionEffectiveDate
        ? v.decommissionEffectiveDate.toISOString()
        : null,
    })),
    trips: tripRows.map((t) => {
      const counts = seatCountsByTrip.get(t.id) ?? {
        available: 0,
        booked: 0,
        held: 0,
        total: 0,
      };
      return {
        id: t.id,
        routeId: t.routeId,
        vehicleId: t.vehicleId,
        routeCode: t.routeCode,
        routeName: t.routeName,
        vehicleName: t.vehicleName,
        registrationNumber: t.registrationNumber,
        vehicleStatus: t.vehicleStatus,
        departureTimeIso: t.departureTime.toISOString(),
        arrivalTimeIso: t.arrivalTime.toISOString(),
        baseFarePaise: t.baseFarePaise,
        status: t.status,
        seatCounts: counts,
      };
    }),
  };
}

export async function getAdminDecommissionAndRefundsData() {
  const db = getDb();

  const [vehicleRows, scheduledTripCounts, refundRows] = await Promise.all([
    db
      .select()
      .from(vehicles)
      .where(eq(vehicles.vehicleType, "LUXURY_BUS"))
      .orderBy(asc(vehicles.name)),
    db
      .select({
        vehicleId: trips.vehicleId,
        count: sql<number>`count(*)::int`,
      })
      .from(trips)
      .where(eq(trips.status, "SCHEDULED"))
      .groupBy(trips.vehicleId),
    db
      .select({
        id: refunds.id,
        bookingId: refunds.bookingId,
        pnr: bookings.pnr,
        customerName: bookings.customerName,
        customerPhone: bookings.customerPhone,
        amountPaise: refunds.amountPaise,
        reason: refunds.reason,
        status: refunds.status,
        gatewayRefundId: refunds.gatewayRefundId,
        attemptCount: refunds.attemptCount,
        lastError: refunds.lastError,
        createdAt: refunds.createdAt,
        completedAt: refunds.completedAt,
        routeName: routes.nameEn,
        registrationNumber: vehicles.registrationNumber,
      })
      .from(refunds)
      .innerJoin(bookings, eq(refunds.bookingId, bookings.id))
      .innerJoin(trips, eq(bookings.tripId, trips.id))
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .orderBy(desc(refunds.createdAt))
      .limit(100),
  ]);

  const countByVehicle = new Map(
    scheduledTripCounts.map((r) => [r.vehicleId, r.count]),
  );

  return {
    vehicles: vehicleRows.map((v) => ({
      id: v.id,
      registrationNumber: v.registrationNumber,
      name: v.name,
      vehicleType: v.vehicleType,
      status: v.status,
      scheduledTripsCount: countByVehicle.get(v.id) ?? 0,
      decommissionedAtIso: v.decommissionedAt
        ? v.decommissionedAt.toISOString()
        : null,
    })),
    refunds: refundRows.map((r) => ({
      id: r.id,
      bookingId: r.bookingId,
      pnr: r.pnr,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      amountPaise: r.amountPaise,
      reason: r.reason,
      status: r.status,
      gatewayRefundId: r.gatewayRefundId,
      attemptCount: r.attemptCount,
      lastError: r.lastError,
      routeName: r.routeName,
      registrationNumber: r.registrationNumber,
      createdAtIso: r.createdAt.toISOString(),
      completedAtIso: r.completedAt ? r.completedAt.toISOString() : null,
    })),
  };
}

export async function getAdminPricingData() {
  const db = getDb();

  const [rulesRows, maxSurgeMultiplierBps, gstRateBps, routeRows] =
    await Promise.all([
      db
        .select()
        .from(pricingRules)
        .orderBy(asc(pricingRules.priority), asc(pricingRules.createdAt)),
      getSystemSettingInt(
        "max_surge_multiplier_bps",
        SITE_CONFIG.bookingRules.maxSurgeMultiplierBps,
      ),
      getSystemSettingInt("gst_rate_bps", SITE_CONFIG.bookingRules.gstRateBps),
      db
        .select({
          id: routes.id,
          code: routes.code,
          nameEn: routes.nameEn,
        })
        .from(routes)
        .where(eq(routes.isActive, true))
        .orderBy(asc(routes.code)),
    ]);

  return {
    maxSurgeMultiplierBps,
    gstRateBps,
    routes: routeRows,
    rules: rulesRows.map((r) => ({
      id: r.id,
      name: r.name,
      ruleType: r.ruleType,
      isEnabled: r.isEnabled,
      priority: r.priority,
      validFromIso: r.validFrom ? r.validFrom.toISOString() : null,
      validUntilIso: r.validUntil ? r.validUntil.toISOString() : null,
      thresholdPct: r.thresholdPct,
      multiplierBps: r.multiplierBps,
      flatAdjustmentPaise: r.flatAdjustmentPaise,
      appliesToRouteId: r.appliesToRouteId,
      appliesToVehicleType: r.appliesToVehicleType,
    })),
  };
}

export async function getAdminBookingsData() {
  const db = getDb();

  const bookingRows = await db
    .select({
      id: bookings.id,
      pnr: bookings.pnr,
      tripId: bookings.tripId,
      channel: bookings.channel,
      customerName: bookings.customerName,
      customerPhone: bookings.customerPhone,
      customerEmail: bookings.customerEmail,
      totalAmountPaise: bookings.totalAmountPaise,
      gstPaise: bookings.gstPaise,
      status: bookings.status,
      brokerAgencyName: brokers.agencyName,
      brokerCommissionPaise: bookings.brokerCommissionPaise,
      departureTime: trips.departureTime,
      routeCode: routes.code,
      routeName: routes.nameEn,
      vehicleName: vehicles.name,
      registrationNumber: vehicles.registrationNumber,
      boardingStopId: bookings.boardingStopId,
      droppingStopId: bookings.droppingStopId,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(trips, eq(bookings.tripId, trips.id))
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .leftJoin(brokers, eq(bookings.brokerId, brokers.id))
    .orderBy(desc(bookings.createdAt))
    .limit(150);

  const bookingIds = bookingRows.map((b) => b.id);
  const stopIds = Array.from(
    new Set(
      bookingRows.flatMap((b) => [b.boardingStopId, b.droppingStopId]),
    ),
  );

  const [paxRows, paymentRows, refundRows, stopRows] = await Promise.all([
    bookingIds.length > 0
      ? db
          .select()
          .from(bookingSeats)
          .where(inArray(bookingSeats.bookingId, bookingIds))
      : Promise.resolve([]),
    bookingIds.length > 0
      ? db
          .select()
          .from(payments)
          .where(inArray(payments.bookingId, bookingIds))
      : Promise.resolve([]),
    bookingIds.length > 0
      ? db
          .select()
          .from(refunds)
          .where(inArray(refunds.bookingId, bookingIds))
      : Promise.resolve([]),
    stopIds.length > 0
      ? db
          .select({ id: routeStops.id, stopNameEn: routeStops.stopNameEn })
          .from(routeStops)
          .where(inArray(routeStops.id, stopIds))
      : Promise.resolve([]),
  ]);

  const paxByBooking = new Map<string, typeof paxRows>();
  for (const p of paxRows) {
    const arr = paxByBooking.get(p.bookingId) ?? [];
    arr.push(p);
    paxByBooking.set(p.bookingId, arr);
  }

  const payByBooking = new Map(paymentRows.map((p) => [p.bookingId, p]));
  const refundByBooking = new Map(refundRows.map((r) => [r.bookingId, r]));
  const stopNameMap = new Map(stopRows.map((s) => [s.id, s.stopNameEn]));

  return {
    bookings: bookingRows.map((b) => {
      const payment = payByBooking.get(b.id);
      const refund = refundByBooking.get(b.id);
      const passengers = paxByBooking.get(b.id) ?? [];
      return {
        id: b.id,
        pnr: b.pnr,
        tripId: b.tripId,
        channel: b.channel,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        customerEmail: b.customerEmail,
        totalAmountPaise: b.totalAmountPaise,
        gstPaise: b.gstPaise,
        status: b.status,
        brokerAgencyName: b.brokerAgencyName,
        brokerCommissionPaise: b.brokerCommissionPaise,
        departureTimeIso: b.departureTime.toISOString(),
        routeCode: b.routeCode,
        routeName: b.routeName,
        vehicleName: b.vehicleName,
        registrationNumber: b.registrationNumber,
        boardingStopName: stopNameMap.get(b.boardingStopId) ?? "Boarding stop",
        droppingStopName: stopNameMap.get(b.droppingStopId) ?? "Dropping stop",
        paymentStatus: payment?.status ?? "CREATED",
        gatewayPaymentId: payment?.gatewayPaymentId ?? null,
        refundStatus: refund?.status ?? null,
        refundAmountPaise: refund?.amountPaise ?? null,
        createdAtIso: b.createdAt.toISOString(),
        passengers: passengers.map((p) => ({
          id: p.id,
          seatNumber: p.seatNumber,
          passengerName: p.passengerName,
          passengerAge: p.passengerAge,
          passengerGender: p.passengerGender,
          farePaise: p.farePaise,
          isActive: p.isActive,
        })),
      };
    }),
  };
}

export async function getAdminUsersAndCustomersData() {
  const db = getDb();

  const [userRows, bookingRows] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt)),
    db
      .select({
        id: bookings.id,
        pnr: bookings.pnr,
        customerName: bookings.customerName,
        customerPhone: bookings.customerPhone,
        customerEmail: bookings.customerEmail,
        totalAmountPaise: bookings.totalAmountPaise,
        status: bookings.status,
        createdAt: bookings.createdAt,
        routeName: routes.nameEn,
      })
      .from(bookings)
      .innerJoin(trips, eq(bookings.tripId, trips.id))
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .orderBy(desc(bookings.createdAt))
      .limit(500),
  ]);

  const customerMap = new Map<
    string,
    {
      phone: string;
      name: string;
      email: string;
      totalBookings: number;
      confirmedBookings: number;
      totalSpentPaise: number;
      lastBookingIso: string;
      history: Array<{
        pnr: string;
        routeName: string;
        status: string;
        amountPaise: number;
        createdAtIso: string;
      }>;
    }
  >();

  for (const b of bookingRows) {
    const key = b.customerPhone.trim();
    const existing = customerMap.get(key) ?? {
      phone: b.customerPhone,
      name: b.customerName,
      email: b.customerEmail,
      totalBookings: 0,
      confirmedBookings: 0,
      totalSpentPaise: 0,
      lastBookingIso: b.createdAt.toISOString(),
      history: [],
    };
    existing.totalBookings += 1;
    if (b.status === "CONFIRMED") {
      existing.confirmedBookings += 1;
      existing.totalSpentPaise += b.totalAmountPaise;
    }
    if (b.createdAt.toISOString() > existing.lastBookingIso) {
      existing.lastBookingIso = b.createdAt.toISOString();
    }
    if (existing.history.length < 15) {
      existing.history.push({
        pnr: b.pnr,
        routeName: b.routeName,
        status: b.status,
        amountPaise: b.totalAmountPaise,
        createdAtIso: b.createdAt.toISOString(),
      });
    }
    customerMap.set(key, existing);
  }

  return {
    staffUsers: userRows.map((u) => ({
      ...u,
      createdAtIso: u.createdAt.toISOString(),
    })),
    customers: Array.from(customerMap.values()).sort(
      (a, b) => b.totalSpentPaise - a.totalSpentPaise,
    ),
  };
}

export async function getAdminNotificationsData() {
  const db = getDb();

  const [outboxRows, upcomingTripRows, settingRows] = await Promise.all([
    db
      .select()
      .from(notificationOutbox)
      .orderBy(desc(notificationOutbox.createdAt))
      .limit(100),
    db
      .select({
        id: trips.id,
        departureTime: trips.departureTime,
        routeCode: routes.code,
        routeName: routes.nameEn,
        registrationNumber: vehicles.registrationNumber,
      })
      .from(trips)
      .innerJoin(routes, eq(trips.routeId, routes.id))
      .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
      .where(eq(trips.status, "SCHEDULED"))
      .orderBy(asc(trips.departureTime))
      .limit(40),
    db
      .select({ valueText: systemSettings.valueText })
      .from(systemSettings)
      .where(eq(systemSettings.key, "site_announcement_en"))
      .limit(1),
  ]);

  return {
    announcementText: settingRows[0]?.valueText ?? "",
    channelStatus: {
      emailReady: isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY),
      whatsappApiReady: isWhatsAppCloudConfigured(),
      smsGatewayReady: isSmsGatewayConfigured(),
    },
    upcomingTrips: upcomingTripRows.map((t) => ({
      id: t.id,
      label: `${t.routeCode} — ${t.departureTime.toISOString()}`,
      routeName: t.routeName,
      departureTimeIso: t.departureTime.toISOString(),
    })),
    outbox: outboxRows.map((o) => ({
      id: o.id,
      eventType: o.eventType,
      channel: o.channel,
      recipient: o.recipient,
      subject: o.subject,
      status: o.status,
      attemptCount: o.attemptCount,
      lastError: o.lastError,
      sentAtIso: o.sentAt ? o.sentAt.toISOString() : null,
      createdAtIso: o.createdAt.toISOString(),
    })),
  };
}

export interface AdminDateTripItem {
  tripId: string;
  dateKey: string;
  departureTimeIso: string;
  arrivalTimeIso: string;
  status: string;
  routeCode: string;
  routeName: string;
  vehicleName: string;
  registrationNumber: string;
  acType: string;
  baseFarePaise: number;
  totalSeats: number;
  bookedSeats: number;
  heldSeats: number;
  blockedSeats: number;
  availableSeats: number;
  confirmedBookingsCount: number;
  pendingBookingsCount: number;
  cancelledBookingsCount: number;
  confirmedRevenuePaise: number;
  brokerCommissionPaise: number;
}

export interface AdminDateManifestPassenger {
  id: string;
  bookingId: string;
  tripId: string;
  dateKey: string;
  seatNumber: string;
  passengerName: string;
  passengerAge: number;
  passengerGender: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  boardingStopName: string;
  droppingStopName: string;
  routeCode: string;
  routeName: string;
  vehicleName: string;
  registrationNumber: string;
  departureTimeIso: string;
  bookingStatus: string;
  channel: "GUEST_WEB" | "BROKER_PORTAL" | "ADMIN_DESK";
  brokerAgencyName: string | null;
  brokerCommissionPaise: number;
  farePaise: number;
  bookingTotalPaise: number;
  paymentStatus: string;
  gatewayPaymentId: string | null;
}

export async function getAdminDateScheduleData(): Promise<{
  todayDateKey: string;
  trips: AdminDateTripItem[];
  passengers: AdminDateManifestPassenger[];
  channelStatus: {
    emailReady: boolean;
    whatsappApiReady: boolean;
    smsGatewayReady: boolean;
  };
}> {
  const db = getDb();
  const now = new Date();
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const channelStatus = {
    emailReady: isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY),
    whatsappApiReady: isWhatsAppCloudConfigured(),
    smsGatewayReady: isSmsGatewayConfigured(),
  };

  const tripRows = await db
    .select({
      trip: trips,
      route: routes,
      vehicle: vehicles,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .innerJoin(vehicles, eq(trips.vehicleId, vehicles.id))
    .where(gte(trips.departureTime, sixtyDaysAgo))
    .orderBy(asc(trips.departureTime));

  if (tripRows.length === 0) {
    return {
      todayDateKey: toIstDateKey(now),
      trips: [],
      passengers: [],
      channelStatus,
    };
  }

  const tripIds = tripRows.map((r) => r.trip.id);

  const [seatAggRows, bookingRows] = await Promise.all([
    db
      .select({
        tripId: tripSeats.tripId,
        status: tripSeats.status,
        count: sql<number>`count(*)::int`,
      })
      .from(tripSeats)
      .where(inArray(tripSeats.tripId, tripIds))
      .groupBy(tripSeats.tripId, tripSeats.status),
    db
      .select({
        booking: bookings,
        brokerAgencyName: brokers.agencyName,
      })
      .from(bookings)
      .leftJoin(brokers, eq(bookings.brokerId, brokers.id))
      .where(inArray(bookings.tripId, tripIds))
      .orderBy(desc(bookings.createdAt)),
  ]);

  const bookingIds = bookingRows.map((b) => b.booking.id);
  const stopIds = Array.from(
    new Set(
      bookingRows.flatMap((b) => [
        b.booking.boardingStopId,
        b.booking.droppingStopId,
      ]),
    ),
  );

  const [paxRows, paymentRows, stopRows] = await Promise.all([
    bookingIds.length > 0
      ? db
          .select()
          .from(bookingSeats)
          .where(inArray(bookingSeats.bookingId, bookingIds))
          .orderBy(asc(bookingSeats.seatNumber))
      : Promise.resolve([]),
    bookingIds.length > 0
      ? db
          .select({
            bookingId: payments.bookingId,
            status: payments.status,
            gatewayPaymentId: payments.gatewayPaymentId,
          })
          .from(payments)
          .where(inArray(payments.bookingId, bookingIds))
      : Promise.resolve([]),
    stopIds.length > 0
      ? db
          .select({ id: routeStops.id, stopNameEn: routeStops.stopNameEn })
          .from(routeStops)
          .where(inArray(routeStops.id, stopIds))
      : Promise.resolve([]),
  ]);

  const seatCounts = new Map<
    string,
    { booked: number; held: number; blocked: number; available: number; total: number }
  >();
  for (const row of seatAggRows) {
    const entry = seatCounts.get(row.tripId) ?? {
      booked: 0,
      held: 0,
      blocked: 0,
      available: 0,
      total: 0,
    };
    entry.total += row.count;
    if (row.status === "BOOKED") entry.booked += row.count;
    else if (row.status === "HELD") entry.held += row.count;
    else if (row.status === "BLOCKED") entry.blocked += row.count;
    else if (row.status === "AVAILABLE") entry.available += row.count;
    seatCounts.set(row.tripId, entry);
  }

  const paymentByBooking = new Map(paymentRows.map((p) => [p.bookingId, p]));
  const stopById = new Map(stopRows.map((s) => [s.id, s.stopNameEn]));
  const tripMetaById = new Map(
    tripRows.map((r) => [
      r.trip.id,
      {
        dateKey: toIstDateKey(r.trip.departureTime),
        departureTimeIso: r.trip.departureTime.toISOString(),
        routeCode: r.route.code,
        routeName: r.route.nameEn,
        vehicleName: r.vehicle.name,
        registrationNumber: r.vehicle.registrationNumber,
      },
    ]),
  );

  const tripStatsById = new Map<
    string,
    {
      confirmed: number;
      pending: number;
      cancelled: number;
      revenuePaise: number;
      brokerCommissionPaise: number;
    }
  >();

  const paxByBooking = new Map<string, typeof paxRows>();
  for (const p of paxRows) {
    const arr = paxByBooking.get(p.bookingId) ?? [];
    arr.push(p);
    paxByBooking.set(p.bookingId, arr);
  }

  const manifestPassengers: AdminDateManifestPassenger[] = [];

  for (const row of bookingRows) {
    const b = row.booking;
    const stats = tripStatsById.get(b.tripId) ?? {
      confirmed: 0,
      pending: 0,
      cancelled: 0,
      revenuePaise: 0,
      brokerCommissionPaise: 0,
    };

    if (b.status === "CONFIRMED") {
      stats.confirmed += 1;
      stats.revenuePaise += b.totalAmountPaise;
      stats.brokerCommissionPaise += b.brokerCommissionPaise ?? 0;
    } else if (b.status === "PENDING_PAYMENT") {
      stats.pending += 1;
    } else {
      stats.cancelled += 1;
    }
    tripStatsById.set(b.tripId, stats);

    const meta = tripMetaById.get(b.tripId);
    if (!meta) continue;
    const pay = paymentByBooking.get(b.id);
    const bPax = paxByBooking.get(b.id) ?? [];

    if (bPax.length > 0) {
      for (const pax of bPax) {
        manifestPassengers.push({
          id: pax.id,
          bookingId: b.id,
          tripId: b.tripId,
          dateKey: meta.dateKey,
          seatNumber: pax.seatNumber,
          passengerName: pax.passengerName,
          passengerAge: pax.passengerAge,
          passengerGender: pax.passengerGender,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          customerEmail: b.customerEmail,
          boardingStopName: stopById.get(b.boardingStopId) ?? "—",
          droppingStopName: stopById.get(b.droppingStopId) ?? "—",
          routeCode: meta.routeCode,
          routeName: meta.routeName,
          vehicleName: meta.vehicleName,
          registrationNumber: meta.registrationNumber,
          departureTimeIso: meta.departureTimeIso,
          bookingStatus: b.status,
          channel: b.channel,
          brokerAgencyName: row.brokerAgencyName,
          brokerCommissionPaise: b.brokerCommissionPaise ?? 0,
          farePaise: pax.farePaise,
          bookingTotalPaise: b.totalAmountPaise,
          paymentStatus: pay?.status ?? "UNKNOWN",
          gatewayPaymentId: pay?.gatewayPaymentId ?? null,
        });
      }
    } else {
      manifestPassengers.push({
        id: b.id,
        bookingId: b.id,
        tripId: b.tripId,
        dateKey: meta.dateKey,
        seatNumber: "PKG",
        passengerName: b.customerName,
        passengerAge: 0,
        passengerGender: "—",
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        customerEmail: b.customerEmail,
        boardingStopName: stopById.get(b.boardingStopId) ?? "—",
        droppingStopName: stopById.get(b.droppingStopId) ?? "—",
        routeCode: meta.routeCode,
        routeName: meta.routeName,
        vehicleName: meta.vehicleName,
        registrationNumber: meta.registrationNumber,
        departureTimeIso: meta.departureTimeIso,
        bookingStatus: b.status,
        channel: b.channel,
        brokerAgencyName: row.brokerAgencyName,
        brokerCommissionPaise: b.brokerCommissionPaise ?? 0,
        farePaise: b.totalAmountPaise,
        bookingTotalPaise: b.totalAmountPaise,
        paymentStatus: pay?.status ?? "UNKNOWN",
        gatewayPaymentId: pay?.gatewayPaymentId ?? null,
      });
    }
  }

  const tripItems: AdminDateTripItem[] = tripRows.map((r) => {
    const sc = seatCounts.get(r.trip.id) ?? {
      booked: 0,
      held: 0,
      blocked: 0,
      available: r.vehicle.totalSeats,
      total: r.vehicle.totalSeats,
    };
    const st = tripStatsById.get(r.trip.id) ?? {
      confirmed: 0,
      pending: 0,
      cancelled: 0,
      revenuePaise: 0,
      brokerCommissionPaise: 0,
    };
    return {
      tripId: r.trip.id,
      dateKey: toIstDateKey(r.trip.departureTime),
      departureTimeIso: r.trip.departureTime.toISOString(),
      arrivalTimeIso: r.trip.arrivalTime.toISOString(),
      status: r.trip.status,
      routeCode: r.route.code,
      routeName: r.route.nameEn,
      vehicleName: r.vehicle.name,
      registrationNumber: r.vehicle.registrationNumber,
      acType: r.vehicle.acType,
      baseFarePaise: r.trip.baseFarePaise,
      totalSeats: sc.total || r.vehicle.totalSeats,
      bookedSeats: sc.booked,
      heldSeats: sc.held,
      blockedSeats: sc.blocked,
      availableSeats: sc.available,
      confirmedBookingsCount: st.confirmed,
      pendingBookingsCount: st.pending,
      cancelledBookingsCount: st.cancelled,
      confirmedRevenuePaise: st.revenuePaise,
      brokerCommissionPaise: st.brokerCommissionPaise,
    };
  });

  return {
    todayDateKey: toIstDateKey(now),
    trips: tripItems,
    passengers: manifestPassengers,
    channelStatus,
  };
}

