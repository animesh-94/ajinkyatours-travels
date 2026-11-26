import { hash } from "bcryptjs";
import { and, eq, gte } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { buildOfficial49SeatBusLayout } from "@/lib/fleet/seat-layouts";
import { getDb, getPool, type Database } from "./index";
import {
  brokers,
  pricingRules,
  routeStops,
  routes,
  systemSettings,
  tripSeats,
  trips,
  users,
  vehicles,
} from "./schema";
import type { SeatLayoutCell, VehicleSeatLayout } from "./types";

function buildBusSeaterLayout(): VehicleSeatLayout {
  return buildOfficial49SeatBusLayout();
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

const TEMPLE_STOPS_TEMPLATE = [
  {
    cityName: "Morgaon",
    stopNameEn: "Morgaon — Shri Mayureshwar Temple",
    stopNameMr: "मोरगाव — श्री मयूरेश्वर मंदिर",
    templeNameEn: "Mayureshwar (Morgaon)",
    templeNameMr: "मयूरेश्वर (मोरगाव)",
    offsetMinutes: 240,
  },
  {
    cityName: "Siddhatek",
    stopNameEn: "Siddhatek — Shri Siddhivinayak Temple",
    stopNameMr: "सिद्धटेक — श्री सिद्धिविनायक मंदिर",
    templeNameEn: "Siddhivinayak (Siddhatek)",
    templeNameMr: "सिद्धिविनायक (सिद्धटेक)",
    offsetMinutes: 420,
  },
  {
    cityName: "Theur",
    stopNameEn: "Theur — Shri Chintamani Temple",
    stopNameMr: "थेऊर — श्री चिंतामणी मंदिर",
    templeNameEn: "Chintamani (Theur)",
    templeNameMr: "चिंतामणी (थेऊर)",
    offsetMinutes: 600,
  },
  {
    cityName: "Ranjangaon",
    stopNameEn: "Ranjangaon — Shri Mahaganpati Temple",
    stopNameMr: "रांजणगाव — श्री महागणपती मंदिर",
    templeNameEn: "Mahaganpati (Ranjangaon)",
    templeNameMr: "महागणपती (रांजणगाव)",
    offsetMinutes: 780,
  },
  {
    cityName: "Ozar",
    stopNameEn: "Ozar — Shri Vighnahar Temple",
    stopNameMr: "ओझर — श्री विघ्नहर मंदिर",
    templeNameEn: "Vighnahar (Ozar)",
    templeNameMr: "विघ्नहर (ओझर)",
    offsetMinutes: 1440,
  },
  {
    cityName: "Lenyadri",
    stopNameEn: "Lenyadri — Shri Girijatmaj Cave Temple",
    stopNameMr: "लेण्याद्री — श्री गिरीजात्मज लेणी मंदिर",
    templeNameEn: "Girijatmaj (Lenyadri)",
    templeNameMr: "गिरीजात्मज (लेण्याद्री)",
    offsetMinutes: 1620,
  },
  {
    cityName: "Mahad",
    stopNameEn: "Mahad — Shri Varadavinayak Temple",
    stopNameMr: "महड — श्री वरदविनायक मंदिर",
    templeNameEn: "Varadavinayak (Mahad)",
    templeNameMr: "वरदविनायक (महड)",
    offsetMinutes: 1980,
  },
  {
    cityName: "Pali",
    stopNameEn: "Pali — Shri Ballaleshwar Temple",
    stopNameMr: "पाली — श्री बल्लाळेश्वर मंदिर",
    templeNameEn: "Ballaleshwar (Pali)",
    templeNameMr: "बल्लाळेश्वर (पाली)",
    offsetMinutes: 2160,
  },
];

const PANDHARPUR_TEMPLE_STOPS = [
  {
    cityName: "Solapur",
    stopNameEn: "Solapur — Hotel Stay (1 Night)",
    stopNameMr: "सोलापूर — हॉटेल निवास (१ रात्र)",
    templeNameEn: "Solapur Stay",
    templeNameMr: "सोलापूर मुक्काम",
    offsetMinutes: 600,
  },
  {
    cityName: "Akkalkot",
    stopNameEn: "Akkalkot — Shri Swami Samarth Mandir",
    stopNameMr: "अक्कलकोट — श्री स्वामी समर्थ मंदिर",
    templeNameEn: "Shri Swami Samarth (Akkalkot)",
    templeNameMr: "श्री स्वामी समर्थ (अक्कलकोट)",
    offsetMinutes: 780,
  },
  {
    cityName: "Gangapur",
    stopNameEn: "Gangapur — Shri Dattatreya Nirgun Paduka",
    stopNameMr: "गाणगापूर — श्री दत्तात्रेय निर्गुण पादुका",
    templeNameEn: "Shri Dattatreya (Gangapur)",
    templeNameMr: "श्री दत्तात्रेय (गाणगापूर)",
    offsetMinutes: 1080,
  },
  {
    cityName: "Tuljapur",
    stopNameEn: "Tuljapur — Shri Tulja Bhavani Mandir",
    stopNameMr: "तुळजापूर — श्री तुळजाभवानी मंदिर",
    templeNameEn: "Tulja Bhavani (Tuljapur)",
    templeNameMr: "तुळजाभवानी (तुळजापूर)",
    offsetMinutes: 1980,
  },
  {
    cityName: "Pandharpur",
    stopNameEn: "Pandharpur — Shri Vitthal–Rukmini Mandir",
    stopNameMr: "पंढरपूर — श्री विठ्ठल-रुक्मिणी मंदिर",
    templeNameEn: "Shri Vitthal–Rukmini (Pandharpur)",
    templeNameMr: "श्री विठ्ठल-रुक्मिणी (पंढरपूर)",
    offsetMinutes: 2340,
  },
];

export interface SeedSummary {
  adminEmail: string;
  approvedBrokerEmail: string;
  routesCount: number;
  vehiclesCount: number;
  tripsCreated: number;
}

export async function seedDatabase(db: Database): Promise<SeedSummary> {
  const adminPasswordHash = await hash("AdminYatra#2026", 10);
  const brokerPasswordHash = await hash("BrokerYatra#2026", 10);
  const pendingPasswordHash = await hash("PendingYatra#2026", 10);

  // 1. Admin & Broker Users
  const ensureUser = async (input: {
    email: string;
    name: string;
    phone: string;
    passwordHash: string;
    role: "ADMIN" | "BROKER";
  }) => {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (existing[0]) return existing[0];
    const [created] = await db
      .insert(users)
      .values({
        email: input.email,
        name: input.name,
        phone: input.phone,
        passwordHash: input.passwordHash,
        role: input.role,
        isActive: true,
      })
      .returning();
    if (!created) throw new Error(`Failed to seed user ${input.email}`);
    return created;
  };

  const adminUser = await ensureUser({
    email: "admin@ajinkyatours.in",
    name: "Ajinkya Deshmukh (Admin)",
    phone: "9822045123",
    passwordHash: adminPasswordHash,
    role: "ADMIN",
  });

  const approvedBrokerUser = await ensureUser({
    email: "broker@sahyadriyatra.in",
    name: "Prashant Kulkarni",
    phone: "9823011223",
    passwordHash: brokerPasswordHash,
    role: "BROKER",
  });

  const pendingBrokerUser = await ensureUser({
    email: "pending@konkantravels.in",
    name: "Snehal Joshi",
    phone: "9819099887",
    passwordHash: pendingPasswordHash,
    role: "BROKER",
  });

  // 2. Brokers
  const existingApprovedBroker = await db
    .select()
    .from(brokers)
    .where(eq(brokers.userId, approvedBrokerUser.id))
    .limit(1);
  if (!existingApprovedBroker[0]) {
    await db.insert(brokers).values({
      userId: approvedBrokerUser.id,
      referralCode: "SYT2026",
      agencyName: "Sahyadri Yatra Travels",
      contactPerson: "Prashant Kulkarni",
      phone: "9823011223",
      email: "broker@sahyadriyatra.in",
      gstNumber: "27AABCS1234F1Z9",
      panNumber: "AABCS1234F",
      address: "Shop 12, Tilak Road, Sadashiv Peth, Pune 411030",
      status: "APPROVED",
      commissionRateBps: 800,
      approvedAt: new Date(),
      approvedBy: adminUser.id,
    });
  }

  const existingPendingBroker = await db
    .select()
    .from(brokers)
    .where(eq(brokers.userId, pendingBrokerUser.id))
    .limit(1);
  if (!existingPendingBroker[0]) {
    await db.insert(brokers).values({
      userId: pendingBrokerUser.id,
      referralCode: "KPT2026",
      agencyName: "Konkan Pilgrim Tours",
      contactPerson: "Snehal Joshi",
      phone: "9819099887",
      email: "pending@konkantravels.in",
      gstNumber: "27AABCK8877G1Z2",
      panNumber: "AABCK8877G",
      address: "Gokhale Road North, Dadar West, Mumbai 400028",
      status: "PENDING",
    });
  }

  // 3. System Settings
  const defaultSettings = [
    {
      key: "default_broker_commission_bps",
      valueInt: SITE_CONFIG.bookingRules.defaultBrokerCommissionBps,
    },
    {
      key: "max_surge_multiplier_bps",
      valueInt: SITE_CONFIG.bookingRules.maxSurgeMultiplierBps,
    },
    {
      key: "gst_rate_bps",
      valueInt: SITE_CONFIG.bookingRules.gstRateBps,
    },
  ];
  for (const s of defaultSettings) {
    await db
      .insert(systemSettings)
      .values({
        key: s.key,
        valueInt: s.valueInt,
        updatedBy: adminUser.id,
      })
      .onConflictDoNothing();
  }

  // 4. Routes & Ordered Route Stops (Two Official Mumbai Yatra Circuits)
  const routeDefs = [
    {
      code: "MUM-ASHTA-01",
      originCity: "MUMBAI" as const,
      nameEn: "Ashtavinayak – Jejuri – Prati Balaji (3 Days)",
      nameMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी (३ दिवस)",
      descriptionEn:
        "Every Friday 3-Day 2x2 AC Luxury Bus tour from Mumbai (Borivali–Dadar & Dadar–Thane) covering Mahad, Pali, Ranjangaon, Theur, Siddhatek, Morgaon, Jejuri, Prati Balaji, Ozar & Lenyadri with 2 Nights Pune hotel stay.",
      descriptionMr:
        "दर शुक्रवारी मुंबईहून (बोरिवली–दादर व दादर–ठाणे) सर्व अष्टविनायक मंदिरे, जेजुरी आणि प्रतिबालाजी दर्शनाची ३ दिवसांची २x२ एसी लक्झरी बस यात्रा (पुणे २ रात्री मुक्काम).",
      durationHours: 60,
      distanceKm: 760,
      templeStops: TEMPLE_STOPS_TEMPLATE,
      boarding: [
        {
          cityName: "Mumbai",
          stopNameEn: "Borivali East — National Park Gate (Borivali–Dadar)",
          stopNameMr: "बोरिवली पूर्व — नॅशनल पार्क गेट",
          offsetMinutes: 0,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Dadar — Giridhari Sadan / Dadar TT Circle",
          stopNameMr: "दादर — गिरिधारी सदन / दादर टीटी सर्कल",
          offsetMinutes: 45,
        },
        {
          cityName: "Thane",
          stopNameEn: "Thane — Teen Hath Naka (Dadar–Thane)",
          stopNameMr: "ठाणे — तीन हात नाका",
          offsetMinutes: 85,
        },
      ],
      dropping: [
        {
          cityName: "Thane",
          stopNameEn: "Thane — Teen Hath Naka Drop",
          stopNameMr: "ठाणे — तीन हात नाका उतार",
          offsetMinutes: 3500,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Dadar — Dadar TT / Giridhari Sadan Drop",
          stopNameMr: "दादर — दादर टीटी / गिरिधारी सदन उतार",
          offsetMinutes: 3550,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Borivali East — National Park Drop",
          stopNameMr: "बोरिवली पूर्व — नॅशनल पार्क उतार",
          offsetMinutes: 3600,
        },
      ],
    },
    {
      code: "MUM-PANDH-01",
      originCity: "MUMBAI" as const,
      nameEn: "Pandharpur – Gangapur – Tuljapur – Akkalkot (3 Days)",
      nameMr: "पंढरपूर – गाणगापूर – तुळजापूर – अक्कलकोट (३ दिवस)",
      descriptionEn:
        "Monthly 3-Day 2x2 Push-Back AC Luxury Bus tour from Mumbai (Borivali–Dadar & Dadar–Thane) covering Solapur (1 Night stay), Akkalkot, Gangapur, Tuljapur & Pandharpur.",
      descriptionMr:
        "दरमहा मुंबईहून (बोरिवली–दादर व दादर–ठाणे) सोलापूर मुक्कामासह अक्कलकोट, गाणगापूर, तुळजापूर व पंढरपूर दर्शनाची ३ दिवसांची २x२ एसी लक्झरी बस यात्रा.",
      durationHours: 60,
      distanceKm: 980,
      templeStops: PANDHARPUR_TEMPLE_STOPS,
      boarding: [
        {
          cityName: "Mumbai",
          stopNameEn: "Borivali East — National Park Gate (Borivali to Dadar)",
          stopNameMr: "बोरिवली पूर्व — नॅशनल पार्क गेट",
          offsetMinutes: 0,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Dadar — Giridhari Sadan / Dadar TT Circle",
          stopNameMr: "दादर — गिरिधारी सदन / दादर टीटी सर्कल",
          offsetMinutes: 45,
        },
        {
          cityName: "Thane",
          stopNameEn: "Thane — Teen Hath Naka (Dadar to Thane)",
          stopNameMr: "ठाणे — तीन हात नाका",
          offsetMinutes: 85,
        },
      ],
      dropping: [
        {
          cityName: "Thane",
          stopNameEn: "Thane — Teen Hath Naka Drop",
          stopNameMr: "ठाणे — तीन हात नाका उतार",
          offsetMinutes: 3500,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Dadar — Dadar TT / Giridhari Sadan Drop",
          stopNameMr: "दादर — दादर टीटी / गिरिधारी सदन उतार",
          offsetMinutes: 3550,
        },
        {
          cityName: "Mumbai",
          stopNameEn: "Borivali East — National Park Drop",
          stopNameMr: "बोरिवली पूर्व — नॅशनल पार्क उतार",
          offsetMinutes: 3600,
        },
      ],
    },
  ];

  const routeMap = new Map<string, string>();
  for (const r of routeDefs) {
    const existing = await db
      .select()
      .from(routes)
      .where(eq(routes.code, r.code))
      .limit(1);
    if (existing[0]) {
      routeMap.set(r.code, existing[0].id);
      continue;
    }

    const [insertedRoute] = await db
      .insert(routes)
      .values({
        code: r.code,
        originCity: r.originCity,
        nameEn: r.nameEn,
        nameMr: r.nameMr,
        descriptionEn: r.descriptionEn,
        descriptionMr: r.descriptionMr,
        durationHours: r.durationHours,
        distanceKm: r.distanceKm,
        isActive: true,
      })
      .returning({ id: routes.id });

    if (!insertedRoute) throw new Error(`Failed to seed route ${r.code}`);
    routeMap.set(r.code, insertedRoute.id);

    const combinedStops = [
      ...r.boarding.map((b) => ({
        cityName: b.cityName,
        stopNameEn: b.stopNameEn,
        stopNameMr: b.stopNameMr,
        templeNameEn: null as string | null,
        templeNameMr: null as string | null,
        isBoardingPoint: true,
        isDroppingPoint: false,
        offsetMinutes: b.offsetMinutes,
      })),
      ...r.templeStops.map((t) => ({
        cityName: t.cityName,
        stopNameEn: t.stopNameEn,
        stopNameMr: t.stopNameMr,
        templeNameEn: t.templeNameEn,
        templeNameMr: t.templeNameMr,
        isBoardingPoint: false,
        isDroppingPoint: false,
        offsetMinutes: t.offsetMinutes,
      })),
      ...r.dropping.map((d) => ({
        cityName: d.cityName,
        stopNameEn: d.stopNameEn,
        stopNameMr: d.stopNameMr,
        templeNameEn: null as string | null,
        templeNameMr: null as string | null,
        isBoardingPoint: false,
        isDroppingPoint: true,
        offsetMinutes: d.offsetMinutes,
      })),
    ];

    await db.insert(routeStops).values(
      combinedStops.map((s, idx) => ({
        routeId: insertedRoute.id,
        stopOrder: idx + 1,
        ...s,
      })),
    );
  }

  // 5. Fleet Vehicles (Official 49-seat 2x2 AC Luxury Buses)
  const vehicleDefs = [
    {
      registrationNumber: "MH12AT1001",
      name: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
      vehicleType: "LUXURY_BUS" as const,
      acType: "AC" as const,
      bookingMode: "PER_SEAT" as const,
      includedRooms: 1,
      packagePersonCount: null,
      amenities: [
        "2x2 Push-Back AC Coach",
        "49-Seat Official Matrix",
        "Charging Port",
        "GPS",
      ],
      seatLayout: buildBusSeaterLayout(),
    },
    {
      registrationNumber: "MH12AT2002",
      name: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
      vehicleType: "LUXURY_BUS" as const,
      acType: "AC" as const,
      bookingMode: "PER_SEAT" as const,
      includedRooms: 1,
      packagePersonCount: null,
      amenities: [
        "2x2 Push-Back AC Coach",
        "49-Seat Official Matrix",
        "AC Hotel Stay",
        "GPS",
      ],
      seatLayout: buildBusSeaterLayout(),
    },
    {
      registrationNumber: "MH14AT3003",
      name: "Ballaleshwar Innova Crysta",
      vehicleType: "PRIVATE_CAR" as const,
      acType: "AC" as const,
      bookingMode: "FULL_VEHICLE" as const,
      includedRooms: 2,
      packagePersonCount: 6,
      amenities: ["Dual AC", "2 Hotel Rooms Included", "Experienced Chauffeur"],
      seatLayout: buildPrivateCarLayout(6),
    },
  ];

  const vehicleMap = new Map<
    string,
    { id: string; seatLayout: VehicleSeatLayout; durationOffsetHours: number }
  >();
  for (const v of vehicleDefs) {
    const existing = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.registrationNumber, v.registrationNumber))
      .limit(1);
    if (existing[0]) {
      vehicleMap.set(v.registrationNumber, {
        id: existing[0].id,
        seatLayout: existing[0].seatLayout,
        durationOffsetHours: v.vehicleType === "PRIVATE_CAR" ? 42 : 52,
      });
      continue;
    }

    const [inserted] = await db
      .insert(vehicles)
      .values({
        registrationNumber: v.registrationNumber,
        name: v.name,
        vehicleType: v.vehicleType,
        acType: v.acType,
        bookingMode: v.bookingMode,
        includedRooms: v.includedRooms,
        packagePersonCount: v.packagePersonCount,
        totalSeats: v.seatLayout.seats.length,
        amenities: v.amenities,
        seatLayout: v.seatLayout,
        status: "ACTIVE",
      })
      .returning();
    if (!inserted) {
      throw new Error(`Failed to seed vehicle ${v.registrationNumber}`);
    }
    vehicleMap.set(v.registrationNumber, {
      id: inserted.id,
      seatLayout: inserted.seatLayout,
      durationOffsetHours: v.vehicleType === "PRIVATE_CAR" ? 42 : 52,
    });
  }

  // 6. Upcoming Trips + Materialized Trip Seats
  const now = new Date();
  const baseDayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const istFiveThirtyAmOffsetMs = 0; // 00:00 UTC === 05:30 IST!

  const scheduleTemplates = [
    // Route 1: Ashtavinayak – Jejuri – Prati Balaji (Every Friday)
    {
      routeCode: "MUM-ASHTA-01",
      reg: "MH12AT1001",
      daysFromNow: 2,
      baseFarePaise: 600000, // ₹6,000 AC Bus + Non-AC Room
    },
    {
      routeCode: "MUM-ASHTA-01",
      reg: "MH12AT2002",
      daysFromNow: 9,
      baseFarePaise: 650000, // ₹6,500 AC Bus + AC Room
    },
    // Route 2: Pandharpur – Gangapur – Tuljapur – Akkalkot (Monthly Schedule)
    {
      routeCode: "MUM-PANDH-01",
      reg: "MH12AT1001",
      daysFromNow: 5,
      baseFarePaise: 650000, // ₹6,500 AC Bus + Non-AC Room
    },
    {
      routeCode: "MUM-PANDH-01",
      reg: "MH12AT2002",
      daysFromNow: 12,
      baseFarePaise: 680000, // ₹6,800 AC Bus + AC Room
    },
  ];

  let tripsCreated = 0;
  for (const tpl of scheduleTemplates) {
    const routeId = routeMap.get(tpl.routeCode);
    const vehicle = vehicleMap.get(tpl.reg);
    if (!routeId || !vehicle) continue;

    const existingFutureTrip = await db
      .select({ id: trips.id })
      .from(trips)
      .where(
        and(
          eq(trips.routeId, routeId),
          eq(trips.vehicleId, vehicle.id),
          gte(trips.departureTime, now),
        ),
      )
      .limit(1);

    if (existingFutureTrip[0]) continue;

    const departureTime = new Date(
      baseDayUtc.getTime() +
        tpl.daysFromNow * 24 * 60 * 60 * 1000 +
        istFiveThirtyAmOffsetMs,
    );
    const arrivalTime = new Date(
      departureTime.getTime() + vehicle.durationOffsetHours * 60 * 60 * 1000,
    );

    const [createdTrip] = await db
      .insert(trips)
      .values({
        routeId,
        vehicleId: vehicle.id,
        departureTime,
        arrivalTime,
        baseFarePaise: tpl.baseFarePaise,
        status: "SCHEDULED",
      })
      .returning({ id: trips.id });

    if (!createdTrip) continue;

    await db.insert(tripSeats).values(
      vehicle.seatLayout.seats.map((cell) => ({
        tripId: createdTrip.id,
        seatNumber: cell.seatNumber,
        deck: cell.deck,
        seatType: cell.seatType,
        rowIndex: cell.rowIndex,
        colIndex: cell.colIndex,
        isLadiesOnly: cell.isLadiesOnly,
        seatFarePaise: Math.max(100, tpl.baseFarePaise + cell.fareDeltaPaise),
        status: "AVAILABLE" as const,
      })),
    );
    tripsCreated += 1;
  }

  // 7. Pricing Rules (insert only if table empty so admin toggles stay intact)
  const existingRules = await db.select({ id: pricingRules.id }).from(pricingRules).limit(1);
  if (existingRules.length === 0) {
    await db.insert(pricingRules).values([
      {
        name: "Last 10% Seats Inventory Surge",
        ruleType: "LOW_INVENTORY_SURGE",
        isEnabled: true,
        priority: 10,
        thresholdPct: 10,
        multiplierBps: 1500,
        flatAdjustmentPaise: 0,
      },
      {
        name: "Weekend Yatra Departure Surcharge",
        ruleType: "WEEKEND_SURCHARGE",
        isEnabled: true,
        priority: 20,
        multiplierBps: 1000,
        flatAdjustmentPaise: 0,
      },
      {
        name: "Maghi Ganeshotsav Festive Tariff",
        ruleType: "FESTIVE_MULTIPLIER",
        isEnabled: false,
        priority: 30,
        multiplierBps: 2000,
        flatAdjustmentPaise: 0,
      },
    ]);
  }

  return {
    adminEmail: adminUser.email,
    approvedBrokerEmail: approvedBrokerUser.email,
    routesCount: routeMap.size,
    vehiclesCount: vehicleMap.size,
    tripsCreated,
  };
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("seed.ts");

if (isDirectExecution) {
  const db = getDb();
  seedDatabase(db)
    .then(async (summary) => {
      process.stdout.write(
        `Seed completed cleanly: ${JSON.stringify(summary)}\n`,
      );
      await getPool().end();
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await getPool().end();
      process.exit(1);
    });
}

