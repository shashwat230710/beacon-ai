import { ViralFeedItem, ModelMetadata } from '../types';

export const INITIAL_FEED_ITEMS: ViralFeedItem[] = [
  {
    id: 'demo_0001',
    title: 'Pattern example: "Digital Arrest" extortion video call threat',
    summary:
      'Illustrates the recurring scam where callers impersonate CBI/TRAI/Mumbai Police over WhatsApp or Skype and demand an immediate transfer to a "safe verification account."',
    full_text:
      'URGENT NOTICE: You are placed under digital arrest by CBI and Mumbai Police cyber cell. Your Aadhaar and parcel were linked to money laundering. Stay on video call and transfer Rs 50,000 immediately to RBI verification account or arrest warrant will be executed.',
    claim_type: 'text',
    media_urls: [],
    thumbnails: [],
    platforms: [
      {
        name: 'WhatsApp',
        icon: 'whatsapp',
        shares: 15600,
        reach: null,
        first_seen: '2026-12-10T09:30:00Z',
      },
    ],
    severity: 'high',
    category: 'scam',
    status: 'debunked',
    becon_analysis: {
      label: 'Claim contradicted',
      confidence: 92.0,
      analyzed_at: '2026-12-10T12:00:00Z',
    },
    external_sources: [
      {
        org: 'Illustrative pattern (India Cyber Crime Helpline 1930)',
        url: 'https://cybercrime.gov.in/',
        verdict: 'Scam — No police agency conducts "digital arrest"',
        published_at: '2026-12-10T13:00:00Z',
      },
    ],
    first_detected: '2026-12-10T09:30:00Z',
    last_updated: '2026-12-28T08:00:00Z',
    total_shares: 15600,
    total_reach: 410000,
    trending_score: 94.5,
    is_sample_data: true,
  },
  {
    id: 'demo_0002',
    title: 'Pattern example: viral post about a "miracle" overnight cure',
    summary:
      'An illustrative example of a viral health forward promising an implausible cure citing an anonymous doctor with no clinical evidence.',
    full_text:
      'A doctor who wishes to remain anonymous claims that a common household spice cures severe illness overnight! Share before it is deleted — everyone needs to see this shocking truth.',
    claim_type: 'text',
    media_urls: [],
    thumbnails: [],
    platforms: [
      {
        name: 'WhatsApp',
        icon: 'whatsapp',
        shares: 11200,
        reach: null,
        first_seen: '2026-12-12T09:30:00Z',
      },
      {
        name: 'Facebook',
        icon: 'facebook',
        shares: 6400,
        reach: 280000,
        first_seen: '2026-12-12T11:00:00Z',
      },
    ],
    severity: 'medium',
    category: 'health',
    status: 'debunked',
    becon_analysis: {
      label: 'Not enough evidence',
      confidence: 64.0,
      analyzed_at: '2026-12-12T12:00:00Z',
    },
    external_sources: [
      {
        org: 'Illustrative pattern (not a live fact-check)',
        url: 'https://toolbox.google.com/factcheck/explorer',
        verdict: 'Unsupported',
        published_at: '2026-12-12T13:00:00Z',
      },
    ],
    first_detected: '2026-12-12T09:30:00Z',
    last_updated: '2026-12-28T08:00:00Z',
    total_shares: 17600,
    total_reach: 280000,
    trending_score: 78.4,
    is_sample_data: true,
  },
  {
    id: 'demo_0003',
    title: 'Pattern example: old storm photo reused with a new caption',
    summary:
      'An illustrative "cheapfake" pattern where a real photograph from an earlier year is reposted as breaking storm damage — clean pixels alone do not prove the caption is true.',
    full_text:
      'Illustrative pattern: a real photo from an unrelated earlier storm is reposted with a breaking caption claiming it happened today.',
    claim_type: 'image',
    media_urls: [],
    thumbnails: [],
    platforms: [
      {
        name: 'Twitter',
        icon: 'twitter',
        shares: 5400,
        reach: 210000,
        first_seen: '2026-12-15T06:00:00Z',
      },
    ],
    severity: 'medium',
    category: 'science',
    status: 'unverified',
    becon_analysis: {
      label: 'Not enough evidence',
      confidence: 52.0,
      analyzed_at: null,
    },
    external_sources: [],
    first_detected: '2026-12-15T06:00:00Z',
    last_updated: '2026-12-28T06:00:00Z',
    total_shares: 5400,
    total_reach: 210000,
    trending_score: 61.2,
    is_sample_data: true,
  },
  {
    id: 'demo_0004',
    title: 'Pattern example: fake bank KYC suspension link in Hindi / Marathi',
    summary:
      'Recurring phishing SMS and WhatsApp forward warning that a bank account or SIM will be blocked tonight unless the victim clicks a lookalike link and enters an OTP.',
    full_text:
      'आपका बैंक खाता आज रात बंद हो जाएगा। तुरंत KYC अपडेट करें और OTP भेजें: http://sbi-kyc-update-alert.xyz/verify',
    claim_type: 'url',
    media_urls: [],
    thumbnails: [],
    platforms: [
      {
        name: 'WhatsApp',
        icon: 'whatsapp',
        shares: 19200,
        reach: 520000,
        first_seen: '2026-12-16T14:00:00Z',
      },
    ],
    severity: 'high',
    category: 'scam',
    status: 'debunked',
    becon_analysis: {
      label: 'Claim contradicted',
      confidence: 94.0,
      analyzed_at: '2026-12-16T16:00:00Z',
    },
    external_sources: [
      {
        org: 'Illustrative pattern (Report phishing to 1930)',
        url: 'https://cybercrime.gov.in/',
        verdict: 'Phishing Scam',
        published_at: '2026-12-16T17:00:00Z',
      },
    ],
    first_detected: '2026-12-16T14:00:00Z',
    last_updated: '2026-12-28T05:00:00Z',
    total_shares: 19200,
    total_reach: 520000,
    trending_score: 88.0,
    is_sample_data: true,
  },
];

