export type ClaimType = 'text' | 'image' | 'video' | 'audio' | 'url';

export type VerdictLabel = 'Fake' | 'Misleading' | 'Real';

export type Severity = 'high' | 'medium' | 'low' | 'unverified';

export type ThreatStatus = 'debunked' | 'active' | 'unverified' | 'partly_false' | 'evolving';

export interface PlatformMetric {
  name: string;
  icon: 'twitter' | 'facebook' | 'whatsapp' | 'youtube' | 'telegram' | 'instagram' | 'reddit' | string;
  shares: number;
  reach?: number | null;
  first_seen: string;
  top_accounts?: string[];
}

export interface ExternalSource {
  org: string;
  url: string;
  verdict: string;
  published_at?: string;
}

export interface BeconAnalysisSummary {
  label: string;
  confidence: number;
  analyzed_at: string | null;
}

export interface ViralFeedItem {
  id: string;
  title: string;
  summary: string;
  full_text: string;
  claim_type: ClaimType;
  media_urls: string[];
  thumbnails: string[];
  platforms: PlatformMetric[];
  severity: Severity;
  category: string;
  status: ThreatStatus;
  becon_analysis: BeconAnalysisSummary;
  external_sources: ExternalSource[];
  first_detected: string;
  last_updated: string;
  total_shares: number;
  total_reach?: number | null;
  trending_score: number;
  is_sample_data: boolean;
}

export interface TextStats {
  word_count: number;
  sentence_count: number;
  avg_sentence_length: number;
  exclamation_marks: number;
  question_marks: number;
  uppercase_word_ratio_pct: number;
}

export interface StylometricProfile {
  lexical_entropy: number;       // Shannon entropy in bits (typical journalism: 4.5-6.5)
  type_token_ratio: number;      // Unique words / total words (0-1)
  readability_grade: number;     // Flesch-Kincaid grade estimate
  absolutist_count: number;      // "always", "never", "100%", "all", "instantly"
  hedging_count: number;         // "preliminary", "estimated", "according to", "may"
  numeric_specificity: number;   // Count of concrete figures/dates/percentages
}

export interface SubModelScore {
  name: string;
  weight: number;
  fake_probability: number; // 0-100
  summary: string;
}

export interface PropagandaTechnique {
  technique: string;
  severity: 'high' | 'medium' | 'credible';
  matches: string[];
  explanation: string;
}

export interface SuspiciousPhrase {
  phrase: string;
  category: string;
}

export interface FeatureContribution {
  term: string;
  contribution: number; // positive = pushes to Fake, negative = pushes to Real
  type?: 'unigram' | 'bigram';
}

export interface FrameAnalysisItem {
  timestamp: string;
  score: number;
  ela_score: number;
  temporal_delta: number;
  sharpness_index: number;
  label: VerdictLabel;
  thumbnail_base64: string;
}

export interface MultiSignalScores {
  lexicalSensationalism: number;   // 0-100 (Higher = more sensational)
  sourceAttribution: number;       // 0-100 (Higher = more credible, named sources)
  syntacticSobriety: number;       // 0-100 (Higher = more measured, professional grammar)
  facticityConsistency: number;    // 0-100 (Higher = more consistent with verified wire reporting)
}

export interface TextAnnotationSpan {
  text: string;
  start: number;
  end: number;
  type: 'sensational' | 'authority' | 'emotional' | 'conspiracy' | 'absolutist' | 'credible_attribution';
  label: string;
  description: string;
}

export interface ImageExifInfo {
  has_exif: boolean;
  software_marker: string | null;
  camera_marker: string | null;
  has_c2pa_signature: boolean;
  is_ai_generator_tagged: boolean;
  notes: string;
}

export interface ImageForensicMetrics {
  ela_score: number;           // 0-100
  noise_variance_score: number; // 0-100 (Laplacian PRNU residual inconsistency)
  chromatic_score: number;     // 0-100 (R-G / B-G edge dispersion mismatch)
  blockiness_score: number;    // 0-100 (8x8 JPEG double-compression grid anomaly)
  exif_risk_score: number;     // 0-100
  hotspot_quadrant: string;    // e.g., "Top-Right", "Center", "Uniform"
}

