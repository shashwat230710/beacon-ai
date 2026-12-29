import {
  AnalysisResult,
  AudioForensicMetrics,
  C2paOriginClaim,
  DualQuestionAssessment,
  FeatureContribution,
  ImageExifInfo,
  MultiSignalScores,
  PropagandaTechnique,
  StylometricProfile,
  SubModelScore,
  SuspiciousPhrase,
  TextAnnotationSpan,
  TextStats,
  UrlForensicMetrics,
  VerdictLabel,
} from '../types';
import { buildContextualDeepStudy } from '../data/deepStudyLibrary';
import { scanScamShield } from './scamShield';

// ============================================================
// 1. MULTILINGUAL STYLE SIGNAL LEXICONS (EN + HI + MR + HINGLISH)
// ============================================================

const SENSATIONAL_PHRASES = [
  'breaking',
  'shocking',
  "you won't believe",
  'exposed',
  'urgent',
  'this will change everything',
  'leaked',
  'bombshell',
  'unbelievable',
  'jaw-dropping',
  'what happened next',
  'left speechless',
  'destroys all',
  'miracle cure',
  'overnight',
  'total collapse',
  'ब्रेकिंग',
  'चौंकाने वाला',
  'धक्कादायक',
  'चमत्कारी इलाज',
  'चमत्कारी उपाय',
  'turant dekho',
  'sach samne aaya',
];

const VAGUE_AUTHORITY_PHRASES = [
  'experts say',
  'scientists agree',
  'insiders confirm',
  'sources close to',
  'anonymous officials',
  'many people are saying',
  'a doctor who wishes to remain anonymous',
  'studies show',
  'it is widely believed',
  'confidential source',
  'whistleblowers claim',
  'senior engineer who must remain anonymous',
  'top insider',
  'secret memo',
  'unesco declared',
  'nasa confirmed',
  'who secretly warned',
  'सूत्रों के अनुसार',
  'गुप्त रिपोर्ट',
  'तज्ञांच्या मते',
];

const EMOTIONAL_URGENCY_PHRASES = [
  "share before it's deleted",
  'share before it is deleted',
  'everyone needs to see this',
  'this is terrifying',
  'pass this along',
  'act now',
  "before it's too late",
  'wake up',
  'will make you cry',
  'shaking with anger',
  'panic spreads',
  'forward to every',
  'share immediately',
  'before censors delete',
  'forward to 10 groups',
  'forward karo',
  'sabko bhejo',
  'डिलीट होने से पहले शेयर',
  'तुरंत शेयर करें',
  'सर्वांना फॉरवर्ड करा',
  'तातडीने शेअर करा',
];

const CONSPIRACY_FRAMING_PHRASES = [
  "the truth they don't want",
  "they don't want you to know",
  'cover-up',
  'secretly admitted',
  'secretly conspired',
  'erase the evidence',
  'big pharma',
  'silenced',
  'banned forever',
  'government censors',
  'media is hiding',
  'kept this secret',
  'mainstream media refuses',
  'deliberately collapse',
  'मीडिया छुपा रहा',
  'सरकार छुपा रही',
  'माध्यमे लपवत आहेत',
];

const ABSOLUTIST_PHRASES = [
  '100% proven',
  'instantly cures',
  'destroys all viruses',
  'literally admitted',
  'ban all',
  'every single',
  'completely fake',
  'guaranteed cure',
  '100% पक्का इलाज',
  '100% खात्रीशीर',
];

const CREDIBLE_ATTRIBUTION_PHRASES = [
  'according to',
  'spokesperson confirmed',
  'in a statement',
  'published in the journal',
  'published in the new england journal',
  'peer-reviewed',
  'reuters',
  'associated press',
  'afp',
  'pti',
  'press trust of india',
  'pib fact check',
  'alt news',
  'boom live',
  'federal reserve',
  'reserve bank of india',
  'health agency',
  'clinical trial',
  'audit findings',
  'official report',
  'officials announced',
  'verified by',
  'data released by',
  'regulatory filing',
  'public comment period',
  'department auditors',
  'eurostat',
  'municipal department',
  'statutory oversight',
  'आधिकारिक बयान के अनुसार',
  'अधिकृत निवेदनानुसार',
];

const HEDGING_TERMS = [
  'preliminary',
  'estimated',
  'approximately',
  'according',
  'suggested',
  'indicated',
  'reportedly',
  'appears',
  'potential',
  'partial',
  'projected',
  'median',
  'roughly',
  'interim',
];

const ABSOLUTIST_WORDS = [
  'always',
  'never',
  'everyone',
  'nobody',
  'instantly',
  'impossible',
  'guaranteed',
  'forever',
  'completely',
  'totally',
  'literally',
  'undeniable',
  'proven',
];

// Hand-weighted lexical style signals (+ = sensational/urgency style, - = institutional wire style)
// Honestly labelled as heuristic Style Signals, never as a trained ML classifier.
const STYLE_UNIGRAM_WEIGHTS: Record<string, number> = {
  breaking: 0.42,
  shocking: 0.5,
  exposed: 0.41,
  secretly: 0.4,
  poison: 0.44,
  urgent: 0.38,
  deleted: 0.42,
  cure: 0.36,
  miracle: 0.49,
  wake: 0.3,
  terrifying: 0.38,
  insiders: 0.32,
  hoax: 0.34,
  leaked: 0.33,
  anonymous: 0.3,
  censored: 0.44,
  censors: 0.44,
  conspiracy: 0.45,
  conspired: 0.44,
  hiding: 0.36,
  bombshell: 0.48,
  unbelievable: 0.42,
  silenced: 0.39,
  pharma: 0.37,
  plotted: 0.38,
  overnight: 0.31,
  speechless: 0.36,
  confessed: 0.34,
  wipe: 0.32,
  destroys: 0.33,
  scam: 0.31,
  collapse: 0.28,
  panic: 0.35,
  immediately: 0.24,
  banned: 0.27,
  forward: 0.24,

  according: -0.46,
  confirmed: -0.42,
  officials: -0.34,
  statement: -0.35,
  spokesperson: -0.43,
  published: -0.38,
  monday: -0.22,
  tuesday: -0.22,
  wednesday: -0.22,
  thursday: -0.22,
  friday: -0.22,
  review: -0.3,
  department: -0.33,
  researchers: -0.37,
  audit: -0.4,
  auditors: -0.4,
  monitoring: -0.34,
  quarterly: -0.31,
  safety: -0.25,
  guidelines: -0.29,
  reuters: -0.48,
  preliminary: -0.32,
  committee: -0.31,
  agency: -0.34,
  federal: -0.3,
  journal: -0.39,
  data: -0.28,
  peer: -0.38,
  clinical: -0.42,
  methodology: -0.36,
  compliance: -0.36,
  regulators: -0.37,
  standards: -0.31,
  municipal: -0.34,
  estimates: -0.33,
  forecasts: -0.32,
  disbursements: -0.35,
  statutory: -0.36,
  oversight: -0.35,
  benchmark: -0.31,
  inflation: -0.26,
  portal: -0.24,
  fiscal: -0.33,
  hospitalization: -0.34,
  corridor: -0.28,
  maintenance: -0.3,
  scheduled: -0.29,
};

