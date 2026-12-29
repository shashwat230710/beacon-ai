import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  ClipboardPaste,
  FileImage,
  FileText,
  Film,
  Globe,
  Loader2,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AnalysisResult,
  ClaimType,
  ExtractedArticlePayload,
  ShareableReportCard,
  UiLanguage,
  VerdictLabel,
  WebVerificationResult,
} from '../types';
import { UI_TRANSLATIONS } from '../i18n/translations';
import {
  analyzeAudio,
  analyzeImage,
  analyzeText,
  analyzeUrl,
  analyzeVideo,
  createC2paAiImageSampleFile,
  createPaymentScreenshotSampleFile,
  createSampleWavFile,
  createSplicedImageSampleFile,
  loadAuthenticImageSampleFile,
} from '../services/analyzer';
import {
  createShareableReport,
  fetchArticleFromServer,
  ocrScreenshotOnServer,
  runLiveWebVerification,
  submitHumanReviewFeedback,
} from '../services/webVerify';
import { SAMPLE_TEXT_PRESETS } from '../data/seedData';
import pressHarborSampleImg from '../assets/images/press_harbor_sample_1797383418960.jpg';
import { ResultCard } from './ResultCard';
import { ShareReportModal } from './ShareReportModal';

interface AnalyzeTabProps {
  lang: UiLanguage;
  onChangeLang: (lang: UiLanguage) => void;
  initialText?: string;
  initialMode?: ClaimType;
  autoAnalyzeNonce?: number;
  onOpenStudyGuide: (mediaType: ClaimType) => void;
  onRecordFeedback: (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: VerdictLabel;
    notes: string;
  }) => void;
}

type PipelineStepState = 'idle' | 'active' | 'done';

const URL_ONLY_REGEX = /^(https?:\/\/[^\s]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\.[a-z]{2,}(?:\/[^\s]*)?)$/i;