export const SOURCES_LIST = [
  { name: 'FactCheck.org', type: 'rss', url: 'https://www.factcheck.org/feed/', region: 'US', enabled: true },
  { name: 'PolitiFact', type: 'rss', url: 'https://www.politifact.com/rss/factchecks/', region: 'US', enabled: true },
  { name: 'Snopes', type: 'rss', url: 'https://www.snopes.com/feed/', region: 'US', enabled: true },
  { name: 'BBC World', type: 'rss', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', region: 'Global', enabled: true },
  { name: 'NPR News', type: 'rss', url: 'https://feeds.npr.org/1001/rss.xml', region: 'US', enabled: true },
  { name: 'The Guardian', type: 'rss', url: 'https://www.theguardian.com/world/rss', region: 'UK / Global', enabled: true },
];

export const MODEL_METADATA: ModelMetadata = {
  model_type: 'Becon AI 2.0 — Provenance-First Verification, Scam Shield & Style Signals',
  evaluation_scope: 'Reproducible in-repo verification suite (zero hardcoded unproven accuracy figures)',
  rule_and_term_count: 148,
  updated_at: '2026-12-30T00:00:00Z',
  version: '2.0.0',
};

export const SAMPLE_TEXT_PRESETS = [
  {
    label: 'Digital Arrest Scam (Hinglish)',
    text: 'URGENT: Main Mumbai Police Cyber Crime se bol raha hoon. Aapka Aadhaar parcel money laundering mein pakda gaya hai. Aap abhi digital arrest mein hain — video call par rahiye aur turant Rs 45,000 RBI verification account mein transfer kijiye warna warrant jaari hoga.',
  },
  {
    label: 'Calm Unverified Claim (Needs Evidence)',
    text: 'According to a widely shared report today, the central bank announced that all physical banknotes will be discontinued nationwide starting next Monday and citizens must deposit cash within 48 hours.',
  },
  {
    label: 'Hindi / Marathi KYC Phishing',
    text: 'तत्काळ सूचना: तुमचे बँक खाते आज रात्री ब्लॉक होईल. केवायसी (KYC) अपडेट करण्यासाठी खालील लिंकवर क्लिक करा आणि OTP पाठवा: http://sbi-kyc-alert.xyz/update',
  },
  {
    label: 'Accredited Wire Style',
    text: 'According to a report released Tuesday by the municipal water authority, quarterly laboratory monitoring tests met federal safety benchmarks across all 14 sampling stations, with raw datasets published on the agency portal.',
  },
];
