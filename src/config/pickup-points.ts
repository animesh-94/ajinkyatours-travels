export interface MumbaiPickupPoint {
  srNo: number;
  id: string;
  stopNameEn: string;
  stopNameMr: string;
  timing: string;
  cityName: "Mumbai" | "Thane" | "Navi Mumbai";
  corridor:
    | "Western Suburbs"
    | "Dadar & Central"
    | "Eastern Express & Thane"
    | "Navi Mumbai";
  offsetMinutes: number;
}

/**
 * Official Ajinkya Tours Mumbai → Thane → Navi Mumbai pickup list
 * (Borivali Gokul Hotel Chamunda Circle 4:45 AM through Kalamboli McDonald's 8:00 AM).
 */
export const OFFICIAL_MUMBAI_PICKUP_POINTS: readonly MumbaiPickupPoint[] = [
  {
    srNo: 1,
    id: "borivali-gokul-hotel-chamunda-circle",
    stopNameEn: "Borivali – Gokul Hotel, Chamunda Circle",
    stopNameMr: "बोरिवली – गोकुळ हॉटेल, चामुंडा सर्कल",
    timing: "4:45 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 0,
  },
  {
    srNo: 2,
    id: "borivali-national-park",
    stopNameEn: "Borivali – National Park",
    stopNameMr: "बोरिवली – नॅशनल पार्क",
    timing: "4:45 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 0,
  },
  {
    srNo: 3,
    id: "kandivali-samta-nagar",
    stopNameEn: "Kandivali – Samta Nagar Police Station",
    stopNameMr: "कांदिवली – समता नगर पोलीस स्टेशन",
    timing: "4:50 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 5,
  },
  {
    srNo: 4,
    id: "malad-pushpa-park",
    stopNameEn: "Malad – Pushpa Park",
    stopNameMr: "मालाड – पुष्पा पार्क",
    timing: "4:55 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 10,
  },
  {
    srNo: 5,
    id: "goregaon-veer-wani",
    stopNameEn: "Goregaon – Veer Wani",
    stopNameMr: "गोरेगाव – वीर वाणी",
    timing: "5:00 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 15,
  },
  {
    srNo: 6,
    id: "jogeshwari-ismail-yusuf",
    stopNameEn: "Jogeshwari – Ismail Yusuf College",
    stopNameMr: "जोगेश्वरी – इस्माईल युसुफ कॉलेज",
    timing: "5:05 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 20,
  },
  {
    srNo: 7,
    id: "andheri-airport-colony",
    stopNameEn: "Andheri – Airport Colony Signal",
    stopNameMr: "अंधेरी – एअरपोर्ट कॉलनी सिग्नल",
    timing: "5:15 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 30,
  },
  {
    srNo: 8,
    id: "vileparle-airport-colony",
    stopNameEn: "Vile Parle – Airport Colony Signal",
    stopNameMr: "विलेपार्ले – एअरपोर्ट कॉलनी सिग्नल",
    timing: "5:15 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 30,
  },
  {
    srNo: 9,
    id: "khar-road-teachers-colony",
    stopNameEn: "Khar Road – Teachers Colony",
    stopNameMr: "खार रोड – टीचर्स कॉलनी",
    timing: "5:20 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 35,
  },
  {
    srNo: 10,
    id: "bandra-kherwadi-signal",
    stopNameEn: "Bandra (V) – Kherwadi Signal",
    stopNameMr: "वांद्रे (V) – खेरवाडी सिग्नल",
    timing: "5:25 AM",
    cityName: "Mumbai",
    corridor: "Western Suburbs",
    offsetMinutes: 40,
  },
  {
    srNo: 11,
    id: "dadar-veer-kotwal-udyan",
    stopNameEn: "Dadar – Veer Kotwal Udyan",
    stopNameMr: "दादर – वीर कोतवाल उद्यान",
    timing: "5:45 AM",
    cityName: "Mumbai",
    corridor: "Dadar & Central",
    offsetMinutes: 60,
  },
  {
    srNo: 12,
    id: "sion-circle",
    stopNameEn: "Sion – Circle",
    stopNameMr: "सायन – सर्कल",
    timing: "5:55 AM",
    cityName: "Mumbai",
    corridor: "Dadar & Central",
    offsetMinutes: 70,
  },
  {
    srNo: 13,
    id: "kurla-priyadarshani-signal",
    stopNameEn: "Kurla – Priyadarshani Signal",
    stopNameMr: "कुर्ला – प्रियदर्शिनी सिग्नल",
    timing: "6:05 AM",
    cityName: "Mumbai",
    corridor: "Dadar & Central",
    offsetMinutes: 80,
  },
  {
    srNo: 14,
    id: "chembur-chedda-nagar",
    stopNameEn: "Chembur – Chedda Nagar Bus Stop",
    stopNameMr: "चेंबूर – छेडानगर बस स्टॉप",
    timing: "6:10 AM",
    cityName: "Mumbai",
    corridor: "Dadar & Central",
    offsetMinutes: 85,
  },
  {
    srNo: 15,
    id: "ghatkopar-depot-signal-eeh",
    stopNameEn: "Ghatkopar – Depot Signal (Eastern Express Hwy)",
    stopNameMr: "घाटकोपर – डेपो सिग्नल (ईस्टर्न एक्स्प्रेस हायवे)",
    timing: "6:15 AM",
    cityName: "Mumbai",
    corridor: "Eastern Express & Thane",
    offsetMinutes: 90,
  },
  {
    srNo: 16,
    id: "vikhroli-opp-pravin-hotel",
    stopNameEn: "Vikhroli – Opp. Pravin Hotel",
    stopNameMr: "विक्रोळी – प्रविण हॉटेल समोर",
    timing: "6:20 AM",
    cityName: "Mumbai",
    corridor: "Eastern Express & Thane",
    offsetMinutes: 95,
  },
  {
    srNo: 17,
    id: "bhandup-pumping",
    stopNameEn: "Bhandup – Pumping",
    stopNameMr: "भांडुप – पंपिंग",
    timing: "6:25 AM",
    cityName: "Mumbai",
    corridor: "Eastern Express & Thane",
    offsetMinutes: 100,
  },
  {
    srNo: 18,
    id: "mulund-mhada-colony",
    stopNameEn: "Mulund – MHADA Colony Signal",
    stopNameMr: "मुलुंड – म्हाडा कॉलनी सिग्नल",
    timing: "6:30 AM",
    cityName: "Mumbai",
    corridor: "Eastern Express & Thane",
    offsetMinutes: 105,
  },
  {
    srNo: 19,
    id: "thane-kts-teen-haath-naka",
    stopNameEn: "Thane – K.T.S. (Teen Haath Naka)",
    stopNameMr: "ठाणे – के.टी.एस. (तीन हात नाका)",
    timing: "6:45 AM",
    cityName: "Thane",
    corridor: "Eastern Express & Thane",
    offsetMinutes: 120,
  },
  {
    srNo: 20,
    id: "airoli-garam-masala",
    stopNameEn: "Airoli – Garam Masala",
    stopNameMr: "ऐरोली – गरम मसाला",
    timing: "7:00 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 135,
  },
  {
    srNo: 21,
    id: "rabale-police-station",
    stopNameEn: "Rabale – Police Station",
    stopNameMr: "रबाळे – पोलीस स्टेशन",
    timing: "7:10 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 145,
  },
  {
    srNo: 22,
    id: "turbhe-naka",
    stopNameEn: "Turbhe – Naka",
    stopNameMr: "तुर्भे – नाका",
    timing: "7:20 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 155,
  },
  {
    srNo: 23,
    id: "nerul-lp-signal",
    stopNameEn: "Nerul – L.P. Signal",
    stopNameMr: "नेरूळ – एल.पी. सिग्नल",
    timing: "7:35 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 170,
  },
  {
    srNo: 24,
    id: "cbd-belapur-konkan-bhavan",
    stopNameEn: "CBD Belapur – Konkan Bhavan",
    stopNameMr: "सीबीडी बेलापूर – कोकण भवन",
    timing: "7:40 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 175,
  },
  {
    srNo: 25,
    id: "kalamboli-mcdonalds",
    stopNameEn: "Kalamboli – McDonald's",
    stopNameMr: "कळंबोली – मॅकडोनाल्ड्स",
    timing: "8:00 AM",
    cityName: "Navi Mumbai",
    corridor: "Navi Mumbai",
    offsetMinutes: 195,
  },
] as const;

