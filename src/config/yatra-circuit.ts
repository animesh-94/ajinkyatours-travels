export interface CircuitStopInfo {
  order: number;
  templeEn: string;
  templeMr: string;
  placeEn: string;
  placeMr: string;
  noteEn: string;
  noteMr: string;
  typicalTime: string;
  posterImage: string;
  chantEn: string;
  chantMr: string;
}

export const ASHTAVINAYAK_SPINE_STOPS: CircuitStopInfo[] = [
  {
    order: 1,
    templeEn: "Morgaon — Mayureshwar",
    templeMr: "मोरगाव — मयूरेश्वर",
    placeEn: "Baramati Road, Pune",
    placeMr: "बारामती रोड, पुणे",
    noteEn: "First yatra darshan; morning aarti stop.",
    noteMr: "यात्रेचे पहिले दर्शन; सकाळची आरती.",
    typicalTime: "07:15",
    posterImage: "/images/ashtavinayak/01-morgaon.jpg",
    chantEn: "Mayureshwar Maharaj Ki Jai!",
    chantMr: "ॐ श्री मयूरेश्वराय नमः",
  },
  {
    order: 2,
    templeEn: "Siddhatek — Siddhivinayak",
    templeMr: "सिद्धटेक — सिद्धिविनायक",
    placeEn: "Bhima River Bank, Ahilyanagar",
    placeMr: "भीमा नदी काठ, अहिल्यानगर",
    noteEn: "Right-trunk idol on hillock above Bhima.",
    noteMr: "भीमा नदीकाठी उजव्या सोंडेचा सिद्धिविनायक.",
    typicalTime: "10:00",
    posterImage: "/images/ashtavinayak/02-siddhatek.jpg",
    chantEn: "Siddhivinayak Maharaj Ki Jai!",
    chantMr: "ॐ श्री सिद्धिविनायकाय नमः",
  },
  {
    order: 3,
    templeEn: "Theur — Chintamani",
    templeMr: "थेऊर — चिंतामणी",
    placeEn: "Haveli, Pune",
    placeMr: "हवेली, पुणे",
    noteEn: "Midday darshan near Mula-Mutha confluence.",
    noteMr: "दुपारचे दर्शन, मुळा-मुठा संगमाजवळ.",
    typicalTime: "13:15",
    posterImage: "/images/ashtavinayak/03-theur.jpg",
    chantEn: "Chintamani Maharaj Ki Jai!",
    chantMr: "ॐ श्री चिंतामणये नमः",
  },
  {
    order: 4,
    templeEn: "Ranjangaon — Mahaganpati",
    templeMr: "रांजणगाव — महागणपती",
    placeEn: "Shirur, Pune-Nagar Highway",
    placeMr: "शिरूर, पुणे-नगर महामार्ग",
    noteEn: "Evening darshan before overnight halt.",
    noteMr: "संध्याकाळचे दर्शन व मुक्कामाकडे प्रस्थान.",
    typicalTime: "16:30",
    posterImage: "/images/ashtavinayak/04-ranjangaon.jpg",
    chantEn: "Mahaganpati Bappa Morya!",
    chantMr: "ॐ श्री महागणपतये नमः",
  },
  {
    order: 5,
    templeEn: "Ozar — Vighnahar",
    templeMr: "ओझर — विघ्नहर",
    placeEn: "Junnar, Kukadi River",
    placeMr: "जुन्नर, कुकडी नदी",
    noteEn: "Day 2 morning darshan and prasad.",
    noteMr: "दुसऱ्या दिवसाचे सकाळचे दर्शन.",
    typicalTime: "07:00",
    posterImage: "/images/ashtavinayak/05-ozar.jpg",
    chantEn: "Vighnahar Ganpati Bappa Morya!",
    chantMr: "ॐ श्री विघ्नहराय नमः",
  },
  {
    order: 6,
    templeEn: "Lenyadri — Girijatmaj",
    templeMr: "लेण्याद्री — गिरीजात्मज",
    placeEn: "Junnar Caves",
    placeMr: "जुन्नर लेणी",
    noteEn: "Rock-cut cave temple; 307 stone steps.",
    noteMr: "डोंगरातील लेणी मंदिर; ३०७ पायऱ्या.",
    typicalTime: "09:15",
    posterImage: "/images/ashtavinayak/06-lenyadri.jpg",
    chantEn: "Girijatmaj Ganpati Bappa Morya!",
    chantMr: "ॐ श्री गिरीजात्मजाय नमः",
  },
  {
    order: 7,
    templeEn: "Mahad — Varadavinayak",
    templeMr: "महड — वरदविनायक",
    placeEn: "Khalapur, Raigad",
    placeMr: "खालापूर, रायगड",
    noteEn: "Sanctum open for direct darshan.",
    noteMr: "गाभाऱ्यात थेट दर्शन.",
    typicalTime: "14:00",
    posterImage: "/images/ashtavinayak/07-mahad.jpg",
    chantEn: "Varadavinayak Maharaj Ki Jai!",
    chantMr: "ॐ श्री वरदविनायकाय नमः",
  },
  {
    order: 8,
    templeEn: "Pali — Ballaleshwar",
    templeMr: "पाली — बल्लाळेश्वर",
    placeEn: "Sudhagad, Raigad",
    placeMr: "सुधागड, रायगड",
    noteEn: "Concluding Ashtavinayak temple before return.",
    noteMr: "परतीच्या प्रवासापूर्वी अष्टविनायक सांगता दर्शन.",
    typicalTime: "16:45",
    posterImage: "/images/ashtavinayak/08-pali.jpg",
    chantEn: "Ballaleshwar Maharaj Ki Jai!",
    chantMr: "ॐ श्री बल्लाळेश्वराय नमः",
  },
];

