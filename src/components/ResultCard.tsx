import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Globe,
  HelpCircle,
  Loader2,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  AnalysisResult,
  ClaimType,
  UiLanguage,
  VerdictLabel,
  WebVerificationResult,
} from '../types';
import { UI_TRANSLATIONS } from '../i18n/translations';
import { DeepStudyPanel } from './DeepStudyPanel';

interface ResultCardProps {
  result: AnalysisResult;
  lang: UiLanguage;
  originalText: string;
  imagePreviewUrl: string | null;
  webResult: WebVerificationResult | null;
  webLoading: boolean;
  webError: string | null;
  uploadConsent: boolean;
  onRequestWebCheck: () => void;
  onCreateShareCard: () => void;
  sharingCard: boolean;
  onOpenStudyGuide: (mediaType: ClaimType) => void;
  onSubmitReview: (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: VerdictLabel;
    notes: string;
    excerpt: string;
  }) => Promise<void> | void;
}

function getVerdictTheme(label: VerdictLabel): {
  seal: string;
  badge: string;
  accent: string;
  icon: 'shield' | 'ai' | 'warn' | 'uncertain';
} {
  switch (label) {
    case 'Origin confirmed':
    case 'Claim supported':
      return {
        seal: 'border-emerald-400/70 bg-emerald-950/30 text-emerald-300',
        badge: 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40',
        accent: 'text-emerald-300',
        icon: 'shield',
      };
    case 'Likely AI-generated':
      return {
        seal: 'border-violet-400/70 bg-violet-950/35 text-violet-300',
        badge: 'bg-violet-950/50 text-violet-300 border-violet-500/40',
        accent: 'text-violet-300',
        icon: 'ai',
      };
    case 'Claim contradicted':
      return {
        seal: 'border-rose-400/70 bg-rose-950/35 text-rose-300',
        badge: 'bg-rose-950/50 text-rose-300 border-rose-500/40',
        accent: 'text-rose-300',
        icon: 'warn',
      };
    default:
      return {
        seal: 'border-amber-400/70 bg-amber-950/30 text-amber-300',
        badge: 'bg-amber-950/50 text-amber-300 border-amber-500/40',
        accent: 'text-amber-300',
        icon: 'uncertain',
      };
  }
}