export interface MumbaiDroppingPoint {
  srNo: number;
  id: string;
  stopNameEn: string;
  stopNameMr: string;
  cityName: "Mumbai";
}

export const OFFICIAL_MUMBAI_DROPPING_POINTS: readonly MumbaiDroppingPoint[] = [
  {
    srNo: 1,
    id: "drop-sion",
    stopNameEn: "Sion",
    stopNameMr: "सायन",
    cityName: "Mumbai",
  },
  {
    srNo: 2,
    id: "drop-bandra",
    stopNameEn: "Bandra",
    stopNameMr: "वांद्रे",
    cityName: "Mumbai",
  },
  {
    srNo: 3,
    id: "drop-borivali-western-expressway",
    stopNameEn: "Borivali / Anywhere along Western Expressway (till Borivali)",
    stopNameMr: "बोरिवली / वेस्टर्न एक्स्प्रेस वेवर कुठेही (बोरिवलीपर्यंत)",
    cityName: "Mumbai",
  },
  {
    srNo: 4,
    id: "drop-eastern-expressway",
    stopNameEn: "Anywhere along Eastern Expressway",
    stopNameMr: "ईस्टर्न एक्स्प्रेस वेवर कुठेही",
    cityName: "Mumbai",
  },
] as const;

export function buildBoardingRouteStops(includeTimingInName: boolean) {
  return OFFICIAL_MUMBAI_PICKUP_POINTS.map((p) => ({
    cityName: p.cityName,
    stopNameEn: includeTimingInName
      ? `${p.stopNameEn} · ${p.timing}`
      : p.stopNameEn,
    stopNameMr: includeTimingInName
      ? `${p.stopNameMr} · ${p.timing}`
      : p.stopNameMr,
    offsetMinutes: p.offsetMinutes,
  }));
}

/**
 * Official return dropping points: Sion, Bandra, Borivali,
 * Anywhere along Eastern Expressway, and Anywhere along Western Expressway (till Borivali).
 */
export function buildDroppingRouteStops(baseReturnOffsetMinutes = 3400) {
  return OFFICIAL_MUMBAI_DROPPING_POINTS.map((p, idx) => ({
    cityName: p.cityName,
    stopNameEn: p.stopNameEn,
    stopNameMr: p.stopNameMr,
    offsetMinutes: baseReturnOffsetMinutes + idx * 10,
  }));
}
