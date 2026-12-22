import { notFound } from "next/navigation";
import {
  AdminOverviewClient,
  type AdminOverviewData,
} from "@/components/admin/admin-overview-client";
import { AdminShell, type AdminSectionKey } from "@/components/admin/admin-shell";
import {
  BookingsAdminClient,
  type AdminBookingRow,
} from "@/components/admin/bookings-admin-client";
import { DateScheduleAdminClient } from "@/components/admin/date-schedule-admin-client";
import type {
  AdminDateManifestPassenger,
  AdminDateTripItem,
} from "@/lib/admin/queries";
import { getUpcomingFridaysIst, toIstDateKey } from "@/lib/time";
import {
  BrokersAdminClient,
  type AdminBrokerRow,
} from "@/components/admin/brokers-admin-client";
import {
  DecommissionWizard,
  type AdminRefundRow,
  type DecommissionVehicleOption,
} from "@/components/admin/decommission-wizard";
import {
  FleetAdminClient,
  type AdminRouteRow,
  type AdminTripRow,
  type AdminVehicleRow,
} from "@/components/admin/fleet-admin-client";
import {
  NotificationsAdminClient,
  type AdminOutboxRow,
} from "@/components/admin/notifications-admin-client";
import {
  PricingAdminClient,
  type AdminPricingRuleRow,
} from "@/components/admin/pricing-admin-client";
import {
  UsersAdminClient,
  type AdminCustomerRow,
  type AdminStaffUserRow,
} from "@/components/admin/users-admin-client";

export const dynamic = "force-dynamic";

