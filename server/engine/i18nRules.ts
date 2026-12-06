export type SupportedLanguage =
  | "English"
  | "Hindi"
  | "Bengali"
  | "Tamil"
  | "Telugu"
  | "Marathi";

export function normalizeLanguage(lang?: string): SupportedLanguage {
  const cleaned = (lang || "English").trim();
  if (
    cleaned === "Hindi" ||
    cleaned === "Bengali" ||
    cleaned === "Tamil" ||
    cleaned === "Telugu" ||
    cleaned === "Marathi"
  ) {
    return cleaned;
  }
  return "English";
}

export interface LocalizedAction {
  title: string;
  detail: string;
  timeframe: string;
}

export interface RuleCopy {
  reason: string;
  actions: LocalizedAction[];
  doNotDo: string[];
}

export interface LanguagePack {
  rules: Record<string, RuleCopy>;
  vulnerabilityReason: string;
  missingLocation: string;
  disclaimer: string;
  sosHeader: string;
  sosLocationLabel: string;
  sosLocationMissing: string;
  sosVulnerableLabel: string;
  sosNone: string;
  sosSituationLabel: string;
  sosActionLabel: string;
  sosActionValue: string;
  fallbackSummaryFlagged: string;
  fallbackSummaryGeneral: string;
  fallbackReasonGeneral: string;
  fallbackActions: LocalizedAction[];
  fallbackDoNotDo: string[];
}