function detectInputType(text: string, file: File | null): ClaimType {
  if (file) {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('audio/')) return 'audio';
  }
  const trimmed = text.trim();
  if (trimmed && !trimmed.includes(' ') && URL_ONLY_REGEX.test(trimmed)) {
    return 'url';
  }
  return 'text';
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const parts = dataUrl.split(',');
      resolve({
        base64: parts[1] || '',
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const AnalyzeTab: React.FC<AnalyzeTabProps> = ({
  lang,
  onChangeLang,
  initialText = '',
  initialMode = 'text',
  autoAnalyzeNonce = 0,
  onOpenStudyGuide,
  onRecordFeedback,
}) => {
  const t = UI_TRANSLATIONS[lang];

  const [inputText, setInputText] = useState(initialText);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [manualModeOverride, setManualModeOverride] = useState<ClaimType | null>(null);

  const [uploadConsent, setUploadConsent] = useState<boolean>(true);
  const [autoFetchArticle, setAutoFetchArticle] = useState<boolean>(true);
  const [autoScreenshotOcr, setAutoScreenshotOcr] = useState<boolean>(true);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractedArticle, setExtractedArticle] = useState<ExtractedArticlePayload | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webResult, setWebResult] = useState<WebVerificationResult | null>(null);

  const [sharingCard, setSharingCard] = useState(false);
  const [shareModalCard, setShareModalCard] = useState<ShareableReportCard | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [pipelineSteps, setPipelineSteps] = useState<{
    provenance: PipelineStepState;
    detectors: PipelineStepState;
    sources: PipelineStepState;
  }>({
    provenance: 'idle',
    detectors: 'idle',
    sources: 'idle',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const detectedMode: ClaimType = selectedFile
    ? detectInputType(inputText, selectedFile)
    : manualModeOverride && !inputText.trim()
      ? manualModeOverride
      : detectInputType(inputText, null);

  useEffect(() => {
    if (!selectedFile) {
      setFilePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  // Handle external injection from Live Wire / Hero / Study Hub
  useEffect(() => {
    if (initialMode && initialMode !== 'text' && !initialText) {
      setManualModeOverride(initialMode);
    }
  }, [initialMode, initialText]);

  useEffect(() => {
    if (initialText && autoAnalyzeNonce > 0) {
      setSelectedFile(null);
      setInputText(initialText);
      setManualModeOverride(null);
      void runAnalysis({ overrideText: initialText, overrideFile: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText, autoAnalyzeNonce]);

  const attachFile = (file: File) => {
    if (file.size > 45 * 1024 * 1024) {
      setErrorMsg('File exceeds the 45MB local browser analysis limit.');
      return;
    }
    setErrorMsg(null);
    setSelectedFile(file);
    setManualModeOverride(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          e.preventDefault();
          const pastedFile = new File([blob], `pasted_screenshot_${Date.now()}.png`, {
            type: blob.type || 'image/png',
          });
          attachFile(pastedFile);
          return;
        }
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      attachFile(droppedFile);
    }
  };

  const runAnalysis = async (opts?: {
    overrideText?: string;
    overrideFile?: File | null;
    hintPaymentScreenshot?: boolean;
    hintOcrText?: string;
  }) => {
    const activeText = opts?.overrideText !== undefined ? opts.overrideText : inputText;
    const activeFile = opts?.overrideFile !== undefined ? opts.overrideFile : selectedFile;
    const mode = detectInputType(activeText, activeFile);

    if (!activeFile && activeText.trim().length < 8) {
      setErrorMsg('Paste a link, forward, claim, or attach a screenshot / media file to verify.');
      return;
    }

    setErrorMsg(null);
    setWebError(null);
    setWebResult(null);
    setExtractedArticle(null);
    setIsAnalyzing(true);
    setPipelineSteps({ provenance: 'active', detectors: 'idle', sources: 'idle' });

    try {
      let analysis: AnalysisResult;

      if (mode === 'url') {
        let fetched: ExtractedArticlePayload | null = null;
        if (uploadConsent && autoFetchArticle) {
          try {
            fetched = await fetchArticleFromServer(activeText.trim());
            setExtractedArticle(fetched);
          } catch (err) {
            // Non-fatal: still run URL pedigree forensics even if target site blocks automated fetch
            setErrorMsg(
              err instanceof Error
                ? `${err.message} — Completed domain pedigree audit below.`
                : 'Target website could not be fetched; completed domain audit.'
            );
          }
        }
        setPipelineSteps({ provenance: 'done', detectors: 'active', sources: 'idle' });
        const combinedExcerpt = fetched
          ? [fetched.title, fetched.excerpt].filter(Boolean).join('. ')
          : undefined;
        analysis = await analyzeUrl(activeText.trim(), combinedExcerpt);
      } else if (mode === 'image' && activeFile) {
        let ocrText = opts?.hintOcrText || activeText.trim();
        let isPaymentReceipt = Boolean(opts?.hintPaymentScreenshot);

        if (!ocrText && uploadConsent && autoScreenshotOcr && activeFile.size <= 4_200_000) {
          try {
            const { base64, mimeType } = await fileToBase64(activeFile);
            const ocr = await ocrScreenshotOnServer({ imageBase64: base64, imageMimeType: mimeType });
            if (ocr.extracted_text) ocrText = ocr.extracted_text;
            if (ocr.is_payment_receipt) isPaymentReceipt = true;
          } catch {
            // Gracefully continue with local C2PA + visual pixel clues if OCR API key isn't configured
          }
        }

        setPipelineSteps({ provenance: 'done', detectors: 'active', sources: 'idle' });
        analysis = await analyzeImage(activeFile, {
          ocrText,
          isPaymentReceipt,
        });
      } else if (mode === 'video' && activeFile) {
        setPipelineSteps({ provenance: 'done', detectors: 'active', sources: 'idle' });
        analysis = await analyzeVideo(activeFile);
      } else if (mode === 'audio' && activeFile) {
        setPipelineSteps({ provenance: 'done', detectors: 'active', sources: 'idle' });
        analysis = await analyzeAudio(activeFile, activeText.trim() || undefined);
      } else {
        setPipelineSteps({ provenance: 'done', detectors: 'active', sources: 'idle' });
        analysis = analyzeText(activeText.trim());
      }

      setResult(analysis);
      setPipelineSteps({ provenance: 'done', detectors: 'done', sources: 'idle' });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete verification.');
      setPipelineSteps({ provenance: 'idle', detectors: 'idle', sources: 'idle' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunLiveEvidenceCheck = async () => {
    if (!result) return;
    if (!uploadConsent) {
      setWebError('Please check the consent box above before sending content to server evidence check.');
      return;
    }

    setWebLoading(true);
    setWebError(null);
    setPipelineSteps((p) => ({ ...p, sources: 'active' }));

    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      if (selectedFile && selectedFile.type.startsWith('image/') && selectedFile.size <= 4_200_000) {
        const encoded = await fileToBase64(selectedFile);
        imageBase64 = encoded.base64;
        imageMimeType = encoded.mimeType;
      }

      const contentForCheck =
        result.extracted_ocr_text ||
        (extractedArticle
          ? `${extractedArticle.title}. ${extractedArticle.excerpt}`
          : inputText.trim());

      const webRes = await runLiveWebVerification({
        mediaType: result.media_type,
        content: contentForCheck || undefined,
        url: result.media_type === 'url' ? inputText.trim() : undefined,
        imageBase64,
        imageMimeType,
      });

      setWebResult(webRes);
      setPipelineSteps({ provenance: 'done', detectors: 'done', sources: 'done' });
    } catch (err: unknown) {
      setWebError(err instanceof Error ? err.message : 'Live evidence check failed.');
      setPipelineSteps((p) => ({ ...p, sources: 'idle' }));
    } finally {
      setWebLoading(false);
    }
  };

  const handleCreateShareCard = async () => {
    if (!result) return;
    setSharingCard(true);
    const effectiveVerdict: VerdictLabel =
      webResult?.verdict_label &&
      webResult.verdict_label !== 'Not enough evidence' &&
      result.label === 'Not enough evidence'
        ? webResult.verdict_label
        : result.label;

    const payload: Omit<ShareableReportCard, 'slug' | 'created_at'> = {
      media_type: result.media_type,
      verdict: effectiveVerdict,
      dual_assessment: {
        ai_media_question: result.dual_assessment.ai_media_question,
        claim_truth_question: {
          status: webResult?.verdict_label || result.dual_assessment.claim_truth_question.status,
          summary: webResult?.summary || result.dual_assessment.claim_truth_question.summary,
        },
      },
      top_reasons: result.top_reasons.slice(0, 3),
      next_step: result.what_to_do_next[0] || '',
      excerpt_preview: (
        result.extracted_ocr_text ||
        extractedArticle?.title ||
        inputText ||
        selectedFile?.name ||
        ''
      ).slice(0, 260),
      scam_category: result.scam_shield?.flagged ? result.scam_shield.matches[0]?.title : undefined,
      sources: webResult?.sources || [],
    };

    try {
      const created = await createShareableReport(payload);
      setShareModalCard(created);
    } catch {
      // Fallback local share card if server unreachable
      setShareModalCard({
        ...payload,
        slug: `local-${Date.now().toString(36)}`,
        created_at: new Date().toISOString(),
      });
    } finally {
      setSharingCard(false);
    }
  };

  const handleSubmitReview = async (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: VerdictLabel;
    notes: string;
    excerpt: string;
  }) => {
    onRecordFeedback(feedback);
    try {
      await submitHumanReviewFeedback({
        input_mode: feedback.input_mode,
        excerpt_preview: feedback.excerpt,
        predicted_label: feedback.predicted_label,
        correct: feedback.correct,
        notes: feedback.notes,
      });
    } catch {
      // Already stored locally via onRecordFeedback
    }
  };

  // 1-Click Realistic Becon 2.0 Test Samples
  const loadTextSample = (text: string) => {
    setSelectedFile(null);
    setManualModeOverride(null);
    setInputText(text);
    void runAnalysis({ overrideText: text, overrideFile: null });
  };

  const loadSampleImage = async (variant: 'c2pa_ai' | 'leica' | 'spliced' | 'upi') => {
    setErrorMsg(null);
    setInputText('');
    try {
      let file: File;
      let hintPayment = false;
      let hintOcr: string | undefined;

      if (variant === 'c2pa_ai') {
        file = await createC2paAiImageSampleFile(pressHarborSampleImg);
      } else if (variant === 'leica') {
        file = await loadAuthenticImageSampleFile(pressHarborSampleImg);
      } else if (variant === 'upi') {
        file = await createPaymentScreenshotSampleFile();
        hintPayment = true;
        hintOcr = 'UPI Payment Successful ₹ 14,500.00 Paid to Merchant Account UTR Ref No 431298041122';
      } else {
        file = await createSplicedImageSampleFile(pressHarborSampleImg);
      }
      setSelectedFile(file);
      await runAnalysis({
        overrideText: '',
        overrideFile: file,
        hintPaymentScreenshot: hintPayment,
        hintOcrText: hintOcr,
      });
    } catch {
      setErrorMsg('Could not prepare sample image in browser.');
    }
  };

  const loadSampleAudio = async (variant: 'synthetic' | 'organic') => {
    const file = createSampleWavFile(variant);
    setInputText('');
    setSelectedFile(file);
    await runAnalysis({ overrideText: '', overrideFile: file });
  };

  const modeBadgeLabel: Record<ClaimType, string> = {
    text: 'Text / Forward',
    url: 'Web Article URL',
    image: 'Image / Screenshot',
    video: 'Video Clip',
    audio: 'Audio / Voice Note',
  };

  const ModeIcon =
    detectedMode === 'url'
      ? Globe
      : detectedMode === 'image'
        ? FileImage
        : detectedMode === 'video'
          ? Film
          : detectedMode === 'audio'
            ? AudioLines
            : FileText;

  return (
    <section id="workspace" aria-label="Unified verification workspace" className="py-10">
      {/* Workspace Header + Language Switch (EN | हिन्दी | मराठी) */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-tabular text-xs font-medium text-sky-400">
            Becon AI 2.0 · Unified Verification Workspace
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-bold text-slate-50 sm:text-3xl">
            Paste anything to verify origin &amp; truth
          </h2>
        </div>

        {/* Multilingual Switch */}
        <div
          role="group"
          aria-label="Interface language"
          className="inline-flex self-start rounded-lg border border-slate-700/90 bg-[#0d1526] p-1 sm:self-auto"
        >
          {(['en', 'hi', 'mr'] as UiLanguage[]).map((code) => {
            const active = lang === code;
            const label = code === 'en' ? 'EN' : code === 'hi' ? 'हिन्दी' : 'मराठी';
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                aria-pressed={active}
                className={`btn-tactile rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                    : 'bg-transparent text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* UNIFIED SINGLE INPUT BOX (accepts link, text, file, or pasted screenshot + auto-detects type) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border bg-[#111827] p-5 transition-colors sm:p-6 ${
          isDragOver ? 'border-sky-400 bg-sky-950/20' : 'border-slate-700/80'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono-tabular text-xs font-medium text-slate-300">
            <ModeIcon className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>
              Auto-detected: <strong className="text-white">{modeBadgeLabel[detectedMode]}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) attachFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-tactile btn-ghost-glow inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
            >
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              <span>Attach Image / Video / Audio</span>
            </button>
          </div>
        </div>

        {/* Attached Media File Card (when a screenshot / photo / video / audio is dropped or Ctrl+V pasted) */}
        {selectedFile && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/35 bg-[#0b1120] p-3">
            <div className="flex min-w-0 items-center gap-3">
              {selectedFile.type.startsWith('image/') && filePreviewUrl ? (
                <img
                  src={filePreviewUrl}
                  alt="Attached media preview"
                  className="h-14 w-14 shrink-0 rounded-lg border border-slate-700 object-cover"
                />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-slate-700 bg-slate-900 text-sky-400">
                  <ModeIcon className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{selectedFile.name}</p>
                <p className="font-mono-tabular text-[11px] text-slate-400">
                  {(selectedFile.size / 1024).toFixed(1)} KB · {selectedFile.type || 'media file'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label="Remove attached file"
              className="btn-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-rose-400 hover:text-rose-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Unified Text / URL / Ctrl+V Screenshot Input */}
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onPaste={handlePaste}
          rows={selectedFile ? 2 : 4}
          placeholder={
            selectedFile
              ? 'Optional: paste the WhatsApp caption, spoken transcript, or claim accompanying this file...'
              : t.universalPlaceholder
          }
          aria-label="Unified verification input box"
          className="w-full resize-y rounded-xl border border-slate-700/90 bg-[#080d1a] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400"
        />

        {/* Upload Consent & Server Features Bar (Becon 2.0 Privacy Requirement) */}
        <div className="mt-3 flex flex-col gap-3 border-t border-slate-800/90 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={uploadConsent}
                onChange={(e) => setUploadConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-sky-500"
              />
              <span>{t.uploadConsentLabel}</span>
            </label>

            <div className="flex flex-wrap items-center gap-4 pl-6 text-[11px] text-slate-400">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={autoFetchArticle}
                  disabled={!uploadConsent}
                  onChange={(e) => setAutoFetchArticle(e.target.checked)}
                  className="h-3.5 w-3.5 accent-sky-500"
                />
                <span>Fetch full article text for URLs</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={autoScreenshotOcr}
                  disabled={!uploadConsent}
                  onChange={(e) => setAutoScreenshotOcr(e.target.checked)}
                  className="h-3.5 w-3.5 accent-sky-500"
                />
                <span>Auto-read text in screenshots (OCR)</span>
              </label>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <ClipboardPaste className="h-3 w-3" />
                <span>Ctrl+V pastes screenshots directly</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(inputText || selectedFile || result) && (
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setSelectedFile(null);
                  setResult(null);
                  setWebResult(null);
                  setExtractedArticle(null);
                  setErrorMsg(null);
                  setPipelineSteps({ provenance: 'idle', detectors: 'idle', sources: 'idle' });
                }}
                className="btn-tactile btn-ghost-glow min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Clear
              </button>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void runAnalysis()}
              className="btn-tactile btn-primary-sheen inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.analyzingCta}</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" />
                  <span>{t.analyzeCta}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 1-Click Realistic Becon AI 2.0 Test Samples */}
        <div className="mt-4 border-t border-slate-800/80 pt-3.5">
          <p className="font-mono-tabular mb-2 text-[11px] font-medium text-slate-400">
            Try instant test scenarios (Scam Shield · C2PA Provenance · Payment Screenshot · Audio DSP):
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadTextSample(SAMPLE_TEXT_PRESETS[0].text)}
              className="btn-tactile btn-ghost-glow rounded-lg border border-rose-500/35 bg-rose-950/20 px-3 py-1.5 text-xs font-medium text-rose-200"
            >
              Digital Arrest Scam (Hinglish)
            </button>
            <button
              type="button"
              onClick={() => loadTextSample(SAMPLE_TEXT_PRESETS[2].text)}
              className="btn-tactile btn-ghost-glow rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-1.5 text-xs font-medium text-amber-200"
            >
              Marathi KYC Phishing
            </button>
            <button
              type="button"
              onClick={() => loadTextSample(SAMPLE_TEXT_PRESETS[1].text)}
              className="btn-tactile btn-ghost-glow rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200"
            >
              Calm Unverified Claim
            </button>
            <button
              type="button"
              onClick={() => void loadSampleImage('upi')}
              className="btn-tactile btn-ghost-glow rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-1.5 text-xs font-medium text-amber-200"
            >
              UPI Payment Screenshot
            </button>
            <button
              type="button"
              onClick={() => void loadSampleImage('c2pa_ai')}
              className="btn-tactile btn-ghost-glow rounded-lg border border-violet-500/35 bg-violet-950/25 px-3 py-1.5 text-xs font-medium text-violet-200"
            >
              C2PA OpenAI gpt-image
            </button>
            <button
              type="button"
              onClick={() => void loadSampleImage('leica')}
              className="btn-tactile btn-ghost-glow rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-1.5 text-xs font-medium text-emerald-200"
            >
              Signed Leica Capture
            </button>
            <button
              type="button"
              onClick={() => void loadSampleImage('spliced')}
              className="btn-tactile btn-ghost-glow rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200"
            >
              Spliced Composite Photo
            </button>
            <button
              type="button"
              onClick={() => void loadSampleAudio('synthetic')}
              className="btn-tactile btn-ghost-glow rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200"
            >
              Synthetic Voice Note
            </button>
            <button
              type="button"
              onClick={() =>
                loadTextSample('https://reuters.com.breaking-alerts-now.xyz/secret-bank-freeze')
              }
              className="btn-tactile btn-ghost-glow rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200"
            >
              Spoofed Domain URL
            </button>
          </div>
        </div>

        {/* Live 3-Step Pipeline Progress: Provenance -> Detectors -> Sources */}
        {(isAnalyzing || result) && (
          <div
            aria-label="Live verification pipeline progress"
            className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-800/80 pt-3.5 sm:grid-cols-3"
          >
            {[
              { key: 'provenance', label: t.stepProvenance, icon: ShieldCheck },
              { key: 'detectors', label: t.stepDetectors, icon: Sparkles },
              { key: 'sources', label: t.stepSources, icon: Globe },
            ].map((step) => {
              const st = pipelineSteps[step.key as keyof typeof pipelineSteps];
              const StepIcon = step.icon;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 font-mono-tabular text-xs ${
                    st === 'done'
                      ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                      : st === 'active'
                        ? 'border-sky-400/60 bg-sky-950/30 text-sky-200'
                        : 'border-slate-800 bg-[#0b1120] text-slate-400'
                  }`}
                >
                  {st === 'active' ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-sky-400" />
                  ) : st === 'done' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <StepIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  )}
                  <span className="truncate">{step.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Extracted Article Preview (when server fetched a real URL article) */}
        {extractedArticle && (
          <div className="mt-3 rounded-lg border border-sky-500/30 bg-sky-950/20 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-sky-300">
              <span>Server-Extracted Article ({extractedArticle.hostname})</span>
              <span>{extractedArticle.word_count} words extracted</span>
            </div>
            {extractedArticle.title && (
              <p className="mt-1 font-semibold text-white">{extractedArticle.title}</p>
            )}
            <p className="mt-1 line-clamp-2 text-slate-300">{extractedArticle.excerpt}</p>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
            {errorMsg}
          </p>
        )}
      </div>

      {/* RESULT CARD FIRST */}
      {result && (
        <ResultCard
          result={result}
          lang={lang}
          originalText={inputText}
          imagePreviewUrl={filePreviewUrl}
          webResult={webResult}
          webLoading={webLoading}
          webError={webError}
          uploadConsent={uploadConsent}
          onRequestWebCheck={() => void handleRunLiveEvidenceCheck()}
          onCreateShareCard={() => void handleCreateShareCard()}
          sharingCard={sharingCard}
          onOpenStudyGuide={onOpenStudyGuide}
          onSubmitReview={handleSubmitReview}
        />
      )}

      {/* SHAREABLE REPORT CARD MODAL */}
      <ShareReportModal
        card={shareModalCard}
        lang={lang}
        onClose={() => setShareModalCard(null)}
      />
    </section>
  );
};
