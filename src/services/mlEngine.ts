import {
  AnalysisResult,
  AudioForensicMetrics,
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

// ============================================================
// 1. MULTI-DOMAIN LEXICONS & PROPAGANDA TAXONOMY (SemEval-2020)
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
  'federal reserve',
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

// Calibrated unigram TF-IDF logistic weights (+ pushes toward Fake, - pushes toward Real)
const UNIGRAM_WEIGHTS: Record<string, number> = {
  // High-signal misinformation unigrams
  breaking: 0.42,
  shocking: 0.50,
  exposed: 0.41,
  secretly: 0.40,
  poison: 0.44,
  urgent: 0.38,
  deleted: 0.42,
  cure: 0.36,
  miracle: 0.49,
  wake: 0.30,
  terrifying: 0.38,
  insiders: 0.32,
  hoax: 0.34,
  leaked: 0.33,
  anonymous: 0.30,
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
  truth: 0.22,
  immediately: 0.24,
  banned: 0.27,

  // Credible journalism & institutional reporting unigrams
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
  review: -0.30,
  department: -0.33,
  researchers: -0.37,
  audit: -0.40,
  auditors: -0.40,
  monitoring: -0.34,
  quarterly: -0.31,
  safety: -0.25,
  guidelines: -0.29,
  reuters: -0.48,
  preliminary: -0.32,
  committee: -0.31,
  agency: -0.34,
  federal: -0.30,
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
  maintenance: -0.30,
  scheduled: -0.29,
};

// Calibrated bigram TF-IDF logistic weights
const BIGRAM_WEIGHTS: Record<string, number> = {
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
  'ban all': 0.40,
  'baking soda': 0.35,
  'lemon water': 0.32,
  'deep state': 0.55,

  'according to': -0.52,
  'clinical trial': -0.56,
  'peer reviewed': -0.58,
  'federal reserve': -0.52,
  'agency spokesperson': -0.54,
  'public comment': -0.48,
  'compliance review': -0.50,
  'audit findings': -0.52,
  'preliminary estimates': -0.50,
  'safety standards': -0.46,
  'interest rates': -0.44,
  'labor market': -0.42,
  'transit authority': -0.48,
  'signal maintenance': -0.46,
  'public health': -0.40,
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
// 2. TEXT METRICS, STYLOMETRICS & PROPAGANDA EXTRACTION
// ============================================================

export function computeTextStats(text: string): TextStats {
  const words = text.match(/\b[a-zA-Z0-9'-]+\b/g) || [];
  const sentences = text
    .split(/[.!?]+/)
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
  const tokens = (text.toLowerCase().match(/\b[a-z]+\b/g) || []);
  const n = Math.max(tokens.length, 1);
  const freq: Record<string, number> = {};
  let totalSyllables = 0;

  for (const t of tokens) {
    freq[t] = (freq[t] || 0) + 1;
    totalSyllables += estimateSyllables(t);
  }

  // Shannon lexical entropy: -sum(p * log2(p))
  let entropy = 0;
  for (const count of Object.values(freq)) {
    const p = count / n;
    entropy -= p * Math.log2(p);
  }

  const uniqueCount = Object.keys(freq).length;
  const ttr = Math.round((uniqueCount / n) * 1000) / 1000;

  const sentences = Math.max(
    1,
    text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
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
    { category: 'Urgency & Manipulation', list: EMOTIONAL_URGENCY_PHRASES },
    { category: 'Conspiratorial Framing', list: CONSPIRACY_FRAMING_PHRASES },
    { category: 'Absolutist Hyperbole', list: ABSOLUTIST_PHRASES },
  ];

  for (const group of groups) {
    for (const phrase of group.list) {
      if (lowered.includes(phrase) && !seen.has(phrase)) {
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
    // Match longest phrases first to avoid partial shadowing
    const sorted = [...phraseList].sort((a, b) => b.length - a.length);
    for (const phrase of sorted) {
      let startIndex = 0;
      while ((startIndex = lowered.indexOf(phrase, startIndex)) !== -1) {
        const endIndex = startIndex + phrase.length;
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
        startIndex += phrase.length;
      }
    }
  };

  searchAndAdd(
    CONSPIRACY_FRAMING_PHRASES,
    'conspiracy',
    'Conspiratorial Framing',
    'Implies covert suppression or coordinated secrecy without verifiable documentation.'
  );
  searchAndAdd(
    EMOTIONAL_URGENCY_PHRASES,
    'emotional',
    'Viral Urgency',
    'High-pressure call-to-action designed to bypass critical verification before sharing.'
  );
  searchAndAdd(
    VAGUE_AUTHORITY_PHRASES,
    'authority',
    'Vague Authority',
    'Unattributed appeal to anonymous insiders or unnamed studies lacking primary citations.'
  );
  searchAndAdd(
    ABSOLUTIST_PHRASES,
    'absolutist',
    'Absolutist Claim',
    'Unhedged extreme claim inconsistent with empirical or journalistic uncertainty.'
  );
  searchAndAdd(
    SENSATIONAL_PHRASES,
    'sensational',
    'Sensationalism',
    'Curiosity-gap or alarmist vocabulary calibrated to maximize emotional arousal.'
  );
  searchAndAdd(
    CREDIBLE_ATTRIBUTION_PHRASES,
    'credible_attribution',
    'Credible Attribution',
    'Named, verifiable primary reporting institution, wire service, or documented record.'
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
      explanation: 'Frames unverified claims as "hidden truth" to immunize the narrative against fact-checking.',
    },
    emotional: {
      title: 'Appeal to Fear & Circulation Pressure',
      severity: 'high',
      explanation: 'Manufactures artificial urgency ("before it is deleted") to accelerate viral sharing.',
    },
    authority: {
      title: 'Unverifiable / Vague Authority',
      severity: 'medium',
      explanation: 'Borrows scientific or insider prestige without providing traceable institutions or authors.',
    },
    absolutist: {
      title: 'False Certainty & Hyperbole',
      severity: 'medium',
      explanation: 'Uses extreme universal claims rather than empirically bounded reporting.',
    },
    sensational: {
      title: 'Curiosity-Gap & Loaded Language',
      severity: 'medium',
      explanation: 'Substitutes neutral descriptors with emotionally charged clickbait triggers.',
    },
    credible_attribution: {
      title: 'Verifiable Primary Source Attribution',
      severity: 'credible',
      explanation: 'Anchors claims to identifiable institutional sources, journals, or wire dispatches.',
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
      if (BIGRAM_WEIGHTS[bg] !== undefined) {
        bigramFreq[bg] = (bigramFreq[bg] || 0) + 1;
      }
    }
  }

  const contributions: FeatureContribution[] = [];

  for (const [bg, count] of Object.entries(bigramFreq)) {
    const weight = BIGRAM_WEIGHTS[bg];
    const tf = 1 + Math.log(count);
    contributions.push({
      term: bg,
      contribution: Math.round(weight * tf * 100) / 100,
      type: 'bigram',
    });
  }

  for (const [term, count] of Object.entries(unigramFreq)) {
    const weight = UNIGRAM_WEIGHTS[term];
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
// 3. CALIBRATED ENSEMBLE TEXT CLASSIFIER (PURE LOGIC)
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
  const phrases = findSuspiciousPhrases(text);
  const stats = computeTextStats(text);
  const stylometrics = computeStylometrics(text);
  const topFeatures = computeTopFeatures(text);
  const annotatedSpans = extractAnnotationSpans(text);
  const propagandaTechniques = extractPropagandaTechniques(annotatedSpans);

  const credibleCount = annotatedSpans.filter((s) => s.type === 'credible_attribution').length;
  const sensationalCount = annotatedSpans.filter((s) => s.type === 'sensational').length;
  const emotionalCount = annotatedSpans.filter((s) => s.type === 'emotional').length;
  const conspiracyCount = annotatedSpans.filter((s) => s.type === 'conspiracy').length;
  const vagueCount = annotatedSpans.filter((s) => s.type === 'authority').length;
  const absolutistSpanCount = annotatedSpans.filter((s) => s.type === 'absolutist').length;

  // --- Sub-Model A: Unigram + Bigram TF-IDF Linear Classifier ---
  let profileMultiplier = 1.0;
  if (benchmarkProfile === 'isot') profileMultiplier = 1.12;
  if (benchmarkProfile === 'liar') profileMultiplier = 1.04;
  if (benchmarkProfile === 'coaid') profileMultiplier = 1.18;
  if (benchmarkProfile === 'clickbait') profileMultiplier = 1.22;

  const lexicalRaw = topFeatures.reduce((sum, f) => sum + f.contribution, 0) * profileMultiplier;
  const probLexical = sigmoid(1.35 * lexicalRaw);

  // --- Sub-Model B: Propaganda & Attribution Taxonomy Model ---
  const manipulationLogit =
    conspiracyCount * 0.85 +
    emotionalCount * 0.75 +
    vagueCount * 0.65 +
    sensationalCount * 0.50 +
    absolutistSpanCount * 0.45 -
    credibleCount * 0.85;
  const probPropaganda = sigmoid(1.15 * manipulationLogit);

  // --- Sub-Model C: Stylometric & Information-Theoretic Model ---
  let styloLogit = 0;
  if (stats.exclamation_marks >= 1) styloLogit += Math.min(1.6, stats.exclamation_marks * 0.42);
  if (stats.uppercase_word_ratio_pct > 8) styloLogit += Math.min(1.2, (stats.uppercase_word_ratio_pct - 6) * 0.08);
  if (stylometrics.absolutist_count > stylometrics.hedging_count) {
    styloLogit += Math.min(0.9, (stylometrics.absolutist_count - stylometrics.hedging_count) * 0.35);
  }
  if (stylometrics.hedging_count > 0) styloLogit -= Math.min(0.8, stylometrics.hedging_count * 0.32);
  if (stylometrics.numeric_specificity >= 2 && stats.exclamation_marks === 0) styloLogit -= 0.45;
  if (stylometrics.readability_grade >= 10 && stats.exclamation_marks === 0) styloLogit -= 0.38;
  if (stats.question_marks >= 2) styloLogit += 0.35;
  const probStylometric = sigmoid(1.25 * styloLogit);

  // --- Sub-Model D (Optional): URL Structural Pedigree ---
  let probFakeCombined: number;
  const subModels: SubModelScore[] = [
    {
      name: 'N-Gram TF-IDF Logistic',
      weight: urlForensics ? 0.34 : 0.42,
      fake_probability: Math.round(probLexical * 1000) / 10,
      summary:
        topFeatures.length > 0
          ? `Top weighted drivers: ${topFeatures
              .slice(0, 3)
              .map((f) => `"${f.term}"`)
              .join(', ')}`
          : 'Neutral lexical weight distribution',
    },
    {
      name: 'Propaganda & Attribution Audit',
      weight: urlForensics ? 0.30 : 0.36,
      fake_probability: Math.round(probPropaganda * 1000) / 10,
      summary:
        credibleCount > 0 && manipulationLogit < 0
          ? `${credibleCount} verifiable attribution anchor(s) identified`
          : phrases.length > 0
            ? `${phrases.length} manipulation cue(s) across ${new Set(phrases.map((p) => p.category)).size} category(ies)`
            : 'No overt rhetorical manipulation markers detected',
    },
    {
      name: 'Stylometric & Entropy Model',
      weight: urlForensics ? 0.16 : 0.22,
      fake_probability: Math.round(probStylometric * 1000) / 10,
      summary: `Entropy ${stylometrics.lexical_entropy} bits · Grade ${stylometrics.readability_grade} · ${stats.exclamation_marks} exclamation(s)`,
    },
  ];

  if (urlForensics) {
    const urlRiskProb = computeUrlFakeProbability(urlForensics);
    subModels.push({
      name: 'Domain & URL Pedigree',
      weight: 0.20,
      fake_probability: Math.round(urlRiskProb * 1000) / 10,
      summary: urlForensics.domain_category,
    });
  }

  probFakeCombined = subModels.reduce((acc, m) => acc + m.weight * (m.fake_probability / 100), 0);
  const pFakePct = Math.round(probFakeCombined * 1000) / 10;
  const pRealPct = Math.round((100 - pFakePct) * 10) / 10;

  // Nuanced 3-tier calibrated verdict
  let label: VerdictLabel;
  if (pFakePct >= 62) {
    label = 'Fake';
  } else if (pFakePct <= 38) {
    label = 'Real';
  } else {
    label = 'Misleading';
  }

  const confidence = Math.round(Math.max(pFakePct, pRealPct) * 10) / 10;

  // Multi-signal 0-100 diagnostics
  const lexicalSensationalism = Math.min(
    100,
    Math.round(
      (sensationalCount + emotionalCount + conspiracyCount) * 22 +
        stats.exclamation_marks * 11 +
        stats.uppercase_word_ratio_pct * 1.5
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
    Math.max(6, Math.round(100 - pFakePct * 0.92 + credibleCount * 6))
  );

  const multiSignal: MultiSignalScores = {
    lexicalSensationalism,
    sourceAttribution,
    syntacticSobriety,
    facticityConsistency,
  };

  // Construct clear editorial explanation
  let explanation = '';
  if (label === 'Fake') {
    const cats = Array.from(new Set(phrases.map((p) => p.category)));
    explanation = `Ensemble analysis assigns a ${pFakePct}% probability of misinformation across lexical, rhetorical, and stylometric models.`;
    if (cats.length > 0) {
      explanation += ` Primary manipulation vectors: ${cats.join(', ')}.`;
    }
    if (vagueCount > 0) {
      explanation += ` Claims lean on unverifiable or anonymous appeals instead of named primary records.`;
    }
    if (stats.exclamation_marks >= 2 || stats.uppercase_word_ratio_pct > 10) {
      explanation += ` Elevated punctuation and capitalization patterns indicate persuasive urgency rather than measured journalism.`;
    }
  } else if (label === 'Misleading') {
    explanation = `Signals are mixed (${pFakePct}% manipulation likelihood), placing this submission in the Misleading / Unverified band. While it lacks extreme clickbait saturation, it either omits named primary verification or blends factual phrasing with speculative framing. Cross-check against independent wire registries below.`;
  } else {
    explanation = `Ensemble analysis finds ${pRealPct}% alignment with verified journalistic reporting standards (lexical entropy ${stylometrics.lexical_entropy} bits, reading grade ${stylometrics.readability_grade}).`;
    if (credibleCount > 0) {
      explanation += ` Concrete institutional attribution and measured phrasing are present.`;
    }
    if (phrases.length === 0) {
      explanation += ` No emotional circulation cues or conspiratorial framing detected.`;
    }
  }

  const mediaType = urlForensics ? 'url' : 'text';
  const deepStudy = buildContextualDeepStudy(mediaType, label, {
    queryText: text,
    url: urlForensics?.hostname,
  });

  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

  return {
    media_type: mediaType,
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: pRealPct,
    suspicious_phrases: phrases,
    text_stats: stats,
    stylometrics,
    sub_models: subModels,
    propaganda_techniques: propagandaTechniques,
    explanation,
    top_features: topFeatures,
    multi_signal: multiSignal,
    annotated_spans: annotatedSpans,
    active_benchmark: benchmarkProfile,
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
];

const HIGH_RISK_TLDS = new Set([
  'xyz', 'top', 'click', 'buzz', 'info', 'loan', 'gq', 'tk', 'ml', 'cf', 'work', 'monster', 'icu', 'cam',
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
    tld === 'int';

  const isSatire = SATIRE_DOMAINS.includes(rootDomain);

  // Detect typosquatting or subdomain brand impersonation
  let typosquatTarget: string | null = null;
  if (!isAccredited) {
    for (const trusted of ACCREDITED_DOMAINS) {
      const trustedBrand = trusted.split('.')[0];
      if (trustedBrand.length < 4) continue;
      // Subdomain impersonation (e.g. reuters.com.fake-alerts.xyz) or brand-stuffed root (reuters-breaking.xyz)
      if (
        subdomains.includes(trustedBrand) ||
        (secondLevel.includes(trustedBrand) && rootDomain !== trusted)
      ) {
        typosquatTarget = trusted;
        break;
      }
      // Small edit-distance lookalike (e.g. reutres.com, nytimess.com)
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

  // Slug sensationalism audit
  const slugText = decodeURIComponent(parsed.pathname + ' ' + parsed.search)
    .toLowerCase()
    .replace(/[-_/+]+/g, ' ');
  const slugTokens = slugText.match(/\b[a-z]{3,}\b/g) || [];
  let slugHits = 0;
  for (const tok of slugTokens) {
    if ((UNIGRAM_WEIGHTS[tok] || 0) > 0.25) slugHits++;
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
    riskFactors.push(`Non-traditional news TLD (.${tld}) — verify publisher registration age via WHOIS.`);
  }
  if (slugSensationalism >= 50) {
    riskFactors.push('URL path slug contains high-arousal clickbait or conspiracy keywords.');
  }
  if (isSatire) {
    riskFactors.push('Domain is a recognized satire/parody publication; headlines are intentionally fictional.');
  }

  if (isAccredited) {
    credibilityFactors.push(
      tld === 'gov' || tld === 'edu' || tld === 'int'
        ? `Verified institutional top-level registry (.${tld}).`
        : `Recognized accredited wire service or primary fact-checking domain (${rootDomain}).`
    );
  }
  if (slugSensationalism === 0 && slugTokens.length > 0) {
    credibilityFactors.push('Neutral, descriptive URL path without clickbait trigger tokens.');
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
    return metrics.slug_sensationalism >= 50 ? 0.24 : 0.12;
  }
  let score = 0.42; // Neutral baseline for unknown independent domain
  if (metrics.typosquat_target) score += 0.44;
  if (metrics.domain_category === 'Satire / Known Parody') score += 0.38;
  if (metrics.tld_risk === 'high') score += 0.22;
  if (metrics.tld_risk === 'elevated') score += 0.08;
  if (metrics.protocol !== 'HTTPS') score += 0.10;
  score += (metrics.slug_sensationalism / 100) * 0.28;
  return Math.min(0.96, Math.max(0.08, score));
}

export function classifyUrlStandalone(rawUrl: string, optionalExcerpt?: string): AnalysisResult {
  const urlMetrics = analyzeUrlStructure(rawUrl);

  if (optionalExcerpt && optionalExcerpt.trim().length >= 20) {
    return classifyTextEnsemble(
      optionalExcerpt.trim(),
      {
        title: `Excerpt inspected from ${urlMetrics.hostname}`,
        source_domain: urlMetrics.hostname,
        published: new Date().toISOString().slice(0, 10),
      },
      'ensemble',
      urlMetrics
    );
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const probFake = computeUrlFakeProbability(urlMetrics);
  const pFakePct = Math.round(probFake * 1000) / 10;
  const pRealPct = Math.round((100 - pFakePct) * 10) / 10;
  const label: VerdictLabel = pFakePct >= 62 ? 'Fake' : pFakePct <= 38 ? 'Real' : 'Misleading';
  const confidence = Math.round(Math.max(pFakePct, pRealPct) * 10) / 10;

  const explanation = urlMetrics.typosquat_target
    ? `URL structural forensics flagged "${urlMetrics.hostname}" as a likely impersonation of accredited outlet "${urlMetrics.typosquat_target}". Do not trust headlines hosted on spoofed domains without verifying on the official publication homepage.`
    : urlMetrics.is_accredited_domain
      ? `Domain "${urlMetrics.hostname}" matches an accredited news wire or institutional registry (${urlMetrics.domain_category}). Paste the article body below or run Live Web Verification to audit the specific claim.`
      : `Domain "${urlMetrics.hostname}" is classified as "${urlMetrics.domain_category}" (${pFakePct}% structural risk). Because browsers restrict cross-origin HTML scraping, paste the article text for full linguistic analysis or run Live Web Verification.`;

  return {
    media_type: 'url',
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: pRealPct,
    suspicious_phrases: [],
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
        fake_probability: pFakePct,
        summary: urlMetrics.typosquat_target
          ? `Lookalike match: ${urlMetrics.typosquat_target}`
          : urlMetrics.domain_category,
      },
      {
        name: 'URL Slug & Transport Inspection',
        weight: 0.4,
        fake_probability: Math.min(95, Math.max(10, urlMetrics.slug_sensationalism + (urlMetrics.protocol === 'HTTPS' ? 0 : 25))),
        summary: `${urlMetrics.protocol} · TLD risk: ${urlMetrics.tld_risk} · Slug score: ${urlMetrics.slug_sensationalism}/100`,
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
// 5. BINARY IMAGE HEADER / EXIF / C2PA INSPECTOR (PURE LOGIC)
// ============================================================

export function inspectImageBinaryHeaders(bytes: Uint8Array): ImageExifInfo {
  // Scan first 64KB of file bytes for ASCII/UTF-8 metadata signatures
  const sliceLen = Math.min(bytes.length, 65536);
  let headerText = '';
  for (let i = 0; i < sliceLen; i++) {
    const b = bytes[i];
    headerText += b >= 32 && b <= 126 ? String.fromCharCode(b) : ' ';
  }

  const hasExif = /Exif/.test(headerText);
  const hasC2pa = /c2pa|jumb|contentcredentials/i.test(headerText);

  const aiMatch = headerText.match(
    /(Midjourney|Stable Diffusion|DALL-?E|ComfyUI|AUTOMATIC1111|Adobe Firefly|Imagen|Flux\.1|parameters\s+Steps:)/i
  );
  const softwareMatch = headerText.match(
    /(Adobe Photoshop|GIMP|Lightroom|Canva|Affinity Photo|Pixelmator|Snapseed|Paint\.NET|Photoshop)/i
  );
  const cameraMatch = headerText.match(
    /(Canon|NIKON|SONY|FUJIFILM|LEICA|Apple|iPhone|Google Pixel|Hasselblad|OLYMPUS|PENTAX|SAMSUNG)/i
  );

  const isAiTagged = Boolean(aiMatch);
  const softwareMarker = aiMatch ? aiMatch[1] : softwareMatch ? softwareMatch[1] : null;
  const cameraMarker = cameraMatch ? cameraMatch[1] : null;

  let notes = '';
  if (isAiTagged) {
    notes = `Embedded file header contains synthetic generation signature ("${aiMatch![1]}").`;
  } else if (hasC2pa) {
    notes = 'C2PA Content Credentials provenance manifest detected in container bytes.';
  } else if (softwareMarker) {
    notes = `Post-processing editor signature ("${softwareMarker}") detected in file headers.`;
  } else if (hasExif && cameraMarker) {
    notes = `EXIF header intact with hardware capture signature (${cameraMarker}).`;
  } else if (hasExif) {
    notes = 'EXIF metadata block present without explicit editing software flags.';
  } else {
    notes = 'No EXIF camera metadata present (common in social-media re-uploads, screenshots, or synthetic exports).';
  }

  return {
    has_exif: hasExif,
    software_marker: softwareMarker,
    camera_marker: cameraMarker,
    has_c2pa_signature: hasC2pa,
    is_ai_generator_tagged: isAiTagged,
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

  // Frame size ~50ms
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

  // 1. Silence Floor Uniformity (AI TTS & spliced audio often drops to absolute zero between words)
  const silenceFloorUniformity =
    quietFrames > 0
      ? Math.min(100, Math.round((deadSilenceFrames / quietFrames) * 100))
      : 12;

  // 2. Splice Discontinuity Detection (abrupt simultaneous jump in RMS & ZCR between adjacent frames)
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

  // 3. Spectral Smoothness / ZCR Stability Proxy (synthetic vocoders show unnaturally narrow ZCR variance during active speech)
  const activeZcr = zcrList.filter((_, idx) => rmsList[idx] > 0.02);
  let spectralFlatnessScore = 24;
  if (activeZcr.length >= 4) {
    const meanZcr = activeZcr.reduce((a, b) => a + b, 0) / activeZcr.length;
    const varZcr =
      activeZcr.reduce((a, b) => a + Math.pow(b - meanZcr, 2), 0) / activeZcr.length;
    const stdZcr = Math.sqrt(varZcr);
    const cv = meanZcr > 0.001 ? stdZcr / meanZcr : 0;
    // Authentic natural speech has wider ZCR variability (fricatives vs vowels -> cv ~ 0.55 - 1.2)
    // Monotone/synthetic vocoder tones often have unnaturally tight cv < 0.30
    spectralFlatnessScore = Math.min(100, Math.max(10, Math.round((1 - Math.min(1, cv / 0.75)) * 100)));
  }

  const clippingRatioPct = Math.round((clippedSamples / Math.max(samples.length, 1)) * 10000) / 100;

  // Downsample peaks into 64 bars for crisp waveform rendering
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