export interface BoardingPointDirectoryItem {
  cityEn: string;
  cityMr: string;
  stopEn: string;
  stopMr: string;
  addressEn: string;
  addressMr: string;
  reportingTime: string;
}

export const BOARDING_POINTS_DIRECTORY: BoardingPointDirectoryItem[] = [
  {
    cityEn: "Pune",
    cityMr: "पुणे",
    stopEn: "Swargate ST Stand Gate 2",
    stopMr: "स्वारगेट एसटी स्टँड गेट २",
    addressEn: "Near Sarasbaug Footover Bridge, Swargate, Pune 411042",
    addressMr: "सारसबाग पादचारी पुलाजवळ, स्वारगेट, पुणे ४११०४२",
    reportingTime: "05:15 IST",
  },
  {
    cityEn: "Mumbai",
    cityMr: "मुंबई",
    stopEn: "Dadar TT Circle (Asiad Bay)",
    stopMr: "दादर टीटी सर्कल (एशियाड थांबा)",
    addressEn: "Opposite Swaminarayan Mandir, Dadar East, Mumbai 400014",
    addressMr: "स्वामीनारायण मंदिरासमोर, दादर पूर्व, मुंबई ४०००१४",
    reportingTime: "04:45 IST",
  },
  {
    cityEn: "Nashik",
    cityMr: "नाशिक",
    stopEn: "Dwarka Circle Highway Bay",
    stopMr: "द्वारका सर्कल महामार्ग थांबा",
    addressEn: "Pune Highway Flyover Slip Road, Dwarka, Nashik 422011",
    addressMr: "पुणे महामार्ग उड्डाणपूल सर्व्हिस रोड, द्वारका, नाशिक ४२२०११",
    reportingTime: "05:00 IST",
  },
];

export interface FaqEntry {
  id: string;
  questionEn: string;
  questionMr: string;
  answerEn: string;
  answerMr: string;
}

export const YATRA_FAQS: FaqEntry[] = [
  {
    id: "gst-inclusive",
    questionEn: "Are the listed bus and car fares inclusive of GST?",
    questionMr: "दाखवलेले बस आणि कारचे दर जीएसटी सहित आहेत का?",
    answerEn:
      "Yes. Every fare displayed on search cards and in the private car table includes 5% GST. The itemized breakdown appears before payment and on your PDF ticket.",
    answerMr:
      "होय. शोध परिणामांत व कार टेबलमध्ये दाखवलेले सर्व दर ५% जीएसटी सहित आहेत. तपशील पेमेंटपूर्वी आणि पीडीएफ तिकिटावर दिसतो.",
  },
  {
    id: "seat-hold",
    questionEn: "How long are selected seats held during checkout?",
    questionMr: "निवडलेल्या जागा चेकआउट दरम्यान किती वेळ राखून ठेवल्या जातात?",
    answerEn:
      "Seats are held exclusively for 7 minutes (420 seconds). If the timer runs out, seats return to the live inventory automatically.",
    answerMr:
      "सीट ७ मिनिटे (४२० सेकंद) राखून ठेवल्या जातात. वेळ संपल्यास जागा आपोआप पुन्हा उपलब्ध होतात.",
  },
  {
    id: "cancellation",
    questionEn: "What is the cancellation cutoff and refund policy?",
    questionMr: "तिकीट रद्द करण्याची अंतिम मुदत आणि परतावा नियम काय आहेत?",
    answerEn:
      "Confirmed bookings can be cancelled on the Track Booking page up to 24 hours before departure for a 100% refund. Within 24 hours of departure, call our helpline.",
    answerMr:
      "प्रस्थानाच्या २४ तास आधीपर्यंत तिकीट पहा/रद्द करा पृष्ठावरून १००% परताव्यासाठी तिकीट रद्द करता येते. शेवटच्या २४ तासांत मदत क्रमांकावर संपर्क साधा.",
  },
  {
    id: "private-car",
    questionEn: "How do Private Car packages work compared to bus seats?",
    questionMr: "बस सीटच्या तुलनेत खाजगी कार पॅकेज कसे काम करते?",
    answerEn:
      "Private cars (Swift/Aura and Innova) are booked as a full vehicle for your family or group, with hotel rooms as listed in the Room column.",
    answerMr:
      "खाजगी कार (स्विफ्ट/ऑरा आणि इनोव्हा) तुमच्या कुटुंबासाठी पूर्ण वाहन म्हणून आरक्षित केली जाते, ज्यात रकान्याप्रमाणे हॉटेल खोल्या समाविष्ट असतात.",
  },
];