const STYLE_BIGRAM_WEIGHTS: Record<string, number> = {
  'big pharma': 0.58,
  'wake up': 0.52,
  'insiders confirm': 0.54,
  'secretly admitted': 0.56,
  'secretly conspired': 0.58,
  'anonymous doctor': 0.55,
  'remain anonymous': 0.48,
  'miracle cure': 0.62,
  'before deleted': 0.55,
  'share immediately': 0.52,
  'government censors': 0.56,
  'what happened': 0.34,
  'happened next': 0.48,
  'left speechless': 0.46,
  'studies show': 0.32,
  'experts say': 0.28,
  'destroy economy': 0.42,
  'ban all': 0.4,
  'baking soda': 0.35,
  'lemon water': 0.32,
  'deep state': 0.55,
  'digital arrest': 0.64,
  'forward karo': 0.52,

  'according to': -0.52,
  'clinical trial': -0.56,
  'peer reviewed': -0.58,
  'federal reserve': -0.52,
  'agency spokesperson': -0.54,
  'public comment': -0.48,
  'compliance review': -0.5,
  'audit findings': -0.52,
  'preliminary estimates': -0.5,
  'safety standards': -0.46,
  'interest rates': -0.44,
  'labor market': -0.42,
  'transit authority': -0.48,
  'signal maintenance': -0.46,
  'public health': -0.4,
  'official portal': -0.42,
  'medical journal': -0.54,
  'annual compliance': -0.48,
};

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'were', 'been',
  'are', 'was', 'not', 'but', 'they', 'their', 'into', 'will', 'would', 'about',
  'there', 'which', 'when', 'what', 'your', 'just', 'than', 'more', 'some', 'over',
]);

// ============================================================
// 2. LANGUAGE DETECTION, STYLE METRICS & RHETORICAL CUES
// ============================================================

export function detectTextLanguage(text: string): 'en' | 'hi' | 'mr' | 'mixed' {
  const devanagariMatches = text.match(/[\u0900-\u097F]/g) || [];
  const latinMatches = text.match(/[a-zA-Z]/g) || [];

  if (devanagariMatches.length > 0) {
    const isMarathi = /(आहे|आहेत|करा|नाही|तुमचे|पुणे|महाराष्ट्र|अटक|तातडीने|खाते|पडताळणी)/.test(text);
    if (latinMatches.length > 18) return 'mixed';
    return isMarathi ? 'mr' : 'hi';
  }

  // Hinglish / Romanized Marathi cues
  if (/\b(karo|bhejo|jaldi|turant|paisa|paise|khaata|sarkar|doston|bhai|aapka|tumcha|karave)\b/i.test(text)) {
    return 'mixed';
  }
  return 'en';
}