const PREVIEW_OVERVIEW_DATA: AdminOverviewData = {
  pendingBrokersCount: 2,
  approvedBrokersCount: 14,
  activeVehiclesCount: 8,
  decommissionedVehiclesCount: 1,
  scheduledTripsCount: 18,
  confirmedBookingsCount: 246,
  confirmedRevenuePaise: 78450000,
  attentionRefundsCount: 2,
  failedOutboxCount: 1,
  periodStats: {
    todayBookings: 14,
    weekBookings: 68,
    monthBookings: 246,
    todayRevenuePaise: 4280000,
    weekRevenuePaise: 21450000,
    monthRevenuePaise: 78450000,
  },
  channelBreakdown: [
    {
      channel: "GUEST_WEB",
      label: "Direct Website",
      bookingsCount: 164,
      revenuePaise: 51200000,
    },
    {
      channel: "BROKER_PORTAL",
      label: "Broker & Agent Portal",
      bookingsCount: 82,
      revenuePaise: 27250000,
    },
  ],
  recentTransactions: [
    {
      id: "tx-1",
      pnr: "AT-84299",
      customerName: "Rohan Deshpande",
      amountPaise: 524800,
      status: "CAPTURED",
      gatewayName: "RAZORPAY",
      gatewayPaymentId: "pay_Px99401AB",
      createdAtIso: "2026-11-17T16:10:00.000Z",
    },
    {
      id: "tx-2",
      pnr: "AT-84295",
      customerName: "Anjali Kulkarni",
      amountPaise: 1942500,
      status: "CAPTURED",
      gatewayName: "RAZORPAY",
      gatewayPaymentId: "pay_Px99384CD",
      createdAtIso: "2026-11-17T13:20:00.000Z",
    },
    {
      id: "tx-3",
      pnr: "AT-84291",
      customerName: "Mangesh Patwardhan",
      amountPaise: 524800,
      status: "REFUND_PENDING",
      gatewayName: "RAZORPAY",
      gatewayPaymentId: "pay_Px98112EF",
      createdAtIso: "2026-11-16T12:00:00.000Z",
    },
  ],
  weeklyThroughput: [
    { week: "28 Sep", confirmed: 22, cancelled: 1 },
    { week: "05 Oct", confirmed: 28, cancelled: 2 },
    { week: "12 Oct", confirmed: 31, cancelled: 1 },
    { week: "19 Oct", confirmed: 35, cancelled: 3 },
    { week: "26 Oct", confirmed: 29, cancelled: 2 },
    { week: "02 Nov", confirmed: 38, cancelled: 1 },
    { week: "09 Nov", confirmed: 41, cancelled: 2 },
    { week: "16 Nov", confirmed: 44, cancelled: 1 },
  ],
  upcomingDepartures: [
    {
      id: "preview-trip-1",
      routeCode: "MUM-ASHTA-01",
      routeName: "Mumbai — Complete Ashtavinayak Yatra",
      vehicleName: "Mayureshwar Volvo 9600 AC",
      registrationNumber: "MH12AT1001",
      vehicleType: "LUXURY_BUS",
      departureTimeIso: "2026-11-21T00:00:00.000Z",
      bookedSeats: 36,
      heldSeats: 2,
      totalSeats: 40,
      occupancyPct: 90,
    },
    {
      id: "preview-trip-2",
      routeCode: "MUM-SHASTROKTA-01",
      routeName: "Shastrokta Ashtavinayak (3 Days)",
      vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
      registrationNumber: "MH12AT2002",
      vehicleType: "LUXURY_BUS",
      departureTimeIso: "2026-12-25T00:00:00.000Z",
      bookedSeats: 21,
      heldSeats: 1,
      totalSeats: 49,
      occupancyPct: 43,
    },
    {
      id: "preview-trip-3",
      routeCode: "MUM-ASHTA-2D",
      routeName: "Ashtavinayak (2 Days)",
      vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
      registrationNumber: "MH12AT1001",
      vehicleType: "LUXURY_BUS",
      departureTimeIso: "2027-01-01T00:00:00.000Z",
      bookedSeats: 34,
      heldSeats: 0,
      totalSeats: 49,
      occupancyPct: 69,
    },
    {
      id: "preview-trip-4",
      routeCode: "MUM-ASHTA-01",
      routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
      vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
      registrationNumber: "MH12AT1001",
      vehicleType: "LUXURY_BUS",
      departureTimeIso: "2027-01-08T00:00:00.000Z",
      bookedSeats: 14,
      heldSeats: 0,
      totalSeats: 49,
      occupancyPct: 29,
    },
  ],
  recentAudits: [
    {
      id: "audit-1",
      entityType: "BROKER",
      entityId: "b1",
      action: "BROKER_APPROVED",
      reason: "Verified Aadhaar card and bank account details for Sahyadri Yatra Travels",
      actorName: "Ajinkya Deshmukh",
      actorEmail: "admin@ajinkyatours.in",
      createdAtIso: "2026-11-17T16:15:00.000Z",
    },
    {
      id: "audit-2",
      entityType: "PRICING_RULE",
      entityId: "p1",
      action: "PRICING_RULE_TOGGLED",
      reason: "Enabled Weekend Yatra Departure Surcharge (+10%)",
      actorName: "Ajinkya Deshmukh",
      actorEmail: "admin@ajinkyatours.in",
      createdAtIso: "2026-11-17T14:40:00.000Z",
    },
    {
      id: "audit-3",
      entityType: "TRIP",
      entityId: "t1",
      action: "TRIP_SCHEDULED",
      reason: "Materialized 40 seats for MUM-ASHTA-01 departure",
      actorName: "Sneha Kulkarni",
      actorEmail: "ops@ajinkyatours.in",
      createdAtIso: "2026-11-17T11:20:00.000Z",
    },
    {
      id: "audit-4",
      entityType: "REFUND",
      entityId: "r1",
      action: "REFUND_RETRY_TRIGGERED",
      reason: "Manual admin refund retry settled for booking",
      actorName: "Ajinkya Deshmukh",
      actorEmail: "admin@ajinkyatours.in",
      createdAtIso: "2026-11-16T18:05:00.000Z",
    },
  ],
};