export const ResultCard: React.FC<ResultCardProps> = ({
  result,
  lang,
  originalText,
  imagePreviewUrl,
  webResult,
  webLoading,
  webError,
  uploadConsent,
  onRequestWebCheck,
  onCreateShareCard,
  sharingCard,
  onOpenStudyGuide,
  onSubmitReview,
}) => {
  const t = UI_TRANSLATIONS[lang];
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [heatmapOpacity, setHeatmapOpacity] = useState(55);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [disputeMode, setDisputeMode] = useState(false);

  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);

  // If live web verification produced a definitive evidence verdict and current verdict was Not enough evidence,
  // elevate the displayed claim verdict transparently!
  const effectiveLabel: VerdictLabel =
    webResult?.verdict_label &&
    webResult.verdict_label !== 'Not enough evidence' &&
    result.label === 'Not enough evidence'
      ? webResult.verdict_label
      : result.label;

  const theme = getVerdictTheme(effectiveLabel);
  const verdictTitle = t.verdictLabels[effectiveLabel];
  const verdictSubtitle = t.verdictSubtitles[effectiveLabel];

  useEffect(() => {
    setFeedbackSent(false);
    setDisputeMode(false);
    setFeedbackNote('');
  }, [result]);

  // Draw crisp audio waveform canvas when Details on Demand opens for audio
  useEffect(() => {
    if (!detailsOpen || !result.audio_forensics || !waveformCanvasRef.current) return;
    const canvas = waveformCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width));
    const h = 112;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#080d1a';
    ctx.fillRect(0, 0, w, h);

    const peaks = result.audio_forensics.waveform_peaks;
    const barW = w / Math.max(1, peaks.length);
    const midY = h / 2;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    peaks.forEach((amp, i) => {
      const barH = Math.max(2, amp * (h * 0.84));
      ctx.fillStyle = amp < 0.02 ? '#fbbf24' : '#38bdf8';
      ctx.fillRect(i * barW + 0.5, midY - barH / 2, Math.max(1.5, barW - 1.2), barH);
    });
  }, [detailsOpen, result.audio_forensics]);

  const handleCopyQuickSummary = async () => {
    const lines = [
      `Becon AI 2.0 Verification — ${verdictTitle}`,
      `1. AI / Media Origin: ${result.dual_assessment.ai_media_question.summary}`,
      `2. Is the claim true?: ${webResult?.summary || result.dual_assessment.claim_truth_question.summary}`,
      `Top reasons:\n${result.top_reasons.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
      `What to do next:\n${result.what_to_do_next.map((s) => `- ${s}`).join('\n')}`,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const handleExportTxt = () => {
    const report = [
      'BECON AI 2.0 — VERIFICATION REPORT',
      `Verdict: ${effectiveLabel}`,
      `Media Type: ${result.media_type.toUpperCase()}`,
      `Processed: ${new Date().toISOString()} (${result.processing_time_ms}ms)`,
      '',
      `1. ${t.q1Text}`,
      result.dual_assessment.ai_media_question.summary,
      '',
      `2. ${t.q2Text}`,
      webResult?.summary || result.dual_assessment.claim_truth_question.summary,
      '',
      'THREE STRONGEST REASONS:',
      ...result.top_reasons.map((r, i) => `${i + 1}. ${r}`),
      '',
      'WHAT TO DO NEXT:',
      ...result.what_to_do_next.map((s, i) => `${i + 1}. ${s}`),
      ...(webResult?.sources?.length
        ? ['', 'CITED SOURCES:', ...webResult.sources.map((s) => `- ${s.title}: ${s.url}`)]
        : []),
    ].join('\n');

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `becon-ai-report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendFeedback = async (correct: boolean) => {
    setFeedbackSubmitting(true);
    try {
      await onSubmitReview({
        correct,
        input_mode: result.media_type,
        predicted_label: effectiveLabel,
        notes: feedbackNote.trim() || (correct ? 'Confirmed accurate by reviewer' : 'Flagged for human review'),
        excerpt: (result.extracted_ocr_text || originalText || result.explanation).slice(0, 260),
      });
      setFeedbackSent(true);
      setDisputeMode(false);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const effectiveClaimAnswer = webResult?.summary || result.dual_assessment.claim_truth_question.summary;

  return (
    <section
      aria-label="Verification result card"
      className="dossier-calm fade-in-panel mt-7 scroll-mt-24 rounded-xl p-5 sm:p-6"
    >
      {/* 1. RESULT CARD FIRST: Single Clear Label + Calm Header */}
      <div className="flex flex-col gap-5 border-b border-slate-800 pb-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Becon AI 2.0 · {result.media_type.toUpperCase()} Verification · {result.processing_time_ms}ms
            {result.detected_language ? ` · ${result.detected_language.toUpperCase()}` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div className={`verdict-seal ${theme.seal}`}>
              <span className="flex items-center gap-2 font-editorial text-lg font-bold sm:text-xl">
                {theme.icon === 'shield' && <ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                {theme.icon === 'ai' && <Sparkles className="h-5 w-5" aria-hidden="true" />}
                {theme.icon === 'warn' && <AlertTriangle className="h-5 w-5" aria-hidden="true" />}
                {theme.icon === 'uncertain' && <HelpCircle className="h-5 w-5" aria-hidden="true" />}
                <span>{verdictTitle}</span>
              </span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-300">
              {verdictSubtitle}
            </p>
          </div>
        </div>

        {/* Large, mobile-friendly Share & Copy buttons right on the Result Card */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCreateShareCard}
            disabled={sharingCard}
            className="btn-tactile btn-primary-sheen inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
          >
            {sharingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
            <span>{t.shareReportCard}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyQuickSummary}
            className="btn-tactile btn-ghost-glow inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportTxt}
            aria-label="Download text report"
            className="btn-tactile btn-ghost-glow inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">.txt</span>
          </button>
        </div>
      </div>

      {/* 2. SCAM SHIELD BANNER (Priority Safety Alert when triggered or Payment Receipt) */}
      {(result.scam_shield?.flagged || result.is_payment_receipt) && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-500/45 bg-rose-950/30 p-4 text-slate-100"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-editorial text-sm font-bold text-rose-200">
                  {t.scamShieldAlert}: {result.scam_shield?.matches[0]?.title || 'Payment Screenshot Warning'}
                </h3>
              </div>
              {result.scam_shield?.matches[0]?.matched_signals?.length ? (
                <p className="mt-1 text-xs leading-relaxed text-rose-100/90">
                  Matched signals: {result.scam_shield.matches[0].matched_signals.join(' · ')}
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-rose-100/90">
                  Payment confirmation screenshots are trivial to fake with editing apps.
                </p>
              )}

              {(result.scam_shield?.is_payment_screenshot || result.is_payment_receipt) && (
                <p className="mt-2 rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-200">
                  {t.paymentRuleBanner}
                </p>
              )}

              {result.scam_shield?.matches && result.scam_shield.matches.length > 0 && (
                <ul className="mt-2.5 space-y-1 text-xs text-slate-200">
                  {result.scam_shield.matches.map((m, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono-tabular text-rose-300">→</span>
                      <span>{m.safe_next_step}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. TWO SEPARATE QUESTIONS (Core Mission of Becon AI 2.0) */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-sky-400">
              {t.q1Label}
            </p>
            <span className="font-mono-tabular text-[11px] text-slate-400">
              {result.dual_assessment.ai_media_question.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{t.q1Text}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-100">
            {result.dual_assessment.ai_media_question.summary}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              {t.q2Label}
            </p>
            <span className="font-mono-tabular text-[11px] text-slate-400">
              {webResult?.verdict_label || result.dual_assessment.claim_truth_question.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{t.q2Text}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-100">{effectiveClaimAnswer}</p>
        </div>
      </div>

      {/* 4. THREE STRONGEST REASONS & WHAT TO DO NEXT */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
          <h3 className="font-editorial text-sm font-bold text-slate-50">{t.topReasonsHeading}</h3>
          <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
            {result.top_reasons.slice(0, 3).map((reason, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="font-mono-tabular font-semibold text-sky-400">{idx + 1}.</span>
                <span>{reason}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
          <h3 className="font-editorial text-sm font-bold text-slate-50">{t.whatToDoNextHeading}</h3>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
            {result.what_to_do_next.slice(0, 4).map((step, idx) => (
              <li key={idx} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 5. LIVE EVIDENCE CLAIM CHECK BAR (Step 3: Sources) */}
      <div className="mt-5 rounded-xl border border-slate-800 bg-[#0b1120] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-editorial text-sm font-bold text-slate-100">
              <Globe className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>Evidence-Based Claim Check (Web &amp; Fact-Check Registry)</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Extracts checkable claims and compares supporting vs. contradicting sources. Only retrieved sources are cited.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestWebCheck}
            disabled={webLoading || !uploadConsent}
            className="btn-tactile btn-primary-sheen inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-white disabled:opacity-50"
          >
            {webLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking Sources...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>{webResult ? 'Re-Run Evidence Check' : t.runEvidenceCheck}</span>
              </>
            )}
          </button>
        </div>

        {!uploadConsent && (
          <p className="mt-2 text-[11px] text-amber-300">
            Enable the server consent checkbox above the input box to send this claim for live web evidence checking.
          </p>
        )}

        {webError && (
          <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
            {webError}
          </p>
        )}

        {webResult && (
          <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-editorial text-sm font-bold text-white">
                {webResult.assessment}
              </span>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {webResult.cached ? 'Cached result · ' : ''}
                Checked {new Date(webResult.verified_at).toLocaleTimeString()}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-200">{webResult.summary}</p>

            {/* Supporting vs Contradicting evidence columns */}
            {(webResult.supporting_points?.length || webResult.contradicting_points?.length) ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3">
                  <p className="font-mono-tabular text-[11px] font-semibold text-emerald-300">
                    What Supports It
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                    {(webResult.supporting_points?.length
                      ? webResult.supporting_points
                      : ['No independent supporting evidence retrieved.']
                    ).map((pt, i) => (
                      <li key={i}>• {pt}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-3">
                  <p className="font-mono-tabular text-[11px] font-semibold text-rose-300">
                    What Contradicts It
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                    {(webResult.contradicting_points?.length
                      ? webResult.contradicting_points
                      : ['No direct contradiction found in retrieved sources.']
                    ).map((pt, i) => (
                      <li key={i}>• {pt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {/* Atomic claims breakdown */}
            {webResult.extracted_claims && webResult.extracted_claims.length > 0 && (
              <div className="space-y-2">
                <p className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                  Atomic Claims Extracted
                </p>
                {webResult.extracted_claims.map((ac, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-100">{ac.claim}</span>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold uppercase ${
                          ac.status === 'Claim supported'
                            ? 'text-emerald-300'
                            : ac.status === 'Claim contradicted'
                              ? 'text-rose-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {ac.status}
                      </span>
                    </div>
                    {ac.supporting.length > 0 && (
                      <p className="mt-1 text-emerald-300/90">Supports: {ac.supporting.join('; ')}</p>
                    )}
                    {ac.contradicting.length > 0 && (
                      <p className="mt-1 text-rose-300/90">Contradicts: {ac.contradicting.join('; ')}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Cited Sources ONLY */}
            {webResult.sources.length > 0 && (
              <div>
                <p className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                  Retrieved Cited Sources ({webResult.sources.length})
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {webResult.sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-glow inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-sky-300 hover:text-sky-200"
                    >
                      <span className="max-w-[230px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. DETAILS ON DEMAND TOGGLE (Heatmap, Video Timeline, Audio Waveform, Style Signals, Study Guide) */}
      <div className="mt-5 border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          aria-expanded={detailsOpen}
          className="btn-tactile btn-ghost-glow flex min-h-[44px] w-full items-center justify-between rounded-lg border border-slate-700/90 bg-[#0d1526] px-4 py-2.5 text-left text-xs font-semibold text-slate-100"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{detailsOpen ? t.hideDetails : t.detailsOnDemand}</span>
            <span className="font-mono-tabular text-[11px] font-normal text-slate-400">
              Provenance · Heatmaps · Sources · Study Guide
            </span>
          </span>
          {detailsOpen ? <ChevronUp className="h-4 w-4 shrink-0 text-sky-400" /> : <ChevronDown className="h-4 w-4 shrink-0 text-sky-400" />}
        </button>

        {detailsOpen && (
          <div className="fade-in-panel mt-4 space-y-5">
            {/* Image Provenance + Reverse Image Search + ELA Heatmap */}
            {result.media_type === 'image' && result.image_exif && (
              <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0b1120] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-editorial text-sm font-bold text-slate-100">
                      Content Credentials (C2PA) &amp; Reverse Image Search
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {result.image_exif.notes}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="https://lens.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-glow inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-sky-300"
                    >
                      <span>Google Lens</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://tineye.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-glow inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-sky-300"
                    >
                      <span>TinEye</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://yandex.com/images/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-glow inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-sky-300"
                    >
                      <span>Yandex Images</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {imagePreviewUrl && result.heatmap_base64 && (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                        <span>ELA Overlay (Supporting Visual Clue)</span>
                        <label className="flex items-center gap-2 font-mono-tabular">
                          <span>{heatmapOpacity}%</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={heatmapOpacity}
                            onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                            className="w-24 accent-sky-400"
                          />
                        </label>
                      </div>
                      <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                        <img
                          src={imagePreviewUrl}
                          alt="Submitted image preview"
                          className="max-h-72 w-full object-contain"
                        />
                        <img
                          src={result.heatmap_base64}
                          alt="Error Level Analysis overlay"
                          style={{ opacity: heatmapOpacity / 100 }}
                          className="pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-screen"
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <p className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                        Supporting Pixel Clues (Not Standalone Proof)
                      </p>
                      {result.sub_models?.map((m) => (
                        <div key={m.name} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                          <div className="flex justify-between font-mono-tabular">
                            <span className="font-semibold text-slate-200">{m.name}</span>
                            <span className="text-sky-300">{m.fake_probability}%</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">{m.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.extracted_ocr_text && (
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                    <p className="font-mono-tabular text-[11px] font-semibold text-sky-400">
                      Extracted Screenshot Text (OCR)
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                      {result.extracted_ocr_text}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Video Keyframe Timeline */}
            {result.media_type === 'video' && result.frame_analysis && (
              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b1120] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-editorial text-sm font-bold text-slate-100">
                    Extracted Keyframes ({result.frame_analysis.total_frames_analyzed}) — Supporting Timeline Clues
                  </h4>
                  <a
                    href="https://tineye.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost-glow inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-sky-300"
                  >
                    <span>Reverse Search Keyframes (TinEye)</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {result.frame_analysis.frames.map((frame, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/70"
                    >
                      <img
                        src={frame.thumbnail_base64}
                        alt={`Video keyframe at ${frame.timestamp}`}
                        className="aspect-video w-full object-cover"
                      />
                      <div className="p-2 font-mono-tabular text-[11px]">
                        <div className="flex justify-between text-slate-200">
                          <span>{frame.timestamp}</span>
                          <span>ELA {frame.ela_score}%</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400">
                          Jump {frame.temporal_delta}% · Sharp {frame.sharpness_index}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Audio Waveform & DSP Clues */}
            {result.media_type === 'audio' && result.audio_forensics && (
              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b1120] p-4">
                <h4 className="font-editorial text-sm font-bold text-slate-100">
                  Audio Waveform &amp; Acoustic Supporting Clues
                </h4>
                <canvas
                  ref={waveformCanvasRef}
                  className="h-28 w-full rounded-lg border border-slate-800"
                />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono-tabular text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Silence Uniformity</span>
                    <div className="mt-1 text-base font-bold text-sky-300">
                      {result.audio_forensics.silence_floor_uniformity}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Splice Jump</span>
                    <div className="mt-1 text-base font-bold text-amber-300">
                      {result.audio_forensics.splice_discontinuity_score}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Spectral Smoothness</span>
                    <div className="mt-1 text-base font-bold text-violet-300">
                      {result.audio_forensics.spectral_flatness_score}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Duration / Rate</span>
                    <div className="mt-1 text-base font-bold text-slate-100">
                      {result.audio_forensics.duration_seconds}s
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* URL Structural Audit */}
            {result.url_forensics && (
              <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 text-xs">
                <h4 className="font-editorial text-sm font-bold text-slate-100">
                  Domain &amp; URL Pedigree Audit
                </h4>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono-tabular">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Hostname</span>
                    <div className="mt-0.5 truncate font-semibold text-slate-100">
                      {result.url_forensics.hostname}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Category</span>
                    <div className="mt-0.5 font-semibold text-sky-300">
                      {result.url_forensics.domain_category}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <span className="text-slate-400">Protocol</span>
                    <div className="mt-0.5 font-semibold text-slate-100">
                      {result.url_forensics.protocol.toUpperCase()}
                    </div>
                  </div>
                </div>
                {result.url_forensics.risk_factors.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-rose-300">
                    {result.url_forensics.risk_factors.map((flag, i) => (
                      <li key={i}>• {flag}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Style Signals (Honest framing — never an AI-written text accusation!) */}
            {result.sub_models && (result.media_type === 'text' || result.media_type === 'url') && (
              <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-editorial text-sm font-bold text-slate-100">
                    Style Signals (Writing Tone Only — Not Proof of Truth)
                  </h4>
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    AI-written text: No verdict
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Style signals highlight urgency, manipulation framing, and attribution cues. A calm, polite lie can still pass style checks — rely on the Live Evidence Claim Check above for factual truth.
                </p>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {result.sub_models.map((sub) => (
                    <div
                      key={sub.name}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"
                    >
                      <div className="flex items-center justify-between font-mono-tabular text-xs">
                        <span className="font-semibold text-slate-200">{sub.name}</span>
                        <span className="text-sky-300">{sub.signal_score}%</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{sub.summary}</p>
                    </div>
                  ))}
                </div>

                {result.annotated_spans && result.annotated_spans.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs">
                    <p className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                      Highlighted Rhetorical &amp; Attribution Cues
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.annotated_spans.map((span, i) => {
                        const isCredible = span.type === 'credible_attribution';
                        return (
                          <span
                            key={i}
                            title={span.description}
                            className={`rounded-md border px-2 py-1 ${
                              isCredible
                                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                                : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                            }`}
                          >
                            <strong>"{span.text}"</strong>{' '}
                            <span className="opacity-75">({span.label})</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Contextual Deep Study Panel */}
            {result.deep_study && (
              <DeepStudyPanel
                report={result.deep_study}
                mediaType={result.media_type}
                onOpenFullStudyHub={onOpenStudyGuide}
              />
            )}

            {/* Human Review Queue / Dispute Result */}
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="flex items-center gap-1.5 font-editorial text-sm font-bold text-slate-100">
                    <Flag className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    <span>Human Review Queue — Was this verdict helpful?</span>
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Disputed verdicts enter the Human Review Queue in the Live Wire &amp; Queue tab.
                  </p>
                </div>

                {feedbackSent ? (
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-400">
                    Recorded in Human Review Queue
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={feedbackSubmitting}
                      onClick={() => void handleSendFeedback(true)}
                      className="btn-tactile btn-ghost-glow min-h-[38px] rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                    >
                      Yes, Accurate
                    </button>
                    <button
                      type="button"
                      disabled={feedbackSubmitting}
                      onClick={() => setDisputeMode((v) => !v)}
                      className="btn-tactile btn-ghost-glow min-h-[38px] rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 text-xs font-semibold text-amber-200"
                    >
                      Dispute / Send to Review
                    </button>
                  </div>
                )}
              </div>

              {disputeMode && !feedbackSent && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="Add context or a primary source link for human reviewers..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    disabled={feedbackSubmitting}
                    onClick={() => void handleSendFeedback(false)}
                    className="btn-tactile inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Submit Dispute
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
