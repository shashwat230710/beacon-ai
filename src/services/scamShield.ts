import { ScamCategory, ScamMatch, ScamShieldResult } from '../types';

interface ScamRule {
  category: ScamCategory;
  title: string;
  severity: 'high' | 'medium';
  patterns: RegExp[];
  safeStep: string;
  bankReminder?: boolean;
}

const SCAM_RULES: ScamRule[] = [
  {
    category: 'digital_arrest',
    title: 'Digital Arrest / Police Impersonation Extortion',
    severity: 'high',
    patterns: [
      /digital\s*arrest/i,
      /डिजिटल\s*अरेस्ट/i,
      /डिजिटल\s*अटक/i,
      /(cbi|trai|ncb|ed|narcotics|mumbai\s*police|delhi\s*police|customs).{0,60}(arrest|warrant|parcel|skype|video\s*call|money\s*laundering|aadhaar|aadhar|freeze)/i,
      /(fedex|dhl|courier).{0,60}(drugs|mdma|passport|customs|police|arrest)/i,
      /(stay\s*on\s*video\s*call|do\s*not\s*disconnect|transfer\s*to\s*rbi\s*verification\s*account|secret\s*verification\s*account)/i,
      /(तुरंत\s*गिरफ्तार|वारंट\s*जारी|वीडियो\s*कॉल\s*बंद\s*मत|पुलिस\s*वेरिफिकेशन\s*खाते)/i,
      /(तातडीने\s*अटक|वॉरंट\s*निघाले|व्हिडिओ\s*कॉल\s*बंद\s*करू\s*नका)/i,
    ],
    safeStep:
      'Hang up immediately. No Indian police agency, CBI, TRAI, or court conducts a "digital arrest" over video call or asks for money transfers to verify accounts. Report the number to Cyber Crime Helpline 1930 or cybercrime.gov.in.',
  },
  {
    category: 'phishing_kyc',
    title: 'Phishing / KYC / Account Suspension Link',
    severity: 'high',
    patterns: [
      /(kyc|pan|aadhaar|aadhar|sbi|hdfc|icici|axis|paytm|phonepe|gpay|upi).{0,50}(blocked|suspended|expired|update\s*immediately|verify\s*now|click\s*link|deactivate)/i,
      /(electricity|power|gas|fastag|challan|traffic\s*e-?challan).{0,50}(disconnected|cut\s*tonight|pay\s*immediately|apk|update)/i,
      /(apk\s*download|install\s*apk|share\s*otp|send\s*otp|enter\s*upi\s*pin\s*to\s*receive)/i,
      /(केवाईसी|खाता\s*बंद|लिंक\s*पर\s*क्लिक|ओटीपी\s*बताएं|बिजली\s*कनेक्शन\s*कट)/i,
      /(केवायसी|खाते\s*बंद\s*होईल|लिंकवर\s*क्लिक|ओटीपी\s*सांगा|वीज\s*जोडणी\s*तोडली)/i,
      /https?:\/\/[^\s]*\.(xyz|top|click|tk|ml|gq|buzz|cfd|icu)\//i,
    ],
    safeStep:
      'Do not click the link, install any APK file, or share an OTP/UPI PIN. Receiving money on UPI never requires entering your PIN. Open your bank or utility app directly from your phone to check your real account status.',
  },
  {
    category: 'fake_investment',
    title: 'Fake Investment / Guaranteed Returns / Deepfake Trading Scheme',
    severity: 'high',
    patterns: [
      /(guaranteed\s*(daily|weekly|monthly)?\s*(return|profit)|double\s*your\s*money|10x\s*return|300%\s*profit)/i,
      /(whatsapp\s*trading\s*group|vip\s*stock\s*tips|sebi\s*insider\s*group|institutional\s*ipo\s*account|crypto\s*doubler)/i,
      /(ambani|tata|narayana\s*murthy|rbi\s*governor|elon\s*musk).{0,60}(invest|trading\s*platform|free\s*scheme|register\s*now|earn\s*₹|earn\s*rs)/i,
      /(रोज़\s*कमाएं|पैसे\s*डबल|गारंटीड\s*रिटर्न|ट्रेडिंग\s*ग्रुप|बिना\s*रिस्क\s*मुनाफा)/i,
      /(दररोज\s*कमवा|पैसे\s*दुप्पट|हमीभाव\s*नफा|गुंतवणूक\s*गट)/i,
    ],
    safeStep:
      'Do not transfer funds to personal UPI IDs or unknown brokerage apps. Celebrity investment endorsements in short videos are frequently AI face-swaps or voice clones. Verify any advisor on SEBI’s official registry before investing.',
  },
  {
    category: 'fake_job',
    title: 'Fake Part-Time Task / Prepaid Job Offer',
    severity: 'high',
    patterns: [
      /(like\s*youtube\s*videos|google\s*maps\s*review|rate\s*hotels).{0,60}(earn|rs\.?|₹|\$|daily|telegram|whatsapp)/i,
      /(part[-\s]*time\s*job|work\s*from\s*home).{0,55}(earn\s*(rs\.?|₹)\s*\d{3,5}\s*daily|prepaid\s*task|deposit\s*fee|registration\s*fee|telegram\s*receptionist)/i,
      /(घर\s*बैठे\s*कमाएं|पार्ट\s*टाइम\s*जॉब|टेलीग्राम\s*टास्क|रजिस्ट्रेशन\s*फीस)/i,
      /(घरबसल्या\s*कमवा|पार्ट\s*टाईम\s*नोकरी|टेलिग्राम\s*टास्क)/i,
    ],
    safeStep:
      'Block the sender and never pay a "prepaid task", deposit, or registration fee to unlock earnings. Legitimate employers never recruit via unsolicited WhatsApp/Telegram task messages.',
  },
  {
    category: 'payment_screenshot',
    title: 'Payment / UPI Transfer Screenshot Verification Warning',
    severity: 'medium',
    patterns: [
      /(payment\s*successful|paid\s*successfully|transaction\s*successful|upi\s*transaction\s*id|utr\s*(no|number)?|ref\s*no\.?\s*\d{8,})/i,
      /(gpay|google\s*pay|phonepe|paytm|bhim).{0,45}(paid|sent|credited|₹|rs\.?)/i,
      /(₹\s*\d[\d,]*|rs\.?\s*\d[\d,]*).{0,45}(sent|paid|credited|successful|received)/i,
      /(पेमेंट\s*सफल|पैसे\s*भेज\s*दिए|यूपीआई\s*स्क्रीनशॉट)/i,
      /(पेमेंट\s*यशस्वी|पैसे\s*पाठवले|यूपीआय\s*स्क्रीनशॉट)/i,
    ],
    safeStep:
      'For payment screenshots, always check your own bank app or official SMS balance — never hand over goods or refund "accidental extra transfers" based on a forwarded screenshot alone.',
    bankReminder: true,
  },
];

