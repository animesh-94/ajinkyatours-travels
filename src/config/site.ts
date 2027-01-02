export const SITE_CONFIG = {
  siteUrl: "https://bookashtavinayakyatra.com",
  brandName: "Ajinkya Tours",
  brandNameMr: "अजिंक्य टूर्स",
  legalEntityName: "Ajinkya Tours & Travels",
  taglineEn:
    "Ashtavinayak–Jejuri–Balaji, Shastrokta Ashtavinayak & 2-Day Ashtavinayak Yatra",
  taglineMr:
    "अष्टविनायक–जेजुरी–बालाजी, शास्त्रोक्त अष्टविनायक व २ दिवसीय अष्टविनायक यात्रा",
  gstNumber: "",
  supportPhone: "+91 89767 77755",
  emergencyPhone: "+91 99306 68755",
  supportEmail: "bookings@bookashtavinayakyatra.com",
  officeAddressEn:
    "Shop No. 1, Giridhari Sadan, D.L. Vaidya Road, Dadar, Mumbai - 400028",
  officeAddressMr:
    "दुकान क्र. १, गिरिधारी सदन, डी. एल. वैद्य रोड, दादर, मुंबई - ४०००२८",
  sameAs: [
    "https://wa.me/918976777755",
    "https://www.google.com/maps/search/?api=1&query=Ajinkya+Tours+Giridhari+Sadan+DL+Vaidya+Road+Dadar+Mumbai+400028",
  ] as readonly string[],
  timezone: "Asia/Kolkata",
  currency: "INR",
  bookingRules: {
    maxSeatsPerBooking: 60,
    holdDurationSeconds: 420,
    gstRateBps: 0,
    universalDiscountBps: 0,
    instantCheckoutDiscountPaise: 50000,
    brokerCouponDiscountBps: 0,
    fixedBrokerCommissionPaise: 50000,
    defaultBrokerCommissionBps: 800,
    maxSurgeMultiplierBps: 15000,
    lowInventoryThresholdPct: 10,
    lowInventoryDefaultSurgeBps: 1500,
    cancellationCutoffHours: 72,
    cancellationFullRefundHours: 72,
    cancellationPartialDeductionBps: 2000,
    cancellationRefundPctBps: 8000,
  },
  kycUpload: {
    maxSizeBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"] as const,
  },
} as const;
