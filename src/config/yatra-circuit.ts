export interface CircuitStopInfo {
  order: number;
  templeEn: string;
  templeMr: string;
  placeEn: string;
  placeMr: string;
  noteEn: string;
  noteMr: string;
  typicalTime: string;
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
    cityEn: "Western Suburbs",
    cityMr: "पश्चिम उपनगर",
    stopEn: "Borivali – National Park",
    stopMr: "बोरिवली – नॅशनल पार्क",
    addressEn: "Sanjay Gandhi National Park Main Gate, Borivali East, Mumbai",
    addressMr: "संजय गांधी नॅशनल पार्क मुख्य प्रवेशद्वार, बोरिवली पूर्व, मुंबई",
    reportingTime: "04:45 IST",
  },
  {
    cityEn: "Central Mumbai",
    cityMr: "मध्य मुंबई (दादर)",
    stopEn: "Dadar – Veer Kotwal Udyan (Plaza)",
    stopMr: "दादर – वीर कोतवाल उद्यान (प्लाझा)",
    addressEn:
      "Near Shop No. 1, Giridhari Sadan, D.L. Vaidya Road, Dadar West, Mumbai 400028",
    addressMr:
      "दुकान क्र. १, गिरिधारी सदन जवळ, डी. एल. वैद्य रोड, दादर पश्चिम, मुंबई ४०००२८",
    reportingTime: "05:45 IST",
  },
  {
    cityEn: "Thane & Navi Mumbai",
    cityMr: "ठाणे व नवी मुंबई",
    stopEn: "Thane Teen Haath Naka → Kalamboli",
    stopMr: "ठाणे तीन हात नाका → कळंबोली",
    addressEn:
      "Teen Haath Naka (6:45 AM), Airoli, Vashi, Nerul LP, CBD Belapur & Kalamboli McDonald's (8:00 AM)",
    addressMr:
      "तीन हात नाका (६:४५), ऐरोली, वाशी, नेरूळ एलपी, सीबीडी बेलापूर ते कळंबोली मॅकडोनाल्ड्स (८:००)",
    reportingTime: "06:45 – 08:00 IST",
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
      "Cancellations requested 72+ hours before departure are eligible for a full refund or batch transfer. Cancellations between 24 and 72 hours incur a 20% fee (80% refund). Within 24 hours of departure or no-show, bookings are non-refundable.",
    answerMr:
      "प्रस्थानाच्या ७२+ तास आधी रद्द केल्यास पूर्ण परतावा किंवा तारीख बदलता येते. २४ ते ७२ तासांच्या दरम्यान रद्द केल्यास २०% कपात (८०% परतावा) लागू होते. २४ तासांच्या आत रद्द केल्यास परतावा मिळत नाही.",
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

