export const SITE_CONFIG = {
  siteUrl: "https://ajinkyatours.com",
  brandName: "Ajinkya Tours",
  brandNameMr: "अजिंक्य टूर्स",
  legalEntityName: "Ajinkya Tours & Travels",
  taglineEn:
    "Ashtavinayak–Jejuri–Prati Balaji & Pandharpur–Gangapur–Tuljapur–Akkalkot Yatra",
  taglineMr:
    "अष्टविनायक–जेजुरी–प्रतिबालाजी व पंढरपूर–गाणगापूर–तुळजापूर–अक्कलकोट यात्रा",
  gstNumber: "27AABCA4921K1Z5",
  supportPhone: "+91 89767 77755",
  emergencyPhone: "+91 99306 68755",
  supportEmail: "bookings@ajinkyatours.com",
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
    maxSeatsPerBooking: 6,
    holdDurationSeconds: 420,
    gstRateBps: 500,
    universalDiscountBps: 500,
    fixedBrokerCommissionPaise: 50000,
    defaultBrokerCommissionBps: 800,
    maxSurgeMultiplierBps: 15000,
    lowInventoryThresholdPct: 10,
    lowInventoryDefaultSurgeBps: 1500,
    cancellationCutoffHours: 24,
    cancellationRefundPctBps: 10000,
  },
  kycUpload: {
    maxSizeBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"] as const,
  },
} as const;
