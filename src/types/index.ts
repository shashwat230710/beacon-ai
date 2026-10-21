export type ClaimType = 'text' | 'image' | 'video' | 'url';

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

export interface SuspiciousPhrase {
  phrase: string;
  category: string;
}

export interface FeatureContribution {
  term: string;
  contribution: number; // positive = pushes to Fake, negative = pushes to Real
}

export interface FrameAnalysisItem {
  timestamp: string;
  score: number;
  label: string;
  thumbnail_base64: string;
}

export interface MultiSignalScores {
  lexicalSensationalism: number;   // 0-100 (Higher = more sensational)
  sourceAttribution: number;       // 0-100 (Higher = more credible, named sources)
  syntacticSobriety: number;       // 0-100 (Higher = more measured, professional grammar)
  facticityConsistency: number;   // 0-100 (Higher = more consistent with fact wire)
}

export interface TextAnnotationSpan {
  text: string;
  start: number;
  end: number;
  type: 'sensational' | 'authority' | 'emotional' | 'credible_attribution';
  label: string;
  description: string;
}

export interface AnalysisResult {
  label: 'Fake' | 'Real';
  confidence: number;
  probability_fake: number;
  probability_real: number;
  suspicious_phrases: SuspiciousPhrase[];
  text_stats: TextStats;
  explanation: string;
  top_features: FeatureContribution[];
  processing_time_ms: number;
  active_benchmark?: string;

  // Multi-signal and in-text annotations
  multi_signal?: MultiSignalScores;
  annotated_spans?: TextAnnotationSpan[];

  // URL extraction info
  extraction?: {
    title?: string;
    author?: string;
    published?: string;
    source_domain?: string;
  };

  // Image specific
  visual_score?: number;
  text_score?: number | null;
  has_ocr_text?: boolean;
  ocr_text?: string | null;
  ocr_available?: boolean;
  forensic_findings?: string[];
  heatmap_base64?: string;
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
    audio: number;
    meta: number;
  };
  video_metadata?: {
    duration_seconds: number;
    width: number;
    height: number;
  };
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
