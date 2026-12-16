import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Film,
  Mic,
  Link2,
  Download,
  Upload,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import pressHarborSample from '../assets/images/press_harbor_sample_1797383418960.jpg';
import { ClaimType, AnalysisResult, TextAnnotationSpan, VerdictLabel } from '../types';
import {
  analyzeText,
  analyzeImage,
  analyzeVideo,
  analyzeAudio,
  analyzeUrl,
  createSplicedImageSampleFile,
  loadAuthenticImageSampleFile,
  createSampleWavFile,
} from '../services/analyzer';
import { SAMPLE_TEXT_PRESETS } from '../data/seedData';
import { BENCHMARK_DATASETS } from '../data/multiDatasets';
import { DeepStudyPanel } from './DeepStudyPanel';

interface AnalyzeTabProps {
  initialText?: string;
  initialMode?: ClaimType;
  autoAnalyzeNonce?: number;
  onOpenStudyGuide?: (mediaType: ClaimType) => void;
  onRecordFeedback?: (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: string;
    notes: string;
  }) => void;
}

const MODE_OPTIONS: Array<{
  id: ClaimType;
  label: string;
  icon: React.ReactNode;
  activeClass: string;
  buttonClass: string;
  accentText: string;
}> = [
  {
    id: 'text',
    label: 'Text & Articles',
    icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
    activeClass: 'border-sky-400/50 bg-sky-500/20 text-sky-200 shadow-xs',
    buttonClass: 'from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500',
    accentText: 'text-sky-400',
  },
  {
    id: 'image',
    label: 'Image Forensics',
    icon: <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />,
    activeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200 shadow-xs',
    buttonClass: 'from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500',
    accentText: 'text-violet-400',
  },
  {
    id: 'video',
    label: 'Video Forensics',
    icon: <Film className="h-3.5 w-3.5" aria-hidden="true" />,
    activeClass: 'border-amber-400/50 bg-amber-500/20 text-amber-200 shadow-xs',
    buttonClass: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500',
    accentText: 'text-amber-400',
  },
  {
    id: 'audio',
    label: 'Audio & Voice',
    icon: <Mic className="h-3.5 w-3.5" aria-hidden="true" />,
    activeClass: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 shadow-xs',
    buttonClass: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500',
    accentText: 'text-emerald-400',
  },
  {
    id: 'url',
    label: 'URL & Domain',
    icon: <Link2 className="h-3.5 w-3.5" aria-hidden="true" />,
    activeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200 shadow-xs',
    buttonClass: 'from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500',
    accentText: 'text-rose-400',
  },
];

function getVerdictDisplay(label: VerdictLabel): {
  title: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
  barClass: string;
} {
  if (label === 'Fake') {
    return {
      title: 'Likely Fabricated',
      textClass: 'text-rose-400',
      borderClass: 'border-rose-500/60',
      bgClass: 'bg-rose-950/45',
      barClass: 'bg-rose-500',
    };
  }
  if (label === 'Misleading') {
    return {
      title: 'Misleading / Unverified',
      textClass: 'text-amber-300',
      borderClass: 'border-amber-500/60',
      bgClass: 'bg-amber-950/40',
      barClass: 'bg-amber-400',
    };
  }
  return {
    title: 'Credible Reporting',
    textClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/60',
    bgClass: 'bg-emerald-950/40',
    barClass: 'bg-emerald-400',
  };
}