export function scanScamShield(
  text: string,
  options?: { url?: string; isPaymentReceiptHint?: boolean }
): ScamShieldResult {
  const combined = `${text || ''} ${options?.url || ''}`.trim();
  const matches: ScamMatch[] = [];

  for (const rule of SCAM_RULES) {
    const matchedSignals: string[] = [];
    for (const pattern of rule.patterns) {
      const m = combined.match(pattern);
      if (m && m[0]) {
        const raw = m[0].replace(/\s+/g, ' ').trim();
        let snippet = raw;
        if (raw.length > 52) {
          const cut = raw.slice(0, 52);
          const lastSpace = cut.lastIndexOf(' ');
          snippet = `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
        }
        if (!matchedSignals.includes(snippet)) {
          matchedSignals.push(snippet);
        }
      }
    }

    const forcePayment = rule.category === 'payment_screenshot' && options?.isPaymentReceiptHint;

    if (matchedSignals.length > 0 || forcePayment) {
      matches.push({
        category: rule.category,
        title: rule.title,
        severity: rule.severity,
        matched_signals:
          matchedSignals.length > 0
            ? matchedSignals
            : ['Detected payment or UPI confirmation layout in screenshot'],
        safe_next_step: rule.safeStep,
        bank_reminder: rule.bankReminder,
      });
    }
  }

  const isPaymentScreenshot = matches.some((m) => m.category === 'payment_screenshot');
  const hasHigh = matches.some((m) => m.severity === 'high');
  const highestSeverity: ScamShieldResult['highest_severity'] = hasHigh
    ? 'high'
    : matches.length > 0
      ? 'medium'
      : 'none';

  return {
    flagged: matches.length > 0,
    highest_severity: highestSeverity,
    matches,
    primary_safe_step: matches[0]?.safe_next_step || null,
    is_payment_screenshot: isPaymentScreenshot,
  };
}
