import { UiLanguage, VerdictLabel } from '../types';

export interface UiStrings {
  languageLabel: string;
  heroKicker: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroTitleEnd: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  q1Label: string;
  q1Text: string;
  q2Label: string;
  q2Text: string;
  workspaceKicker: string;
  workspaceTitle: string;
  universalPlaceholder: string;
  analyzeCta: string;
  analyzingCta: string;
  uploadConsentLabel: string;
  uploadConsentDetail: string;
  stepProvenance: string;
  stepDetectors: string;
  stepSources: string;
  topReasonsHeading: string;
  whatToDoNextHeading: string;
  detailsOnDemand: string;
  hideDetails: string;
  shareReportCard: string;
  copyShareLink: string;
  copied: string;
  scamShieldAlert: string;
  paymentRuleBanner: string;
  runEvidenceCheck: string;
  verdictLabels: Record<VerdictLabel, string>;
  verdictSubtitles: Record<VerdictLabel, string>;
}

export const UI_TRANSLATIONS: Record<UiLanguage, UiStrings> = {
  en: {
    languageLabel: 'English',
    heroKicker: 'Becon AI 2.0 · Provenance, Claim Verification & Scam Shield',
    heroTitleStart: 'Answer two questions before you trust or share: ',
    heroTitleAccent: 'was it made by AI, and is the claim true?',
    heroTitleEnd: '',
    heroSubtitle:
      'A real photo can carry a false caption, and an AI image can illustrate a true story. Becon AI separates Content Credentials & media clues from evidence-backed claim checking, scam protection, and live wire verification.',
    heroPrimaryCta: 'Start Verification Check',
    heroSecondaryCta: 'Verification Study Guide',
    q1Label: 'Question 1 · Media Origin',
    q1Text: 'Was this photo, video, or audio made or altered by AI?',
    q2Label: 'Question 2 · Factual Claim',
    q2Text: 'Do independent sources or fact-checkers support or contradict it?',
    workspaceKicker: 'Unified Verification Desk',
    workspaceTitle: 'Paste a link, forward, screenshot, or drop media to inspect',
    universalPlaceholder:
      'Paste a WhatsApp forward (English / Hindi / Hinglish / Marathi), news article URL, headline, or press Ctrl+V to paste a screenshot...',
    analyzeCta: 'Run Verification Check',
    analyzingCta: 'Checking provenance, signals & sources...',
    uploadConsentLabel: 'Allow server-side article fetch, screenshot OCR & live web claim check',
    uploadConsentDetail:
      'Local style, pixel, and audio clues stay on your device. Checking this box lets Becon fetch article text, read pasted screenshots, and search fact-checks with zero server retention.',
    stepProvenance: '1. Provenance — Content Credentials, watermarks & domain pedigree',
    stepDetectors: '2. Detectors & Scam Shield — Style signals, pixel/audio clues & scam checks',
    stepSources: '3. Sources — Article extraction, fact-checks & live web evidence',
    topReasonsHeading: 'Three strongest reasons',
    whatToDoNextHeading: 'What to do next',
    detailsOnDemand: 'Inspect forensic details, heatmaps & style signals',
    hideDetails: 'Hide detailed forensic breakdown',
    shareReportCard: 'Share Report Card',
    copyShareLink: 'Copy Short Link',
    copied: 'Link Copied',
    scamShieldAlert: 'Scam Shield Alert',
    paymentRuleBanner:
      'Payment screenshot rule: Never trust a forwarded payment screenshot. Always open your official bank or UPI app directly to confirm credited balance.',
    runEvidenceCheck: 'Run Live Evidence Claim Check',
    verdictLabels: {
      'Origin confirmed': 'Origin confirmed',
      'Likely AI-generated': 'Likely AI-generated',
      'Claim contradicted': 'Claim contradicted',
      'Claim supported': 'Claim supported',
      'Not enough evidence': 'Not enough evidence',
    },
    verdictSubtitles: {
      'Origin confirmed': 'Valid signed capture credentials from a trusted issuer',
      'Likely AI-generated': 'C2PA credential, AI marker, or strong synthetic clues detected',
      'Claim contradicted': 'Reliable sources, scam patterns, or fact-checkers dispute this',
      'Claim supported': 'Independent reliable sources corroborate this claim',
      'Not enough evidence': 'Signals are style-only, weak, or need live source verification',
    },
  },
  hi: {
    languageLabel: 'हिन्दी',
    heroKicker: 'Becon AI 2.0 · प्रामाणिकता, तथ्य-जाँच और स्कैम शील्ड',
    heroTitleStart: 'शेयर करने से पहले दो सवाल जाँचें: ',
    heroTitleAccent: 'क्या यह AI से बना है, और क्या दावा सच है?',
    heroTitleEnd: '',
    heroSubtitle:
      'असली फ़ोटो पर झूठा कैप्शन हो सकता है और AI तस्वीर सच्ची खबर के साथ भी हो सकती है। Becon AI कंटेंट क्रेडेंशियल, स्कैम शील्ड और सबूत-आधारित तथ्य-जाँच को अलग-अलग दिखाता है।',
    heroPrimaryCta: 'जाँच शुरू करें',
    heroSecondaryCta: 'वेरिफिकेशन गाइड',
    q1Label: 'सवाल 1 · मीडिया की उत्पत्ति',
    q1Text: 'क्या यह फ़ोटो, वीडियो या आवाज़ AI से बनाई या बदली गई है?',
    q2Label: 'सवाल 2 · दावे की सच्चाई',
    q2Text: 'क्या भरोसेमंद स्रोत या फ़ैक्ट-चेकर इस दावे की पुष्टि या खंडन करते हैं?',
    workspaceKicker: 'एकीकृत सत्यापन डेस्क',
    workspaceTitle: 'लिंक, व्हाट्सएप फ़ॉरवर्ड, स्क्रीनशॉट या मीडिया यहाँ डालें',
    universalPlaceholder:
      'व्हाट्सएप संदेश (हिन्दी / Hinglish / English), न्यूज़ लिंक, दावा लिखें या Ctrl+V से स्क्रीनशॉट पेस्ट करें...',
    analyzeCta: 'सत्यापन जाँच चलाएँ',
    analyzingCta: 'प्रामाणिकता, संकेत और स्रोत जाँचे जा रहे हैं...',
    uploadConsentLabel: 'सर्वर से लेख पढ़ने, स्क्रीनशॉट OCR और लाइव तथ्य-जाँच की अनुमति दें',
    uploadConsentDetail:
      'स्टाइल और पिक्सेल जाँच आपके डिवाइस पर रहती है। अनुमति देने पर Becon लिंक का लेख पढ़ता है और वेब स्रोतों से बिना डेटा सहेजे मिलान करता है।',
    stepProvenance: '1. प्रामाणिकता — C2PA क्रेडेंशियल, वॉटरमार्क और डोमेन जाँच',
    stepDetectors: '2. डिटेक्टर और स्कैम शील्ड — भाषा शैली, फ़ॉरेंसिक संकेत और धोखाधड़ी जाँच',
    stepSources: '3. स्रोत — लेख निष्कर्षण, फ़ैक्ट-चेक और वेब प्रमाण',
    topReasonsHeading: 'तीन प्रमुख कारण',
    whatToDoNextHeading: 'अब क्या करें (सुरक्षित कदम)',
    detailsOnDemand: 'विस्तृत फ़ॉरेंसिक रिपोर्ट, हीटमैप और संकेत देखें',
    hideDetails: 'विस्तृत फ़ॉरेंसिक विवरण छुपाएँ',
    shareReportCard: 'रिपोर्ट कार्ड शेयर करें',
    copyShareLink: 'शॉर्ट लिंक कॉपी करें',
    copied: 'लिंक कॉपी हुआ',
    scamShieldAlert: 'स्कैम शील्ड चेतावनी',
    paymentRuleBanner:
      'पेमेंट स्क्रीनशॉट नियम: किसी भी फ़ॉरवर्ड किए गए पेमेंट स्क्रीनशॉट पर भरोसा न करें। हमेशा अपने आधिकारिक बैंक या UPI ऐप में बैलेंस जाँचें।',
    runEvidenceCheck: 'लाइव वेब तथ्य-जाँच चलाएँ',
    verdictLabels: {
      'Origin confirmed': 'स्रोत प्रमाणित (Origin confirmed)',
      'Likely AI-generated': 'संभवतः AI-निर्मित',
      'Claim contradicted': 'दावा खंडित (असत्य संकेत)',
      'Claim supported': 'दावा समर्थित',
      'Not enough evidence': 'पर्याप्त प्रमाण नहीं',
    },
    verdictSubtitles: {
      'Origin confirmed': 'विश्वसनीय हस्ताक्षरित कैप्चर क्रेडेंशियल उपलब्ध हैं',
      'Likely AI-generated': 'AI जनरेटर क्रेडेंशियल या कृत्रिम संकेत मिले',
      'Claim contradicted': 'विश्वसनीय स्रोत, फ़ैक्ट-चेक या स्कैम संकेत इसका खंडन करते हैं',
      'Claim supported': 'स्वतंत्र विश्वसनीय स्रोत इस दावे की पुष्टि करते हैं',
      'Not enough evidence': 'केवल शैलीगत संकेत उपलब्ध हैं — लाइव स्रोत जाँचें',
    },
  },
  mr: {
    languageLabel: 'मराठी',
    heroKicker: 'Becon AI 2.0 · मूळ पडताळणी, तथ्य-तपासणी व स्कॅम शील्ड',
    heroTitleStart: 'शेअर करण्यापूर्वी दोन प्रश्न तपासा: ',
    heroTitleAccent: 'हे AI ने बनवले आहे का, आणि दावा खरा आहे का?',
    heroTitleEnd: '',
    heroSubtitle:
      'खऱ्या फोटोवर खोटे कॅप्शन असू शकते आणि AI चित्र खऱ्या बातमीसोबत असू शकते. Becon AI कंटेंट क्रेडेन्शियल्स, स्कॅम शील्ड आणि पुराव्यावर आधारित तथ्य-तपासणी स्वतंत्रपणे दाखवते.',
    heroPrimaryCta: 'पडताळणी सुरू करा',
    heroSecondaryCta: 'पडताळणी मार्गदर्शिका',
    q1Label: 'प्रश्न 1 · मीडियाचे मूळ',
    q1Text: 'हा फोटो, व्हिडिओ किंवा आवाज AI ने बनवला किंवा बदलला आहे का?',
    q2Label: 'प्रश्न 2 · दाव्याची सत्यता',
    q2Text: 'विश्वासार्ह स्रोत किंवा फॅक्ट-चेकर्स या दाव्याला दुजोरा देतात का?',
    workspaceKicker: 'एकत्रित पडताळणी डेस्क',
    workspaceTitle: 'लिंक, व्हॉट्सॲप फॉरवर्ड, स्क्रीनशॉट किंवा मीडिया येथे टाका',
    universalPlaceholder:
      'व्हॉट्सॲप मेसेज (मराठी / हिन्दी / English), बातमीची लिंक, दावा पेस्ट करा किंवा Ctrl+V ने स्क्रीनशॉट पेस्ट करा...',
    analyzeCta: 'पडताळणी तपासा',
    analyzingCta: 'मूळ, संकेत आणि स्रोत तपासत आहे...',
    uploadConsentLabel: 'सर्व्हरवरून लेख वाचन, स्क्रीनशॉट OCR आणि वेब तथ्य-तपासणीस परवानगी द्या',
    uploadConsentDetail:
      'स्टाइल आणि पिक्सेल तपासणी तुमच्या डिव्हाइसवर होते. परवानगी दिल्यावर Becon लेख वाचून वेब पुराव्यांशी डेटा न साठवता पडताळणी करते.',
    stepProvenance: '1. मूळ पडताळणी — C2PA क्रेडेन्शियल्स, वॉटरमार्क व डोमेन तपासणी',
    stepDetectors: '2. डिटेक्टर व स्कॅम शील्ड — लेखन शैली, फॉरेन्सिक संकेत व फसवणूक तपासणी',
    stepSources: '3. स्रोत — लेख वाचन, फॅक्ट-चेक आणि वेब पुरावे',
    topReasonsHeading: 'तीन प्रमुख कारणे',
    whatToDoNextHeading: 'पुढील सुरक्षित पाऊल',
    detailsOnDemand: 'तपशीलवार फॉरेन्सिक अहवाल, हीटमॅप व संकेत पहा',
    hideDetails: 'तपशीलवार फॉरेन्सिक माहिती लपवा',
    shareReportCard: 'रिपोर्ट कार्ड शेअर करा',
    copyShareLink: 'शॉर्ट लिंक कॉपी करा',
    copied: 'लिंक कॉपी झाली',
    scamShieldAlert: 'स्कॅम शील्ड सतर्कता',
    paymentRuleBanner:
      'पेमेंट स्क्रीनशॉट नियम: फॉरवर्ड केलेल्या पेमेंट स्क्रीनशॉटवर विश्वास ठेवू नका. नेहमी तुमच्या अधिकृत बँक किंवा UPI ॲपमध्ये खात्याची शिल्लक तपासा.',
    runEvidenceCheck: 'थेट वेब पुरावा तपासणी करा',
    verdictLabels: {
      'Origin confirmed': 'मूळ प्रमाणित (Origin confirmed)',
      'Likely AI-generated': 'संभाव्य AI-निर्मित',
      'Claim contradicted': 'दावा खोडून काढला',
      'Claim supported': 'दाव्याला दुजोरा',
      'Not enough evidence': 'पुरेसा पुरावा नाही',
    },
    verdictSubtitles: {
      'Origin confirmed': 'विश्वासार्ह स्वाक्षरीकृत कॅप्चर क्रेडेन्शियल्स आढळले',
      'Likely AI-generated': 'AI जनरेटर क्रेडेन्शियल किंवा कृत्रिम संकेत आढळले',
      'Claim contradicted': 'विश्वासार्ह स्रोत, फॅक्ट-चेक किंवा स्कॅम संकेत दावा नाकारतात',
      'Claim supported': 'स्वतंत्र विश्वासार्ह स्रोत दाव्याची पुष्टी करतात',
      'Not enough evidence': 'केवळ शैलीगत संकेत आहेत — थेट वेब स्रोत तपासा',
    },
  },
};

export const LANGUAGE_OPTIONS: Array<{ id: UiLanguage; label: string; native: string }> = [
  { id: 'en', label: 'EN', native: 'English' },
  { id: 'hi', label: 'हिन्दी', native: 'Hindi' },
  { id: 'mr', label: 'मराठी', native: 'Marathi' },
];