export const AnalyzeTab: React.FC<AnalyzeTabProps> = ({
  initialText,
  initialMode,
  autoAnalyzeNonce,
  onOpenStudyGuide,
  onRecordFeedback,
}) => {
  const [mode, setMode] = useState<ClaimType>(initialMode || 'text');
  const [textInput, setTextInput] = useState(initialText || '');
  const [activeBenchmark, setActiveBenchmark] = useState('ensemble');

  // Image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64Payload, setImageBase64Payload] = useState<{ data: string; mimeType: string } | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.55);
  const [imageDisplayMode, setImageDisplayMode] = useState<'side' | 'overlay'>('side');
  const [isDragOverImage, setIsDragOverImage] = useState(false);

  // Video state
  const [videoMode, setVideoMode] = useState<'upload' | 'url'>('upload');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedVideoFrame, setSelectedVideoFrame] = useState<number | null>(null);
  const [isDragOverVideo, setIsDragOverVideo] = useState(false);

  // Audio state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioTranscript, setAudioTranscript] = useState('');
  const [isDragOverAudio, setIsDragOverAudio] = useState(false);

  // URL state
  const [urlInput, setUrlInput] = useState('');
  const [urlExcerpt, setUrlExcerpt] = useState('');

  // Execution state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzedSourceText, setAnalyzedSourceText] = useState('');

  const [selectedAnnotation, setSelectedAnnotation] = useState<TextAnnotationSpan | null>(null);

  // Feedback state
  const [feedbackChoice, setFeedbackChoice] = useState<boolean | null>(null);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const resultsRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) || MODE_OPTIONS[0];

  useEffect(() => {
    if (initialText) {
      setTextInput(initialText);
      setMode('text');
      if (autoAnalyzeNonce && autoAnalyzeNonce > 0 && initialText.trim().length >= 15) {
        setError(null);
        setSelectedAnnotation(null);
        setFeedbackChoice(null);
        setFeedbackNotes('');
        setFeedbackSubmitted(false);
        const res = analyzeText(initialText.trim(), undefined, activeBenchmark);
        setAnalyzedSourceText(initialText.trim());
        setResult(res);
      }
    }
  }, [initialText, autoAnalyzeNonce, activeBenchmark]);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  const LOADING_STEPS = [
    'Validating input integrity and media headers',
    'Extracting lexical, stylometric, or pixel/waveform features',
    'Running calibrated multi-signal ensemble scoring',
    'Compiling forensic dossier and verification study guide',
  ];

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
  };

  const handleImageSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Image too large. Maximum file size is 12 MB.');
      return;
    }
    setError(null);
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      setImageDimensions({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    };
    img.src = url;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      if (comma !== -1) {
        setImageBase64Payload({
          data: dataUrl.slice(comma + 1),
          mimeType: file.type || 'image/jpeg',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageBase64Payload(null);
    setImageDimensions(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleLoadImageSample = async (variant: 'spliced' | 'authentic') => {
    try {
      setError(null);
      const file =
        variant === 'spliced'
          ? await createSplicedImageSampleFile(pressHarborSample)
          : await loadAuthenticImageSampleFile(pressHarborSample);
      handleImageSelect(file);
    } catch {
      setError('Could not load sample press fixture.');
    }
  };

  const handleVideoSelect = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError('Please choose a video file (MP4, MOV, or WebM).');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError('Video too large. Maximum file size is 100 MB.');
      return;
    }
    setError(null);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.src = url;
    vid.onloadedmetadata = () => setVideoDuration(vid.duration || 0);
  };

  const removeVideo = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl(null);
    setVideoDuration(0);
    setSelectedVideoFrame(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleAudioSelect = (file: File) => {
    if (!file.type.startsWith('audio/') && !/\.(wav|mp3|ogg|m4a|flac)$/i.test(file.name)) {
      setError('Please choose an audio file (WAV, MP3, OGG, or M4A).');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      setError('Audio file too large. Maximum file size is 30 MB.');
      return;
    }
    setError(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioFile(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
  };

  const removeAudio = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioFile(null);
    setAudioPreviewUrl(null);
    if (audioInputRef.current) audioInputRef.current.value = '';
  };

  const handleLoadAudioSample = (variant: 'synthetic' | 'organic') => {
    setError(null);
    const file = createSampleWavFile(variant);
    handleAudioSelect(file);
    if (variant === 'synthetic') {
      setAudioTranscript(
        'URGENT leaked call: insiders confirm bank officials secretly conspired to freeze accounts overnight. Share before it is deleted!'
      );
    } else {
      setAudioTranscript(
        'According to the quarterly municipal report released Tuesday, engineers confirmed bridge safety standards met regulatory benchmarks.'
      );
    }
  };

  const runAnalysis = async () => {
    setError(null);
    setResult(null);
    setSelectedAnnotation(null);
    setFeedbackChoice(null);
    setFeedbackNotes('');
    setFeedbackSubmitted(false);

    if (mode === 'text') {
      if (textInput.trim().length < 20) {
        setError('Enter at least 20 characters of text for multi-signal forensic analysis.');
        return;
      }
    } else if (mode === 'image' && !imageFile) {
      setError('Upload an image or load one of the built-in press samples first.');
      return;
    } else if (mode === 'video') {
      if (videoMode === 'upload' && !videoFile) {
        setError('Upload a video file first.');
        return;
      }
      if (videoMode === 'url' && !videoUrl.trim()) {
        setError('Paste a video URL first.');
        return;
      }
    } else if (mode === 'audio' && !audioFile) {
      setError('Upload an audio recording or load one of the built-in voice samples first.');
      return;
    } else if (mode === 'url' && !urlInput.trim()) {
      setError('Enter a website or article URL first.');
      return;
    }

    setIsLoading(true);
    setLoadingStep(0);

    const stepTimer = window.setInterval(() => {
      setLoadingStep((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 180);

    try {
      let res: AnalysisResult;
      if (mode === 'text') {
        const trimmed = textInput.trim();
        setAnalyzedSourceText(trimmed);
        res = analyzeText(trimmed, undefined, activeBenchmark);
      } else if (mode === 'image') {
        setAnalyzedSourceText('');
        res = await analyzeImage(imageFile!);
      } else if (mode === 'video') {
        if (videoMode === 'upload') {
          setAnalyzedSourceText('');
          res = await analyzeVideo(videoFile!);
        } else {
          setAnalyzedSourceText('');
          res = await analyzeUrl(videoUrl.trim());
        }
      } else if (mode === 'audio') {
        setAnalyzedSourceText(audioTranscript.trim());
        res = await analyzeAudio(audioFile!, audioTranscript.trim() || undefined);
      } else {
        setAnalyzedSourceText(urlExcerpt.trim());
        res = await analyzeUrl(urlInput.trim(), urlExcerpt.trim() || undefined);
      }

      window.clearInterval(stepTimer);
      setLoadingStep(LOADING_STEPS.length - 1);

      window.setTimeout(() => {
        setIsLoading(false);
        setResult(res);
        window.setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }, 220);
    } catch (err: unknown) {
      window.clearInterval(stepTimer);
      setIsLoading(false);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred during analysis.');
    }
  };

  const handleFeedbackSubmit = () => {
    if (feedbackChoice === null || !result) return;
    onRecordFeedback?.({
      correct: feedbackChoice,
      input_mode: mode,
      predicted_label: result.label,
      notes: feedbackNotes,
    });
    setFeedbackSubmitted(true);
  };

  const handleExportDossier = () => {
    if (!result) return;
    const lines = [
      '========================================================',
      'BECON AI — FORENSIC MEDIA VERIFICATION DOSSIER',
      '========================================================',
      `Generated: ${new Date().toISOString()}`,
      `Media Type: ${result.media_type.toUpperCase()}`,
      `Verdict: ${result.label.toUpperCase()} (${result.confidence}% confidence)`,
      `Probability Split: Fake ${result.probability_fake}% | Real ${result.probability_real}%`,
      '',
      'ASSESSMENT SUMMARY:',
      result.explanation,
      '',
      'SUB-MODEL ENSEMBLE SCORES:',
      ...(result.sub_models || []).map(
        (m) => `  - ${m.name} (weight ${Math.round(m.weight * 100)}%): ${m.fake_probability}% risk — ${m.summary}`
      ),
      '',
      'RECOMMENDED VERIFICATION CHECKLIST:',
      ...result.deep_study.verification_checklist.map((c, idx) => `  ${idx + 1}. ${c.step}: ${c.detail}`),
      '',
      'AUTHORITATIVE RESOURCES:',
      ...result.deep_study.resources.map((r) => `  - ${r.name} (${r.category}): ${r.url}`),
      '========================================================',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `becon-forensic-dossier-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
  };

  const renderInlineAnnotatedText = (source: string, spans: TextAnnotationSpan[]) => {
    if (!source || spans.length === 0) return null;
    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    spans.forEach((span, idx) => {
      if (span.start > cursor) {
        nodes.push(<span key={`plain-${idx}`}>{source.slice(cursor, span.start)}</span>);
      }
      const isCredible = span.type === 'credible_attribution';
      const isHighRisk = span.type === 'conspiracy' || span.type === 'emotional';
      const styleClasses = isCredible
        ? 'bg-emerald-500/20 text-emerald-200 border-b-2 border-emerald-400'
        : isHighRisk
          ? 'bg-rose-500/20 text-rose-200 border-b-2 border-rose-400'
          : 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400';

      nodes.push(
        <button
          key={`span-${idx}`}
          type="button"
          onClick={() => setSelectedAnnotation(span)}
          className={`inline cursor-pointer rounded-xs px-1 py-0.5 font-medium transition-opacity hover:opacity-85 ${styleClasses}`}
          title={`${span.label}: ${span.description}`}
        >
          {source.slice(span.start, span.end)}
        </button>
      );
      cursor = span.end;
    });

    if (cursor < source.length) {
      nodes.push(<span key="tail">{source.slice(cursor)}</span>);
    }
    return nodes;
  };

  const verdictStyle = result ? getVerdictDisplay(result.label) : null;

  return (
    <div className="fade-in-panel py-8" id="analyze-workspace">
      {/* Workspace Header & 5-Modality Color-Coded Segmented Control */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className={`font-mono-tabular text-xs font-medium ${activeModeMeta.accentText}`}>
            Multi-Modal Forensic Engine
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
            Submit media for inspection
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Media inspection mode"
          className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0d1526] p-1.5"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setMode(opt.id);
                  setError(null);
                  setResult(null);
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? opt.activeClass
                    : 'border-transparent bg-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* INPUT SURFACE */}
      <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-6 shadow-xl shadow-black/20">
        {/* TEXT MODE */}
        {mode === 'text' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="textInput" className="text-sm font-semibold text-slate-100">
                Article, headline, or claim excerpt
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-tabular text-xs text-slate-400">Calibration:</span>
                <button
                  type="button"
                  onClick={() => setActiveBenchmark('ensemble')}
                  className={`min-h-[32px] whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    activeBenchmark === 'ensemble'
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  Ensemble
                </button>
                {BENCHMARK_DATASETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveBenchmark(b.id)}
                    className={`min-h-[32px] whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeBenchmark === b.id
                        ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {b.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="textInput"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              maxLength={50000}
              rows={6}
              placeholder="Paste a news article, political claim, health headline, or viral message for multi-model TF-IDF, stylometric, and propaganda inspection..."
              className="w-full resize-y rounded-lg border border-slate-700 bg-[#0b1120] p-4 text-base leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <span className="font-mono-tabular">
                {textInput.length.toLocaleString()} / 50,000 characters
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span>Try a sample:</span>
                {SAMPLE_TEXT_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setTextInput(p.text);
                      setError(null);
                    }}
                    className="rounded-lg border border-slate-700 bg-[#131d31] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500 hover:text-sky-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={isLoading}
                onClick={runAnalysis}
                className={`min-h-[44px] w-full whitespace-nowrap rounded-lg bg-gradient-to-r px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition-all duration-150 disabled:opacity-50 sm:w-auto ${activeModeMeta.buttonClass}`}
              >
                {isLoading ? 'Analyzing...' : 'Run Multi-Signal Forensic Analysis'}
              </button>
            </div>
          </div>
        )}

        {/* IMAGE MODE */}
        {mode === 'image' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  5-Signal Pixel &amp; Provenance Forensics
                </p>
                <p className="text-xs text-slate-300">
                  Runs Error Level Analysis (ELA), Laplacian PRNU noise, chromatic alignment, JPEG 8×8 grid artifacts, and binary EXIF/C2PA inspection.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadImageSample('spliced')}
                  className="min-h-[36px] whitespace-nowrap rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 transition-colors hover:border-violet-400 hover:bg-violet-500/25"
                >
                  Load Sample: Spliced Composite
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadImageSample('authentic')}
                  className="min-h-[36px] whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  Load Sample: Authentic Press Photo
                </button>
              </div>
            </div>

            {!imagePreviewUrl ? (
              <div
                onClick={() => imageInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverImage(true);
                }}
                onDragLeave={() => setIsDragOverImage(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverImage(false);
                  if (e.dataTransfer.files[0]) handleImageSelect(e.dataTransfer.files[0]);
                }}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                  isDragOverImage
                    ? 'border-violet-400 bg-violet-950/30'
                    : 'border-slate-700 bg-[#0b1120] hover:border-violet-500/70'
                }`}
              >
                <Upload className="mx-auto h-6 w-6 text-violet-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-100">
                  Drop a photograph here or click to select a file
                </p>
                <p className="mt-1 font-mono-tabular text-xs text-slate-400">
                  JPG, PNG, WebP · Up to 12 MB · Processed locally in browser
                </p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleImageSelect(e.target.files[0]);
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-700 bg-[#0b1120] p-4">
                <img
                  src={imagePreviewUrl}
                  alt="Selected image for forensic inspection"
                  className="h-20 w-24 shrink-0 rounded-lg border border-slate-700 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-100">{imageFile?.name}</p>
                  <p className="mt-0.5 font-mono-tabular text-xs text-slate-400">
                    {imageFile && formatBytes(imageFile.size)}
                    {imageDimensions && ` · ${imageDimensions.width} × ${imageDimensions.height} px`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeImage}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400 hover:text-rose-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={isLoading || !imageFile}
                onClick={runAnalysis}
                className={`min-h-[44px] w-full whitespace-nowrap rounded-lg bg-gradient-to-r px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-all disabled:opacity-50 sm:w-auto ${activeModeMeta.buttonClass}`}
              >
                {isLoading ? 'Running Pixel Forensics...' : 'Run 5-Signal Image Forensics'}
              </button>
            </div>
          </div>
        )}

        {/* VIDEO MODE */}
        {mode === 'video' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  Keyframe ELA &amp; Inter-Frame Temporal Forensics
                </p>
                <p className="text-xs text-slate-300">
                  Extracts 8 evenly spaced keyframes to measure per-frame compression error, histogram jumps, and sharpness stability.
                </p>
              </div>
              <div className="flex gap-1 rounded-lg border border-slate-800 bg-[#0d1526] p-1">
                <button
                  type="button"
                  onClick={() => setVideoMode('upload')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    videoMode === 'upload'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Upload Video
                </button>
                <button
                  type="button"
                  onClick={() => setVideoMode('url')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    videoMode === 'url'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Inspect Video URL
                </button>
              </div>
            </div>

            {videoMode === 'upload' ? (
              !videoPreviewUrl ? (
                <div
                  onClick={() => videoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOverVideo(true);
                  }}
                  onDragLeave={() => setIsDragOverVideo(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOverVideo(false);
                    if (e.dataTransfer.files[0]) handleVideoSelect(e.dataTransfer.files[0]);
                  }}
                  className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                    isDragOverVideo
                      ? 'border-amber-400 bg-amber-950/30'
                      : 'border-slate-700 bg-[#0b1120] hover:border-amber-500/70'
                  }`}
                >
                  <Upload className="mx-auto h-6 w-6 text-amber-400" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-slate-100">
                    Drop a video clip here or click to select a file
                  </p>
                  <p className="mt-1 font-mono-tabular text-xs text-slate-400">
                    MP4, MOV, WebM · Up to 100 MB · Real HTML5 keyframe extraction
                  </p>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleVideoSelect(e.target.files[0]);
                    }}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-700 bg-[#0b1120] p-4">
                  <video
                    src={videoPreviewUrl}
                    muted
                    className="h-20 w-28 shrink-0 rounded-lg border border-slate-700 bg-black object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-100">{videoFile?.name}</p>
                    <p className="mt-0.5 font-mono-tabular text-xs text-slate-400">
                      Duration: {formatDuration(videoDuration)} · {videoFile && formatBytes(videoFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeVideo}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400 hover:text-rose-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              )
            ) : (
              <div>
                <label htmlFor="videoUrlInput" className="mb-1.5 block text-xs font-semibold text-slate-200">
                  Video platform or news clip URL
                </label>
                <input
                  id="videoUrlInput"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="min-h-[42px] w-full rounded-lg border border-slate-700 bg-[#0b1120] px-3.5 py-2 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500"
                />
                <p className="mt-2 text-xs text-slate-400">
                  Audits the source URL pedigree and provides direct InVID/WeVerify &amp; keyframe verification steps. Upload a local video file for direct pixel-level keyframe extraction.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={
                  isLoading ||
                  (videoMode === 'upload' && !videoFile) ||
                  (videoMode === 'url' && !videoUrl.trim())
                }
                onClick={runAnalysis}
                className={`min-h-[44px] w-full whitespace-nowrap rounded-lg bg-gradient-to-r px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-amber-950/50 transition-all disabled:opacity-50 sm:w-auto ${activeModeMeta.buttonClass}`}
              >
                {isLoading ? 'Extracting Keyframes...' : 'Run Video Forensics'}
              </button>
            </div>
          </div>
        )}

        {/* AUDIO MODE */}
        {mode === 'audio' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  Acoustic Waveform &amp; Voice-Clone Forensics
                </p>
                <p className="text-xs text-slate-300">
                  Uses Web Audio DSP to inspect digital silence-floor flatness, splice discontinuities, and vocoder zero-crossing variance.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadAudioSample('synthetic')}
                  className="min-h-[36px] whitespace-nowrap rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-500/25"
                >
                  Load Sample: Synthetic Spliced Clip
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadAudioSample('organic')}
                  className="min-h-[36px] whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  Load Sample: Organic Interview Clip
                </button>
              </div>
            </div>

            {!audioPreviewUrl ? (
              <div
                onClick={() => audioInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverAudio(true);
                }}
                onDragLeave={() => setIsDragOverAudio(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverAudio(false);
                  if (e.dataTransfer.files[0]) handleAudioSelect(e.dataTransfer.files[0]);
                }}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                  isDragOverAudio
                    ? 'border-emerald-400 bg-emerald-950/30'
                    : 'border-slate-700 bg-[#0b1120] hover:border-emerald-500/70'
                }`}
              >
                <Upload className="mx-auto h-6 w-6 text-emerald-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-100">
                  Drop a voice note or audio file here, or click to browse
                </p>
                <p className="mt-1 font-mono-tabular text-xs text-slate-400">
                  WAV, MP3, OGG, M4A · Up to 30 MB · Decoded locally via Web Audio API
                </p>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*,.wav,.mp3,.ogg,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleAudioSelect(e.target.files[0]);
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700 bg-[#0b1120] p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-100">{audioFile?.name}</p>
                  <p className="mt-0.5 font-mono-tabular text-xs text-slate-400">
                    {audioFile && formatBytes(audioFile.size)}
                  </p>
                  <audio controls src={audioPreviewUrl} className="mt-2 h-9 w-full max-w-md" />
                </div>
                <button
                  type="button"
                  onClick={removeAudio}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400 hover:text-rose-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="audioTranscript" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Optional spoken transcript (fuses linguistic ML with acoustic DSP)
              </label>
              <textarea
                id="audioTranscript"
                rows={2}
                value={audioTranscript}
                onChange={(e) => setAudioTranscript(e.target.value)}
                placeholder="Optionally paste what is spoken in the audio clip to run combined acoustic + linguistic verification..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b1120] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500"
              />
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={isLoading || !audioFile}
                onClick={runAnalysis}
                className={`min-h-[44px] w-full whitespace-nowrap rounded-lg bg-gradient-to-r px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/50 transition-all disabled:opacity-50 sm:w-auto ${activeModeMeta.buttonClass}`}
              >
                {isLoading ? 'Analyzing Waveform...' : 'Run Audio & Voice Forensics'}
              </button>
            </div>
          </div>
        )}

        {/* URL MODE */}
        {mode === 'url' && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  Domain Pedigree, Typosquatting &amp; URL Forensics
                </p>
                <p className="text-xs text-slate-300">
                  Audits root hostname impersonation, subdomain spoofing, TLD risk tier, and clickbait slug patterns.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('http://reuters.com.breaking-alerts.xyz/secret-cure-exposed');
                    setUrlExcerpt('');
                  }}
                  className="min-h-[34px] whitespace-nowrap rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200 transition-colors hover:border-rose-400 hover:bg-rose-500/25"
                >
                  Sample: Spoofed Lookalike URL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('https://www.reuters.com/world/europe/energy-audit-2026');
                    setUrlExcerpt('');
                  }}
                  className="min-h-[34px] whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  Sample: Accredited Wire URL
                </button>
              </div>
            </div>

            <label htmlFor="urlInput" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Article or website URL
            </label>
            <input
              id="urlInput"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/news-article"
              className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#0b1120] px-3.5 py-2 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-rose-500"
            />

            <div className="mt-4">
              <label htmlFor="urlExcerpt" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Optional headline or article excerpt (combines domain pedigree + full NLP ensemble)
              </label>
              <textarea
                id="urlExcerpt"
                rows={3}
                value={urlExcerpt}
                onChange={(e) => setUrlExcerpt(e.target.value)}
                placeholder="Paste the headline or opening paragraph from the URL for joint linguistic + domain scoring..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b1120] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-rose-500"
              />
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={isLoading || !urlInput.trim()}
                onClick={runAnalysis}
                className={`min-h-[44px] w-full whitespace-nowrap rounded-lg bg-gradient-to-r px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-950/50 transition-all disabled:opacity-50 sm:w-auto ${activeModeMeta.buttonClass}`}
              >
                {isLoading ? 'Auditing Domain...' : 'Inspect Domain & Verify URL'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VALIDATION ERROR */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* LOADING STATE */}
      {isLoading && (
        <div
          aria-live="polite"
          className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-6"
        >
          <p className="font-mono-tabular text-xs font-semibold text-sky-400">
            Executing Multi-Signal Forensic Pipeline
          </p>
          <ol className="mt-3 space-y-2 pl-5 text-sm text-slate-300">
            {LOADING_STEPS.map((step, i) => (
              <li
                key={i}
                className={
                  i < loadingStep
                    ? 'text-emerald-400'
                    : i === loadingStep
                      ? 'font-semibold text-slate-50'
                      : 'text-slate-500'
                }
              >
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* FORENSIC RESULTS DOSSIER */}
      {result && verdictStyle && !isLoading && (
        <div
          ref={resultsRef}
          id="resultsContainer"
          className="fade-in-panel mt-8 rounded-xl border border-slate-700/90 bg-[#111827] p-6 shadow-2xl shadow-black/30 sm:p-8"
        >
          {/* Dossier Top Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="font-mono-tabular text-xs text-slate-400">
              <span className="text-sky-400">Forensic Dossier</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>Media: {result.media_type.toUpperCase()}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>Evaluated in {result.processing_time_ms} ms</span>
            </div>

            <button
              type="button"
              onClick={handleExportDossier}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0d1526] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-500 hover:text-sky-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Report (.txt)
            </button>
          </div>

          {/* Primary Verdict Header + Probability Breakdown */}
          <div className="mt-6 grid grid-cols-1 items-center gap-8 border-b border-slate-800 pb-8 lg:grid-cols-12">
            <div className="flex flex-col items-start lg:col-span-5">
              <div className={`verdict-seal ${verdictStyle.textClass} ${verdictStyle.borderClass} ${verdictStyle.bgClass}`}>
                <span className="font-editorial text-2xl font-bold tracking-wider">
                  {result.label}
                </span>
                <span className="font-mono-tabular mt-0.5 text-[11px] font-semibold">
                  {verdictStyle.title}
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">{result.explanation}</p>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div>
                <div className="flex justify-between font-mono-tabular text-xs text-slate-300">
                  <span>Ensemble Confidence</span>
                  <strong className="text-slate-50">{result.confidence}%</strong>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${verdictStyle.barClass}`}
                    style={{ width: `${result.confidence}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex justify-between font-mono-tabular text-xs text-slate-300">
                    <span>Manipulation Risk</span>
                    <strong className="text-rose-400">{result.probability_fake}%</strong>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-rose-500"
                      style={{ width: `${result.probability_fake}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-mono-tabular text-xs text-slate-300">
                    <span>Authenticity Alignment</span>
                    <strong className="text-emerald-400">{result.probability_real}%</strong>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${result.probability_real}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Sub-Model Ensemble Table */}
              {result.sub_models && result.sub_models.length > 0 && (
                <div className="pt-2">
                  <p className="font-mono-tabular text-xs text-slate-400">
                    Sub-Model Ensemble Breakdown
                  </p>
                  <div className="mt-2 divide-y divide-slate-800 border-t border-b border-slate-800">
                    {result.sub_models.map((sub, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-100">{sub.name}</span>
                          <span className="ml-2 font-mono-tabular text-slate-400">
                            ({Math.round(sub.weight * 100)}% wt)
                          </span>
                          <span className="block text-slate-300">{sub.summary}</span>
                        </div>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            sub.fake_probability >= 58
                              ? 'text-rose-400'
                              : sub.fake_probability <= 38
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {sub.fake_probability}% risk
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* TEXT / URL-WITH-TEXT DIAGNOSTICS */}
          {result.multi_signal && (
            <div className="mt-7">
              <h3 className="font-editorial text-xl font-bold text-slate-50">
                Multi-Signal Linguistic &amp; Stylometric Scorecard
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Sensationalism Index</p>
                  <p
                    className={`font-mono-tabular mt-1 text-2xl font-bold ${
                      result.multi_signal.lexicalSensationalism > 50 ? 'text-rose-400' : 'text-slate-50'
                    }`}
                  >
                    {result.multi_signal.lexicalSensationalism}/100
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {result.multi_signal.lexicalSensationalism > 50
                      ? 'High emotional trigger density'
                      : 'Measured, restrained framing'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Source Attribution</p>
                  <p
                    className={`font-mono-tabular mt-1 text-2xl font-bold ${
                      result.multi_signal.sourceAttribution >= 60 ? 'text-emerald-400' : 'text-slate-50'
                    }`}
                  >
                    {result.multi_signal.sourceAttribution}/100
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {result.multi_signal.sourceAttribution >= 60
                      ? 'Verifiable institutional sourcing'
                      : 'Weak or anonymous appeals'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Syntactic Sobriety</p>
                  <p className="font-mono-tabular mt-1 text-2xl font-bold text-sky-400">
                    {result.multi_signal.syntacticSobriety}/100
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    Punctuation &amp; capitalization control
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Wire Alignment</p>
                  <p className="font-mono-tabular mt-1 text-2xl font-bold text-violet-300">
                    {result.multi_signal.facticityConsistency}/100
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    Correlation with accredited news style
                  </p>
                </div>
              </div>

              {/* Stylometric Profile Strip */}
              {result.stylometrics && (
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-b border-slate-800 py-3 font-mono-tabular text-xs text-slate-300">
                  <span>
                    Lexical Entropy: <strong className="text-slate-50">{result.stylometrics.lexical_entropy} bits</strong>
                  </span>
                  <span>
                    Type-Token Ratio: <strong className="text-slate-50">{result.stylometrics.type_token_ratio}</strong>
                  </span>
                  <span>
                    Reading Grade: <strong className="text-slate-50">{result.stylometrics.readability_grade}</strong>
                  </span>
                  <span>
                    Hedging Terms: <strong className="text-emerald-400">{result.stylometrics.hedging_count}</strong>
                  </span>
                  <span>
                    Absolutist Terms: <strong className="text-rose-400">{result.stylometrics.absolutist_count}</strong>
                  </span>
                  <span>
                    Concrete Figures: <strong className="text-sky-400">{result.stylometrics.numeric_specificity}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* INLINE ANNOTATED EVIDENCE */}
          {analyzedSourceText && result.annotated_spans && result.annotated_spans.length > 0 && (
            <div className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-editorial text-xl font-bold text-slate-50">
                  Annotated Linguistic Evidence
                </h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  Click any highlighted phrase to inspect its classification
                </span>
              </div>

              <div className="mt-3 rounded-xl border border-slate-800 bg-[#0b1120] p-5 text-base leading-8 text-slate-100">
                {renderInlineAnnotatedText(analyzedSourceText, result.annotated_spans)}
              </div>

              {selectedAnnotation && (
                <div className="mt-3 rounded-xl border border-slate-700 bg-[#131d31] p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-slate-50">"{selectedAnnotation.text}"</strong>
                    <span className="font-mono-tabular text-xs font-semibold text-rose-400">
                      {selectedAnnotation.label}
                    </span>
                  </div>
                  <p className="mt-1 mb-0 text-xs text-slate-300">{selectedAnnotation.description}</p>
                </div>
              )}
            </div>
          )}

          {/* PROPAGANDA TECHNIQUE TAXONOMY */}
          {result.propaganda_techniques && result.propaganda_techniques.length > 0 && (
            <div className="mt-7">
              <h3 className="font-editorial text-xl font-bold text-slate-50">
                Rhetorical &amp; Propaganda Taxonomy (SemEval Framework)
              </h3>
              <div className="mt-3 divide-y divide-slate-800 border-t border-b border-slate-800">
                {result.propaganda_techniques.map((tech, idx) => (
                  <div key={idx} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">{tech.technique}</span>
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          tech.severity === 'credible'
                            ? 'text-emerald-400'
                            : tech.severity === 'high'
                              ? 'text-rose-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {tech.severity === 'credible' ? 'Credibility Marker' : `${tech.severity.toUpperCase()} Risk`}
                      </span>
                    </div>
                    <p className="mt-1 mb-1 text-xs text-slate-300">{tech.explanation}</p>
                    <p className="m-0 font-mono-tabular text-xs text-slate-400">
                      Matched: {tech.matches.map((m) => `"${m}"`).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOP WEIGHTED UNIGRAM & BIGRAM FEATURES */}
          {result.top_features.length > 0 && (
            <div className="mt-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-editorial text-xl font-bold text-slate-50">
                  Weighted TF-IDF Feature Contributions
                </h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  <span className="font-semibold text-rose-400">Rose</span> pushes toward Fake ·{' '}
                  <span className="font-semibold text-emerald-400">Emerald</span> pushes toward Real
                </span>
              </div>

              <div className="mt-3 space-y-2 rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                {result.top_features.map((feat, idx) => {
                  const maxAbs = Math.max(...result.top_features.map((f) => Math.abs(f.contribution)), 0.01);
                  const pct = Math.max(5, (Math.abs(feat.contribution) / maxAbs) * 100);
                  const isFakeTerm = feat.contribution >= 0;
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-[135px_1fr_56px] items-center gap-3 font-mono-tabular text-xs"
                    >
                      <span className="truncate text-slate-200" title={feat.term}>
                        {feat.term}
                        {feat.type === 'bigram' && (
                          <span className="ml-1 text-[10px] text-slate-400">[2g]</span>
                        )}
                      </span>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full ${isFakeTerm ? 'bg-rose-500' : 'bg-emerald-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`text-right font-semibold ${
                          isFakeTerm ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isFakeTerm ? '+' : ''}
                        {feat.contribution.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* IMAGE FORENSICS VISUALS */}
          {result.media_type === 'image' && result.heatmap_base64 && result.image_metrics && (
            <div className="mt-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-editorial text-xl font-bold text-slate-50">
                  Error Level Analysis (ELA) &amp; 5-Signal Computer Vision Audit
                </h3>
                <div className="flex gap-1 rounded-lg border border-slate-800 bg-[#0d1526] p-1">
                  <button
                    type="button"
                    onClick={() => setImageDisplayMode('side')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      imageDisplayMode === 'side'
                        ? 'bg-violet-500/20 text-violet-200'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Side-by-Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageDisplayMode('overlay')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      imageDisplayMode === 'overlay'
                        ? 'bg-violet-500/20 text-violet-200'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Overlay Blend
                  </button>
                </div>
              </div>

              {imageDisplayMode === 'side' ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <figure className="m-0">
                    <img
                      src={imagePreviewUrl || ''}
                      alt="Original submitted photograph"
                      className="w-full rounded-xl border border-slate-700"
                    />
                    <figcaption className="mt-1.5 font-mono-tabular text-xs text-slate-400">
                      Original Upload ({result.image_metadata?.width}×{result.image_metadata?.height} · {result.image_metadata?.format})
                    </figcaption>
                  </figure>
                  <figure className="m-0">
                    <img
                      src={result.heatmap_base64}
                      alt="Error Level Analysis thermal compression map"
                      className="w-full rounded-xl border border-slate-700"
                    />
                    <figcaption className="mt-1.5 font-mono-tabular text-xs text-slate-400">
                      ELA Map (Q=88) — Brighter crimson/amber indicates elevated recompression deltas · Hotspot: {result.image_metrics.hotspot_quadrant}
                    </figcaption>
                  </figure>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
                  <div className="relative mx-auto max-w-2xl overflow-hidden rounded-lg border border-slate-700">
                    <img src={imagePreviewUrl || ''} alt="Original image" className="block w-full" />
                    <img
                      src={result.heatmap_base64}
                      alt="ELA overlay"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
                      style={{ opacity: heatmapOpacity }}
                    />
                  </div>
                  <div className="mx-auto mt-4 flex max-w-md items-center gap-3 font-mono-tabular text-xs text-slate-300">
                    <span>Original</span>
                    <input
                      aria-label="ELA heatmap blend opacity"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={heatmapOpacity}
                      onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                      className="flex-1 accent-violet-500"
                    />
                    <span className="text-violet-300">ELA {Math.round(heatmapOpacity * 100)}%</span>
                  </div>
                </div>
              )}

              {/* Binary EXIF / Provenance & Findings */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {result.image_exif && (
                  <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                    <p className="font-mono-tabular text-xs font-semibold text-violet-300">
                      Binary Header &amp; Provenance Inspection
                    </p>
                    <dl className="mt-3 space-y-1.5 font-mono-tabular text-xs">
                      <div className="flex justify-between">
                        <dt className="text-slate-400">EXIF Present</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {result.image_exif.has_exif ? 'Yes' : 'Stripped / Absent'}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Camera Hardware</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {result.image_exif.camera_marker || 'Not detected'}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Software / AI Marker</dt>
                        <dd
                          className={`m-0 font-semibold ${
                            result.image_exif.software_marker ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {result.image_exif.software_marker || 'None found'}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">C2PA Credentials</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {result.image_exif.has_c2pa_signature ? 'Manifest Detected' : 'None'}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-3 mb-0 border-t border-slate-800 pt-2 text-xs text-slate-300">
                      {result.image_exif.notes}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs font-semibold text-sky-400">
                    Forensic Findings ({result.forensic_findings?.length || 0})
                  </p>
                  <ul className="mt-3 space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                    {(result.forensic_findings || []).map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* VIDEO KEYFRAME TIMELINE */}
          {result.media_type === 'video' && result.frame_analysis && (
            <div className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-editorial text-xl font-bold text-slate-50">
                  Keyframe Temporal Inspection ({result.frame_analysis.total_frames_analyzed} frames, {result.frame_analysis.flagged_frames} flagged)
                </h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  Click any frame to inspect ELA, histogram delta, and sharpness
                </span>
              </div>

              <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {result.frame_analysis.frames.map((frame, i) => {
                  const flagged = frame.score >= 0.58;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedVideoFrame(i)}
                      className={`w-32 shrink-0 rounded-lg border p-1.5 text-left transition-colors ${
                        selectedVideoFrame === i
                          ? 'border-amber-400 bg-amber-950/35'
                          : flagged
                            ? 'border-rose-500/50 bg-rose-950/30'
                            : 'border-slate-700 bg-[#0d1526]'
                      }`}
                    >
                      <img
                        src={frame.thumbnail_base64}
                        alt={`Keyframe at ${frame.timestamp}`}
                        className="h-18 w-full rounded-xs object-cover"
                      />
                      <p className="mt-1.5 mb-0 font-mono-tabular text-[11px] text-slate-200">
                        {frame.timestamp} ·{' '}
                        <strong className={flagged ? 'text-rose-400' : 'text-emerald-400'}>
                          {Math.round(frame.score * 100)}%
                        </strong>
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedVideoFrame !== null && result.frame_analysis.frames[selectedVideoFrame] && (
                <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <img
                    src={result.frame_analysis.frames[selectedVideoFrame].thumbnail_base64}
                    alt="Selected video keyframe"
                    className="w-36 rounded-lg border border-slate-700"
                  />
                  <div className="space-y-1 font-mono-tabular text-xs text-slate-300">
                    <p className="m-0 text-sm font-semibold text-amber-300">
                      Keyframe at {result.frame_analysis.frames[selectedVideoFrame].timestamp}
                    </p>
                    <p className="m-0">
                      Per-Frame ELA: <strong className="text-slate-100">{result.frame_analysis.frames[selectedVideoFrame].ela_score}%</strong> ·
                      Inter-Frame Histogram Delta: <strong className="text-slate-100">{result.frame_analysis.frames[selectedVideoFrame].temporal_delta}%</strong> ·
                      Sharpness Index: <strong className="text-slate-100">{result.frame_analysis.frames[selectedVideoFrame].sharpness_index}</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AUDIO WAVEFORM & DSP DIAGNOSTICS */}
          {result.media_type === 'audio' && result.audio_forensics && (
            <div className="mt-7 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-editorial text-xl font-bold text-slate-50">
                  Acoustic Waveform &amp; Voice-Clone DSP Analysis
                </h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {result.audio_forensics.duration_seconds}s · {result.audio_forensics.sample_rate.toLocaleString()} Hz · {result.audio_forensics.channels}ch
                </span>
              </div>

              {/* Real RMS Peak Waveform Visualization */}
              <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5">
                <div className="flex h-28 items-end gap-[3px]" aria-label="Audio RMS energy waveform">
                  {result.audio_forensics.waveform_peaks.map((peak, idx) => {
                    const isDeadSilence = peak <= 0.02;
                    return (
                      <div
                        key={idx}
                        className={`flex-1 rounded-t-xs ${
                          isDeadSilence ? 'bg-rose-500/60' : 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                        }`}
                        style={{ height: `${Math.max(4, Math.round(peak * 100))}%` }}
                        title={`Segment ${idx + 1}: ${Math.round(peak * 100)}% amplitude`}
                      />
                    );
                  })}
                </div>
                <p className="mt-2 mb-0 font-mono-tabular text-[11px] text-slate-400">
                  RMS Energy Envelope (64 windows) — Rose floor bars highlight unnatural dead-zero digital silence windows.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Silence Floor Uniformity</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-emerald-400">
                    {result.audio_forensics.silence_floor_uniformity}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Splice Discontinuity</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-amber-300">
                    {result.audio_forensics.splice_discontinuity_score}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Spectral ZCR Smoothness</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-sky-400">
                    {result.audio_forensics.spectral_flatness_score}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                  <p className="font-mono-tabular text-xs text-slate-400">Amplitude Clipping</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-100">
                    {result.audio_forensics.clipping_ratio_pct}%
                  </p>
                </div>
              </div>

              {result.audio_forensics.anomaly_segments.length > 0 && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-4">
                  <p className="font-mono-tabular text-xs font-semibold text-rose-400">
                    Flagged Acoustic Transitions
                  </p>
                  <ul className="mt-2 space-y-1.5 pl-4 text-xs text-slate-300">
                    {result.audio_forensics.anomaly_segments.map((seg, i) => (
                      <li key={i}>
                        <strong className="font-mono-tabular text-slate-100">{seg.timestamp}</strong> — {seg.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* URL STRUCTURAL FORENSICS */}
          {result.url_forensics && (
            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                <p className="font-mono-tabular text-xs font-semibold text-sky-400">
                  Domain Pedigree Audit
                </p>
                <dl className="mt-3 space-y-1.5 font-mono-tabular text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Resolved Host</dt>
                    <dd className="m-0 font-semibold text-slate-100">{result.url_forensics.hostname}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Classification</dt>
                    <dd className="m-0 font-semibold text-slate-100">{result.url_forensics.domain_category}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Transport / TLD Risk</dt>
                    <dd className="m-0 font-semibold text-slate-100">
                      {result.url_forensics.protocol} · {result.url_forensics.tld_risk.toUpperCase()}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Impersonation Target</dt>
                    <dd className={`m-0 font-semibold ${result.url_forensics.typosquat_target ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {result.url_forensics.typosquat_target || 'None detected'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
                <p className="font-mono-tabular text-xs font-semibold text-slate-200">
                  Structural Risk &amp; Credibility Signals
                </p>
                {result.url_forensics.risk_factors.length > 0 && (
                  <ul className="mt-2 space-y-1 pl-4 text-xs text-rose-300">
                    {result.url_forensics.risk_factors.map((rf, i) => (
                      <li key={i}>{rf}</li>
                    ))}
                  </ul>
                )}
                {result.url_forensics.credibility_factors.length > 0 && (
                  <ul className="mt-2 space-y-1 pl-4 text-xs text-emerald-300">
                    {result.url_forensics.credibility_factors.map((cf, i) => (
                      <li key={i}>{cf}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* CONTEXTUAL DEEP STUDY & VERIFICATION RESOURCES PLAYBOOK */}
          <DeepStudyPanel
            report={result.deep_study}
            mediaType={result.media_type}
            claimText={analyzedSourceText}
            submittedUrl={mode === 'url' ? urlInput : mode === 'video' && videoMode === 'url' ? videoUrl : undefined}
            imageBase64={mode === 'image' ? imageBase64Payload?.data : undefined}
            imageMimeType={mode === 'image' ? imageBase64Payload?.mimeType : undefined}
            onOpenFullStudyHub={onOpenStudyGuide}
          />

          {/* ANALYST ACCURACY FEEDBACK */}
          <div className="mt-8 border-t border-slate-800 pt-6">
            <p className="font-mono-tabular text-xs text-slate-400">Analyst Calibration Feedback</p>
            {!feedbackSubmitted ? (
              <div className="mt-3 space-y-3">
                <p className="m-0 text-sm text-slate-200">
                  Did this forensic assessment match your independent verification?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackChoice(true)}
                    aria-pressed={feedbackChoice === true}
                    className={`min-h-[38px] rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                      feedbackChoice === true
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-700 bg-[#0d1526] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    Accurate Verdict
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackChoice(false)}
                    aria-pressed={feedbackChoice === false}
                    className={`min-h-[38px] rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                      feedbackChoice === false
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-slate-700 bg-[#0d1526] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    Needs Revision
                  </button>
                </div>

                {feedbackChoice !== null && (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={feedbackNotes}
                      onChange={(e) => setFeedbackNotes(e.target.value)}
                      placeholder="Optional note on primary source or missing context..."
                      className="w-full rounded-lg border border-slate-700 bg-[#0b1120] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={handleFeedbackSubmit}
                      className="min-h-[38px] rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
                    >
                      Record Feedback
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                <Check className="h-4 w-4" aria-hidden="true" />
                Feedback saved to local calibration log.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