export function computeTextStats(text: string): TextStats {
  const words = text.match(/[\p{L}\p{N}'-]+/gu) || [];
  const sentences = text
    .split(/[.!?।]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const nWords = Math.max(words.length, 1);
  const nUpperWords = words.filter(
    (w) => w === w.toUpperCase() && w.length > 2 && /[A-Z]/.test(w) && !/^\d+$/.test(w)
  ).length;
  const exclamations = (text.match(/!/g) || []).length;
  const questions = (text.match(/\?/g) || []).length;
  const avgLen = sentences.length ? Math.round((nWords / sentences.length) * 10) / 10 : words.length;
  const upperRatio = Math.round(((100 * nUpperWords) / nWords) * 10) / 10;

  return {
    word_count: words.length,
    sentence_count: sentences.length,
    avg_sentence_length: avgLen,
    exclamation_marks: exclamations,
    question_marks: questions,
    uppercase_word_ratio_pct: upperRatio,
  };
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length <= 3) return 1;
  const groups = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function computeStylometrics(text: string): StylometricProfile {
  const tokens = (text.toLowerCase().match(/[\p{L}]+/gu) || []);
  const n = Math.max(tokens.length, 1);
  const freq: Record<string, number> = {};
  let totalSyllables = 0;

  for (const t of tokens) {
    freq[t] = (freq[t] || 0) + 1;
    totalSyllables += estimateSyllables(t);
  }

  let entropy = 0;
  for (const count of Object.values(freq)) {
    const p = count / n;
    entropy -= p * Math.log2(p);
  }

  const uniqueCount = Object.keys(freq).length;
  const ttr = Math.round((uniqueCount / n) * 1000) / 1000;

  const sentences = Math.max(
    1,
    text.split(/[.!?।]+/).filter((s) => s.trim().length > 0).length
  );
  const fkGrade = Math.max(
    1,
    Math.min(18, Math.round((0.39 * (n / sentences) + 11.8 * (totalSyllables / n) - 15.59) * 10) / 10)
  );

  const absolutistCount = tokens.filter((t) => ABSOLUTIST_WORDS.includes(t)).length;
  const hedgingCount = tokens.filter((t) => HEDGING_TERMS.includes(t)).length;
  const numericMatches = text.match(/\b\d+(?:\.\d+)?%?\b/g) || [];

  return {
    lexical_entropy: Math.round(entropy * 100) / 100,
    type_token_ratio: ttr,
    readability_grade: fkGrade,
    absolutist_count: absolutistCount,
    hedging_count: hedgingCount,
    numeric_specificity: numericMatches.length,
  };
}

export function findSuspiciousPhrases(text: string): SuspiciousPhrase[] {
  const lowered = text.toLowerCase();
  const found: SuspiciousPhrase[] = [];
  const seen = new Set<string>();

  const groups: Array<{ category: string; list: string[] }> = [
    { category: 'Sensationalism', list: SENSATIONAL_PHRASES },
    { category: 'Vague Authority', list: VAGUE_AUTHORITY_PHRASES },
    { category: 'Urgency & Circulation Pressure', list: EMOTIONAL_URGENCY_PHRASES },
    { category: 'Conspiratorial Framing', list: CONSPIRACY_FRAMING_PHRASES },
    { category: 'Absolutist Hyperbole', list: ABSOLUTIST_PHRASES },
  ];

  for (const group of groups) {
    for (const phrase of group.list) {
      if (lowered.includes(phrase.toLowerCase()) && !seen.has(phrase)) {
        seen.add(phrase);
        found.push({ phrase, category: group.category });
      }
    }
  }
  return found;
}

export function extractAnnotationSpans(text: string): TextAnnotationSpan[] {
  const spans: TextAnnotationSpan[] = [];
  const lowered = text.toLowerCase();

  const searchAndAdd = (
    phraseList: string[],
    type: TextAnnotationSpan['type'],
    label: string,
    description: string
  ) => {
    const sorted = [...phraseList].sort((a, b) => b.length - a.length);
    for (const phrase of sorted) {
      const needle = phrase.toLowerCase();
      let startIndex = 0;
      while ((startIndex = lowered.indexOf(needle, startIndex)) !== -1) {
        const endIndex = startIndex + needle.length;
        const overlaps = spans.some(
          (s) =>
            (startIndex >= s.start && startIndex < s.end) ||
            (endIndex > s.start && endIndex <= s.end) ||
            (startIndex <= s.start && endIndex >= s.end)
        );
        if (!overlaps) {
          spans.push({
            text: text.slice(startIndex, endIndex),
            start: startIndex,
            end: endIndex,
            type,
            label,
            description,
          });
        }
        startIndex += needle.length;
      }
    }
  };

  searchAndAdd(
    CONSPIRACY_FRAMING_PHRASES,
    'conspiracy',
    'Conspiratorial Framing',
    'Implies covert suppression without verifiable primary documentation.'
  );
  searchAndAdd(
    EMOTIONAL_URGENCY_PHRASES,
    'emotional',
    'Forwarding Pressure',
    'Urgent call-to-share designed to bypass verification before forwarding.'
  );
  searchAndAdd(
    VAGUE_AUTHORITY_PHRASES,
    'authority',
    'Vague Authority',
    'Unattributed appeal to anonymous insiders or unnamed studies.'
  );
  searchAndAdd(
    ABSOLUTIST_PHRASES,
    'absolutist',
    'Absolutist Claim',
    'Unhedged extreme claim inconsistent with empirical reporting.'
  );
  searchAndAdd(
    SENSATIONAL_PHRASES,
    'sensational',
    'Sensationalism',
    'Emotionally loaded clickbait or alarmist vocabulary.'
  );
  searchAndAdd(
    CREDIBLE_ATTRIBUTION_PHRASES,
    'credible_attribution',
    'Named Attribution Style',
    'References a named institution, wire service, or published record (still verify the cited source directly).'
  );

  return spans.sort((a, b) => a.start - b.start);
}

export function extractPropagandaTechniques(spans: TextAnnotationSpan[]): PropagandaTechnique[] {
  const byType: Record<string, TextAnnotationSpan[]> = {};
  for (const s of spans) {
    if (!byType[s.type]) byType[s.type] = [];
    byType[s.type].push(s);
  }

  const techniques: PropagandaTechnique[] = [];
  const metaMap: Record<
    TextAnnotationSpan['type'],
    { title: string; severity: 'high' | 'medium' | 'credible'; explanation: string }
  > = {
    conspiracy: {
      title: 'Suppression & Conspiracy Framing',
      severity: 'high',
      explanation: 'Frames unverified claims as "hidden truth" to discourage fact-checking.',
    },
    emotional: {
      title: 'Appeal to Fear & Forwarding Pressure',
      severity: 'high',
      explanation: 'Creates urgency ("before it is deleted" / "forward now") to spread unchecked.',
    },
    authority: {
      title: 'Unverifiable / Vague Authority',
      severity: 'medium',
      explanation: 'Claims scientific or insider authority without naming traceable institutions.',
    },
    absolutist: {
      title: 'False Certainty & Hyperbole',
      severity: 'medium',
      explanation: 'Uses extreme universal guarantees instead of bounded evidence.',
    },
    sensational: {
      title: 'Curiosity-Gap & Loaded Language',
      severity: 'medium',
      explanation: 'Uses emotionally charged triggers rather than neutral reporting language.',
    },
    credible_attribution: {
      title: 'Named Primary Source Style',
      severity: 'credible',
      explanation: 'Points to identifiable institutions or publications — verify that the cited source actually published it.',
    },
  };

  for (const [type, list] of Object.entries(byType)) {
    const info = metaMap[type as TextAnnotationSpan['type']];
    if (info && list.length > 0) {
      techniques.push({
        technique: info.title,
        severity: info.severity,
        matches: Array.from(new Set(list.map((l) => l.text))),
        explanation: info.explanation,
      });
    }
  }

  return techniques;
}

export function computeTopFeatures(text: string): FeatureContribution[] {
  const rawTokens = text.toLowerCase().match(/\b[a-z]{2,}\b/g) || [];
  const unigramFreq: Record<string, number> = {};
  const bigramFreq: Record<string, number> = {};

  for (let i = 0; i < rawTokens.length; i++) {
    const w = rawTokens[i];
    if (w.length >= 3 && !STOPWORDS.has(w)) {
      unigramFreq[w] = (unigramFreq[w] || 0) + 1;
    }
    if (i < rawTokens.length - 1) {
      const bg = `${w} ${rawTokens[i + 1]}`;
      if (STYLE_BIGRAM_WEIGHTS[bg] !== undefined) {
        bigramFreq[bg] = (bigramFreq[bg] || 0) + 1;
      }
    }
  }

  const contributions: FeatureContribution[] = [];

  for (const [bg, count] of Object.entries(bigramFreq)) {
    const weight = STYLE_BIGRAM_WEIGHTS[bg];
    const tf = 1 + Math.log(count);
    contributions.push({
      term: bg,
      contribution: Math.round(weight * tf * 100) / 100,
      type: 'bigram',
    });
  }

  for (const [term, count] of Object.entries(unigramFreq)) {
    const weight = STYLE_UNIGRAM_WEIGHTS[term];
    if (weight !== undefined) {
      const tf = 1 + Math.log(count);
      contributions.push({
        term,
        contribution: Math.round(weight * tf * 100) / 100,
        type: 'unigram',
      });
    }
  }

  contributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return contributions.slice(0, 14);
}

// ============================================================
// 3. HONEST STYLE SIGNALS & SCAM SHIELD ANALYZER (PURE LOGIC)
// ============================================================

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function classifyTextEnsemble(
  text: string,
  sourceExtraction?: AnalysisResult['extraction'],
  benchmarkProfile: string = 'ensemble',
  urlForensics?: UrlForensicMetrics
): AnalysisResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const detectedLang = detectTextLanguage(text);
  const phrases = findSuspiciousPhrases(text);
  const stats = computeTextStats(text);
  const stylometrics = computeStylometrics(text);
  const topFeatures = computeTopFeatures(text);
  const annotatedSpans = extractAnnotationSpans(text);
  const propagandaTechniques = extractPropagandaTechniques(annotatedSpans);
  const scamShield = scanScamShield(text, { url: urlForensics?.hostname });

  const credibleCount = annotatedSpans.filter((s) => s.type === 'credible_attribution').length;
  const sensationalCount = annotatedSpans.filter((s) => s.type === 'sensational').length;
  const emotionalCount = annotatedSpans.filter((s) => s.type === 'emotional').length;
  const conspiracyCount = annotatedSpans.filter((s) => s.type === 'conspiracy').length;
  const vagueCount = annotatedSpans.filter((s) => s.type === 'authority').length;
  const absolutistSpanCount = annotatedSpans.filter((s) => s.type === 'absolutist').length;

  // Sub-Signal A: Hand-Weighted Lexical Style Signals (explicitly NOT a trained ML truth model)
  let profileMultiplier = 1.0;
  if (benchmarkProfile === 'isot') profileMultiplier = 1.08;
  if (benchmarkProfile === 'coaid') profileMultiplier = 1.12;
  if (benchmarkProfile === 'clickbait') profileMultiplier = 1.16;

  const lexicalRaw = topFeatures.reduce((sum, f) => sum + f.contribution, 0) * profileMultiplier;
  const probLexical = sigmoid(1.35 * lexicalRaw);

  // Sub-Signal B: Rhetorical & Attribution Style Audit
  const manipulationLogit =
    conspiracyCount * 0.85 +
    emotionalCount * 0.75 +
    vagueCount * 0.65 +
    sensationalCount * 0.5 +
    absolutistSpanCount * 0.45 -
    credibleCount * 0.85;
  const probPropaganda = sigmoid(1.15 * manipulationLogit);

  // Sub-Signal C: Stylometric & Punctuation Style Signals
  let styloLogit = 0;
  if (stats.exclamation_marks >= 1) styloLogit += Math.min(1.6, stats.exclamation_marks * 0.42);
  if (stats.uppercase_word_ratio_pct > 8) {
    styloLogit += Math.min(1.2, (stats.uppercase_word_ratio_pct - 6) * 0.08);
  }
  if (stylometrics.absolutist_count > stylometrics.hedging_count) {
    styloLogit += Math.min(0.9, (stylometrics.absolutist_count - stylometrics.hedging_count) * 0.35);
  }
  if (stylometrics.hedging_count > 0) styloLogit -= Math.min(0.8, stylometrics.hedging_count * 0.32);
  if (stylometrics.numeric_specificity >= 2 && stats.exclamation_marks === 0) styloLogit -= 0.45;
  if (stylometrics.readability_grade >= 10 && stats.exclamation_marks === 0) styloLogit -= 0.38;
  if (stats.question_marks >= 2) styloLogit += 0.35;
  const probStylometric = sigmoid(1.25 * styloLogit);

  const subModels: SubModelScore[] = [
    {
      name: 'Lexical Style Signals',
      weight: urlForensics ? 0.34 : 0.42,
      signal_score: Math.round(probLexical * 1000) / 10,
      fake_probability: Math.round(probLexical * 1000) / 10,
      summary:
        topFeatures.length > 0
          ? `Key style cues: ${topFeatures
              .slice(0, 3)
              .map((f) => `"${f.term}"`)
              .join(', ')}`
          : 'Neutral vocabulary style (remember: calm lies also look neutral)',
    },
    {
      name: 'Rhetorical & Attribution Style',
      weight: urlForensics ? 0.3 : 0.36,
      signal_score: Math.round(probPropaganda * 1000) / 10,
      fake_probability: Math.round(probPropaganda * 1000) / 10,
      summary:
        credibleCount > 0 && manipulationLogit < 0
          ? `${credibleCount} named attribution style cue(s) found`
          : phrases.length > 0
            ? `${phrases.length} persuasive framing cue(s) across ${new Set(phrases.map((p) => p.category)).size} category(ies)`
            : 'No overt clickbait or circulation-pressure phrases detected',
    },
    {
      name: 'Stylometric & Punctuation Clues',
      weight: urlForensics ? 0.16 : 0.22,
      signal_score: Math.round(probStylometric * 1000) / 10,
      fake_probability: Math.round(probStylometric * 1000) / 10,
      summary: `Entropy ${stylometrics.lexical_entropy} bits · Grade ${stylometrics.readability_grade} · ${stats.exclamation_marks} exclamation(s)`,
    },
  ];

  if (urlForensics) {
    const urlRiskProb = computeUrlFakeProbability(urlForensics);
    subModels.push({
      name: 'Domain & URL Pedigree',
      weight: 0.2,
      signal_score: Math.round(urlRiskProb * 1000) / 10,
      fake_probability: Math.round(urlRiskProb * 1000) / 10,
      summary: urlForensics.domain_category,
    });
  }

  let styleRiskCombined = subModels.reduce((acc, m) => acc + m.weight * (m.signal_score / 100), 0);
  if (scamShield.highest_severity === 'high') {
    styleRiskCombined = Math.max(styleRiskCombined, 0.88);
  }

  const pRiskPct = Math.round(styleRiskCombined * 1000) / 10;
  const pCalmPct = Math.round((100 - pRiskPct) * 10) / 10;

  // Becon AI 2.0 Honest Verdict Rules:
  // Style signals NEVER declare a factual claim "supported" on their own — a calm, well-written lie can pass!
  // Only known high-severity scam patterns or spoofed impersonation domains trigger "Claim contradicted" locally;
  // otherwise return "Not enough evidence" until live evidence / fact-check search runs.
  let label: VerdictLabel = 'Not enough evidence';
  if (scamShield.highest_severity === 'high' || Boolean(urlForensics?.typosquat_target)) {
    label = 'Claim contradicted';
  }

  const confidence = Math.round(Math.max(pRiskPct, pCalmPct) * 10) / 10;

  const lexicalSensationalism = Math.min(
    100,
    Math.round(
      (sensationalCount + emotionalCount + conspiracyCount) * 22 +
        stats.exclamation_marks * 11 +
        stats.uppercase_word_ratio_pct * 1.5 +
        (scamShield.highest_severity === 'high' ? 35 : 0)
    )
  );
  const sourceAttribution = Math.min(
    100,
    Math.max(8, Math.round(48 + credibleCount * 24 - vagueCount * 22 - conspiracyCount * 14))
  );
  const syntacticSobriety = Math.max(
    10,
    Math.min(
      100,
      Math.round(
        100 -
          Math.min(42, stats.exclamation_marks * 14 + stats.question_marks * 8) -
          Math.min(35, stats.uppercase_word_ratio_pct * 2.1) -
          Math.min(18, stylometrics.absolutist_count * 6)
      )
    )
  );
  const facticityConsistency = Math.min(
    100,
    Math.max(6, Math.round(100 - pRiskPct * 0.92 + credibleCount * 6))
  );

  const multiSignal: MultiSignalScores = {
    lexicalSensationalism,
    sourceAttribution,
    syntacticSobriety,
    facticityConsistency,
  };

  // Build Top 3 Strongest Reasons & Actionable Next Step
  const topReasons: string[] = [];
  if (scamShield.flagged) {
    topReasons.push(
      `Scam Shield flagged ${scamShield.matches[0].title} (${scamShield.matches[0].matched_signals[0]}).`
    );
  }
  if (urlForensics?.typosquat_target) {
    topReasons.push(
      `Domain "${urlForensics.hostname}" mimics accredited outlet "${urlForensics.typosquat_target}" — high impersonation risk.`
    );
  }
  if (phrases.length > 0) {
    const cats = Array.from(new Set(phrases.map((p) => p.category))).slice(0, 3);
    topReasons.push(
      `Style signals detected ${phrases.length} persuasive framing marker(s): ${cats.join(', ')}.`
    );
  } else if (credibleCount > 0) {
    topReasons.push(
      `Writing style includes ${credibleCount} institutional attribution cue(s), though wording alone cannot verify factual truth.`
    );
  } else {
    topReasons.push(
      `Writing style is relatively calm (style risk index ${pRiskPct}%), which does not prove accuracy — well-written lies often look neutral.`
    );
  }
  if (urlForensics?.is_accredited_domain) {
    topReasons.push(
      `Link resolves to accredited domain "${urlForensics.hostname}" (${urlForensics.domain_category}).`
    );
  } else if (sourceExtraction?.article_fetched) {
    topReasons.push(
      `Extracted live article text from ${sourceExtraction.source_domain || 'submitted URL'} (${stats.word_count} words inspected).`
    );
  } else {
    topReasons.push(
      'No independent web fact-check has been run yet — run Evidence Claim Check below to see what reliable sources support or contradict.'
    );
  }

  const primaryNextStep = scamShield.primary_safe_step
    ? scamShield.primary_safe_step
    : urlForensics?.typosquat_target
      ? `Close this spoofed link and visit the official "${urlForensics.typosquat_target}" homepage directly instead.`
      : 'Run the Evidence Claim Check below to cross-check each factual claim against independent news wires and fact-checkers before forwarding.';

  const whatToDoNext: string[] = [primaryNextStep];
  if (scamShield.is_payment_screenshot) {
    whatToDoNext.push(
      'For payment screenshots, always open your own official bank or UPI app directly to confirm credited funds.'
    );
  } else if (!scamShield.flagged) {
    whatToDoNext.push(
      'Check whether at least two independent accredited outlets or IFCN fact-checkers corroborate this claim.'
    );
  }

  const dualAssessment: DualQuestionAssessment = {
    ai_media_question: {
      status: 'Not applicable',
      summary:
        'AI-written text gets no verdict: automated text detectors are too unreliable to accuse anyone. Style signals are shown strictly as writing clues.',
    },
    claim_truth_question: {
      status: label === 'Claim contradicted' ? 'Claim contradicted' : 'Not enough evidence',
      summary:
        label === 'Claim contradicted'
          ? scamShield.flagged
            ? `Matches a documented scam pattern (${scamShield.matches[0].title}).`
            : `Hosted on a spoofed domain impersonating ${urlForensics?.typosquat_target}.`
          : 'Local style signals cannot confirm or refute factual claims on their own. Run Live Evidence Claim Check for cited sources.',
    },
  };

  const explanation =
    label === 'Claim contradicted'
      ? `${topReasons[0]} ${primaryNextStep}`
      : `Style signals rate manipulative framing at ${pRiskPct}% (not a truth score — a calm, well-written lie can still score low). Run Live Evidence Claim Check to compare each factual claim against reliable sources and fact-checkers.`;

  const mediaType = urlForensics ? 'url' : 'text';
  const deepStudy = buildContextualDeepStudy(mediaType, label, {
    queryText: text,
    url: urlForensics?.hostname,
  });

  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

  return {
    media_type: mediaType,
    label,
    dual_assessment: dualAssessment,
    top_reasons: topReasons.slice(0, 3),
    what_to_do_next: whatToDoNext,
    confidence,
    probability_fake: pRiskPct,
    probability_real: pCalmPct,
    suspicious_phrases: phrases,
    text_stats: stats,
    stylometrics,
    sub_models: subModels,
    propaganda_techniques: propagandaTechniques,
    scam_shield: scamShield,
    explanation,
    top_features: topFeatures,
    multi_signal: multiSignal,
    annotated_spans: annotatedSpans,
    active_benchmark: benchmarkProfile,
    detected_language: detectedLang,
    ai_text_notice:
      'AI-written text: No verdict. Automated AI text detection is unreliable — Becon displays writing style clues only.',
    deep_study: deepStudy,
    extraction: sourceExtraction,
    url_forensics: urlForensics,
    processing_time_ms: Math.max(1, Math.round(elapsed)),
  };
}

// ============================================================
// 4. URL & DOMAIN STRUCTURAL FORENSICS (PURE LOGIC)
// ============================================================

const ACCREDITED_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'nytimes.com',
  'theguardian.com',
  'washingtonpost.com',
  'npr.org',
  'pbs.org',
  'afp.com',
  'nature.com',
  'nejm.org',
  'thelancet.com',
  'who.int',
  'cdc.gov',
  'nih.gov',
  'nasa.gov',
  'snopes.com',
  'politifact.com',
  'factcheck.org',
  'fullfact.org',
  'altnews.in',
  'boomlive.in',
  'thehindu.com',
  'indianexpress.com',
  'pib.gov.in',
  'propublica.org',
  'economist.com',
  'ft.com',
  'bloomberg.com',
];

const SATIRE_DOMAINS = [
  'theonion.com',
  'babylonbee.com',
  'clickhole.com',
  'thedailymash.co.uk',
  'newsthump.com',
  'waterfordwhispersnews.com',
  'fakingnews.com',
];

const HIGH_RISK_TLDS = new Set([
  'xyz', 'top', 'click', 'buzz', 'info', 'loan', 'gq', 'tk', 'ml', 'cf', 'work', 'monster', 'icu', 'cam', 'cfd',
]);

const ELEVATED_TLDS = new Set(['biz', 'online', 'site', 'live', 'news', 'today', 'club', 'world', 'pro']);

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

export function analyzeUrlStructure(rawUrl: string): UrlForensicMetrics {
  const normalized = rawUrl.trim().match(/^https?:\/\//i) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      hostname: rawUrl.trim(),
      protocol: 'unknown',
      tld_risk: 'elevated',
      typosquat_target: null,
      is_accredited_domain: false,
      domain_category: 'Unclassified Independent Domain',
      slug_sensationalism: 25,
      risk_factors: ['Malformed URL syntax prevents complete hostname verification.'],
      credibility_factors: [],
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const parts = hostname.split('.');
  const tld = parts[parts.length - 1] || '';
  const rootDomain = parts.length >= 2 ? parts.slice(-2).join('.') : hostname;
  const secondLevel = parts.length >= 2 ? parts[parts.length - 2] : hostname;
  const subdomains = parts.length > 2 ? parts.slice(0, -2).join('.') : '';

  const isAccredited =
    ACCREDITED_DOMAINS.includes(hostname) ||
    ACCREDITED_DOMAINS.includes(rootDomain) ||
    tld === 'gov' ||
    tld === 'edu' ||
    tld === 'int' ||
    hostname.endsWith('.gov.in') ||
    hostname.endsWith('.nic.in');

  const isSatire = SATIRE_DOMAINS.includes(rootDomain);

  let typosquatTarget: string | null = null;
  if (!isAccredited) {
    for (const trusted of ACCREDITED_DOMAINS) {
      const trustedBrand = trusted.split('.')[0];
      if (trustedBrand.length < 4) continue;
      if (
        subdomains.includes(trustedBrand) ||
        (secondLevel.includes(trustedBrand) && rootDomain !== trusted)
      ) {
        typosquatTarget = trusted;
        break;
      }
      const dist = levenshtein(secondLevel, trustedBrand);
      if (dist >= 1 && dist <= 2 && Math.abs(secondLevel.length - trustedBrand.length) <= 2) {
        typosquatTarget = trusted;
        break;
      }
    }
  }

  const tldRisk: 'low' | 'elevated' | 'high' = HIGH_RISK_TLDS.has(tld)
    ? 'high'
    : ELEVATED_TLDS.has(tld)
      ? 'elevated'
      : 'low';

  let slugText = '';
  try {
    slugText = decodeURIComponent(parsed.pathname + ' ' + parsed.search)
      .toLowerCase()
      .replace(/[-_/+]+/g, ' ');
  } catch {
    slugText = (parsed.pathname + ' ' + parsed.search).toLowerCase().replace(/[-_/+]+/g, ' ');
  }
  const slugTokens = slugText.match(/\b[a-z]{3,}\b/g) || [];
  let slugHits = 0;
  for (const tok of slugTokens) {
    if ((STYLE_UNIGRAM_WEIGHTS[tok] || 0) > 0.25) slugHits++;
  }
  const slugSensationalism = Math.min(100, slugHits * 26);

  const riskFactors: string[] = [];
  const credibilityFactors: string[] = [];

  if (parsed.protocol !== 'https:') {
    riskFactors.push('Unencrypted HTTP transport (lacks TLS certificate).');
  } else {
    credibilityFactors.push('Encrypted HTTPS transport enabled.');
  }

  if (typosquatTarget) {
    riskFactors.push(
      `Domain structure mimics accredited outlet "${typosquatTarget}" — strong indicator of impersonation or typosquatting.`
    );
  }
  if (parts.length >= 4 && !isAccredited) {
    riskFactors.push(`Deep subdomain nesting (${parts.length - 2} subdomain levels) often used to obscure the real host.`);
  }
  if (tldRisk === 'high') {
    riskFactors.push(`Disposable or frequently abused top-level domain (.${tld}).`);
  } else if (tldRisk === 'elevated') {
    riskFactors.push(`Non-traditional news TLD (.${tld}) — verify publisher ownership via WHOIS.`);
  }
  if (slugSensationalism >= 50) {
    riskFactors.push('URL path slug contains high-arousal clickbait or conspiracy keywords.');
  }
  if (isSatire) {
    riskFactors.push('Domain is a recognized satire/parody publication; headlines are intentionally fictional.');
  }

  if (isAccredited) {
    credibilityFactors.push(
      tld === 'gov' || tld === 'edu' || tld === 'int' || hostname.endsWith('.gov.in')
        ? `Recognized institutional domain (${hostname}).`
        : `Recognized accredited wire service or fact-checking domain (${rootDomain}).`
    );
  }
  if (slugSensationalism === 0 && slugTokens.length > 0) {
    credibilityFactors.push('Neutral URL path without clickbait trigger tokens.');
  }

  let domainCategory: UrlForensicMetrics['domain_category'] = 'Unclassified Independent Domain';
  if (isAccredited) domainCategory = 'Accredited Wire / Institutional';
  else if (isSatire) domainCategory = 'Satire / Known Parody';
  else if (typosquatTarget || tldRisk === 'high' || slugSensationalism >= 52) {
    domainCategory = 'Flagged Clickbait / Lookalike';
  }

  return {
    hostname,
    protocol: parsed.protocol.replace(':', '').toUpperCase(),
    tld_risk: tldRisk,
    typosquat_target: typosquatTarget,
    is_accredited_domain: isAccredited,
    domain_category: domainCategory,
    slug_sensationalism: slugSensationalism,
    risk_factors: riskFactors,
    credibility_factors: credibilityFactors,
  };
}

export function computeUrlFakeProbability(metrics: UrlForensicMetrics): number {
  if (metrics.is_accredited_domain) {
    return metrics.slug_sensationalism >= 50 ? 0.24 : 0.14;
  }
  let score = 0.48; // Neutral baseline for unknown domain — never assume safe
  if (metrics.typosquat_target) score += 0.42;
  if (metrics.domain_category === 'Satire / Known Parody') score += 0.36;
  if (metrics.tld_risk === 'high') score += 0.22;
  if (metrics.tld_risk === 'elevated') score += 0.08;
  if (metrics.protocol !== 'HTTPS') score += 0.1;
  score += (metrics.slug_sensationalism / 100) * 0.25;
  return Math.min(0.96, Math.max(0.08, score));
}

export function classifyUrlStandalone(
  rawUrl: string,
  optionalExcerpt?: string,
  extractedMeta?: { title?: string; author?: string; published?: string; article_fetched?: boolean }
): AnalysisResult {
  const urlMetrics = analyzeUrlStructure(rawUrl);
  const scamShield = scanScamShield(optionalExcerpt || '', { url: rawUrl });

  if (optionalExcerpt && optionalExcerpt.trim().length >= 20) {
    return classifyTextEnsemble(
      optionalExcerpt.trim(),
      {
        title: extractedMeta?.title || `Article from ${urlMetrics.hostname}`,
        author: extractedMeta?.author,
        published: extractedMeta?.published || new Date().toISOString().slice(0, 10),
        source_domain: urlMetrics.hostname,
        article_fetched: extractedMeta?.article_fetched,
      },
      'ensemble',
      urlMetrics
    );
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const probRisk = computeUrlFakeProbability(urlMetrics);
  const pRiskPct = Math.round(probRisk * 1000) / 10;
  const pCalmPct = Math.round((100 - pRiskPct) * 10) / 10;

  let label: VerdictLabel = 'Not enough evidence';
  if (urlMetrics.typosquat_target || scamShield.highest_severity === 'high' || urlMetrics.domain_category === 'Satire / Known Parody') {
    label = 'Claim contradicted';
  }

  const confidence = Math.round(Math.max(pRiskPct, pCalmPct) * 10) / 10;

  const topReasons: string[] = [];
  if (urlMetrics.typosquat_target) {
    topReasons.push(`Spoofed host "${urlMetrics.hostname}" imitates accredited outlet "${urlMetrics.typosquat_target}".`);
  } else if (urlMetrics.is_accredited_domain) {
    topReasons.push(`Domain "${urlMetrics.hostname}" is a recognized news wire or institutional domain.`);
  } else {
    topReasons.push(`Domain "${urlMetrics.hostname}" is classified as ${urlMetrics.domain_category}.`);
  }
  if (scamShield.flagged) {
    topReasons.push(`Scam Shield flagged ${scamShield.matches[0].title}.`);
  } else if (urlMetrics.risk_factors.length > 0) {
    topReasons.push(urlMetrics.risk_factors[0]);
  }
  topReasons.push('Article body was not yet verified against independent fact-check sources.');

  const primaryUrlStep = scamShield.primary_safe_step
    ? scamShield.primary_safe_step
    : urlMetrics.typosquat_target
      ? `Do not sign in or share this link. Navigate directly to ${urlMetrics.typosquat_target} to verify any breaking claim.`
      : 'Enable server-side article fetch or run Live Evidence Claim Check to verify the actual claims inside this page.';

  const whatToDoNext: string[] = [
    primaryUrlStep,
    'Inspect the domain spelling and look up the claim on an independent news wire before forwarding.',
  ];

  const dualAssessment: DualQuestionAssessment = {
    ai_media_question: {
      status: 'Not applicable',
      summary: 'URL check evaluates domain pedigree and article text — upload any embedded photo/video separately to check AI origin.',
    },
    claim_truth_question: {
      status: label === 'Claim contradicted' ? 'Claim contradicted' : 'Not enough evidence',
      summary:
        label === 'Claim contradicted'
          ? 'Link uses a spoofed lookalike domain, known satire host, or phishing pattern.'
          : 'A domain check alone cannot confirm whether an article’s claims are true. Fetch the article and run Live Claim Check.',
    },
  };

  const explanation = urlMetrics.typosquat_target
    ? `URL forensics flagged "${urlMetrics.hostname}" as an impersonation of "${urlMetrics.typosquat_target}".`
    : urlMetrics.is_accredited_domain
      ? `Domain "${urlMetrics.hostname}" belongs to an accredited publisher, but Becon still requires reading the article and checking specific claims before marking any claim supported.`
      : `Domain "${urlMetrics.hostname}" (${urlMetrics.domain_category}) carries a ${pRiskPct}% structural risk index. Fetch the article body and run Live Evidence Claim Check.`;

  return {
    media_type: 'url',
    label,
    dual_assessment: dualAssessment,
    top_reasons: topReasons.slice(0, 3),
    what_to_do_next: whatToDoNext,
    confidence,
    probability_fake: pRiskPct,
    probability_real: pCalmPct,
    suspicious_phrases: [],
    scam_shield: scamShield,
    text_stats: {
      word_count: 0,
      sentence_count: 0,
      avg_sentence_length: 0,
      exclamation_marks: 0,
      question_marks: 0,
      uppercase_word_ratio_pct: 0,
    },
    sub_models: [
      {
        name: 'Domain & Typosquatting Audit',
        weight: 0.6,
        signal_score: pRiskPct,
        fake_probability: pRiskPct,
        summary: urlMetrics.typosquat_target
          ? `Lookalike match: ${urlMetrics.typosquat_target}`
          : urlMetrics.domain_category,
      },
      {
        name: 'URL Slug & Transport Inspection',
        weight: 0.4,
        signal_score: Math.min(95, Math.max(10, urlMetrics.slug_sensationalism + (urlMetrics.protocol === 'HTTPS' ? 0 : 25))),
        fake_probability: Math.min(95, Math.max(10, urlMetrics.slug_sensationalism + (urlMetrics.protocol === 'HTTPS' ? 0 : 25))),
        summary: `${urlMetrics.protocol} · TLD risk: ${urlMetrics.tld_risk} · Slug cues: ${urlMetrics.slug_sensationalism}/100`,
      },
    ],
    explanation,
    top_features: [],
    url_forensics: urlMetrics,
    extraction: {
      source_domain: urlMetrics.hostname,
      title: `${urlMetrics.domain_category} — ${urlMetrics.hostname}`,
      published: new Date().toISOString().slice(0, 10),
    },
    deep_study: buildContextualDeepStudy('url', label, { url: rawUrl }),
    processing_time_ms: Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)),
  };
}

// ============================================================
// 5. C2PA CONTENT CREDENTIALS & BINARY HEADER INSPECTOR (FIXED!)
// ============================================================

const AI_GENERATOR_REGEX =
  /(gpt-image(?:-\d+(?:\.\d+)?)?|OpenAI(?:\s+API|\s+Images|\s+ChatGPT)?|DALL-?E(?:\s*\d)?|Sora|Midjourney|Stable\s*Diffusion(?:\s*XL)?|ComfyUI|AUTOMATIC1111|Adobe\s*Firefly|Google\s*Imagen|Imagen\s*\d?|Veo\s*\d?|Flux\.?\d?|Ideogram|Recraft|Leonardo\.?Ai|Runway\s*Gen|SynthID|parameters\s+Steps:)/i;

const C2PA_AI_SOURCE_TYPE_REGEX =
  /(trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia|algorithmicMedia|c2pa\.created[^a-z0-9]{0,20}ai|digitalSourceType[^\n]{0,60}trainedAlgorithmic)/i;

const C2PA_CAPTURE_SOURCE_TYPE_REGEX =
  /(digitalCapture|negativeFilm|positiveFilm|c2pa\.captured)/i;

const C2PA_SIGNATURE_MARKER_REGEX =
  /(c2pa\.signature|cose_sign1|sigTst|timestamp|x5chain|claim_signature)/i;

const TRUSTED_CAPTURE_ISSUER_REGEX =
  /(Leica\s*Camera|Sony\s*Corporation|Nikon\s*Corporation|Canon\s*Inc|Truepic|Reuters|Associated\s*Press|BBC|Adobe\s*Camera|Google\s*Pixel\s*C2PA)/i;

export function inspectImageBinaryHeaders(bytes: Uint8Array): ImageExifInfo {
  // Scan first 128KB + tail 32KB (C2PA JUMBF boxes can appear in APP11 near header or tail)
  const headLen = Math.min(bytes.length, 131072);
  let headerText = '';
  for (let i = 0; i < headLen; i++) {
    const b = bytes[i];
    headerText += b >= 32 && b <= 126 ? String.fromCharCode(b) : ' ';
  }
  if (bytes.length > headLen) {
    const tailStart = Math.max(headLen, bytes.length - 32768);
    headerText += ' ';
    for (let i = tailStart; i < bytes.length; i++) {
      const b = bytes[i];
      headerText += b >= 32 && b <= 126 ? String.fromCharCode(b) : ' ';
    }
  }

  const hasExif = /\bExif\b/.test(headerText);
  const hasC2pa = /c2pa|jumb|contentcredentials/i.test(headerText);
  const hasC2paSignatureBlock = hasC2pa && C2PA_SIGNATURE_MARKER_REGEX.test(headerText);

  const aiMatch = headerText.match(AI_GENERATOR_REGEX);
  const c2paDeclaresAi = hasC2pa && C2PA_AI_SOURCE_TYPE_REGEX.test(headerText);
  const c2paDeclaresCapture = hasC2pa && C2PA_CAPTURE_SOURCE_TYPE_REGEX.test(headerText);
  const trustedIssuerMatch = headerText.match(TRUSTED_CAPTURE_ISSUER_REGEX);
  const watermarkMatch = headerText.match(/(SynthID|c2pa\.watermark|IPTC\s*DigitalSourceType)/i);

  const softwareMatch = headerText.match(
    /(Adobe Photoshop|GIMP|Lightroom|Canva|Affinity Photo|Pixelmator|Snapseed|Paint\.NET|Photoshop)/i
  );
  const cameraMatch = headerText.match(
    /(Canon|NIKON|SONY|FUJIFILM|LEICA|Apple|iPhone|Google Pixel|Hasselblad|OLYMPUS|PENTAX|SAMSUNG)/i
  );

  // Extract C2PA actions if present
  const actions: string[] = [];
  if (/c2pa\.created/i.test(headerText)) actions.push('c2pa.created');
  if (/c2pa\.edited/i.test(headerText)) actions.push('c2pa.edited');
  if (/c2pa\.cropped/i.test(headerText)) actions.push('c2pa.cropped');
  if (/c2pa\.color_adjustments/i.test(headerText)) actions.push('c2pa.color_adjustments');
  if (c2paDeclaresAi) actions.push('digitalSourceType: trainedAlgorithmicMedia');
  if (c2paDeclaresCapture) actions.push('digitalSourceType: digitalCapture');

  // CRITICAL BECON 2.0 TRUST FIX:
  // Never let "any C2PA marker" lower risk! Read what the manifest actually claims about origin.
  let c2paOrigin: C2paOriginClaim = 'none';
  let c2paIssuer: string | null = null;
  let c2paSignatureValid = false;

  if (hasC2pa) {
    if (c2paDeclaresAi || Boolean(aiMatch)) {
      c2paOrigin =
        /compositeWithTrainedAlgorithmicMedia|c2pa\.edited/i.test(headerText) && !/c2pa\.created/i.test(headerText)
          ? 'ai_edited'
          : 'ai_generated';
      c2paIssuer = aiMatch ? aiMatch[1] : 'AI Generator Manifest';
      c2paSignatureValid = hasC2paSignatureBlock;
    } else if (c2paDeclaresCapture && hasC2paSignatureBlock && trustedIssuerMatch) {
      c2paOrigin = 'trusted_capture';
      c2paIssuer = trustedIssuerMatch[1];
      c2paSignatureValid = true;
    } else {
      c2paOrigin = 'unsigned_or_unverified';
      c2paIssuer = trustedIssuerMatch ? trustedIssuerMatch[1] : null;
      c2paSignatureValid = false;
    }
  }

  const isAiTagged = Boolean(aiMatch) || c2paOrigin === 'ai_generated' || c2paOrigin === 'ai_edited';
  const aiGeneratorName = aiMatch ? aiMatch[1] : c2paDeclaresAi ? 'C2PA trainedAlgorithmicMedia' : null;
  const softwareMarker = aiGeneratorName || (softwareMatch ? softwareMatch[1] : null);
  const cameraMarker = cameraMatch ? cameraMatch[1] : null;

  let notes = '';
  if (c2paOrigin === 'ai_generated' || c2paOrigin === 'ai_edited') {
    notes = `Content Credentials (C2PA) explicitly declare synthetic AI origin${aiGeneratorName ? ` (${aiGeneratorName})` : ''}. Honest AI credentials confirm this media is AI-generated, not authentic camera capture.`;
  } else if (isAiTagged) {
    notes = `Embedded file metadata contains AI generator signature ("${aiGeneratorName}").`;
  } else if (c2paOrigin === 'trusted_capture' && c2paSignatureValid) {
    notes = `Signed C2PA Content Credentials indicate authentic hardware capture (${c2paIssuer}) with no synthetic generation assertions.`;
  } else if (hasC2pa) {
    notes =
      'C2PA container bytes detected, but origin/signature could not be cryptographically confirmed as a trusted camera capture. Verify with Content Credentials Verify.';
  } else if (softwareMarker) {
    notes = `Editing software signature ("${softwareMarker}") found in headers. Editing does not automatically mean AI generation, but indicates post-processing.`;
  } else if (hasExif && cameraMarker) {
    notes = `EXIF header lists hardware (${cameraMarker}). Note: plain EXIF can be spoofed or copied and is not cryptographic proof of origin.`;
  } else {
    notes =
      'No Content Credentials or EXIF metadata found. Missing metadata proves nothing — WhatsApp, X, and screenshots strip metadata from both real and AI images.';
  }

  return {
    has_exif: hasExif,
    software_marker: softwareMarker,
    camera_marker: cameraMarker,
    has_c2pa_signature: hasC2pa,
    c2pa_origin: c2paOrigin,
    c2pa_issuer: c2paIssuer,
    c2pa_actions: actions,
    c2pa_signature_valid: c2paSignatureValid,
    is_ai_generator_tagged: isAiTagged,
    ai_generator_name: aiGeneratorName,
    watermark_hint: watermarkMatch ? watermarkMatch[1] : null,
    notes,
  };
}

// ============================================================
// 6. AUDIO DSP FORENSICS ON PCM SAMPLES (PURE LOGIC)
// ============================================================

export function computeAudioMetricsFromSamples(
  samples: Float32Array,
  sampleRate: number,
  channels: number
): AudioForensicMetrics {
  const durationSeconds = Math.round((samples.length / Math.max(sampleRate, 1)) * 10) / 10;

  const frameSize = Math.max(256, Math.floor(sampleRate * 0.05));
  const numFrames = Math.max(1, Math.floor(samples.length / frameSize));

  const rmsList: number[] = [];
  const zcrList: number[] = [];
  let clippedSamples = 0;
  let deadSilenceFrames = 0;
  let quietFrames = 0;

  for (let f = 0; f < numFrames; f++) {
    const start = f * frameSize;
    const end = Math.min(samples.length, start + frameSize);
    let sumSq = 0;
    let zeroCrossings = 0;
    let prev = samples[start] || 0;

    for (let i = start; i < end; i++) {
      const v = samples[i];
      sumSq += v * v;
      if (Math.abs(v) >= 0.985) clippedSamples++;
      if ((v >= 0 && prev < 0) || (v < 0 && prev >= 0)) zeroCrossings++;
      prev = v;
    }

    const len = Math.max(1, end - start);
    const rms = Math.sqrt(sumSq / len);
    const zcr = zeroCrossings / len;
    rmsList.push(rms);
    zcrList.push(zcr);

    if (rms < 0.012) {
      quietFrames++;
      if (rms < 0.0005) deadSilenceFrames++;
    }
  }

  const silenceFloorUniformity =
    quietFrames > 0 ? Math.min(100, Math.round((deadSilenceFrames / quietFrames) * 100)) : 12;

  const anomalySegments: AudioForensicMetrics['anomaly_segments'] = [];
  let maxJump = 0;
  let jumpCount = 0;

  for (let f = 1; f < numFrames; f++) {
    const rmsDelta = Math.abs(rmsList[f] - rmsList[f - 1]);
    const zcrDelta = Math.abs(zcrList[f] - zcrList[f - 1]);
    const compositeJump = rmsDelta * 1.4 + zcrDelta * 1.8;
    if (compositeJump > maxJump) maxJump = compositeJump;
    if (compositeJump > 0.42) {
      jumpCount++;
      if (anomalySegments.length < 5) {
        const sec = (f * frameSize) / Math.max(sampleRate, 1);
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        anomalySegments.push({
          timestamp: `${m}:${String(s).padStart(2, '0')}`,
          reason:
            rmsDelta > 0.25
              ? 'Abrupt amplitude & ambient floor discontinuity (possible audio splice)'
              : 'Sudden spectral zero-crossing shift (possible vocal synthesis boundary)',
          severity: compositeJump > 0.62 ? 'high' : 'medium',
        });
      }
    }
  }

  const spliceDiscontinuityScore = Math.min(
    100,
    Math.round(Math.min(60, jumpCount * 14) + Math.min(40, maxJump * 55))
  );

  const activeZcr = zcrList.filter((_, idx) => rmsList[idx] > 0.02);
  let spectralFlatnessScore = 24;
  if (activeZcr.length >= 4) {
    const meanZcr = activeZcr.reduce((a, b) => a + b, 0) / activeZcr.length;
    const varZcr = activeZcr.reduce((a, b) => a + Math.pow(b - meanZcr, 2), 0) / activeZcr.length;
    const stdZcr = Math.sqrt(varZcr);
    const cv = meanZcr > 0.001 ? stdZcr / meanZcr : 0;
    spectralFlatnessScore = Math.min(100, Math.max(10, Math.round((1 - Math.min(1, cv / 0.75)) * 100)));
  }

  const clippingRatioPct = Math.round((clippedSamples / Math.max(samples.length, 1)) * 10000) / 100;

  const bars = 64;
  const peaks: number[] = [];
  const step = Math.max(1, Math.floor(rmsList.length / bars));
  const maxRms = Math.max(...rmsList, 0.01);
  for (let i = 0; i < bars; i++) {
    const sliceStart = i * step;
    const sliceEnd = Math.min(rmsList.length, sliceStart + step);
    let peak = 0;
    for (let j = sliceStart; j < sliceEnd; j++) {
      if (rmsList[j] > peak) peak = rmsList[j];
    }
    peaks.push(Math.round((peak / maxRms) * 100) / 100);
  }

  return {
    duration_seconds: durationSeconds,
    sample_rate: sampleRate,
    channels,
    spectral_flatness_score: spectralFlatnessScore,
    silence_floor_uniformity: silenceFloorUniformity,
    splice_discontinuity_score: spliceDiscontinuityScore,
    clipping_ratio_pct: clippingRatioPct,
    waveform_peaks: peaks,
    anomaly_segments: anomalySegments,
  };
}
