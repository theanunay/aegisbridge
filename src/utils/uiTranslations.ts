import type { UrgencyLevel } from "../../shared/types.js";

export interface UiStrings {
  urgencyLabels: Record<UrgencyLevel, string>;
  readAloud: string;
  stopAudio: string;
  callPrefix: string;
  copyHelpMessage: string;
  messageCopied: string;
  whatToDo: string;
  doNotDo: string;
  followUpPlaceholder: string;
  updateBtn: string;
  moreDetails: string;
  noticed: string;
  neededNext: string;
  readyMessage: string;
  speechLang: string;
}

export const UI_STRINGS: Record<string, UiStrings> = {
  English: {
    urgencyLabels: {
      CRITICAL: "Urgent — Act Now",
      HIGH: "High Priority",
      MODERATE: "Moderate",
      LOW: "Low Risk",
    },
    readAloud: "Read Aloud",
    stopAudio: "Stop",
    callPrefix: "Call",
    copyHelpMessage: "Copy Help Message",
    messageCopied: "Message Copied",
    whatToDo: "What to do right now",
    doNotDo: "Do not do this",
    followUpPlaceholder: "Add any detail (age, address, or update)...",
    updateBtn: "Update",
    moreDetails: "More details & help message preview",
    noticed: "What we noticed",
    neededNext: "Helpful to know next",
    readyMessage: "Ready-to-send message",
    speechLang: "en-IN",
  },
  Hindi: {
    urgencyLabels: {
      CRITICAL: "आपातकालीन — अभी कदम उठाएं",
      HIGH: "उच्च प्राथमिकता",
      MODERATE: "मध्यम",
      LOW: "कम जोखिम",
    },
    readAloud: "सुनें",
    stopAudio: "रोकें",
    callPrefix: "कॉल",
    copyHelpMessage: "मदद संदेश कॉपी करें",
    messageCopied: "कॉपी हो गया",
    whatToDo: "अभी क्या करें",
    doNotDo: "यह न करें",
    followUpPlaceholder: "कोई और जानकारी जोड़ें (उम्र, पता या अपडेट)...",
    updateBtn: "अपडेट करें",
    moreDetails: "अधिक जानकारी और संदेश देखें",
    noticed: "मुख्य बातें",
    neededNext: "आगे की जरूरी जानकारी",
    readyMessage: "भेजने के लिए तैयार संदेश",
    speechLang: "hi-IN",
  },
  Bengali: {
    urgencyLabels: {
      CRITICAL: "জরুরি — এখনই পদক্ষেপ নিন",
      HIGH: "উচ্চ অগ্রাধিকার",
      MODERATE: "মাঝারি",
      LOW: "কম ঝুঁকি",
    },
    readAloud: "শুনুন",
    stopAudio: "থামান",
    callPrefix: "কল",
    copyHelpMessage: "সাহায্যের বার্তা কপি করুন",
    messageCopied: "কপি হয়েছে",
    whatToDo: "এখনই যা করবেন",
    doNotDo: "যা করবেন না",
    followUpPlaceholder: "আরও তথ্য যোগ করুন (বয়স, ঠিকানা বা আপডেট)...",
    updateBtn: "আপডেট",
    moreDetails: "বিস্তারিত ও বার্তা দেখুন",
    noticed: "যা লক্ষ্য করা হয়েছে",
    neededNext: "পরবর্তী প্রয়োজনীয় তথ্য",
    readyMessage: "পাঠানোর জন্য প্রস্তুত বার্তা",
    speechLang: "bn-IN",
  },
  Tamil: {
    urgencyLabels: {
      CRITICAL: "அவசரம் — இப்போதே செயல்படவும்",
      HIGH: "அதிக முன்னுரிமை",
      MODERATE: "மிதமானது",
      LOW: "குறைந்த ஆபத்து",
    },
    readAloud: "கேட்க",
    stopAudio: "நிறுத்து",
    callPrefix: "அழைக்க",
    copyHelpMessage: "உதவி செய்தியை நகலெடு",
    messageCopied: "நகலெடுக்கப்பட்டது",
    whatToDo: "இப்போது என்ன செய்ய வேண்டும்",
    doNotDo: "இதைச் செய்ய வேண்டாம்",
    followUpPlaceholder: "மேலும் தகவல் சேர்க்கவும் (வயது, முகவரி)...",
    updateBtn: "புதுப்பி",
    moreDetails: "மேலும் விவரங்கள்",
    noticed: "கவனிக்கப்பட்டவை",
    neededNext: "அடுத்து தேவைப்படும் தகவல்",
    readyMessage: "அனுப்பத் தயாரான செய்தி",
    speechLang: "ta-IN",
  },
  Telugu: {
    urgencyLabels: {
      CRITICAL: "అత్యవసరం — ఇప్పుడే చర్య తీసుకోండి",
      HIGH: "అధిక ప్రాధాన్యత",
      MODERATE: "మధ్యస్థం",
      LOW: "తక్కువ ప్రమాదం",
    },
    readAloud: "వినండి",
    stopAudio: "ఆపు",
    callPrefix: "కాల్",
    copyHelpMessage: "సహాయ సందేశం కాపీ చేయండి",
    messageCopied: "కాపీ అయింది",
    whatToDo: "ఇప్పుడే ఏం చేయాలి",
    doNotDo: "ఇవి చేయకండి",
    followUpPlaceholder: "మరింత సమాచారం జోడించండి (వయసు, చిరునామా)...",
    updateBtn: "అప్‌డేట్",
    moreDetails: "మరిన్ని వివరాలు & సందేశం",
    noticed: "గమనించిన విషయాలు",
    neededNext: "తదుపరి అవసరమైన వివరాలు",
    readyMessage: "పంపడానికి సిద్ధంగా ఉన్న సందేశం",
    speechLang: "te-IN",
  },
  Marathi: {
    urgencyLabels: {
      CRITICAL: "तातडीचे — आत्ताच कृती करा",
      HIGH: "उच्च प्राधान्य",
      MODERATE: "मध्यम",
      LOW: "कमी धोका",
    },
    readAloud: "ऐका",
    stopAudio: "थांबवा",
    callPrefix: "कॉल",
    copyHelpMessage: "मदत संदेश कॉपी करा",
    messageCopied: "कॉपी झाले",
    whatToDo: "आत्ताच काय करावे",
    doNotDo: "हे करू नका",
    followUpPlaceholder: "अधिक माहिती जोडा (वय, पत्ता किंवा अपडेट)...",
    updateBtn: "अपडेट",
    moreDetails: "अधिक माहिती आणि संदेश पहा",
    noticed: "निदर्शनास आलेल्या गोष्टी",
    neededNext: "पुढील आवश्यक माहिती",
    readyMessage: "पाठवण्यासाठी तयार संदेश",
    speechLang: "mr-IN",
  },
};

export function getUiStrings(language: string): UiStrings {
  return UI_STRINGS[language] || UI_STRINGS.English;
}