const PREVIEW_BROKERS: AdminBrokerRow[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    referralCode: "SYT2026",
    agencyName: "Sahyadri Yatra Travels",
    contactPerson: "Prashant Kulkarni",
    phone: "9823011223",
    email: "broker@sahyadriyatra.in",
    aadhaarNumber: "451288901234",
    bankAccountHolder: "Sahyadri Yatra Travels",
    bankAccountNumber: "50100234567890",
    bankIfsc: "HDFC0001234",
    address: "Shop 12, Gokhale Road North, Dadar West, Mumbai 400028",
    status: "APPROVED",
    rejectionReason: null,
    commissionRateBps: 800,
    effectiveCommissionBps: 800,
    walletBalancePaise: 1250000,
    createdAtIso: "2026-10-12T06:00:00.000Z",
    approvedAtIso: "2026-10-13T09:30:00.000Z",
    earnedPaise: 425000,
    reversedPaise: 24000,
    paidPaise: 250000,
    payablePaise: 151000,
    kycDocuments: [
      {
        id: "doc-1",
        docType: "AADHAAR_CARD",
        fileName: "sahyadri-aadhaar.pdf",
        mimeType: "application/pdf",
        sizeBytes: 184320,
        uploadedAtIso: "2026-10-12T06:05:00.000Z",
      },
      {
        id: "doc-2",
        docType: "BANK_PROOF",
        fileName: "sahyadri-cancelled-cheque.pdf",
        mimeType: "application/pdf",
        sizeBytes: 242100,
        uploadedAtIso: "2026-10-12T06:06:00.000Z",
      },
    ],
    auditHistory: [
      {
        id: "aud-b1",
        action: "BROKER_APPROVE",
        reason: "Verified Aadhaar card & bank account details",
        actorName: "Ajinkya Deshmukh",
        createdAtIso: "2026-10-13T09:30:00.000Z",
        beforeState: { status: "PENDING" },
        afterState: { status: "APPROVED" },
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    referralCode: "KPT2026",
    agencyName: "Konkan Pilgrim Tours",
    contactPerson: "Snehal Joshi",
    phone: "9819099887",
    email: "pending@konkantravels.in",
    aadhaarNumber: "672399104567",
    bankAccountHolder: "Konkan Pilgrim Tours",
    bankAccountNumber: "30981234567891",
    bankIfsc: "SBIN0004321",
    address: "Gokhale Road North, Dadar West, Mumbai 400028",
    status: "PENDING",
    rejectionReason: null,
    commissionRateBps: null,
    effectiveCommissionBps: 800,
    walletBalancePaise: 0,
    createdAtIso: "2026-11-16T08:15:00.000Z",
    approvedAtIso: null,
    earnedPaise: 0,
    reversedPaise: 0,
    paidPaise: 0,
    payablePaise: 0,
    kycDocuments: [
      {
        id: "doc-3",
        docType: "AADHAAR_CARD",
        fileName: "konkan-aadhaar.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 132000,
        uploadedAtIso: "2026-11-16T08:16:00.000Z",
      },
    ],
    auditHistory: [],
  },
];

const PREVIEW_ROUTES: AdminRouteRow[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    code: "MUM-ASHTA-01",
    originCity: "MUMBAI",
    nameEn: "Mumbai — Complete Ashtavinayak Yatra",
    nameMr: "मुंबई — संपूर्ण अष्टविनायक यात्रा",
    descriptionEn: "3-day guided circuit covering all 8 Ganpati temples.",
    descriptionMr: "सर्व ८ गणपती मंदिरांची ३ दिवसांची यात्रा.",
    durationHours: 54,
    distanceKm: 710,
    isActive: true,
    stops: [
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
        stopNameEn: "Morgaon — Shri Mayureshwar Temple",
        stopNameMr: "मोरगाव — श्री मयूरेश्वर मंदिर",
        templeNameEn: "Mayureshwar (Morgaon)",
        templeNameMr: "मयूरेश्वर (मोरगाव)",
        isBoardingPoint: false,
        isDroppingPoint: true,
        offsetMinutes: 240,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    code: "MUM-SHASTROKTA-01",
    originCity: "MUMBAI",
    nameEn: "Shastrokta Ashtavinayak (3 Days)",
    nameMr: "शास्त्रोक्त अष्टविनायक (३ दिवस)",
    descriptionEn: "Every Friday 3-day Shastrokta sequence departure from Mumbai.",
    descriptionMr: "मुंबईतून दर शुक्रवारी ३ दिवसांची शास्त्रोक्त अष्टविनायक यात्रा.",
    durationHours: 60,
    distanceKm: 840,
    isActive: true,
    stops: [
      {
        stopOrder: 1,
        cityName: "Mumbai",
        stopNameEn: "Borivali — National Park · 4:45 AM",
        stopNameMr: "बोरिवली — नॅशनल पार्क · ४:४५ AM",
        templeNameEn: null,
        templeNameMr: null,
        isBoardingPoint: true,
        isDroppingPoint: true,
        offsetMinutes: 0,
      },
      {
        stopOrder: 2,
        cityName: "Pali",
        stopNameEn: "Pali — Shri Ballaleshwar Temple",
        stopNameMr: "पाली — श्री बल्लाळेश्वर मंदिर",
        templeNameEn: "Ballaleshwar (Pali)",
        templeNameMr: "बल्लाळेश्वर (पाली)",
        isBoardingPoint: false,
        isDroppingPoint: true,
        offsetMinutes: 1900,
      },
    ],
  },
];

const PREVIEW_VEHICLES: AdminVehicleRow[] = [
  {
    id: "33333333-3333-4333-8333-333333333301",
    registrationNumber: "MH12AT1001",
    name: "Mayureshwar Volvo 9600 AC",
    vehicleType: "LUXURY_BUS",
    acType: "AC",
    bookingMode: "PER_SEAT",
    includedRooms: 1,
    packagePersonCount: null,
    totalSeats: 40,
    amenities: ["AC Pushback", "Reading Lamp", "GPS"],
    seatLayout: {
      rows: 2,
      cols: 4,
      hasUpperDeck: false,
      aisleAfterCol: 1,
      seats: [
        {
          seatNumber: "S1",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 0,
          isLadiesOnly: true,
          fareDeltaPaise: 0,
        },
        {
          seatNumber: "S2",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 1,
          isLadiesOnly: true,
          fareDeltaPaise: 0,
        },
        {
          seatNumber: "S3",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 2,
          isLadiesOnly: false,
          fareDeltaPaise: 0,
        },
        {
          seatNumber: "S4",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 3,
          isLadiesOnly: false,
          fareDeltaPaise: 0,
        },
      ],
    },
    status: "ACTIVE",
    decommissionedAtIso: null,
    decommissionEffectiveDateIso: null,
  },
  {
    id: "33333333-3333-4333-8333-333333333302",
    registrationNumber: "MH14AT3003",
    name: "Ballaleshwar Innova Crysta",
    vehicleType: "PRIVATE_CAR",
    acType: "AC",
    bookingMode: "FULL_VEHICLE",
    includedRooms: 2,
    packagePersonCount: 6,
    totalSeats: 6,
    amenities: ["Dual AC", "2 Hotel Rooms Included"],
    seatLayout: {
      rows: 2,
      cols: 2,
      hasUpperDeck: false,
      aisleAfterCol: null,
      seats: [
        {
          seatNumber: "C1",
          deck: "LOWER",
          seatType: "SEATER",
          rowIndex: 0,
          colIndex: 0,
          isLadiesOnly: false,
          fareDeltaPaise: 0,
        },
      ],
    },
    status: "ACTIVE",
    decommissionedAtIso: null,
    decommissionEffectiveDateIso: null,
  },
];

const PREVIEW_TRIPS: AdminTripRow[] = [
  {
    id: "trip-1",
    routeId: PREVIEW_ROUTES[0]!.id,
    vehicleId: PREVIEW_VEHICLES[0]!.id,
    routeCode: "MUM-ASHTA-01",
    routeName: "Mumbai — Complete Ashtavinayak Yatra",
    vehicleName: "Mayureshwar Volvo 9600 AC",
    registrationNumber: "MH12AT1001",
    vehicleStatus: "ACTIVE",
    departureTimeIso: "2026-11-21T00:00:00.000Z",
    arrivalTimeIso: "2026-11-23T15:30:00.000Z",
    baseFarePaise: 249900,
    status: "SCHEDULED",
    seatCounts: { available: 4, booked: 36, held: 0, total: 40 },
  },
  {
    id: "trip-2",
    routeId: PREVIEW_ROUTES[1]!.id,
    vehicleId: PREVIEW_VEHICLES[1]!.id,
    routeCode: "MUM-SHASTROKTA-01",
    routeName: "Shastrokta Ashtavinayak (3 Days)",
    vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
    registrationNumber: "MH12AT2002",
    vehicleStatus: "ACTIVE",
    departureTimeIso: "2026-12-25T00:00:00.000Z",
    arrivalTimeIso: "2026-12-27T12:00:00.000Z",
    baseFarePaise: 750000,
    status: "SCHEDULED",
    seatCounts: { available: 41, booked: 8, held: 0, total: 49 },
  },
];

const PREVIEW_BOOKINGS: AdminBookingRow[] = [
  {
    id: "bk-1",
    pnr: "AT-84299",
    tripId: "trip-1",
    channel: "GUEST_WEB",
    customerName: "Rohan Deshpande",
    customerPhone: "9822098765",
    customerEmail: "rohan@example.com",
    totalAmountPaise: 524800,
    gstPaise: 25000,
    status: "CONFIRMED",
    brokerAgencyName: null,
    brokerCommissionPaise: null,
    departureTimeIso: "2026-11-21T00:00:00.000Z",
    routeCode: "MUM-ASHTA-01",
    routeName: "Mumbai — Complete Ashtavinayak Yatra",
    vehicleName: "Mayureshwar Volvo 9600 AC",
    registrationNumber: "MH12AT1001",
    boardingStopName: "Dadar East — Pritam Hotel",
    droppingStopName: "Dadar East — Swaminarayan Mandir Drop",
    paymentStatus: "CAPTURED",
    gatewayPaymentId: "pay_Px99401AB",
    refundStatus: null,
    refundAmountPaise: null,
    createdAtIso: "2026-11-17T16:10:00.000Z",
    passengers: [
      {
        id: "pax-1",
        seatNumber: "S5",
        passengerName: "Rohan Deshpande",
        passengerAge: 41,
        passengerGender: "MALE",
        farePaise: 262400,
        isActive: true,
      },
      {
        id: "pax-2",
        seatNumber: "S6",
        passengerName: "Aditi Deshpande",
        passengerAge: 38,
        passengerGender: "FEMALE",
        farePaise: 262400,
        isActive: true,
      },
    ],
  },
  {
    id: "bk-2",
    pnr: "AT-84295",
    tripId: "trip-2",
    channel: "BROKER_PORTAL",
    customerName: "Anjali Kulkarni",
    customerPhone: "9823412345",
    customerEmail: "anjali@example.com",
    totalAmountPaise: 1942500,
    gstPaise: 92500,
    status: "CONFIRMED",
    brokerAgencyName: "Sahyadri Yatra Travels",
    brokerCommissionPaise: 148000,
    departureTimeIso: "2026-11-23T00:00:00.000Z",
    routeCode: "MUM-SHASTROKTA-01",
    routeName: "Shastrokta Ashtavinayak (3 Days)",
    vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
    registrationNumber: "MH12AT2002",
    boardingStopName: "Borivali — National Park · 4:45 AM",
    droppingStopName: "Borivali — National Park (Drop)",
    paymentStatus: "CAPTURED",
    gatewayPaymentId: "pay_Px99384CD",
    refundStatus: null,
    refundAmountPaise: null,
    createdAtIso: "2026-11-17T13:20:00.000Z",
    passengers: [
      {
        id: "pax-3",
        seatNumber: "C1",
        passengerName: "Anjali Kulkarni",
        passengerAge: 52,
        passengerGender: "FEMALE",
        farePaise: 1942500,
        isActive: true,
      },
    ],
  },
];

const PREVIEW_STAFF_USERS: AdminStaffUserRow[] = [
  {
    id: "u-1",
    email: "admin@ajinkyatours.in",
    name: "Ajinkya Deshmukh (Admin)",
    phone: "9822045123",
    role: "ADMIN",
    isActive: true,
    createdAtIso: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "u-2",
    email: "ops@ajinkyatours.in",
    name: "Sneha Kulkarni (Counter Desk)",
    phone: "9822011223",
    role: "ADMIN",
    isActive: true,
    createdAtIso: "2026-10-05T10:00:00.000Z",
  },
  {
    id: "u-3",
    email: "broker@sahyadriyatra.in",
    name: "Prashant Kulkarni",
    phone: "9823011223",
    role: "BROKER",
    isActive: true,
    createdAtIso: "2026-10-12T06:00:00.000Z",
  },
];

const PREVIEW_CUSTOMERS: AdminCustomerRow[] = [
  {
    phone: "9823412345",
    name: "Anjali Kulkarni",
    email: "anjali@example.com",
    totalBookings: 2,
    confirmedBookings: 2,
    totalSpentPaise: 2467300,
    lastBookingIso: "2026-11-17T13:20:00.000Z",
    history: [
      {
        pnr: "AT-84295",
        routeName: "Shastrokta Ashtavinayak (3 Days)",
        status: "CONFIRMED",
        amountPaise: 1942500,
        createdAtIso: "2026-11-17T13:20:00.000Z",
      },
      {
        pnr: "AT-81002",
        routeName: "Mumbai — Complete Ashtavinayak Yatra",
        status: "CONFIRMED",
        amountPaise: 524800,
        createdAtIso: "2026-09-12T08:00:00.000Z",
      },
    ],
  },
  {
    phone: "9822098765",
    name: "Rohan Deshpande",
    email: "rohan@example.com",
    totalBookings: 1,
    confirmedBookings: 1,
    totalSpentPaise: 524800,
    lastBookingIso: "2026-11-17T16:10:00.000Z",
    history: [
      {
        pnr: "AT-84299",
        routeName: "Mumbai — Complete Ashtavinayak Yatra",
        status: "CONFIRMED",
        amountPaise: 524800,
        createdAtIso: "2026-11-17T16:10:00.000Z",
      },
    ],
  },
];

const PREVIEW_DECOMM_VEHICLES: DecommissionVehicleOption[] = [
  {
    id: PREVIEW_VEHICLES[0]!.id,
    registrationNumber: "MH12AT1001",
    name: "Mayureshwar Volvo 9600 AC",
    vehicleType: "LUXURY_BUS",
    status: "ACTIVE",
    scheduledTripsCount: 4,
    decommissionedAtIso: null,
  },
  {
    id: PREVIEW_VEHICLES[1]!.id,
    registrationNumber: "MH14AT3003",
    name: "Ballaleshwar Innova Crysta",
    vehicleType: "PRIVATE_CAR",
    status: "ACTIVE",
    scheduledTripsCount: 2,
    decommissionedAtIso: null,
  },
];

const PREVIEW_REFUNDS: AdminRefundRow[] = [
  {
    id: "ref-1",
    bookingId: "bk-1",
    pnr: "AT-84291",
    customerName: "Mangesh Patwardhan",
    customerPhone: "9822112233",
    amountPaise: 524800,
    reason: "VEHICLE_DECOMMISSION",
    status: "REFUND_FAILED",
    gatewayRefundId: null,
    attemptCount: 2,
    lastError: "Gateway timeout while initiating refund — ready for retry",
    routeName: "Shastrokta Ashtavinayak (3 Days)",
    registrationNumber: "MH12AT0999",
    createdAtIso: "2026-11-16T12:00:00.000Z",
    completedAtIso: null,
  },
  {
    id: "ref-2",
    bookingId: "bk-2",
    pnr: "AT-84104",
    customerName: "Vaishali Deshpande",
    customerPhone: "9823445566",
    amountPaise: 262400,
    reason: "HOLD_EXPIRED_AFTER_PAYMENT",
    status: "REFUNDED",
    gatewayRefundId: "rfnd_Px912AB",
    attemptCount: 1,
    lastError: null,
    routeName: "Mumbai — Complete Ashtavinayak Yatra",
    registrationNumber: "MH12AT1001",
    createdAtIso: "2026-11-15T09:15:00.000Z",
    completedAtIso: "2026-11-15T09:16:00.000Z",
  },
];

const PREVIEW_PRICING_RULES: AdminPricingRuleRow[] = [
  {
    id: "pr-1",
    name: "Last 10% Seats Inventory Surge",
    ruleType: "LOW_INVENTORY_SURGE",
    isEnabled: true,
    priority: 10,
    validFromIso: null,
    validUntilIso: null,
    thresholdPct: 10,
    multiplierBps: 1500,
    flatAdjustmentPaise: 0,
    appliesToRouteId: null,
    appliesToVehicleType: null,
  },
  {
    id: "pr-2",
    name: "Weekend Yatra Departure Surcharge",
    ruleType: "WEEKEND_SURCHARGE",
    isEnabled: true,
    priority: 20,
    validFromIso: null,
    validUntilIso: null,
    thresholdPct: null,
    multiplierBps: 1000,
    flatAdjustmentPaise: 0,
    appliesToRouteId: null,
    appliesToVehicleType: null,
  },
  {
    id: "pr-3",
    name: "Maghi Ganeshotsav Festive Tariff",
    ruleType: "FESTIVE_MULTIPLIER",
    isEnabled: false,
    priority: 30,
    validFromIso: "2027-02-01T00:00:00.000Z",
    validUntilIso: "2027-02-15T23:59:00.000Z",
    thresholdPct: null,
    multiplierBps: 2000,
    flatAdjustmentPaise: 0,
    appliesToRouteId: null,
    appliesToVehicleType: null,
  },
];

const PREVIEW_OUTBOX: AdminOutboxRow[] = [
  {
    id: "ob-1",
    eventType: "BOOKING_CONFIRMED",
    channel: "EMAIL",
    recipient: "rohan@example.com",
    subject: "Yatra Seats Confirmed (A, B) — Ajinkya Tours",
    status: "SENT",
    attemptCount: 1,
    lastError: null,
    sentAtIso: "2026-11-17T16:11:00.000Z",
    createdAtIso: "2026-11-17T16:10:30.000Z",
  },
  {
    id: "ob-2",
    eventType: "BOOKING_CANCELLED_DECOMMISSION",
    channel: "WHATSAPP",
    recipient: "9822112233",
    subject: null,
    status: "PENDING",
    attemptCount: 0,
    lastError: null,
    sentAtIso: null,
    createdAtIso: "2026-11-17T17:00:00.000Z",
  },
];

function buildPreviewDateSchedule(): {
  todayDateKey: string;
  trips: AdminDateTripItem[];
  passengers: AdminDateManifestPassenger[];
} {
  const now = new Date();
  const fridays = getUpcomingFridaysIst(8, now);
  const trips: AdminDateTripItem[] = [];
  const passengers: AdminDateManifestPassenger[] = [];

  fridays.forEach((fri, idx) => {
    const dk = toIstDateKey(fri);
    const depIso = fri.toISOString();
    const arrIso = new Date(fri.getTime() + 60 * 60 * 60 * 1000).toISOString();
    const trip1Id = `preview-fri-ashta-${idx}`;
    const trip2Id = `preview-fri-shastrokta-${idx}`;

    trips.push(
      {
        tripId: trip1Id,
        dateKey: dk,
        departureTimeIso: depIso,
        arrivalTimeIso: arrIso,
        status: "SCHEDULED",
        routeCode: "MUM-ASHTA-01",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
        registrationNumber: "MH12AT1001",
        acType: "AC",
        baseFarePaise: 600000,
        totalSeats: 49,
        bookedSeats: idx === 0 ? 14 : idx === 1 ? 6 : 0,
        heldSeats: idx === 0 ? 2 : 0,
        blockedSeats: 0,
        availableSeats: idx === 0 ? 33 : idx === 1 ? 43 : 49,
        confirmedBookingsCount: idx === 0 ? 6 : idx === 1 ? 3 : 0,
        pendingBookingsCount: idx === 0 ? 1 : 0,
        cancelledBookingsCount: 0,
        confirmedRevenuePaise: idx === 0 ? 8379000 : idx === 1 ? 3591000 : 0,
        brokerCommissionPaise: idx === 0 ? 150000 : idx === 1 ? 50000 : 0,
      },
      {
        tripId: trip2Id,
        dateKey: dk,
        departureTimeIso: depIso,
        arrivalTimeIso: arrIso,
        status: "SCHEDULED",
        routeCode: "MUM-SHASTROKTA-01",
        routeName: "Shastrokta Ashtavinayak (3 Days)",
        vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
        registrationNumber: "MH12AT2002",
        acType: "AC",
        baseFarePaise: 750000,
        totalSeats: 49,
        bookedSeats: idx === 0 ? 8 : 0,
        heldSeats: 0,
        blockedSeats: 0,
        availableSeats: idx === 0 ? 41 : 49,
        confirmedBookingsCount: idx === 0 ? 4 : 0,
        pendingBookingsCount: 0,
        cancelledBookingsCount: 0,
        confirmedRevenuePaise: idx === 0 ? 5985000 : 0,
        brokerCommissionPaise: idx === 0 ? 100000 : 0,
      },
    );

    if (idx === 0) {
      passengers.push(
        {
          id: "pax-demo-1",
          bookingId: "bk-demo-1",
          tripId: trip1Id,
          dateKey: dk,
          seatNumber: "A",
          passengerName: "Prakash Kulkarni",
          passengerAge: 58,
          passengerGender: "MALE",
          customerName: "Prakash Kulkarni",
          customerPhone: "9820411223",
          customerEmail: "prakash@example.com",
          boardingStopName: "Borivali — National Park · 4:45 AM",
          droppingStopName: "Borivali — National Park (Drop)",
          routeCode: "MUM-ASHTA-01",
          routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
          vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
          registrationNumber: "MH12AT1001",
          departureTimeIso: depIso,
          bookingStatus: "CONFIRMED",
          channel: "GUEST_WEB",
          brokerAgencyName: null,
          brokerCommissionPaise: 0,
          farePaise: 598500,
          bookingTotalPaise: 1197000,
          paymentStatus: "CAPTURED",
          gatewayPaymentId: "pay_LiveDemo8812",
        },
        {
          id: "pax-demo-2",
          bookingId: "bk-demo-1",
          tripId: trip1Id,
          dateKey: dk,
          seatNumber: "B",
          passengerName: "Sunita Kulkarni",
          passengerAge: 54,
          passengerGender: "FEMALE",
          customerName: "Prakash Kulkarni",
          customerPhone: "9820411223",
          customerEmail: "prakash@example.com",
          boardingStopName: "Borivali — National Park · 4:45 AM",
          droppingStopName: "Borivali — National Park (Drop)",
          routeCode: "MUM-ASHTA-01",
          routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
          vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
          registrationNumber: "MH12AT1001",
          departureTimeIso: depIso,
          bookingStatus: "CONFIRMED",
          channel: "GUEST_WEB",
          brokerAgencyName: null,
          brokerCommissionPaise: 0,
          farePaise: 598500,
          bookingTotalPaise: 1197000,
          paymentStatus: "CAPTURED",
          gatewayPaymentId: "pay_LiveDemo8812",
        },
        {
          id: "pax-demo-3",
          bookingId: "bk-demo-2",
          tripId: trip2Id,
          dateKey: dk,
          seatNumber: "1",
          passengerName: "Nitin Deshmukh",
          passengerAge: 42,
          passengerGender: "MALE",
          customerName: "Nitin Deshmukh",
          customerPhone: "9819554321",
          customerEmail: "nitin@example.com",
          boardingStopName: "Dadar — Plaza / Swaminarayan · 5:45 AM",
          droppingStopName: "Dadar — Plaza (Drop)",
          routeCode: "MUM-SHASTROKTA-01",
          routeName: "Shastrokta Ashtavinayak (3 Days)",
          vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
          registrationNumber: "MH12AT2002",
          departureTimeIso: depIso,
          bookingStatus: "CONFIRMED",
          channel: "BROKER_PORTAL",
          brokerAgencyName: "Sahyadri Yatra Travels",
          brokerCommissionPaise: 50000,
          farePaise: 748125,
          bookingTotalPaise: 748125,
          paymentStatus: "CAPTURED",
          gatewayPaymentId: "pay_LiveDemo9940",
        },
      );
    }
  });

  return {
    todayDateKey: toIstDateKey(now),
    trips,
    passengers,
  };
}

function parseSection(raw: string | string[] | undefined): AdminSectionKey {
  const val = typeof raw === "string" ? raw : "";
  if (
    val === "schedule" ||
    val === "bookings" ||
    val === "fleet" ||
    val === "brokers" ||
    val === "users" ||
    val === "decommission" ||
    val === "pricing" ||
    val === "notifications"
  ) {
    return val;
  }
  return "overview";
}

export default async function DevAdminPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const resolved = await searchParams;
  const section = parseSection(resolved.section);
  const schedulePreview =
    section === "schedule" ? buildPreviewDateSchedule() : null;

  return (
    <AdminShell
      adminName="Ajinkya Deshmukh"
      adminEmail="admin@ajinkyatours.in"
      isPreview
      previewSection={section}
    >
      {section === "overview" ? (
        <AdminOverviewClient data={PREVIEW_OVERVIEW_DATA} isPreview />
      ) : null}

      {section === "schedule" && schedulePreview ? (
        <DateScheduleAdminClient
          todayDateKey={schedulePreview.todayDateKey}
          trips={schedulePreview.trips}
          passengers={schedulePreview.passengers}
        />
      ) : null}

      {section === "bookings" ? (
        <BookingsAdminClient bookings={PREVIEW_BOOKINGS} />
      ) : null}

      {section === "brokers" ? (
        <BrokersAdminClient
          initialDefaultBps={800}
          brokers={PREVIEW_BROKERS}
        />
      ) : null}

      {section === "fleet" ? (
        <FleetAdminClient
          routes={PREVIEW_ROUTES}
          vehicles={PREVIEW_VEHICLES}
          trips={PREVIEW_TRIPS}
        />
      ) : null}

      {section === "users" ? (
        <UsersAdminClient
          staffUsers={PREVIEW_STAFF_USERS}
          customers={PREVIEW_CUSTOMERS}
        />
      ) : null}

      {section === "decommission" ? (
        <DecommissionWizard
          vehicles={PREVIEW_DECOMM_VEHICLES}
          refunds={PREVIEW_REFUNDS}
        />
      ) : null}

      {section === "pricing" ? (
        <PricingAdminClient
          initialMaxSurgeBps={15000}
          gstRateBps={500}
          routes={PREVIEW_ROUTES.map((r) => ({
            id: r.id,
            code: r.code,
            nameEn: r.nameEn,
          }))}
          rules={PREVIEW_PRICING_RULES}
        />
      ) : null}

      {section === "notifications" ? (
        <NotificationsAdminClient
          initialAnnouncement="Every Friday Ashtavinayak AC Luxury Bus departures open from Mumbai (Borivali, Dadar, Thane & Kalamboli)."
          upcomingTrips={PREVIEW_TRIPS.map((t) => ({
            id: t.id,
            label: `${t.routeCode} (${t.registrationNumber})`,
            routeName: t.routeName,
            departureTimeIso: t.departureTimeIso,
          }))}
          outbox={PREVIEW_OUTBOX}
        />
      ) : null}
    </AdminShell>
  );
}
