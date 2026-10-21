import React, { useState, useRef, useEffect } from 'react';
import { ClaimType, AnalysisResult } from '../types';
import { analyzeText, analyzeImage, analyzeVideo, analyzeUrl } from '../services/analyzer';
import { SAMPLE_TEXT_PRESETS } from '../data/seedData';
import { BENCHMARK_DATASETS } from '../data/multiDatasets';

interface AnalyzeTabProps {
  initialText?: string;
  onRecordFeedback?: (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: string;
    notes: string;
  }) => void;
}

export const AnalyzeTab: React.FC<AnalyzeTabProps> = ({ initialText, onRecordFeedback }) => {
  const [mode, setMode] = useState<ClaimType>('text');
  const [textInput, setTextInput] = useState(initialText || '');
  const [activeBenchmark, setActiveBenchmark] = useState('ensemble');

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.5);
  const [imageDisplayMode, setImageDisplayMode] = useState<'side' | 'overlay'>('side');

  const [videoMode, setVideoMode] = useState<'upload' | 'url'>('upload');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedVideoFrame, setSelectedVideoFrame] = useState<number | null>(null);

  const [urlInput, setUrlInput] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [progress, setProgress] = useState(8);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [selectedAnnotation, setSelectedAnnotation] = useState<{
    text: string;
    label: string;
    description: string;
  } | null>(null);

  const [openPanels, setOpenPanels] = useState<Record<string, boolean>>({
    stats: true,
    phrases: true,
    meta: true,
    scores: true,
    multisignal: true,
  });

  const [feedbackChoice, setFeedbackChoice] = useState<boolean | null>(null);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const resultsRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialText) {
      setTextInput(initialText);
      setMode('text');
    }
  }, [initialText]);

  const LOADING_STEPS = [
    "Input received and verified",
    "Multi-dataset feature extraction...",
    "Evaluating stylistic and attribution signals...",
    "Running calibrated forensic classifier...",
    "Compiling classified intelligence report...",
  ];

  const [isDragOverImage, setIsDragOverImage] = useState(false);
  const [isDragOverVideo, setIsDragOverVideo] = useState(false);

  const togglePanel = (key: string) => {
    setOpenPanels(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleImageSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image too large. Maximum size is 10MB.");
      return;
    }
    setError(null);
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      setImageDimensions({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
    };
    img.src = url;
  };

  const removeImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageDimensions(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleVideoSelect = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError("Please choose a video file (MP4, MOV, or WebM).");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError("Video too large. Maximum size is 100MB.");
      return;
    }
    setError(null);
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);

    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.src = url;
    vid.onloadedmetadata = () => {
      setVideoDuration(vid.duration || 0);
    };
  };

  const removeVideo = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl(null);
    setVideoDuration(0);
    setSelectedVideoFrame(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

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

  const runAnalysis = async () => {
    setError(null);
    setResult(null);
    setSelectedAnnotation(null);
    setFeedbackChoice(null);
    setFeedbackNotes('');
    setFeedbackSubmitted(false);

    if (mode === 'text') {
      const text = textInput.trim();
      if (text.length < 20) {
        setError("Please enter at least 20 characters for a rigorous forensic analysis.");
        return;
      }
    } else if (mode === 'image') {
      if (!imageFile) {
        setError("Please upload an image file first.");
        return;
      }
    } else if (mode === 'video') {
      if (videoMode === 'upload' && !videoFile) {
        setError("Please select a video file first.");
        return;
      }
      if (videoMode === 'url' && !videoUrl.trim()) {
        setError("Please enter a video URL first.");
        return;
      }
    } else if (mode === 'url') {
      if (!urlInput.trim()) {
        setError("Please paste a news article URL first.");
        return;
      }
    }

    setIsLoading(true);
    setLoadingStep(0);
    setProgress(15);

    const interval = setInterval(() => {
      setLoadingStep(prev => {
        if (prev < LOADING_STEPS.length - 1) {
          setProgress(p => Math.min(92, p + 18));
          return prev + 1;
        }
        return prev;
      });
    }, 320);

    try {
      let res: AnalysisResult;
      if (mode === 'text') {
        res = analyzeText(textInput.trim(), undefined, activeBenchmark);
      } else if (mode === 'image') {
        res = await analyzeImage(imageFile!);
      } else if (mode === 'video') {
        if (videoMode === 'upload') {
          res = await analyzeVideo(videoFile!);
        } else {
          res = await analyzeUrl(videoUrl.trim());
        }
      } else {
        res = await analyzeUrl(urlInput.trim());
      }

      clearInterval(interval);
      setProgress(100);
      setLoadingStep(LOADING_STEPS.length - 1);

      setTimeout(() => {
        setIsLoading(false);
        setResult(res);
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }, 350);

    } catch (err: any) {
      clearInterval(interval);
      setIsLoading(false);
      setError(err?.message || "An unexpected error occurred during classification.");
    }
  };

  const handleFeedbackSubmit = () => {
    if (feedbackChoice === null) return;
    if (onRecordFeedback && result) {
      onRecordFeedback({
        correct: feedbackChoice,
        input_mode: mode,
        predicted_label: result.label,
        notes: feedbackNotes,
      });
    }
    setFeedbackSubmitted(true);
  };

  const handleExportDossier = () => {
    if (!result) return;
    const reportText = `========================================================
BECON AI — CLASSIFIED INTELLIGENCE DOSSIER
========================================================
TIMESTAMP: ${new Date().toISOString()}
ANALYSIS MODE: ${mode.toUpperCase()}
ACTIVE BENCHMARK: ${activeBenchmark.toUpperCase()}
VERDICT: ${result.label.toUpperCase()}
CONFIDENCE: ${result.confidence}%
PROBABILITY BREAKDOWN:
  - Fake: ${result.probability_fake}%
  - Real: ${result.probability_real}%

SUMMARY BRIEF:
${result.explanation}

MULTI-SIGNAL EVALUATION:
  - Lexical Sensationalism Index: ${result.multi_signal?.lexicalSensationalism ?? 'n/a'}/100
  - Source Attribution Credibility: ${result.multi_signal?.sourceAttribution ?? 'n/a'}/100
  - Syntactic Sobriety: ${result.multi_signal?.syntacticSobriety ?? 'n/a'}/100
  - Facticity Consensus: ${result.multi_signal?.facticityConsistency ?? 'n/a'}/100

TEXT STATISTICS:
  - Word Count: ${result.text_stats.word_count}
  - Sentences: ${result.text_stats.sentence_count}
  - Exclamation Marks: ${result.text_stats.exclamation_marks}
  - Uppercase Word Ratio: ${result.text_stats.uppercase_word_ratio_pct}%

FLAGGED PHRASES (${result.suspicious_phrases.length}):
${result.suspicious_phrases.map(p => `  - "${p.phrase}" [${p.category}]`).join('\n')}

END CLASSIFIED REPORT
========================================================`;

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `becon_dossier_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
  };

  return (
    <div className="tab-panel is-active" id="tab-analyze">
      {/* Mode Selector */}
      <div className="mode-selector">
        <button
          type="button"
          className={`mode-btn ${mode === 'text' ? 'is-active' : ''}`}
          onClick={() => { setMode('text'); setError(null); }}
        >
          <span className="label-full">Text Analysis</span>
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'image' ? 'is-active' : ''}`}
          onClick={() => { setMode('image'); setError(null); }}
        >
          <span className="label-full">Image Forensics</span>
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'video' ? 'is-active' : ''}`}
          onClick={() => { setMode('video'); setError(null); }}
        >
          <span className="label-full">Video Forensics</span>
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'url' ? 'is-active' : ''}`}
          onClick={() => { setMode('url'); setError(null); }}
        >
          <span className="label-full">URL Extraction</span>
        </button>
      </div>

      {/* TEXT MODE */}
      {mode === 'text' && (
        <div className="input-panel is-active card" id="panel-text">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Active Evaluation Benchmark:
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn--sm ${activeBenchmark === 'ensemble' ? 'btn--primary' : 'btn--ghost'}`}
                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                onClick={() => setActiveBenchmark('ensemble')}
              >
                Cross-Domain Ensemble
              </button>
              {BENCHMARK_DATASETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`btn btn--sm ${activeBenchmark === b.id ? 'btn--primary' : 'btn--ghost'}`}
                  style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                  onClick={() => setActiveBenchmark(b.id)}
                >
                  {b.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="textarea-wrap">
            <textarea
              className="becon-textarea"
              id="textInput"
              placeholder="Paste a news article, headline, political claim, or viral post for multi-signal verification..."
              maxLength={50000}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="char-count">
            <span>Characters: {textInput.length.toLocaleString()} / 50,000</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Load Test Presets:</span>
              {SAMPLE_TEXT_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn--sm btn--ghost"
                  style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                  onClick={() => setTextInput(p.text)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn--primary btn--block"
            id="analyzeTextBtn"
            disabled={isLoading}
            onClick={runAnalysis}
          >
            {isLoading ? <span className="spinner" /> : "Run Multi-Signal Forensic Analysis"}
          </button>
        </div>
      )}

      {/* IMAGE MODE */}
      {mode === 'image' && (
        <div className="input-panel is-active card" id="panel-image">
          {!imagePreviewUrl ? (
            <div
              className={`drop-zone ${isDragOverImage ? 'is-dragover' : ''}`}
              id="imageDropZone"
              onClick={() => imageInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragOverImage(true); }}
              onDragLeave={() => setIsDragOverImage(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOverImage(false);
                if (e.dataTransfer.files[0]) handleImageSelect(e.dataTransfer.files[0]);
              }}
            >
              <div className="drop-zone__icon">+</div>
              <div style={{ fontWeight: 600, color: 'var(--text-bright)' }}>Drop image here or click to upload</div>
              <div className="drop-zone__hint">Supports JPG, PNG, WebP · Max 10MB · Evaluates Error Level Analysis (ELA) and sensor noise variance</div>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleImageSelect(e.target.files[0]);
                }}
              />
            </div>
          ) : (
            <div className="preview-row">
              <img className="preview-thumb" src={imagePreviewUrl} alt="preview" />
              <div className="preview-meta">
                <strong>{imageFile?.name}</strong>
                {imageFile && formatBytes(imageFile.size)}
                {imageDimensions && ` · ${imageDimensions.width}×${imageDimensions.height}px`}
              </div>
              <button type="button" className="preview-remove" onClick={removeImage}>
                Remove
              </button>
            </div>
          )}
          <button
            type="button"
            className="btn btn--primary btn--block"
            id="analyzeImageBtn"
            style={{ marginTop: '16px' }}
            disabled={isLoading || !imageFile}
            onClick={runAnalysis}
          >
            {isLoading ? <span className="spinner" /> : "Run Classical Image Forensics (ELA)"}
          </button>
        </div>
      )}

      {/* VIDEO MODE */}
      {mode === 'video' && (
        <div className="input-panel is-active card" id="panel-video">
          <div id="videoInputContainer">
            <div className="tab-toggle">
              <button
                type="button"
                className={videoMode === 'upload' ? 'is-active' : ''}
                onClick={() => setVideoMode('upload')}
              >
                Upload Local Video
              </button>
              <button
                type="button"
                className={videoMode === 'url' ? 'is-active' : ''}
                onClick={() => setVideoMode('url')}
              >
                Inspect Video URL
              </button>
            </div>

            {videoMode === 'upload' ? (
              !videoPreviewUrl ? (
                <div
                  className={`drop-zone ${isDragOverVideo ? 'is-dragover' : ''}`}
                  onClick={() => videoInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOverVideo(true); }}
                  onDragLeave={() => setIsDragOverVideo(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOverVideo(false);
                    if (e.dataTransfer.files[0]) handleVideoSelect(e.dataTransfer.files[0]);
                  }}
                >
                  <div className="drop-zone__icon">📁</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-bright)' }}>Drop or click to upload video</div>
                  <div className="drop-zone__hint">MP4, MOV, WebM · Max 100MB · Performs automatic keyframe temporal extraction</div>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleVideoSelect(e.target.files[0]);
                    }}
                  />
                </div>
              ) : (
                <div className="preview-row">
                  <div className="scanline-wrap" style={{ width: '92px', height: '92px' }}>
                    <video src={videoPreviewUrl} className="preview-thumb" muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="preview-meta">
                    <strong>{videoFile?.name}</strong>
                    Duration: {formatDuration(videoDuration)} · {videoFile && formatBytes(videoFile.size)}
                  </div>
                  <button type="button" className="preview-remove" onClick={removeVideo}>
                    Remove
                  </button>
                </div>
              )
            ) : (
              <div style={{ marginTop: '8px' }}>
                <input
                  type="url"
                  className="becon-input"
                  placeholder="https://youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
                <p className="drop-zone__hint" style={{ marginTop: '8px' }}>
                  Note: In sandbox environments, video URL inspection parses available transcript and metadata. Uploading a video file tests local keyframe forensics directly.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn--primary btn--block"
            id="analyzeVideoBtn"
            style={{ marginTop: '16px' }}
            disabled={isLoading || (videoMode === 'upload' && !videoFile) || (videoMode === 'url' && !videoUrl.trim())}
            onClick={runAnalysis}
          >
            {isLoading ? <span className="spinner" /> : "Extract Keyframes & Run Forensics"}
          </button>
        </div>
      )}

      {/* URL MODE */}
      {mode === 'url' && (
        <div className="input-panel is-active card" id="panel-url">
          <div className="url-row">
            <input
              type="url"
              className="becon-input"
              id="urlInput"
              placeholder="https://example.com/news-article"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
          </div>
          <p className="drop-zone__hint" style={{ margin: '8px 0 0' }}>
            Extracts source domain attribution, parses headline syntax, and runs multi-signal text classification.
          </p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            id="analyzeUrlBtn"
            style={{ marginTop: '16px' }}
            disabled={isLoading || !urlInput.trim()}
            onClick={runAnalysis}
          >
            {isLoading ? <span className="spinner" /> : "Extract Article & Verify"}
          </button>
        </div>
      )}

      {/* ERROR NOTICE */}
      {error && (
        <div className="notice notice--error" style={{ display: 'block' }}>
          {error}
        </div>
      )}

      {/* LOADING STATE */}
      {isLoading && (
        <div className="loading-panel" style={{ marginTop: '20px' }}>
          <div className="loading-panel__title">Multi-Signal Dossier Classification</div>
          <ul className="loading-steps">
            {LOADING_STEPS.map((step, idx) => {
              const isDone = idx < loadingStep;
              const isActive = idx === loadingStep;
              return (
                <li
                  key={idx}
                  className={isDone ? 'is-done' : isActive ? 'is-active' : ''}
                >
                  <span className="dot" />
                  {step}
                </li>
              );
            })}
          </ul>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* RESULTS DOSSIER */}
      {result && !isLoading && (
        <div ref={resultsRef} className="dossier" id="resultsContainer">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={handleExportDossier}
            >
              Export Dossier Report (.txt)
            </button>
          </div>

          {result.extraction && (
            <div style={{ marginBottom: '16px', borderBottom: '1px dashed var(--border-default)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>Source: {result.extraction.source_domain || 'unknown'}</span>
                <span>{result.extraction.author ? `By ${result.extraction.author}` : ''}</span>
              </div>
              {result.extraction.title && (
                <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--text-bright)', margin: '8px 0 0', fontSize: '1.2rem' }}>
                  {result.extraction.title}
                </h3>
              )}
            </div>
          )}

          <div className="stamp-zone">
            <div className={`stamp stamp--${result.label.toLowerCase()}`}>
              {result.label}
            </div>
            <div className="confidence-line">
              <div className="confidence-label">
                <span>Model Confidence</span>
                <span>{result.confidence}%</span>
              </div>
              <div className="meter-track">
                <div
                  className={`meter-fill meter-fill--${result.label.toLowerCase()}`}
                  style={{ width: `${result.confidence}%` }}
                />
              </div>
            </div>

            <div className="prob-breakdown">
              <div className="prob-row">
                <span>Fake</span>
                <div className="prob-track">
                  <div className="prob-fill prob-fill--fake" style={{ width: `${result.probability_fake}%` }} />
                </div>
                <span>{result.probability_fake}%</span>
              </div>
              <div className="prob-row">
                <span>Real</span>
                <div className="prob-track">
                  <div className="prob-fill prob-fill--real" style={{ width: `${result.probability_real}%` }} />
                </div>
                <span>{result.probability_real}%</span>
              </div>
            </div>
          </div>

          <div className="report-box">
            <div className="report-box__header">
              <span>CLASSIFIED ANALYSIS REPORT // DOSSIER REF #{Math.floor(Math.random() * 89999 + 10000)}</span>
              <span>{new Date().toISOString().slice(0, 16).replace("T", " ")} UTC</span>
            </div>
            <p>{result.explanation}</p>
            {result.suspicious_phrases.length > 0 ? (
              <ul className="indicator-list">
                {Array.from(new Set(result.suspicious_phrases.map(p => p.category))).map((cat, i) => (
                  <li key={i}>{cat} markers identified</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>
                No sensational or deceptive phrases detected in lexical scan.
              </p>
            )}
            <div className="report-box__footer">─── END VERDICT DOSSIER ───</div>
          </div>

          {result.multi_signal && (
            <div style={{ marginTop: '20px' }}>
              <div className="section-title">Multi-Signal Forensic Scorecard</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                <div className="model-fact">
                  <div className="model-fact__label">Sensationalism Index</div>
                  <div className="model-fact__value" style={{ color: result.multi_signal.lexicalSensationalism > 50 ? 'var(--accent-red-bright)' : 'var(--text-bright)' }}>
                    {result.multi_signal.lexicalSensationalism}/100
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {result.multi_signal.lexicalSensationalism > 50 ? 'High emotional trigger density' : 'Restrained, objective language'}
                  </div>
                </div>

                <div className="model-fact">
                  <div className="model-fact__label">Source Attribution Credibility</div>
                  <div className="model-fact__value" style={{ color: result.multi_signal.sourceAttribution > 60 ? 'var(--accent-teal-bright)' : 'inherit' }}>
                    {result.multi_signal.sourceAttribution}/100
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {result.multi_signal.sourceAttribution > 60 ? 'Named institutional attribution' : 'Anonymous / unverified appeals'}
                  </div>
                </div>

                <div className="model-fact">
                  <div className="model-fact__label">Syntactic Sobriety</div>
                  <div className="model-fact__value">
                    {result.multi_signal.syntacticSobriety}/100
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Balanced capitalization & punctuation
                  </div>
                </div>

                <div className="model-fact">
                  <div className="model-fact__label">Facticity Consensus</div>
                  <div className="model-fact__value">
                    {result.multi_signal.facticityConsistency}/100
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Correlation with verified news wires
                  </div>
                </div>
              </div>
            </div>
          )}

          {(mode === 'text' || mode === 'url') && result.annotated_spans && result.annotated_spans.length > 0 && (
            <div style={{ marginTop: '20px' }}>
              <div className="section-title">Interactive In-Text Linguistic Evidence (Click a highlighted span)</div>
              <div
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px',
                  fontFamily: 'var(--font-typewriter)',
                  fontSize: '0.92rem',
                  lineHeight: 1.8,
                  color: 'var(--text-primary)',
                }}
              >
                <div>
                  {result.annotated_spans.map((span, i) => {
                    let bgColor = 'rgba(217, 119, 6, 0.25)';
                    let textColor = 'var(--accent-amber-bright)';
                    if (span.type === 'credible_attribution') {
                      bgColor = 'rgba(13, 148, 136, 0.25)';
                      textColor = 'var(--accent-teal-bright)';
                    } else if (span.type === 'emotional') {
                      bgColor = 'rgba(220, 38, 38, 0.25)';
                      textColor = 'var(--accent-red-bright)';
                    }
                    return (
                      <span
                        key={i}
                        onClick={() => setSelectedAnnotation(span)}
                        style={{
                          background: bgColor,
                          color: textColor,
                          padding: '2px 6px',
                          borderRadius: '3px',
                          margin: '0 2px',
                          cursor: 'pointer',
                          borderBottom: `2px solid ${textColor}`,
                          fontWeight: 600,
                        }}
                        title={`${span.label}: ${span.description}`}
                      >
                        "{span.text}"
                      </span>
                    );
                  })}
                </div>

                {selectedAnnotation && (
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '10px 14px',
                      background: 'var(--bg-elevated)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-strong)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <strong style={{ color: 'var(--text-bright)' }}>Flagged Segment: "{selectedAnnotation.text}"</strong>
                    <div style={{ color: 'var(--accent-amber-bright)', margin: '2px 0' }}>
                      Diagnostic Category: {selectedAnnotation.label}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      {selectedAnnotation.description}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {mode === 'image' && result.heatmap_base64 && (
            <div style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div className="section-title">Forensic Compression & Noise Analysis</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`btn btn--sm ${imageDisplayMode === 'side' ? 'btn--primary' : 'btn--ghost'}`}
                    onClick={() => setImageDisplayMode('side')}
                  >
                    Side-by-Side
                  </button>
                  <button
                    type="button"
                    className={`btn btn--sm ${imageDisplayMode === 'overlay' ? 'btn--primary' : 'btn--ghost'}`}
                    onClick={() => setImageDisplayMode('overlay')}
                  >
                    Interactive Overlay Slider
                  </button>
                </div>
              </div>

              {imageDisplayMode === 'side' ? (
                <div className="media-analysis-grid">
                  <figure>
                    <img src={imagePreviewUrl || ''} alt="original" />
                    <figcaption>Original uploaded image</figcaption>
                  </figure>
                  <figure>
                    <img src={result.heatmap_base64} alt="forensic heatmap" />
                    <figcaption>Error-Level Analysis (ELA) heatmap — brighter red/amber indicates resaved or edited compression discrepancies</figcaption>
                  </figure>
                </div>
              ) : (
                <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ position: 'relative', width: '100%', maxWidth: '640px', margin: '0 auto', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}>
                    <img src={imagePreviewUrl || ''} alt="original" style={{ width: '100%', display: 'block' }} />
                    <img
                      src={result.heatmap_base64}
                      alt="forensic heatmap"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: heatmapOpacity,
                        pointerEvents: 'none',
                        mixBlendMode: 'screen',
                      }}
                    />
                  </div>
                  <div style={{ maxWidth: '400px', margin: '14px auto 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Original
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={heatmapOpacity}
                      onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                      style={{ flex: 1 }}
                    />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-red-bright)' }}>
                      ELA Overlay ({(heatmapOpacity * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>
              )}

              <div className="evidence-grid" style={{ marginTop: '16px' }}>
                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('meta')}>
                    <span>Image Metadata</span>
                    <span>{openPanels.meta ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.meta && (
                    <div className="evidence-panel__body">
                      <div className="evidence-stat">
                        <span>Dimensions</span>
                        <strong>{result.image_metadata?.width}×{result.image_metadata?.height}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Format</span>
                        <strong>{result.image_metadata?.format}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Size</span>
                        <strong>{result.image_metadata?.size_kb} KB</strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('scores')}>
                    <span>Score Breakdown</span>
                    <span>{openPanels.scores ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.scores && (
                    <div className="evidence-panel__body">
                      <div className="evidence-stat">
                        <span>Visual (forensics) score</span>
                        <strong>{result.visual_score}%</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Findings Detected</span>
                        <strong>{result.forensic_findings?.length || 0}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {mode === 'video' && result.frame_analysis && (
            <div style={{ marginTop: '20px' }}>
              <div className="section-title">
                Frame-by-frame analysis ({result.frame_analysis.total_frames_analyzed} frames, {result.frame_analysis.flagged_frames} flagged)
              </div>
              <div className="frame-strip">
                {result.frame_analysis.frames.map((frame, i) => (
                  <div
                    key={i}
                    className={`frame-chip ${frame.score >= 0.5 ? 'is-flagged' : ''}`}
                    onClick={() => setSelectedVideoFrame(i)}
                  >
                    <img src={frame.thumbnail_base64} alt={`frame ${frame.timestamp}`} />
                    <div className="frame-chip__meta">
                      {frame.timestamp} · {Math.round(frame.score * 100)}%
                    </div>
                  </div>
                ))}
              </div>

              {selectedVideoFrame !== null && result.frame_analysis.frames[selectedVideoFrame] && (
                <div style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-sm)', marginTop: '12px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <img
                    src={result.frame_analysis.frames[selectedVideoFrame].thumbnail_base64}
                    alt="inspected frame"
                    style={{ width: '120px', borderRadius: 'var(--radius-sm)' }}
                  />
                  <div>
                    <strong>Inspected Keyframe at {result.frame_analysis.frames[selectedVideoFrame].timestamp}</strong>
                    <div style={{ fontSize: '0.8rem', color: result.frame_analysis.frames[selectedVideoFrame].score >= 0.5 ? 'var(--accent-red-bright)' : 'var(--accent-teal-bright)', marginTop: '4px' }}>
                      Anomaly Score: {Math.round(result.frame_analysis.frames[selectedVideoFrame].score * 100)}% ({result.frame_analysis.frames[selectedVideoFrame].label})
                    </div>
                  </div>
                </div>
              )}

              <div className="evidence-grid" style={{ marginTop: '16px' }}>
                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('meta')}>
                    <span>Video Metadata</span>
                    <span>{openPanels.meta ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.meta && (
                    <div className="evidence-panel__body">
                      <div className="evidence-stat">
                        <span>Duration</span>
                        <strong>{formatDuration(result.video_metadata?.duration_seconds || 0)}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Resolution</span>
                        <strong>{result.video_metadata?.width}×{result.video_metadata?.height}</strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('scores')}>
                    <span>Fusion Weights</span>
                    <span>{openPanels.scores ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.scores && (
                    <div className="evidence-panel__body">
                      <div className="evidence-stat">
                        <span>Frame Weight</span>
                        <strong>{result.fusion_weights?.frame}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Audio Weight</span>
                        <strong>{result.fusion_weights?.audio}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Metadata Weight</span>
                        <strong>{result.fusion_weights?.meta}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {(mode === 'text' || mode === 'url') && (
            <>
              <div className="evidence-grid">
                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('stats')}>
                    <span>Text Stats</span>
                    <span>{openPanels.stats ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.stats && (
                    <div className="evidence-panel__body">
                      <div className="evidence-stat">
                        <span>Words</span>
                        <strong>{result.text_stats.word_count}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Sentences</span>
                        <strong>{result.text_stats.sentence_count}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Avg sentence length</span>
                        <strong>{result.text_stats.avg_sentence_length}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Exclamation marks</span>
                        <strong>{result.text_stats.exclamation_marks}</strong>
                      </div>
                      <div className="evidence-stat">
                        <span>Uppercase word ratio</span>
                        <strong>{result.text_stats.uppercase_word_ratio_pct}%</strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="evidence-panel">
                  <div className="evidence-panel__head" onClick={() => togglePanel('phrases')}>
                    <span>Flagged Phrases ({result.suspicious_phrases.length})</span>
                    <span>{openPanels.phrases ? '▾' : '▸'}</span>
                  </div>
                  {openPanels.phrases && (
                    <div className="evidence-panel__body">
                      {result.suspicious_phrases.length > 0 ? (
                        <div>
                          {result.suspicious_phrases.map((p, i) => (
                            <span key={i} className="phrase-chip">
                              "{p.phrase}" → {p.category}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p style={{ color: 'var(--text-muted)', margin: 0 }}>None detected.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="chart-box" id="featureChart">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <span>Top influential terms in this text</span>
                  <span>
                    <span style={{ color: 'var(--accent-red-bright)' }}>■</span> fake-leaning &nbsp;
                    <span style={{ color: 'var(--accent-teal-bright)' }}>■</span> real-leaning
                  </span>
                </div>
                {result.top_features.length > 0 ? (
                  result.top_features.map((feat, idx) => {
                    const maxAbs = Math.max(...result.top_features.map(f => Math.abs(f.contribution)), 0.0001);
                    const pct = Math.max(4, (Math.abs(feat.contribution) / maxAbs) * 100);
                    const isTermFake = feat.contribution >= 0;
                    const barColor = isTermFake ? "var(--accent-red)" : "var(--accent-teal)";
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '110px 1fr 50px',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '6px',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.76rem'
                        }}
                      >
                        <span
                          style={{
                            color: 'var(--text-secondary)',
                            textAlign: 'right',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={feat.term}
                        >
                          {feat.term}
                        </span>
                        <span style={{ background: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden', height: '14px', display: 'block' }}>
                          <span
                            style={{
                              display: 'block',
                              height: '100%',
                              width: `${pct}%`,
                              background: barColor,
                              borderRadius: '3px'
                            }}
                          />
                        </span>
                        <span style={{ color: isTermFake ? 'var(--accent-red-bright)' : 'var(--accent-teal-bright)' }}>
                          {isTermFake ? 'FAKE' : 'REAL'}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                    No strong individual terms drove this prediction — it's spread across the whole text.
                  </p>
                )}
              </div>
            </>
          )}

          <div className="feedback-box">
            <div className="section-title">Audit Record — Was this classification accurate?</div>
            <div className="feedback-actions">
              <button
                type="button"
                className={`btn btn--sm ${feedbackChoice === true ? 'is-selected correct' : ''}`}
                onClick={() => setFeedbackChoice(true)}
              >
                Accurate Verdict
              </button>
              <button
                type="button"
                className={`btn btn--sm ${feedbackChoice === false ? 'is-selected incorrect' : ''}`}
                onClick={() => setFeedbackChoice(false)}
              >
                Inaccurate / Flagged
              </button>
            </div>
            <textarea
              className="feedback-note"
              placeholder="Record forensic notes, ground-truth URL, or reviewer commentary for this case..."
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
            />
            <div style={{ marginTop: '8px' }}>
              <button
                type="button"
                className="btn btn--sm"
                disabled={feedbackChoice === null || feedbackSubmitted}
                onClick={handleFeedbackSubmit}
              >
                {feedbackSubmitted ? "Recorded in Audit Log" : "Submit Case Review"}
              </button>
            </div>
            {feedbackSubmitted && (
              <div style={{ marginTop: '8px', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-teal-bright)' }}>
                Audit feedback recorded in local intelligence ledger.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
