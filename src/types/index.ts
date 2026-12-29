export type ClaimType = 'text' | 'image' | 'video' | 'audio' | 'url';

export type UiLanguage = 'en' | 'hi' | 'mr';

/**
 * Becon AI 2.0 evidence-based verdict labels (replaces simplistic Fake / Real / Misleading).
 */
export type VerdictLabel =
  | 'Origin confirmed'
  | 'Likely AI-generated'
  | 'Claim contradicted'
  | 'Claim supported'
  | 'Not enough evidence';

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
  lexical_entropy: number;
  type_token_ratio: number;
  readability_grade: number;
  absolutist_count: number;
  hedging_count: number;
  numeric_specificity: number;
}

export interface SubModelScore {
  name: string;
  weight: number;
  signal_score: number; // 0-100 elevated risk / anomaly signal
  /** @deprecated alias kept for backward compatibility */
  fake_probability: number;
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
  contribution: number;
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
  lexicalSensationalism: number;
  sourceAttribution: number;
  syntacticSobriety: number;
  facticityConsistency: number;
}

export interface TextAnnotationSpan {
  text: string;
  start: number;
  end: number;
  type: 'sensational' | 'authority' | 'emotional' | 'conspiracy' | 'absolutist' | 'credible_attribution';
  label: string;
  description: string;
}

export type C2paOriginClaim =
  | 'trusted_capture'
  | 'ai_generated'
  | 'ai_edited'
  | 'unsigned_or_unverified'
  | 'none';

export interface ImageExifInfo {
  has_exif: boolean;
  software_marker: string | null;
  camera_marker: string | null;
  has_c2pa_signature: boolean;
  c2pa_origin: C2paOriginClaim;
  c2pa_issuer: string | null;
  c2pa_actions: string[];
  c2pa_signature_valid: boolean;
  is_ai_generator_tagged: boolean;
  ai_generator_name: string | null;
  watermark_hint: string | null;
  notes: string;
}

export interface ImageForensicMetrics {
  ela_score: number;
  noise_variance_score: number;
  chromatic_score: number;
  blockiness_score: number;
  exif_risk_score: number;
  hotspot_quadrant: string;
}

export interface AudioForensicMetrics {
  duration_seconds: number;
  sample_rate: number;
  channels: number;
  spectral_flatness_score: number;
  silence_floor_uniformity: number;
  splice_discontinuity_score: number;
  clipping_ratio_pct: number;
  waveform_peaks: number[];
  anomaly_segments: Array<{ timestamp: string; reason: string; severity: 'high' | 'medium' }>;
}

export interface UrlForensicMetrics {
  hostname: string;
  protocol: string;
  tld_risk: 'low' | 'elevated' | 'high';
  typosquat_target: string | null;
  is_accredited_domain: boolean;
  domain_category:
    | 'Accredited Wire / Institutional'
    | 'Satire / Known Parody'
    | 'Flagged Clickbait / Lookalike'
    | 'Unclassified Independent Domain';
  slug_sensationalism: number;
  risk_factors: string[];
  credibility_factors: string[];
}

export type ScamCategory =
  | 'digital_arrest'
  | 'phishing_kyc'
  | 'fake_investment'
  | 'fake_job'
  | 'payment_screenshot';

export interface ScamMatch {
  category: ScamCategory;
  title: string;
  severity: 'high' | 'medium';
  matched_signals: string[];
  safe_next_step: string;
  bank_reminder?: boolean;
}

export interface ScamShieldResult {
  flagged: boolean;
  highest_severity: 'none' | 'medium' | 'high';
  matches: ScamMatch[];
  primary_safe_step: string | null;
  is_payment_screenshot: boolean;
}

export interface DualQuestionAssessment {
  ai_media_question: {
    status: 'Origin confirmed' | 'Likely AI-generated' | 'Not enough evidence' | 'Not applicable';
    summary: string;
  };
  claim_truth_question: {
    status: 'Claim supported' | 'Claim contradicted' | 'Not enough evidence';
    summary: string;
  };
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

export interface AtomicClaimEvidence {
  claim: string;
  status: 'Claim supported' | 'Claim contradicted' | 'Not enough evidence';
  supporting: string[];
  contradicting: string[];
}

export interface WebVerificationResult {
  summary: string;
  assessment: string;
  verdict_label: 'Claim supported' | 'Claim contradicted' | 'Not enough evidence';
  extracted_claims: AtomicClaimEvidence[];
  supporting_points: string[];
  contradicting_points: string[];
  fact_check_matches: Array<{
    publisher: string;
    claim_text: string;
    rating: string;
    url: string;
  }>;
  sources: Array<{ title: string; url: string }>;
  verified_at: string;
  cached?: boolean;
}

export interface ExtractedArticlePayload {
  url: string;
  final_url: string;
  hostname: string;
  title: string;
  author?: string;
  published?: string;
  excerpt: string;
  word_count: number;
  fetched_at: string;
}

export interface ScreenshotOcrResult {
  extracted_text: string;
  detected_language: string;
  platform_hint: string;
  is_payment_receipt: boolean;
  visual_notes: string;
}

export interface ShareableReportCard {
  slug: string;
  created_at: string;
  media_type: ClaimType;
  verdict: VerdictLabel;
  dual_assessment: DualQuestionAssessment;
  top_reasons: string[];
  next_step: string;
  excerpt_preview: string;
  scam_category?: string;
  sources: Array<{ title: string; url: string }>;
}

export interface ReviewQueueItem {
  id: string;
  timestamp: string;
  correct: boolean;
  input_mode: ClaimType;
  predicted_label: string;
  notes: string;
  excerpt_preview?: string;
  status: 'open' | 'reviewed';
}

export interface AnalysisResult {
  media_type: ClaimType;
  label: VerdictLabel;
  dual_assessment: DualQuestionAssessment;
  top_reasons: string[];
  what_to_do_next: string[];
  confidence: number;
  /** Style / forensic anomaly index (0-100); explicitly not truth probability */
  probability_fake: number;
  probability_real: number;
  suspicious_phrases: SuspiciousPhrase[];
  text_stats: TextStats;
  stylometrics?: StylometricProfile;
  sub_models?: SubModelScore[];
  propaganda_techniques?: PropagandaTechnique[];
  scam_shield?: ScamShieldResult;
  explanation: string;
  top_features: FeatureContribution[];
  processing_time_ms: number;
  active_benchmark?: string;
  detected_language?: 'en' | 'hi' | 'mr' | 'mixed';
  ai_text_notice?: string;

  multi_signal?: MultiSignalScores;
  annotated_spans?: TextAnnotationSpan[];
  deep_study: DeepStudyReport;

  extraction?: {
    title?: string;
    author?: string;
    published?: string;
    source_domain?: string;
    article_fetched?: boolean;
  };
  url_forensics?: UrlForensicMetrics;

  visual_score?: number;
  text_score?: number | null;
  has_ocr_text?: boolean;
  ocr_text?: string | null;
  extracted_ocr_text?: string;
  is_payment_receipt?: boolean;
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
  evaluation_scope: string;
  rule_and_term_count: number;
  updated_at: string;
  version: string;
}

export interface FeedbackSubmission {
  id: string;
  timestamp: string;
  correct: boolean;
  input_mode: ClaimType;
  predicted_label: string;
  notes: string;
  excerpt_preview?: string;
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
