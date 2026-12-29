export interface ReferenceCorpusInfo {
  id: string;
  name: string;
  origin: string;
  sampleCount: number;
  description: string;
  focusDomain: string;
  honestCaveat: string;
  sampleClaims: {
    claim: string;
    expectedFocus: 'Claim contradicted' | 'Claim supported' | 'Likely AI-generated' | 'Not enough evidence';
    source: string;
    explanation: string;
  }[];
}

/**
 * Academic & Industry Verification Reference Corpora.
 * Per Becon AI 2.0 trust standards, NO unproven or fabricated Becon accuracy scores
 * or confusion matrices are listed here. Live reproducible metrics are computed dynamically
 * by `src/services/evalSuite.ts` inside the Benchmarks tab.
 */
export const REFERENCE_CORPORA: ReferenceCorpusInfo[] = [
  {
    id: 'deepfake-eval-2024',
    name: 'Deepfake-Eval-2024 (In-the-Wild Benchmark)',
    origin: 'Real-World Circulated Media Evaluation',
    sampleCount: 45,
    description:
      'Evaluates deepfake detectors on authentic social-media-compressed, resized, and screenshotted deepfakes that actually circulated online.',
    focusDomain: 'Real-World Video, Audio & Image Robustness',
    honestCaveat:
      'Leading open detectors lost roughly half their lab benchmark score on in-the-wild compressed media. That is why Becon AI 2.0 leads with C2PA provenance and evidence checking rather than trusting any single visual detector.',
    sampleClaims: [
      {
        claim:
          'A WhatsApp-forwarded 14-second clip re-encoded three times strips EXIF headers and flattens subtle pixel artifacts.',
        expectedFocus: 'Not enough evidence',
        source: 'Social Messaging Forward Pattern',
        explanation:
          'Missing metadata or clean ELA on a heavily re-compressed forward proves nothing — extract keyframes and run reverse search + claim verification.',
      },
      {
        claim:
          'An image uploaded directly from an AI generator retains a C2PA manifest naming trainedAlgorithmicMedia / gpt-image-1.',
        expectedFocus: 'Likely AI-generated',
        source: 'C2PA Content Credentials',
        explanation:
          'Reading the actual manifest origin catches honest AI disclosures before running pixel heuristics.',
      },
    ],
  },
  {
    id: 'isot',
    name: 'ISOT News Corpus (Reference Only)',
    origin: 'University of Victoria / Reuters Baseline',
    sampleCount: 44898,
    description:
      'Academic corpus pairing Reuters wire reporting with fabricated political articles from flagged blogs.',
    focusDomain: 'Journalistic Style vs. Sensational Rhetoric',
    honestCaveat:
      'Style classifiers trained on ISOT often memorize dateline formatting rather than factual truth. A calm, well-written lie can easily pass style checks — live web evidence checking is required.',
    sampleClaims: [
      {
        claim:
          'WASHINGTON (Reuters) - The U.S. Federal Reserve held benchmark interest rates steady on Wednesday, noting in its post-meeting statement that labor market indicators have remained resilient.',
        expectedFocus: 'Not enough evidence',
        source: 'Reuters Financial Wire Pattern',
        explanation:
          'Shows low sensational style signals and clear institutional attribution, but factual confirmation still requires live evidence lookup.',
      },
      {
        claim:
          'BREAKING: Secret documents uncovered showing high-level officials plotted to deliberately collapse the national energy grid! Share this before censors wipe it!',
        expectedFocus: 'Not enough evidence',
        source: 'Viral Conspiracy Rhetoric',
        explanation:
          'Triggers high sensational style warnings and urgency cues; live evidence search is still used to produce a cited Claim contradicted verdict.',
      },
    ],
  },
  {
    id: 'liar',
    name: 'LIAR Fact-Checking Corpus (Reference Only)',
    origin: 'UCSB / PolitiFact Fact-Check Archive',
    sampleCount: 12836,
    description:
      'Human-labeled political statements graded across six truthfulness tiers using primary public records.',
    focusDomain: 'Evidence-Based Claim Verification',
    honestCaveat:
      'Short statements often lack stylistic cues altogether. Verifying them requires atomic claim extraction + Google Fact Check Tools & web source retrieval.',
    sampleClaims: [
      {
        claim:
          'State auditors published their annual compliance review confirming 94% of regional grant disbursements fulfilled statutory oversight rules.',
        expectedFocus: 'Claim supported',
        source: 'Public Audit Pattern',
        explanation:
          'Contains concrete checkable entities and figures that can be verified directly against public filings.',
      },
      {
        claim:
          'My opponent literally admitted yesterday that he wants to ban all small family businesses overnight!',
        expectedFocus: 'Claim contradicted',
        source: 'Hyperbolic Campaign Claim',
        explanation:
          'Uses absolutist framing that contrasts with verifiable legislative records and transcripts.',
      },
    ],
  },
  {
    id: 'coaid',
    name: 'CoAID & Multilingual Scam Patterns',
    origin: 'Health Misinformation & Consumer Scam Research',
    sampleCount: 9240,
    description:
      'Covers medical hoaxes alongside high-harm consumer scams (digital arrest extortion, fake KYC links, fake payment receipts) circulating in English, Hindi, and Marathi.',
    focusDomain: 'Health Hoaxes & Scam Shield Safety',
    honestCaveat:
      'For payment screenshots and extortion threats, speed of safe action matters more than abstract percentages — Becon AI 2.0 surfaces concrete next steps immediately.',
    sampleClaims: [
      {
        claim:
          'A doctor who wishes to remain anonymous revealed that drinking boiling lemon water cures all viruses in 24 hours.',
        expectedFocus: 'Claim contradicted',
        source: 'Viral Health Forward',
        explanation:
          'Combines anonymous authority with biologically implausible miracle-cure phrasing.',
      },
      {
        claim:
          'UPI Payment Successful ₹12,000 screenshot sent on WhatsApp before the seller checks their bank app.',
        expectedFocus: 'Not enough evidence',
        source: 'Payment Receipt Scam Pattern',
        explanation:
          'For payment screenshots, always check your own bank or UPI app directly — screenshots are trivial to forge.',
      },
    ],
  },
];

export interface MultiSignalBreakdown {
  lexicalScore: number;
  attributionScore: number;
  syntacticScore: number;
  facticityScore: number;
  compositeConfidence: number;
}
