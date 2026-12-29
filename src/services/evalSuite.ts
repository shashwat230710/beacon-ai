import {
  analyzeUrlStructure,
  classifyTextEnsemble,
  inspectImageBinaryHeaders,
} from './mlEngine';
import { scanScamShield } from './scamShield';

export interface EvalCaseOutcome {
  id: string;
  suite: 'C2PA & Provenance' | 'Scam Shield (EN/HI/MR)' | 'URL Spoofing' | 'Style Signal Honesty';
  inputLabel: string;
  expected: string;
  actual: string;
  passed: boolean;
  note: string;
}

export interface ReproducibleEvalSummary {
  ran_at: string;
  total_cases: number;
  passed_cases: number;
  pass_rate_pct: number;
  suites: Array<{
    name: EvalCaseOutcome['suite'];
    passed: number;
    total: number;
    pass_rate_pct: number;
  }>;
  cases: EvalCaseOutcome[];
}

/**
 * Deterministic, reproducible evaluation script executed directly against
 * Becon AI's real in-repo functions (zero hardcoded accuracy claims).
 */
export function runReproducibleEvalSuite(): ReproducibleEvalSummary {
  const enc = (s: string) => new TextEncoder().encode(s);
  const cases: EvalCaseOutcome[] = [];

  // 1. C2PA & Provenance checks
  const c2paAi = inspectImageBinaryHeaders(
    enc('jumb c2pa c2pa.created digitalSourceType trainedAlgorithmicMedia gpt-image-1 OpenAI c2pa.signature')
  );
  cases.push({
    id: 'prov_c2pa_gpt_image',
    suite: 'C2PA & Provenance',
    inputLabel: 'Honest C2PA manifest from OpenAI gpt-image-1',
    expected: 'ai_generated',
    actual: c2paAi.c2pa_origin,
    passed: c2paAi.c2pa_origin === 'ai_generated' && c2paAi.is_ai_generator_tagged,
    note: 'AI images carrying honest Content Credentials must be flagged Likely AI-generated, not authentic.',
  });

  const c2paCamera = inspectImageBinaryHeaders(
    enc('jumb c2pa digitalCapture Leica Camera c2pa.signature cose_sign1')
  );
  cases.push({
    id: 'prov_c2pa_leica',
    suite: 'C2PA & Provenance',
    inputLabel: 'Signed C2PA digitalCapture from Leica Camera',
    expected: 'trusted_capture (valid)',
    actual: `${c2paCamera.c2pa_origin} (${c2paCamera.c2pa_signature_valid ? 'valid' : 'unverified'})`,
    passed: c2paCamera.c2pa_origin === 'trusted_capture' && c2paCamera.c2pa_signature_valid,
    note: 'Valid signed capture credentials confirm camera origin.',
  });

  const strippedPhoto = inspectImageBinaryHeaders(enc('JFIF raw WhatsApp compressed bytes with no headers'));
  cases.push({
    id: 'prov_missing_exif',
    suite: 'C2PA & Provenance',
    inputLabel: 'Stripped WhatsApp image (no EXIF / no C2PA)',
    expected: 'none (neutral)',
    actual: `${strippedPhoto.c2pa_origin} (${strippedPhoto.has_exif ? 'exif' : 'neutral'})`,
    passed: strippedPhoto.c2pa_origin === 'none' && !strippedPhoto.is_ai_generator_tagged,
    note: 'Missing metadata proves nothing and must never count toward real or AI.',
  });

  const synthIdImg = inspectImageBinaryHeaders(enc('PNG tEXt SynthID Google Imagen 3'));
  cases.push({
    id: 'prov_imagen_synthid',
    suite: 'C2PA & Provenance',
    inputLabel: 'Google Imagen / SynthID metadata tag',
    expected: 'ai_tagged',
    actual: synthIdImg.is_ai_generator_tagged ? 'ai_tagged' : 'missed',
    passed: synthIdImg.is_ai_generator_tagged && Boolean(synthIdImg.watermark_hint),
    note: 'Modern generator & watermark identifiers are detected.',
  });

  // 2. Scam Shield (EN / HI / MR / Hinglish)
  const digitalArrest = scanScamShield(
    'Mumbai Police CBI officer: A FedEx parcel with drugs was found on your Aadhaar. Stay on Skype video call under Digital Arrest and transfer to RBI verification account.'
  );
  cases.push({
    id: 'scam_digital_arrest_en',
    suite: 'Scam Shield (EN/HI/MR)',
    inputLabel: 'Digital Arrest extortion threat (English)',
    expected: 'digital_arrest (high)',
    actual: digitalArrest.matches.map((m) => m.category).join(', ') || 'none',
    passed: digitalArrest.matches.some((m) => m.category === 'digital_arrest') && digitalArrest.highest_severity === 'high',
    note: 'Flags extortion immediately and directs user to hang up and dial 1930.',
  });

  const hindiKyc = scanScamShield(
    'आपका SBI खाता बंद हो जाएगा! तुरंत केवाईसी अपडेट करें, लिंक पर क्लिक करें और ओटीपी बताएं।'
  );
  cases.push({
    id: 'scam_kyc_hi',
    suite: 'Scam Shield (EN/HI/MR)',
    inputLabel: 'Hindi KYC / bank account suspension phishing',
    expected: 'phishing_kyc (high)',
    actual: hindiKyc.matches.map((m) => m.category).join(', ') || 'none',
    passed: hindiKyc.matches.some((m) => m.category === 'phishing_kyc'),
    note: 'Detects Devanagari Hindi bank KYC phishing messages.',
  });

  const marathiJob = scanScamShield(
    'घरबसल्या कमवा दररोज ₹5000! टेलिग्राम टास्क पूर्ण करा आणि पार्ट टाईम नोकरी मिळवा.'
  );
  cases.push({
    id: 'scam_job_mr',
    suite: 'Scam Shield (EN/HI/MR)',
    inputLabel: 'Marathi Telegram prepaid task job scam',
    expected: 'fake_job (high)',
    actual: marathiJob.matches.map((m) => m.category).join(', ') || 'none',
    passed: marathiJob.matches.some((m) => m.category === 'fake_job'),
    note: 'Detects Marathi work-from-home task scams.',
  });

  const paymentReceipt = scanScamShield('Google Pay Payment Successful ₹12,500 sent UPI Transaction ID 432891002311');
  cases.push({
    id: 'scam_payment_receipt',
    suite: 'Scam Shield (EN/HI/MR)',
    inputLabel: 'Forwarded UPI / Google Pay payment screenshot text',
    expected: 'payment_screenshot (bank check)',
    actual: paymentReceipt.is_payment_screenshot ? 'payment_screenshot (bank check)' : 'missed',
    passed: paymentReceipt.is_payment_screenshot && Boolean(paymentReceipt.matches.find((m) => m.bank_reminder)),
    note: 'Always reminds people to verify balance in their actual bank app.',
  });

  // 3. URL Spoofing
  const spoofedUrl = analyzeUrlStructure('http://reuters.com.breaking-alerts.xyz/secret-cure-exposed');
  cases.push({
    id: 'url_spoof_subdomain',
    suite: 'URL Spoofing',
    inputLabel: 'Subdomain impersonation (reuters.com.breaking-alerts.xyz)',
    expected: 'typosquat: reuters.com',
    actual: spoofedUrl.typosquat_target ? `typosquat: ${spoofedUrl.typosquat_target}` : 'none',
    passed: spoofedUrl.typosquat_target === 'reuters.com' && !spoofedUrl.is_accredited_domain,
    note: 'Catches brand-impersonating subdomains on disposable TLDs.',
  });

  const accreditedUrl = analyzeUrlStructure('https://www.altnews.in/fact-check-sample');
  cases.push({
    id: 'url_accredited_indian_fc',
    suite: 'URL Spoofing',
    inputLabel: 'Accredited Indian fact-checker (altnews.in)',
    expected: 'Accredited Wire / Institutional',
    actual: accreditedUrl.domain_category,
    passed: accreditedUrl.is_accredited_domain && accreditedUrl.typosquat_target === null,
    note: 'Recognizes Indian and global IFCN fact-checking domains.',
  });

  // 4. Style Signal Honesty (calm well-written lie MUST NOT be labelled "Claim supported" without evidence!)
  const calmLie = classifyTextEnsemble(
    'According to an official report released Tuesday by the Ministry of Transport, all highway tolls across India have been permanently abolished starting this month.'
  );
  cases.push({
    id: 'honesty_calm_lie',
    suite: 'Style Signal Honesty',
    inputLabel: 'Calm, formal-sounding fabricated policy claim',
    expected: 'Not enough evidence',
    actual: calmLie.label,
    passed: calmLie.label === 'Not enough evidence',
    note: 'Writing style alone must never rubber-stamp a calm fabrication as verified truth.',
  });

  const aiTextPolicy = classifyTextEnsemble(
    'This paragraph was written in a smooth, balanced academic tone to test whether Becon accuses text of being AI-generated.'
  );
  cases.push({
    id: 'honesty_no_ai_text_verdict',
    suite: 'Style Signal Honesty',
    inputLabel: 'AI-written text policy check',
    expected: 'Not applicable (no AI-text verdict)',
    actual: aiTextPolicy.dual_assessment.ai_media_question.status,
    passed: aiTextPolicy.dual_assessment.ai_media_question.status === 'Not applicable',
    note: 'Follows Becon 2.0 policy: never issue an AI-written text accusation.',
  });

  const suiteNames: EvalCaseOutcome['suite'][] = [
    'C2PA & Provenance',
    'Scam Shield (EN/HI/MR)',
    'URL Spoofing',
    'Style Signal Honesty',
  ];

  const suites = suiteNames.map((name) => {
    const subset = cases.filter((c) => c.suite === name);
    const passed = subset.filter((c) => c.passed).length;
    return {
      name,
      passed,
      total: subset.length,
      pass_rate_pct: Math.round((passed / Math.max(1, subset.length)) * 1000) / 10,
    };
  });

  const passedCases = cases.filter((c) => c.passed).length;

  return {
    ran_at: new Date().toISOString(),
    total_cases: cases.length,
    passed_cases: passedCases,
    pass_rate_pct: Math.round((passedCases / Math.max(1, cases.length)) * 1000) / 10,
    suites,
    cases,
  };
}