export interface AudioForensicMetrics {
  duration_seconds: number;
  sample_rate: number;
  channels: number;
  spectral_flatness_score: number;   // 0-100 (higher = unusually synthetic/smooth spectrum)
  silence_floor_uniformity: number;  // 0-100 (digital zero-noise floor suggests TTS/splicing)
  splice_discontinuity_score: number;// 0-100 (abrupt RMS / ZCR jumps)
  clipping_ratio_pct: number;
  waveform_peaks: number[];          // Normalized 0..1 array for waveform visualization
  anomaly_segments: Array<{ timestamp: string; reason: string; severity: 'high' | 'medium' }>;
}

export interface UrlForensicMetrics {
  hostname: string;
  protocol: string;
  tld_risk: 'low' | 'elevated' | 'high';
  typosquat_target: string | null;
  is_accredited_domain: boolean;
  domain_category: 'Accredited Wire / Institutional' | 'Satire / Known Parody' | 'Flagged Clickbait / Lookalike' | 'Unclassified Independent Domain';
  slug_sensationalism: number; // 0-100
  risk_factors: string[];
  credibility_factors: string[];
}

export interface VerificationResourceLink {
  name: string;
  category: 'Fact-Check Registry' | 'OSINT Tool' | 'Provenance Standard' | 'Academic Reference';
  description: string;
  url: string;
}

export interface DeepStudyReport {
  media_type: ClaimType;
  headline_takeaway: string;
  forensic_mechanism: string;
  common_deception_vectors: string[];
  authenticity_markers: string[];
  verification_checklist: Array<{
    id: string;
    step: string;
    detail: string;
  }>;
  resources: VerificationResourceLink[];
}

export interface WebVerificationResult {
  summary: string;
  assessment: string;
  sources: Array<{ title: string; url: string }>;
  verified_at: string;
}

export interface AnalysisResult {
  media_type: ClaimType;
  label: VerdictLabel;
  confidence: number;
  probability_fake: number;
  probability_real: number;
  suspicious_phrases: SuspiciousPhrase[];
  text_stats: TextStats;
  stylometrics?: StylometricProfile;
  sub_models?: SubModelScore[];
  propaganda_techniques?: PropagandaTechnique[];
  explanation: string;
  top_features: FeatureContribution[];
  processing_time_ms: number;
  active_benchmark?: string;

  // Multi-signal and in-text annotations
  multi_signal?: MultiSignalScores;
  annotated_spans?: TextAnnotationSpan[];

  // Deep Study & Resources tailored to this analysis
  deep_study: DeepStudyReport;

  // URL extraction info
  extraction?: {
    title?: string;
    author?: string;
    published?: string;
    source_domain?: string;
  };
  url_forensics?: UrlForensicMetrics;

  // Image specific
  visual_score?: number;
  text_score?: number | null;
  has_ocr_text?: boolean;
  ocr_text?: string | null;
  ocr_available?: boolean;
  forensic_findings?: string[];
  heatmap_base64?: string;
  image_metrics?: ImageForensicMetrics;
  image_exif?: ImageExifInfo;
  image_metadata?: {
    width: number;
    height: number;
    format: string;
    size_kb: number;
  };

  // Video specific
  frame_analysis?: {
    total_frames_analyzed: number;
    flagged_frames: number;
    frames: FrameAnalysisItem[];
    avg_score: number;
    max_score: number;
    temporal_instability_score: number;
    avg_sharpness_variance: number;
  };
  audio_analysis?: {
    has_speech: boolean;
    transcription?: string;
    transcription_length?: number;
    text_score?: number;
    text_label?: string;
    unavailable_reason?: string;
  };
  fusion_weights?: {
    frame: number;
    temporal: number;
    meta: number;
  };
  video_metadata?: {
    duration_seconds: number;
    width: number;
    height: number;
  };

  // Audio specific
  audio_forensics?: AudioForensicMetrics;
}

export interface FeedStats {
  active_threats: number;
  debunked_today: number;
  total_shares_today: number;
  detection_rate: number;
}

export interface ModelMetadata {
  model_type: string;
  accuracy_on_holdout: number;
  training_examples: number;
  vocabulary_size: number;
  trained_at: string;
  version: string;
}

export interface FeedbackSubmission {
  id: string;
  timestamp: string;
  correct: boolean;
  input_mode: ClaimType;
  predicted_label: string;
  notes: string;
}

export interface LiveNewsItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  source: string;
  source_category: 'Global Wire' | 'Public Media' | 'Fact-Check Desk' | 'World Desk';
  published_at: string;
  pre_scan_label: VerdictLabel;
  pre_scan_risk_pct: number;
  domain_verified: boolean;
}

export interface LiveNewsResponse {
  items: LiveNewsItem[];
  fetched_at: string;
  active_sources: string[];
  cached: boolean;
}