export const LANGUAGE_PACKS: Record<SupportedLanguage, LanguagePack> = {
  English: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "Shows warning signs of a serious heart, breathing, or bleeding emergency.",
        actions: [
          {
            title: "Call an ambulance right now (108 or 112)",
            detail:
              "Tell them your exact address, the person's age, and their main symptom (like chest pain or trouble breathing).",
            timeframe: "Right now",
          },
          {
            title: "Keep them comfortable and watch their breathing",
            detail:
              "Loosen tight clothes. Keep them sitting up if breathing is hard, or gently roll them onto their side if passed out.",
            timeframe: "Right away",
          },
        ],
        doNotDo: [
          "Do NOT give food, water, or random medicines if they are drowsy, choking, or having chest pain.",
          "Do NOT let them walk or drive themselves to the hospital.",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "Possible poisoning, severe allergic reaction, overdose, or bite.",
        actions: [
          {
            title: "Call emergency help & Poison Control (108 or 112)",
            detail:
              "Keep the medicine bottle, wrapper, or chemical container nearby to show or tell the doctor.",
            timeframe: "Right now",
          },
        ],
        doNotDo: [
          "Do NOT try to make the person throw up unless a doctor tells you to.",
          "Do NOT tie a tight cloth, cut, or put ice on a snakebite.",
        ],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "Immediate danger from flooding, electricity, gas leak, fire, or unsafe building.",
        actions: [
          {
            title: "Move everyone to higher ground or fresh air",
            detail:
              "Leave ground-floor rooms if water is rising, or step outside if you smell gas or smoke. Turn off main power only if completely dry.",
            timeframe: "Right now",
          },
          {
            title: "Call rescue services (112 or 1078)",
            detail: "Share your exact address, floor number, and how many people need help.",
            timeframe: "Right away",
          },
        ],
        doNotDo: [
          "Do NOT walk, swim, or drive through moving floodwater or touch metal poles near water.",
          "Do NOT flip light switches or light matches if you smell gas.",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "Needs a quick check of medicines, blood pressure, or blood sugar.",
        actions: [
          {
            title: "Keep all current medicines together & check vitals",
            detail:
              "Gather all medicine strips/prescriptions and check blood sugar or BP if a meter is nearby.",
            timeframe: "Within 10 min",
          },
        ],
        doNotDo: [
          "Do NOT give an extra dose of medicine or mix painkillers without asking a doctor.",
        ],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "Severe weather or blocked roads make travel unsafe right now.",
        actions: [
          {
            title: "Stop traveling through unsafe roads and find shelter",
            detail:
              "Wait in a safe, shaded, or dry place instead of crossing flooded roads or walking in extreme heat.",
            timeframe: "Right away",
          },
        ],
        doNotDo: [
          "Do NOT take unverified shortcuts through flooded underpasses or closed roads.",
        ],
      },
      MED_FEVER_INFECTION: {
        reason: "Fever or acute illness needs temperature tracking, fluids, and red-flag monitoring.",
        actions: [
          {
            title: "Check temperature & drink clean fluids",
            detail:
              "Measure temperature with a thermometer and sip water, ORS, or clear broth regularly to prevent dehydration.",
            timeframe: "Right now",
          },
          {
            title: "Rest and watch for warning signs",
            detail:
              "See a doctor promptly if fever stays above 102°F (38.9°C), lasts over 2 days, or comes with confusion, stiff neck, rash, or trouble breathing.",
            timeframe: "Next 2-4 hours",
          },
        ],
        doNotDo: [
          "Do NOT take leftover antibiotics or mix multiple fever/pain medicines without checking the ingredient.",
        ],
      },
    },
    vulnerabilityReason:
      "Higher priority because an elderly person, child, pregnant person, or someone needing extra care is involved.",
    missingLocation: "Exact street address or nearby landmark is missing.",
    disclaimer:
      "Decision-support guide only. Always call 112 / 108 (or local emergency services) in any serious emergency.",
    sosHeader: "URGENT HELP NEEDED",
    sosLocationLabel: "Location",
    sosLocationMissing: "Not provided — share landmarks/GPS",
    sosVulnerableLabel: "Needs extra care",
    sosNone: "None specified",
    sosSituationLabel: "Situation",
    sosActionLabel: "Help needed",
    sosActionValue: "Immediate emergency / medical assistance required.",
    fallbackSummaryFlagged: "Warning signs detected — please follow these immediate safety steps.",
    fallbackSummaryGeneral: "Report received. Follow the safety checklist below and share missing details.",
    fallbackReasonGeneral: "Checked using built-in safety rules.",
    fallbackActions: [
      {
        title: "Make sure everyone is in a safe spot",
        detail: "Move away from immediate danger and confirm your exact address or landmark.",
        timeframe: "Right now",
      },
      {
        title: "Keep key details ready for responders",
        detail: "Note age, known allergies/medicines, and when symptoms or trouble started.",
        timeframe: "Within 5 min",
      },
    ],
    fallbackDoNotDo: ["Do NOT ignore worsening symptoms, rising water, or unverified home remedies."],
  },

  Hindi: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "दिल, सांस लेने या गंभीर रक्तस्राव से जुड़ी आपात स्थिति के लक्षण दिख रहे हैं।",
        actions: [
          {
            title: "तुरंत एम्बुलेंस को कॉल करें (108 या 112)",
            detail:
              "अपना पूरा पता, मरीज की उम्र और मुख्य समस्या (जैसे सीने में दर्द या सांस लेने में तकलीफ) साफ बताएं।",
            timeframe: "अभी तुरंत",
          },
          {
            title: "मरीज को आरामदायक स्थिति में रखें और सांस पर नजर रखें",
            detail:
              "तंग कपड़े ढीले करें। सांस लेने में दिक्कत हो तो बैठाकर रखें, और बेहोश होने पर धीरे से करवट के बल लिटा दें।",
            timeframe: "तुरंत",
          },
        ],
        doNotDo: [
          "अगर मरीज सुस्त है, सीने में दर्द है या गला अटक रहा है तो खाना, पानी या कोई भी अनजान दवा न दें।",
          "मरीज को पैदल चलकर या खुद गाड़ी चलाकर अस्पताल न जाने दें।",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "जहर, दवा की अधिक मात्रा, गंभीर एलर्जी या काटने का खतरा हो सकता है।",
        actions: [
          {
            title: "आपातकालीन सेवा और पॉइज़न हेल्पलाइन को कॉल करें (108 या 112)",
            detail: "दवा की बोतल, रैपर या केमिकल का डिब्बा पास रखें ताकि डॉक्टर को दिखा सकें।",
            timeframe: "अभी तुरंत",
          },
        ],
        doNotDo: [
          "जब तक डॉक्टर न कहें, उल्टी कराने की कोशिश न करें।",
          "सांप के काटने पर कसकर पट्टी न बांधें, न काटें और न ही बर्फ लगाएं।",
        ],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "बाढ़, करंट, गैस रिसाव, आग या कमजोर इमारत से तुरंत खतरा है।",
        actions: [
          {
            title: "सभी को तुरंत ऊंची जगह या खुली हवा में ले जाएं",
            detail:
              "पानी बढ़ रहा हो तो निचली मंजिल छोड़ दें, गैस या धुआं हो तो तुरंत बाहर निकलें। हाथ और जगह सूखी हो तभी मेन बिजली बंद करें।",
            timeframe: "अभी तुरंत",
          },
          {
            title: "बचाव दल को कॉल करें (112 या 1078)",
            detail: "अपना सटीक पता, मंजिल और फंसे लोगों की संख्या बताएं।",
            timeframe: "तुरंत",
          },
        ],
        doNotDo: [
          "बहते बाढ़ के पानी में न चलें, न तैरें, न गाड़ी चलाएं और बिजली के खंभों को न छुएं।",
          "गैस की गंध आने पर बिजली का स्विच या माचिस न जलाएं।",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "दवाइयों, ब्लड प्रेशर या शुगर की तुरंत जांच जरूरी है।",
        actions: [
          {
            title: "सभी मौजूदा दवाइयां एक साथ रखें और जांच करें",
            detail: "सारी दवा की पर्चियां पास रखें और घर पर मशीन हो तो शुगर या बीपी जांचें।",
            timeframe: "10 मिनट के भीतर",
          },
        ],
        doNotDo: ["डॉक्टर से पूछे बिना अतिरिक्त खुराक न दें या दर्द की दवाएं आपस में न मिलाएं।"],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "खराब मौसम या बंद रास्तों के कारण अभी यात्रा करना असुरक्षित है।",
        actions: [
          {
            title: "असुरक्षित रास्ते से यात्रा रोकें और सुरक्षित जगह पर रुकें",
            detail: "जलभराव या तेज धूप में जाने के बजाय किसी सूखी या छायादार जगह पर इंतजार करें।",
            timeframe: "तुरंत",
          },
        ],
        doNotDo: ["जलभराव वाले अंडरपास या बंद रास्तों से शॉर्टकट न लें।"],
      },
      MED_FEVER_INFECTION: {
        reason: "बुखार में तापमान की जांच, पानी/ओआरएस पीना और गंभीर लक्षणों पर नजर रखना जरूरी है।",
        actions: [
          {
            title: "तापमान जांचें और साफ पानी या ओआरएस पिएं",
            detail: "थर्मामीटर से बुखार नापें और शरीर में पानी की कमी न होने देने के लिए थोड़ा-थोड़ा पानी या ओआरएस लेते रहें।",
            timeframe: "अभी",
          },
          {
            title: "आराम करें और खतरे के लक्षणों पर नजर रखें",
            detail: "अगर बुखार 102°F से ज्यादा हो, 2 दिन से अधिक रहे, या सांस फूलने, चक्कर या भ्रम हो तो तुरंत डॉक्टर को दिखाएं।",
            timeframe: "अगले 2-4 घंटे",
          },
        ],
        doNotDo: ["डॉक्टर से पूछे बिना पुरानी एंटीबायोटिक न लें और एक जैसी कई दवाएं न मिलाएं।"],
      },
    },
    vulnerabilityReason:
      "बुजुर्ग, बच्चे, गर्भवती महिला या विशेष देखभाल वाले व्यक्ति के कारण इसे उच्च प्राथमिकता दी गई है।",
    missingLocation: "सटीक पता या नजदीकी पहचान (लैंडमार्क) नहीं दी गई है।",
    disclaimer:
      "यह केवल सहायता मार्गदर्शन है। गंभीर स्थिति में तुरंत 112 / 108 पर कॉल करें।",
    sosHeader: "तुरंत मदद की आवश्यकता",
    sosLocationLabel: "स्थान",
    sosLocationMissing: "दिया नहीं गया — नजदीकी पहचान/लोकेशन बताएं",
    sosVulnerableLabel: "विशेष देखभाल वाले व्यक्ति",
    sosNone: "कोई नहीं बताया गया",
    sosSituationLabel: "स्थिति",
    sosActionLabel: "आवश्यक मदद",
    sosActionValue: "तुरंत आपातकालीन / चिकित्सा सहायता भेजें।",
    fallbackSummaryFlagged: "खतरे के संकेत मिले हैं — कृपया नीचे दिए गए सुरक्षा कदम तुरंत अपनाएं।",
    fallbackSummaryGeneral: "आपकी जानकारी मिल गई है। नीचे दिए गए कदम अपनाएं और बाकी जानकारी जोड़ें।",
    fallbackReasonGeneral: "सुरक्षा नियमों के आधार पर जांच की गई।",
    fallbackActions: [
      {
        title: "सुनिश्चित करें कि सभी सुरक्षित जगह पर हैं",
        detail: "खतरे से दूर हटें और अपना सटीक पता या लैंडमार्क तैयार रखें।",
        timeframe: "अभी तुरंत",
      },
      {
        title: "मदद करने वालों के लिए जरूरी जानकारी तैयार रखें",
        detail: "उम्र, पुरानी बीमारी/दवाइयां और समस्या कब शुरू हुई यह नोट करें।",
        timeframe: "5 मिनट में",
      },
    ],
    fallbackDoNotDo: ["बढ़ते लक्षणों, बढ़ते पानी या अनजान घरेलू नुस्खों पर भरोसा न करें।"],
  },

  Bengali: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "হৃদ্‌যন্ত্র, শ্বাসকষ্ট বা গুরুতর রক্তপাতের জরুরি লক্ষণ দেখা যাচ্ছে।",
        actions: [
          {
            title: "এখনই অ্যাম্বুলেন্সে কল করুন (108 বা 112)",
            detail: "সঠিক ঠিকানা, রোগীর বয়স এবং মূল সমস্যা (যেমন বুকে ব্যথা বা শ্বাসকষ্ট) বলুন।",
            timeframe: "এখনই",
          },
          {
            title: "রোগীকে আরামে রাখুন ও শ্বাস-প্রশ্বাস লক্ষ্য করুন",
            detail: "আঁটসাঁট পোশাক ঢিলা করুন। শ্বাসকষ্ট হলে বসিয়ে রাখুন, অজ্ঞান হলে পাশ ফিরিয়ে শুইয়ে দিন।",
            timeframe: "তাৎক্ষণিক",
          },
        ],
        doNotDo: [
          "রোগী ঝিমিয়ে থাকলে, বুকে ব্যথা বা শ্বাসকষ্ট হলে খাবার, পানি বা অজানা ওষুধ দেবেন না।",
          "রোগীকে নিজে হাঁটিয়ে বা গাড়ি চালিয়ে হাসপাতালে নিয়ে যাবেন না।",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "বিষক্রিয়া, অতিরিক্ত ওষুধ, গুরুতর অ্যালার্জি বা কামড়ের ঝুঁকি থাকতে পারে।",
        actions: [
          {
            title: "জরুরি সাহায্য ও পয়েজন কন্ট্রোলে কল করুন (108 বা 112)",
            detail: "ডাক্তারকে দেখানোর জন্য ওষুধের বোতল বা প্যাকেট কাছে রাখুন।",
            timeframe: "এখনই",
          },
        ],
        doNotDo: [
          "ডাক্তারের পরামর্শ ছাড়া জোর করে বমি করানোর চেষ্টা করবেন না।",
          "সাপে কাটলে শক্ত করে বাঁধবেন না, কাটবেন না বা বরফ দেবেন না।",
        ],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "বন্যা, বিদ্যুৎ, গ্যাস লিক, আগুন বা ঝুঁকিপূর্ণ ভবনের তাৎক্ষণিক বিপদ রয়েছে।",
        actions: [
          {
            title: "সবাইকে উঁচু জায়গায় বা খোলা বাতাসে সরিয়ে নিন",
            detail:
              "পানি বাড়লে নিচতলা ছাড়ুন, গ্যাস বা ধোঁয়া হলে বাইরে বের হন। হাত শুকনো থাকলে তবেই মেইন সুইচ বন্ধ করুন।",
            timeframe: "এখনই",
          },
          {
            title: "উদ্ধারকারী দলকে কল করুন (112 বা 1078)",
            detail: "সঠিক ঠিকানা, তলা এবং কতজন আটকে আছেন তা জানান।",
            timeframe: "তাৎক্ষণিক",
          },
        ],
        doNotDo: [
          "বন্যার স্রোতে হাঁটবেন, সাঁতার কাটবেন বা গাড়ি চালাবেন না এবং বিদ্যুতের খুঁটি ছোঁবেন না।",
          "গ্যাসের গন্ধ পেলে লাইটের সুইচ বা দেশলাই জ্বালাবেন না।",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "ওষুধ, রক্তচাপ বা ব্লাড সুগার দ্রুত পরীক্ষা করা প্রয়োজন।",
        actions: [
          {
            title: "সব বর্তমান ওষুধ একসাথে রাখুন ও পরীক্ষা করুন",
            detail: "সব প্রেসক্রিপশন ও ওষুধ একসাথে রাখুন এবং মেশিন থাকলে সুগার বা প্রেসার মাপুন।",
            timeframe: "১০ মিনিটের মধ্যে",
          },
        ],
        doNotDo: ["ডাক্তারের পরামর্শ ছাড়া বাড়তি ডোজ দেবেন না।"],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "দুর্যোগপূর্ণ আবহাওয়া বা বন্ধ রাস্তার কারণে এখন যাতায়াত নিরাপদ নয়।",
        actions: [
          {
            title: "ঝুঁকিপূর্ণ পথে যাত্রা থামিয়ে নিরাপদ আশ্রয়ে থাকুন",
            detail: "জলমগ্ন রাস্তা বা তীব্র রোদে হাঁটার বদলে নিরাপদ ছায়াযুক্ত স্থানে অপেক্ষা করুন।",
            timeframe: "তাৎক্ষণিক",
          },
        ],
        doNotDo: ["জলমগ্ন আন্ডারপাস বা বন্ধ রাস্তা দিয়ে শর্টকাট নেবেন না।"],
      },
      MED_FEVER_INFECTION: {
        reason: "জ্বরের ক্ষেত্রে তাপমাত্রা মাপা, তরল পান করা এবং বিপদের লক্ষণ লক্ষ্য করা জরুরি।",
        actions: [
          {
            title: "তাপমাত্রা মাপুন এবং পর্যাপ্ত পানি বা ওআরএস পান করুন",
            detail: "থার্মোমিটার দিয়ে জ্বর দেখুন এবং পানিশূন্যতা এড়াতে নিয়মিত পানি বা ওআরএস খান।",
            timeframe: "এখনই",
          },
          {
            title: "বিশ্রাম নিন ও সতর্কতার লক্ষণ দেখুন",
            detail: "জ্বর ১০২°F-এর বেশি হলে, ২ দিনের বেশি থাকলে বা শ্বাসকষ্ট ও বিভ্রান্তি দেখা দিলে ডাক্তার দেখান।",
            timeframe: "পরবর্তী ২-৪ ঘণ্টা",
          },
        ],
        doNotDo: ["ডাক্তারের পরামর্শ ছাড়া পুরনো অ্যান্টিবায়োটিক বা একাধিক জ্বরের ওষুধ একসাথে খাবেন না।"],
      },
    },
    vulnerabilityReason:
      "বয়স্ক ব্যক্তি, শিশু, গর্ভবতী বা বিশেষ যত্নপ্রয়োজনীয় কেউ থাকায় অগ্রাধিকার বাড়ানো হয়েছে।",
    missingLocation: "সঠিক ঠিকানা বা কাছাকাছি পরিচিত স্থানের নাম দেওয়া হয়নি।",
    disclaimer: "এটি কেবল সহায়তা নির্দেশিকা। যেকোনো জরুরি অবস্থায় 112 / 108-এ কল করুন।",
    sosHeader: "জরুরি সাহায্য প্রয়োজন",
    sosLocationLabel: "স্থান",
    sosLocationMissing: "দেওয়া হয়নি — কাছাকাছি ল্যান্ডমার্ক জানান",
    sosVulnerableLabel: "বিশেষ যত্ন প্রয়োজন",
    sosNone: "উল্লেখ নেই",
    sosSituationLabel: "পরিস্থিতি",
    sosActionLabel: "প্রয়োজনীয় সাহায্য",
    sosActionValue: "তাৎক্ষণিক জরুরি / চিকিৎসা সহায়তা প্রয়োজন।",
    fallbackSummaryFlagged: "বিপদের লক্ষণ পাওয়া গেছে — অনুগ্রহ করে নিচের পদক্ষেপগুলো অনুসরণ করুন।",
    fallbackSummaryGeneral: "তথ্য পাওয়া গেছে। নিচের নিরাপত্তা তালিকা অনুসরণ করুন এবং বাকি তথ্য দিন।",
    fallbackReasonGeneral: "নিরাপত্তা নিয়মের মাধ্যমে যাচাই করা হয়েছে।",
    fallbackActions: [
      {
        title: "সবাই নিরাপদ স্থানে আছেন কিনা নিশ্চিত করুন",
        detail: "তাৎক্ষণিক বিপদ থেকে দূরে সরে যান এবং সঠিক ঠিকানা তৈরি রাখুন।",
        timeframe: "এখনই",
      },
      {
        title: "সাহায্যকারীদের জন্য মূল তথ্য প্রস্তুত রাখুন",
        detail: "বয়স, অ্যালার্জি বা নিয়মিত ওষুধ এবং কখন সমস্যা শুরু হয়েছে তা নোট করুন।",
        timeframe: "৫ মিনিটের মধ্যে",
      },
    ],
    fallbackDoNotDo: ["লক্ষণ খারাপ হলে বা পানি বাড়লে অবহেলা করবেন না।"],
  },

  Tamil: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "இதயம், மூச்சுத்திணறல் அல்லது கடுமையான இரத்தப்போக்கு அவசர அறிகுறிகள் தெரிகின்றன.",
        actions: [
          {
            title: "உடனே ஆம்புலன்ஸுக்கு அழைக்கவும் (108 அல்லது 112)",
            detail: "சரியான முகவரி, வயது மற்றும் முக்கிய அறிகுறியை (நெஞ்சு வலி / மூச்சுத்திணறல்) கூறவும்.",
            timeframe: "இப்போதே",
          },
          {
            title: "வசதியாக அமர வைத்து சுவாசத்தைக் கவனிக்கவும்",
            detail: "இறுக்கமான ஆடைகளைத் தளர்த்தவும். மயக்கமடைந்தால் மெதுவாக ஒரு பக்கமாகப் படுக்க வைக்கவும்.",
            timeframe: "உடனடியாக",
          },
        ],
        doNotDo: [
          "நெஞ்சு வலி அல்லது மயக்கம் இருந்தால் உணவு, தண்ணீர் அல்லது தெரியாத மருந்து கொடுக்க வேண்டாம்.",
          "மருத்துவமனைக்கு நடக்கவோ வாகனம் ஓட்டவோ விடாதீர்கள்.",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "விஷம், அதிக மருந்து, கடுமையான ஒவ்வாமை அல்லது கடி ஆபத்து இருக்கலாம்.",
        actions: [
          {
            title: "அவசர உதவிக்கு அழைக்கவும் (108 அல்லது 112)",
            detail: "மருத்துவரிடம் காட்ட மருந்து பாட்டில் அல்லது உரையை அருகில் வைத்திருங்கள்.",
            timeframe: "இப்போதே",
          },
        ],
        doNotDo: ["மருத்துவர் சொல்லாமல் வாந்தி எடுக்க வைக்க முயற்சிக்க வேண்டாம்."],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "வெள்ளம், மின்சாரம், எரிவாயு கசிவு அல்லது தீ விபத்து ஆபத்து உள்ளது.",
        actions: [
          {
            title: "உயரமான இடத்திற்கோ திறந்த வெளிக்குவோ செல்லுங்கள்",
            detail: "தண்ணீர் உயர்ந்தால் தரைத்தளத்தை விட்டு வெளியேறுங்கள். கை ஈரமில்லாமல் இருந்தால் மட்டுமே மெயின் சுவிட்சை அணைக்கவும்.",
            timeframe: "இப்போதே",
          },
          {
            title: "மீட்பு உதவிக்கு அழைக்கவும் (112 அல்லது 1078)",
            detail: "சரியான முகவரி, மாடி மற்றும் எத்தனை பேர் உள்ளனர் என்பதைத் தெரிவிக்கவும்.",
            timeframe: "உடனடியாக",
          },
        ],
        doNotDo: [
          "ஓடும் வெள்ள நீரில் நடக்கவோ வாகனம் ஓட்டவோ வேண்டாம்.",
          "எரிவாயு வாடை வந்தால் மின் சுவிட்ச் அல்லது தீக்குச்சி பயன்படுத்த வேண்டாம்.",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "மருந்துகள், இரத்த அழுத்தம் அல்லது சர்க்கரை அளவைச் சரிபார்க்க வேண்டும்.",
        actions: [
          {
            title: "தற்போதைய மருந்துகளை ஒன்றாக வைத்துச் சரிபார்க்கவும்",
            detail: "அனைத்து மருந்து சீட்டுகளையும் தயாராக வைத்து சர்க்கரை/பிபி அளவைச் சரிபார்க்கவும்.",
            timeframe: "10 நிமிடங்களில்",
          },
        ],
        doNotDo: ["மருத்துவர் ஆலோசனையின்றி கூடுதல் மருந்து கொடுக்க வேண்டாம்."],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "கடும் வானிலை அல்லது சாலைத் தடையால் பயணம் இப்போது பாதுகாப்பற்றது.",
        actions: [
          {
            title: "ஆபத்தான சாலைப் பயணத்தை நிறுத்தி பாதுகாப்பான இடத்தில் தங்கவும்",
            detail: "வெள்ளம் அல்லது கடும் வெயிலில் செல்வதைத் தவிர்த்து நிழலான இடத்தில் காத்திருக்கவும்.",
            timeframe: "உடனடியாக",
          },
        ],
        doNotDo: ["நீர் தேங்கிய சுரங்கப்பாதைகள் வழியாகச் செல்ல வேண்டாம்."],
      },
      MED_FEVER_INFECTION: {
        reason: "காய்ச்சலுக்கு உடல் வெப்பநிலையைக் கண்காணிப்பதும் நீர்ச்சத்து குறையாமல் இருப்பதும் அவசியம்.",
        actions: [
          {
            title: "வெப்பநிலையைச் சரிபார்த்து தண்ணீர் அல்லது ORS குடிக்கவும்",
            detail: "தெர்மாமீட்டரால் காய்ச்சலை அளந்து, நீரிழப்பைத் தடுக்க அடிக்கடி தண்ணீர்/ORS குடிக்கவும்.",
            timeframe: "இப்போதே",
          },
          {
            title: "ஓய்வெடுத்து அபாய அறிகுறிகளைக் கவனிக்கவும்",
            detail: "காய்ச்சல் 102°F-க்கு மேல் இருந்தாலோ 2 நாட்களுக்கு மேல் நீடித்தாலோ மருத்துவரை அணுகவும்.",
            timeframe: "அடுத்த 2-4 மணி நேரம்",
          },
        ],
        doNotDo: ["மருத்துவர் ஆலோசனையின்றி பழைய ஆன்டிபயாடிக் மருந்துகளை எடுக்க வேண்டாம்."],
      },
    },
    vulnerabilityReason: "முதியவர், குழந்தை அல்லது சிறப்பு கவனிப்பு தேவைப்படுபவர் உள்ளதால் முன்னுரிமை உயர்த்தப்பட்டது.",
    missingLocation: "சரியான முகவரி அல்லது அருகிலுள்ள அடையாளம் குறிப்பிடப்படவில்லை.",
    disclaimer: "இது உதவி வழிகாட்டி மட்டுமே. அவசர நிலைகளில் 112 / 108 அழைக்கவும்.",
    sosHeader: "அவசர உதவி தேவை",
    sosLocationLabel: "இடம்",
    sosLocationMissing: "வழங்கப்படவில்லை — முகவரி தெரிவிக்கவும்",
    sosVulnerableLabel: "சிறப்பு கவனிப்பு",
    sosNone: "குறிப்பிடப்படவில்லை",
    sosSituationLabel: "நிலைமை",
    sosActionLabel: "தேவையான உதவி",
    sosActionValue: "உடனடி அவசர / மருத்துவ உதவி தேவை.",
    fallbackSummaryFlagged: "அபாய அறிகுறிகள் கண்டறியப்பட்டன — உடனடியாக கீழே உள்ள படிகளைப் பின்பற்றவும்.",
    fallbackSummaryGeneral: "தகவல் பெறப்பட்டது. கீழே உள்ள பாதுகாப்பு வழிமுறைகளைப் பின்பற்றவும்.",
    fallbackReasonGeneral: "பாதுகாப்பு விதிகளின் மூலம் சரிபார்க்கப்பட்டது.",
    fallbackActions: [
      {
        title: "அனைவரும் பாதுகாப்பான இடத்தில் இருப்பதை உறுதி செய்யவும்",
        detail: "உடனடி ஆபத்திலிருந்து விலகி சரியான முகவரியைத் தயாராக வைத்திருங்கள்.",
        timeframe: "இப்போதே",
      },
    ],
    fallbackDoNotDo: ["அதிகரிக்கும் அறிகுறிகளைப் புறக்கணிக்க வேண்டாம்."],
  },

  Telugu: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "గుండె, శ్వాస తీసుకోవడంలో ఇబ్బంది లేదా తీవ్రమైన రక్తస్రావ లక్షణాలు కనిపిస్తున్నాయి.",
        actions: [
          {
            title: "వెంటనే అంబులెన్స్‌కు కాల్ చేయండి (108 లేదా 112)",
            detail: "మీ ఖచ్చితమైన చిరునామా, వయసు మరియు ప్రధాన లక్షణం (ఛాతీ నొప్పి / శ్వాస ఇబ్బంది) చెప్పండి.",
            timeframe: "ఇప్పుడే",
          },
          {
            title: "సౌకర్యవంతంగా ఉంచి శ్వాసను గమనించండి",
            detail: "బిగుతుగా ఉన్న బట్టలు వదులు చేయండి. స్పృహ తప్పితే నెమ్మదిగా ఒక వైపుకు తిప్పి పడుకోబెట్టండి.",
            timeframe: "వెంటనే",
          },
        ],
        doNotDo: [
          "ఛాతీ నొప్పి లేదా మత్తుగా ఉంటే ఆహారం, నీరు లేదా తెలియని మందులు ఇవ్వకండి.",
          "రోగిని నడిపించుకుంటూ లేదా స్వయంగా డ్రైవ్ చేస్తూ ఆసుపత్రికి వెళ్ళనివ్వకండి.",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "విషప్రయోగం, అధిక మోతాదు, తీవ్ర అలెర్జీ లేదా పాము కాటు ప్రమాదం ఉండవచ్చు.",
        actions: [
          {
            title: "అత్యవసర సహాయానికి కాల్ చేయండి (108 లేదా 112)",
            detail: "డాక్టర్‌కు చూపించడానికి మందు సీసా లేదా కవర్‌ను దగ్గర ఉంచండి.",
            timeframe: "ఇప్పుడే",
          },
        ],
        doNotDo: ["డాక్టర్ చెప్పకుండా వాంతి చేయించడానికి ప్రయత్నించకండి."],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "వరద, విద్యుత్ షాక్, గ్యాస్ లీక్ లేదా మంటల వల్ల తక్షణ ప్రమాదం ఉంది.",
        actions: [
          {
            title: "అందరినీ ఎత్తైన లేదా సురక్షితమైన ప్రదేశానికి తరలించండి",
            detail: "నీరు పెరుగుతుంటే కింది అంతస్తు ఖాళీ చేయండి. పొడిగా ఉంటేనే మెయిన్ పవర్ ఆపండి.",
            timeframe: "ఇప్పుడే",
          },
          {
            title: "రెస్క్యూ సహాయానికి కాల్ చేయండి (112 లేదా 1078)",
            detail: "ఖచ్చితమైన చిరునామా, అంతస్తు మరియు ఎంతమంది ఉన్నారో చెప్పండి.",
            timeframe: "వెంటనే",
          },
        ],
        doNotDo: [
          "ప్రవహించే వరద నీటిలో నడవకండి లేదా డ్రైవ్ చేయకండి.",
          "గ్యాస్ వాసన వస్తే లైట్ స్విచ్‌లు వేయకండి.",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "మందులు, బీపీ లేదా షుగర్ తనిఖీ చేయడం అవసరం.",
        actions: [
          {
            title: "ప్రస్తుత మందులన్నింటినీ దగ్గర ఉంచి వైటల్స్ చెక్ చేయండి",
            detail: "మందుల చీటీలు సిద్ధంగా ఉంచి మీటర్ ఉంటే షుగర్/బీపీ చూడండి.",
            timeframe: "10 నిమిషాల్లో",
          },
        ],
        doNotDo: ["డాక్టర్ సలహా లేకుండా అదనపు మోతాదు ఇవ్వకండి."],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "తీవ్ర వాతావరణం లేదా రోడ్డు మూసివేత వల్ల ప్రయాణం సురక్షితం కాదు.",
        actions: [
          {
            title: "ప్రమాదకరమైన ప్రయాణాన్ని ఆపి సురక్షిత చోట ఉండండి",
            detail: "నీరు నిలిచిన రోడ్లు లేదా తీవ్ర ఎండలో వెళ్లకుండా నీడ/సురక్షిత ప్రాంతంలో వేచి ఉండండి.",
            timeframe: "వెంటనే",
          },
        ],
        doNotDo: ["వరద నీరు ఉన్న అండర్‌పాస్‌లలోకి వెళ్ళకండి."],
      },
      MED_FEVER_INFECTION: {
        reason: "జ్వరంలో ఉష్ణోగ్రతను గమనించడం, ద్రవాలు తీసుకోవడం చాలా అవసరం.",
        actions: [
          {
            title: "ఉష్ణోగ్రత చెక్ చేసి నీరు లేదా ORS తాగండి",
            detail: "థర్మామీటర్‌తో జ్వరం చూసి, డీహైడ్రేషన్ రాకుండా తరచుగా నీరు లేదా ORS తీసుకోండి.",
            timeframe: "ఇప్పుడే",
          },
          {
            title: "విశ్రాంతి తీసుకుంటూ ప్రమాద సంకేతాలను గమనించండి",
            detail: "జ్వరం 102°F దాటినా, 2 రోజులకు పైగా ఉన్నా లేదా శ్వాస ఇబ్బంది ఉంటే డాక్టర్‌ను కలవండి.",
            timeframe: "తదుపరి 2-4 గంటలు",
          },
        ],
        doNotDo: ["డాక్టర్ సలహా లేకుండా పాత యాంటీబయాటిక్స్ వాడకండి."],
      },
    },
    vulnerabilityReason: "వృద్ధులు, పిల్లలు లేదా ప్రత్యేక శ్రద్ధ అవసరమైన వారు ఉన్నందున ప్రాధాన్యత పెంచబడింది.",
    missingLocation: "ఖచ్చితమైన చిరునామా లేదా సమీప ల్యాండ్‌మార్క్ ఇవ్వబడలేదు.",
    disclaimer: "ఇది సహాయక మార్గదర్శి మాత్రమే. అత్యవసర పరిస్థితుల్లో 112 / 108కు కాల్ చేయండి.",
    sosHeader: "తక్షణ సహాయం అవసరం",
    sosLocationLabel: "ప్రాంతం",
    sosLocationMissing: "ఇవ్వబడలేదు — సమీప గుర్తు చెప్పండి",
    sosVulnerableLabel: "ప్రత్యేక శ్రద్ధ",
    sosNone: "పేర్కొనలేదు",
    sosSituationLabel: "పరిస్థితి",
    sosActionLabel: "కావాల్సిన సహాయం",
    sosActionValue: "తక్షణ అత్యవసర / వైద్య సహాయం అవసరం.",
    fallbackSummaryFlagged: "ప్రమాద సంకేతాలు గుర్తించబడ్డాయి — దయచేసి ఈ జాగ్రత్తలు వెంటనే పాటించండి.",
    fallbackSummaryGeneral: "సమాచారం అందింది. కింది భద్రతా సూచనలు పాటించండి.",
    fallbackReasonGeneral: "భద్రతా నియమాల ద్వారా తనిఖీ చేయబడింది.",
    fallbackActions: [
      {
        title: "అందరూ సురక్షిత ప్రదేశంలో ఉన్నారని నిర్ధారించుకోండి",
        detail: "ప్రమాదం నుండి దూరంగా ఉండి ఖచ్చితమైన చిరునామా సిద్ధంగా ఉంచండి.",
        timeframe: "ఇప్పుడే",
      },
    ],
    fallbackDoNotDo: ["పెరుగుతున్న లక్షణాలను నిర్లక్ష్యం చేయకండి."],
  },

  Marathi: {
    rules: {
      MED_CARDIAC_RESPIRATORY: {
        reason: "हृदय, श्वासोच्छ्वास किंवा गंभीर रक्तस्त्रावाची आपत्कालीन लक्षणे दिसत आहेत.",
        actions: [
          {
            title: "आताच रुग्णवाहिकेला कॉल करा (108 किंवा 112)",
            detail: "नेमका पत्ता, रुग्णाचे वय आणि मुख्य त्रास (छातीत दुखणे / श्वास घेण्यास त्रास) सांगा.",
            timeframe: "आत्ताच",
          },
          {
            title: "रुग्णाला आरामदायक ठेवा आणि श्वासावर लक्ष ठेवा",
            detail: "घट्ट कपडे सैल करा. श्वास घेणे कठीण असल्यास बसवून ठेवा, बेशुद्ध असल्यास हळूच कुशीवर झोपवा.",
            timeframe: "तत्काळ",
          },
        ],
        doNotDo: [
          "छातीत दुखत असल्यास किंवा गुंगी असल्यास अन्न, पाणी किंवा अनोळखी औषध देऊ नका.",
          "रुग्णाला चालत किंवा स्वतः गाडी चालवत रुग्णालयात जाऊ देऊ नका.",
        ],
      },
      MED_OVERDOSE_POISON: {
        reason: "विषबाधा, जास्त औषध, तीव्र ॲलर्जी किंवा चावा यांचा धोका असू शकतो.",
        actions: [
          {
            title: "आपत्कालीन मदतीला कॉल करा (108 किंवा 112)",
            detail: "डॉक्टरांना दाखवण्यासाठी औषधाची बाटली किंवा रॅपर जवळ ठेवा.",
            timeframe: "आत्ताच",
          },
        ],
        doNotDo: ["डॉक्टरांच्या सल्ल्याशिवाय उलटी करवण्याचा प्रयत्न करू नका."],
      },
      DISASTER_FLOOD_ELECTROCUTION: {
        reason: "पूर, वीज, गॅस गळती किंवा आगीमुळे तात्काळ धोका आहे.",
        actions: [
          {
            title: "सर्वांना उंच ठिकाणी किंवा मोकळ्या हवेत हलवा",
            detail: "पाणी वाढत असल्यास तळमजला सोडा. हात कोरडे असतील तरच मेन स्विच बंद करा.",
            timeframe: "आत्ताच",
          },
          {
            title: "बचाव पथकाला कॉल करा (112 किंवा 1078)",
            detail: "नेमका पत्ता, मजला आणि किती लोक अडकले आहेत ते कळवा.",
            timeframe: "तत्काळ",
          },
        ],
        doNotDo: [
          "वाहत्या पुराच्या पाण्यात चालू किंवा गाडी चालवू नका.",
          "गॅसचा वास येत असल्यास विजेचे बटन किंवा काडी लावू नका.",
        ],
      },
      MED_PRESCRIPTION_INTERACTION: {
        reason: "औषधे, रक्तदाब किंवा साखर तपासणे आवश्यक आहे.",
        actions: [
          {
            title: "सध्याची सर्व औषधे एकत्र ठेवा आणि तपासणी करा",
            detail: "सर्व औषधांच्या चिठ्ठ्या जवळ ठेवा आणि मीटर असल्यास बीपी/साखर तपासा.",
            timeframe: "१० मिनिटांत",
          },
        ],
        doNotDo: ["डॉक्टरांना विचारल्याशिवाय जादा डोस देऊ नका."],
      },
      CIVIC_TRAFFIC_HEAT_WEATHER: {
        reason: "खराब हवामान किंवा बंद रस्त्यांमुळे प्रवास सुरक्षित नाही.",
        actions: [
          {
            title: "धोकादायक प्रवास थांबवा आणि सुरक्षित ठिकाणी थांबा",
            detail: "पाणी साचलेल्या रस्त्यावरून न जाता सुरक्षित सावलीत थांबा.",
            timeframe: "तत्काळ",
          },
        ],
        doNotDo: ["पाणी साचलेल्या भुयारी मार्गातून शॉर्टकट घेऊ नका."],
      },
      MED_FEVER_INFECTION: {
        reason: "तापासाठी तापमान तपासणे, पाणी/ओआरएस घेणे आणि धोक्याच्या लक्षणांकडे लक्ष देणे गरजेचे आहे.",
        actions: [
          {
            title: "तापमान तपासा आणि भरपूर पाणी किंवा ओआरएस प्या",
            detail: "थर्मामीटरने ताप मोजा आणि शरीरात पाण्याची कमतरता होऊ नये म्हणून थोड्या वेळाने पाणी किंवा ओआरएस घ्या.",
            timeframe: "आत्ताच",
          },
          {
            title: "विश्रांती घ्या आणि गंभीर लक्षणांवर लक्ष ठेवा",
            detail: "ताप १०२°F पेक्षा जास्त असल्यास, २ दिवसांपेक्षा जास्त राहिल्यास किंवा श्वास घेण्यास त्रास झाल्यास डॉक्टरांना भेटा.",
            timeframe: "पुढील २-४ तास",
          },
        ],
        doNotDo: ["डॉक्टरांच्या सल्ल्याशिवाय जुनी अँटिबायोटिक्स किंवा एकापेक्षा जास्त तापाची औषधे एकत्र घेऊ नका."],
      },
    },
    vulnerabilityReason: "ज्येष्ठ नागरिक, लहान मूल किंवा विशेष काळजीची गरज असलेल्या व्यक्तीमुळे प्राधान्य वाढवले आहे.",
    missingLocation: "नेमका पत्ता किंवा जवळची खूण (लँडमार्क) दिलेली नाही.",
    disclaimer: "ही फक्त मदत मार्गदर्शिका आहे. गंभीर परिस्थितीत लगेच 112 / 108 वर कॉल करा.",
    sosHeader: "तातडीची मदत हवी आहे",
    sosLocationLabel: "ठिकाण",
    sosLocationMissing: "दिलेले नाही — जवळची खूण कळवा",
    sosVulnerableLabel: "विशेष काळजी",
    sosNone: "नमूद नाही",
    sosSituationLabel: "परिस्थिती",
    sosActionLabel: "हवी असलेली मदत",
    sosActionValue: "तातडीची आपत्कालीन / वैद्यकीय मदत पाठवा.",
    fallbackSummaryFlagged: "धोक्याची लक्षणे आढळली आहेत — कृपया खालील उपाय ताबडतोब करा.",
    fallbackSummaryGeneral: "माहिती मिळाली आहे. खालील सुरक्षा उपाय पाळा आणि उर्वरित माहिती द्या.",
    fallbackReasonGeneral: "सुरक्षा नियमांनुसार तपासणी केली.",
    fallbackActions: [
      {
        title: "सर्वजण सुरक्षित ठिकाणी असल्याची खात्री करा",
        detail: "तात्काळ धोक्यापासून दूर राहा आणि नेमका पत्ता तयार ठेवा.",
        timeframe: "आत्ताच",
      },
    ],
    fallbackDoNotDo: ["वाढती लक्षणे किंवा वाढते पाणी दुर्लक्षित करू नका."],
  },
};
