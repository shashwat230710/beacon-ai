import {
  AnalysisResult,
  DualQuestionAssessment,
  FrameAnalysisItem,
  ImageForensicMetrics,
  VerdictLabel,
} from '../types';
import {
  classifyTextEnsemble,
  classifyUrlStandalone,
  computeAudioMetricsFromSamples,
  inspectImageBinaryHeaders,
} from './mlEngine';
import { scanScamShield } from './scamShield';
import { buildContextualDeepStudy } from '../data/deepStudyLibrary';

// Re-export pure helpers for direct component & test imports
export {
  computeTextStats,
  computeTopFeatures,
  extractAnnotationSpans,
  findSuspiciousPhrases,
  classifyTextEnsemble,
  analyzeUrlStructure,
  inspectImageBinaryHeaders,
} from './mlEngine';

/**
 * Text Style Signals + Scam Shield Analysis
 * Note: Style signals alone never prove truth or accuse text of being AI-written.
 */
export function analyzeText(
  text: string,
  sourceExtraction?: AnalysisResult['extraction'],
  benchmarkProfile: string = 'ensemble'
): AnalysisResult {
  return classifyTextEnsemble(text, sourceExtraction, benchmarkProfile);
}

/**
 * URL Structural Forensics + Extracted Article / Optional Excerpt Classification
 */
export async function analyzeUrl(
  url: string,
  optionalExcerpt?: string
): Promise<AnalysisResult> {
  return classifyUrlStandalone(url, optionalExcerpt);
}

export interface AnalyzeImageOptions {
  ocrText?: string;
  isPaymentReceipt?: boolean;
  ocrPlatformHint?: string;
  ocrConfidence?: 'high' | 'medium' | 'low';
}

/**
 * Provenance-First Visual Forensics (Becon AI 2.0):
 *  1. Provenance First: C2PA Content Credentials origin & AI generator manifest check
 *     (Missing metadata/watermarks prove NOTHING and NEVER count toward "real")
 *  2. Supporting Visual Clues: ELA @ Q=88, Laplacian PRNU Noise, Chromatic Alignment, 8x8 JPEG Grid
 *  3. Optional Screenshot OCR + Multilingual Scam Shield + Payment Bank-Check Rule
 */
export async function analyzeImage(
  file: File,
  options?: AnalyzeImageOptions
): Promise<AnalysisResult> {
  const t0 = performance.now();

  const [arrayBuffer, dataUrl] = await Promise.all([
    file.arrayBuffer(),
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }),
  ]);

  const exifInfo = inspectImageBinaryHeaders(new Uint8Array(arrayBuffer));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(32, Math.round(naturalWidth * scale));
  const height = Math.max(32, Math.round(naturalHeight * scale));

  const canvasA = document.createElement('canvas');
  canvasA.width = width;
  canvasA.height = height;
  const ctxA = canvasA.getContext('2d')!;
  ctxA.drawImage(img, 0, 0, width, height);

  const jpegUrl = canvasA.toDataURL('image/jpeg', 0.88);
  const recompressed = await new Promise<HTMLImageElement>((resolve, reject) => {
    const j = new Image();
    j.onload = () => resolve(j);
    j.onerror = reject;
    j.src = jpegUrl;
  });

  const canvasB = document.createElement('canvas');
  canvasB.width = width;
  canvasB.height = height;
  const ctxB = canvasB.getContext('2d')!;
  ctxB.drawImage(recompressed, 0, 0, width, height);

  const dataA = ctxA.getImageData(0, 0, width, height).data;
  const dataB = ctxB.getImageData(0, 0, width, height).data;

  // --- Supporting Clue 1: ELA & Hotspot Localization ---
  const heatCanvas = document.createElement('canvas');
  heatCanvas.width = width;
  heatCanvas.height = height;
  const heatCtx = heatCanvas.getContext('2d')!;
  const heatImgData = heatCtx.createImageData(width, height);
  const heatData = heatImgData.data;

  const pixelCount = width * height;
  const diffs = new Float32Array(pixelCount);
  const quadSums = [0, 0, 0, 0];
  const quadCounts = [0, 0, 0, 0];
  let totalDiff = 0;
  let maxDiff = 1;
  const halfW = width >> 1;
  const halfH = height >> 1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const idx = p * 4;
      const d =
        (Math.abs(dataA[idx] - dataB[idx]) +
          Math.abs(dataA[idx + 1] - dataB[idx + 1]) +
          Math.abs(dataA[idx + 2] - dataB[idx + 2])) /
        3;
      diffs[p] = d;
      totalDiff += d;
      if (d > maxDiff) maxDiff = d;

      const q = (y >= halfH ? 2 : 0) + (x >= halfW ? 1 : 0);
      quadSums[q] += d;
      quadCounts[q]++;
    }
  }

  const sampleStep = Math.max(1, Math.floor(pixelCount / 6000));
  const sampleDiffs: number[] = [];
  for (let i = 0; i < pixelCount; i += sampleStep) sampleDiffs.push(diffs[i]);
  sampleDiffs.sort((a, b) => a - b);
  const p95 = sampleDiffs[Math.floor(sampleDiffs.length * 0.95)] || 0;
  const meanDiff = totalDiff / pixelCount;

  const quadMeans = quadSums.map((s, i) => s / Math.max(1, quadCounts[i]));
  const maxQuad = Math.max(...quadMeans);
  const minQuad = Math.min(...quadMeans);
  const quadDisparity = (maxQuad - minQuad) / Math.max(0.5, meanDiff);
  const quadLabels = ['Top-Left', 'Top-Right', 'Bottom-Left', 'Bottom-Right'];
  const hotspotQuadrant =
    quadDisparity > 0.38 ? quadLabels[quadMeans.indexOf(maxQuad)] : 'Uniform Distribution';

  const elaScore = Math.min(
    1,
    Math.max(0, (0.52 * p95 + 0.28 * meanDiff) / 14 + Math.min(0.28, quadDisparity * 0.22))
  );

  for (let p = 0; p < pixelCount; p++) {
    const norm = Math.pow(diffs[p] / maxDiff, 0.72);
    const idx = p * 4;
    heatData[idx] = Math.min(255, Math.round(28 + 227 * Math.min(1, norm * 1.35)));
    heatData[idx + 1] = Math.min(255, Math.round(22 + 175 * Math.pow(norm, 1.8)));
    heatData[idx + 2] = Math.min(255, Math.round(32 * (1 - norm)));
    heatData[idx + 3] = 255;
  }
  heatCtx.putImageData(heatImgData, 0, 0);
  const heatmapBase64 = heatCanvas.toDataURL('image/png');

  // --- Supporting Clue 2: High-Pass Laplacian PRNU Noise ---
  const lum = new Float32Array(pixelCount);
  for (let p = 0; p < pixelCount; p++) {
    const idx = p * 4;
    lum[p] = 0.299 * dataA[idx] + 0.587 * dataA[idx + 1] + 0.114 * dataA[idx + 2];
  }

  const grid = 8;
  const gw = Math.max(4, Math.floor(width / grid));
  const gh = Math.max(4, Math.floor(height / grid));
  const blockNoiseEnergies: number[] = [];

  for (let gy = 1; gy < height - gh - 1; gy += gh) {
    for (let gx = 1; gx < width - gw - 1; gx += gw) {
      let lapSum = 0;
      let count = 0;
      for (let y = gy; y < gy + gh; y += 2) {
        for (let x = gx; x < gx + gw; x += 2) {
          const p = y * width + x;
          const lap = Math.abs(
            4 * lum[p] - lum[p - 1] - lum[p + 1] - lum[p - width] - lum[p + width]
          );
          lapSum += lap;
          count++;
        }
      }
      blockNoiseEnergies.push(lapSum / Math.max(1, count));
    }
  }

  let noiseScore = 0.22;
  if (blockNoiseEnergies.length > 4) {
    const meanN = blockNoiseEnergies.reduce((a, b) => a + b, 0) / blockNoiseEnergies.length || 1;
    const stdN = Math.sqrt(
      blockNoiseEnergies.reduce((a, b) => a + Math.pow(b - meanN, 2), 0) / blockNoiseEnergies.length
    );
    noiseScore = Math.min(1, Math.max(0, stdN / meanN / 1.85));
  }

  // --- Supporting Clue 3: Chromatic Aberration Alignment ---
  let rgMismatch = 0;
  let edgeCount = 0;
  for (let y = 2; y < height - 2; y += 3) {
    for (let x = 2; x < width - 2; x += 3) {
      const p = y * width + x;
      const gGrad = Math.abs(dataA[(p + 1) * 4 + 1] - dataA[(p - 1) * 4 + 1]);
      if (gGrad > 28) {
        const rGrad = Math.abs(dataA[(p + 1) * 4] - dataA[(p - 1) * 4]);
        const bGrad = Math.abs(dataA[(p + 1) * 4 + 2] - dataA[(p - 1) * 4 + 2]);
        rgMismatch += (Math.abs(rGrad - gGrad) + Math.abs(bGrad - gGrad)) / (2 * gGrad);
        edgeCount++;
      }
    }
  }
  const avgChromatic = edgeCount > 10 ? rgMismatch / edgeCount : 0.15;
  const chromaticScore = Math.min(1, Math.max(0, (avgChromatic - 0.12) / 0.55));

  // --- Supporting Clue 4: 8x8 JPEG Block-Boundary Ratio ---
  let boundaryDelta = 0;
  let boundaryCount = 0;
  let interiorDelta = 0;
  let interiorCount = 0;

  for (let y = 2; y < height - 2; y += 2) {
    for (let x = 2; x < width - 2; x++) {
      const d = Math.abs(lum[y * width + x] - lum[y * width + (x - 1)]);
      if (x % 8 === 0) {
        boundaryDelta += d;
        boundaryCount++;
      } else {
        interiorDelta += d;
        interiorCount++;
      }
    }
  }
  const bRatio =
    boundaryDelta / Math.max(1, boundaryCount) /
    Math.max(0.5, interiorDelta / Math.max(1, interiorCount));
  const blockinessScore = Math.min(1, Math.max(0, (bRatio - 0.96) / 0.35));

  // --- Provenance Risk (Becon 2.0: Missing metadata is strictly neutral 0.50, never lowers risk) ---
  const isAiProvenance =
    exifInfo.c2pa_origin === 'ai_generated' ||
    exifInfo.c2pa_origin === 'ai_edited' ||
    exifInfo.is_ai_generator_tagged;
  const isTrustedCapture =
    exifInfo.c2pa_origin === 'trusted_capture' && exifInfo.c2pa_signature_valid;

  let exifRisk = 0.5; // Neutral baseline — missing metadata proves nothing!
  if (isAiProvenance) {
    exifRisk = 0.96;
  } else if (isTrustedCapture) {
    exifRisk = 0.08;
  } else if (exifInfo.software_marker) {
    exifRisk = 0.76;
  } else if (exifInfo.has_exif && exifInfo.camera_marker) {
    // Plain EXIF camera tags are easily spoofed or stripped, so keep modest clue weight only
    exifRisk = 0.42;
  }

  const rawCombined =
    0.32 * elaScore +
    0.20 * noiseScore +
    0.12 * chromaticScore +
    0.10 * blockinessScore +
    0.26 * exifRisk;

  const hasCorroboratedTampering =
    Boolean(exifInfo.software_marker) &&
    (hotspotQuadrant !== 'Uniform Distribution' || blockinessScore > 0.55 || elaScore > 0.36);

  const combined = isAiProvenance
    ? Math.max(0.86, rawCombined)
    : isTrustedCapture
      ? Math.min(0.18, rawCombined)
      : Math.min(0.95, rawCombined + (hasCorroboratedTampering ? 0.18 : 0));

  const visualScorePct = Math.round(combined * 1000) / 10;

  // Optional screenshot OCR + Scam Shield
  const cleanOcr = options?.ocrText?.trim() || '';
  const ocrTextAnalysis = cleanOcr.length >= 12 ? classifyTextEnsemble(cleanOcr) : null;
  const scamShield =
    cleanOcr.length > 0 || options?.isPaymentReceipt
      ? scanScamShield(cleanOcr || file.name, { isPaymentReceiptHint: options?.isPaymentReceipt })
      : undefined;

  // Becon AI 2.0 Evidence-Based Verdict Decision
  let label: VerdictLabel = 'Not enough evidence';
  if (isAiProvenance) {
    label = 'Likely AI-generated';
  } else if (isTrustedCapture && !hasCorroboratedTampering) {
    label = 'Origin confirmed';
  } else if (hasCorroboratedTampering || (elaScore > 0.68 && noiseScore > 0.62)) {
    label = 'Likely AI-generated';
  } else if (scamShield?.flagged && scamShield.highest_severity === 'high') {
    label = 'Claim contradicted';
  } else {
    // Crucial Becon 2.0 rule: Missing metadata or calm pixels never earn "Origin confirmed" or "Real"
    label = 'Not enough evidence';
  }

  const confidence =
    label === 'Not enough evidence'
      ? Math.round((50 + Math.abs(visualScorePct - 50) * 0.4) * 10) / 10
      : Math.round(Math.max(visualScorePct, 100 - visualScorePct) * 10) / 10;

  const findings: string[] = [];
  if (isAiProvenance) {
    findings.push(
      `Content Credentials / binary metadata explicitly declares AI generation or editing (${exifInfo.c2pa_issuer || exifInfo.ai_generator_name || exifInfo.software_marker || 'AI manifest'}).`
    );
  } else if (isTrustedCapture) {
    findings.push(
      `Signed C2PA capture credential detected (${exifInfo.c2pa_issuer || exifInfo.camera_marker || 'Camera issuer'}). Note: an authentic capture can still carry a false caption.`
    );
  } else if (exifInfo.software_marker) {
    findings.push(
      `Image editor signature found in file headers (${exifInfo.software_marker}) alongside compression clues.`
    );
  } else {
    findings.push(
      'No signed Content Credentials (C2PA) or AI watermark found. Missing metadata proves nothing and does not confirm a real photo.'
    );
  }

  if (elaScore > 0.46) {
    findings.push(
      `Supporting clue: elevated Error Level Analysis delta (hotspot: ${hotspotQuadrant}), pointing to localized recompression or overlaid graphics.`
    );
  }
  if (noiseScore > 0.46) {
    findings.push(
      'Supporting clue: uneven high-pass Laplacian noise across the 8×8 grid suggests localized smoothing or composite regions.'
    );
  }
  if (chromaticScore > 0.5) {
    findings.push('Supporting clue: irregular color-channel edge dispersion on high-contrast boundaries.');
  }
  if (blockinessScore > 0.48) {
    findings.push('Supporting clue: 8×8 JPEG block boundaries indicate double compression or screenshot re-saving.');
  }
  if (scamShield?.flagged && scamShield.matches[0]) {
    findings.unshift(`Scam Shield (${scamShield.matches[0].title}): ${scamShield.matches[0].safe_next_step}`);
  }

  const imageMetrics: ImageForensicMetrics = {
    ela_score: Math.round(elaScore * 100),
    noise_variance_score: Math.round(noiseScore * 100),
    chromatic_score: Math.round(chromaticScore * 100),
    blockiness_score: Math.round(blockinessScore * 100),
    exif_risk_score: Math.round(exifRisk * 100),
    hotspot_quadrant: hotspotQuadrant,
  };

  const dual_assessment: DualQuestionAssessment = {
    ai_media_question: {
      status:
        isAiProvenance || hasCorroboratedTampering
          ? 'Likely AI-generated'
          : isTrustedCapture
            ? 'Origin confirmed'
            : 'Not enough evidence',
      summary: isAiProvenance
        ? `Likely AI-generated or edited — manifest/header names ${exifInfo.c2pa_issuer || exifInfo.ai_generator_name || exifInfo.software_marker || 'an AI generator'}.`
        : isTrustedCapture
          ? `Origin confirmed via signed capture credentials (${exifInfo.c2pa_issuer || 'camera manifest'}).`
          : hasCorroboratedTampering
            ? `Editing software marker (${exifInfo.software_marker}) and localized compression hotspot (${hotspotQuadrant}) indicate alteration.`
            : 'Not enough provenance evidence — no signed C2PA credentials or generator watermark present. Pixel heatmaps are supporting clues only.',
    },
    claim_truth_question: {
      status: scamShield?.flagged && scamShield.highest_severity === 'high' ? 'Claim contradicted' : 'Not enough evidence',
      summary: scamShield?.is_payment_screenshot || options?.isPaymentReceipt
        ? 'Payment screenshots are easy to fake. Always open your own bank or UPI app directly to confirm the money actually arrived.'
        : scamShield?.flagged
          ? `High-risk scam language extracted from screenshot (${scamShield.matches[0]?.title}). Run Live Evidence Check or verify through official channels.`
          : cleanOcr
            ? 'Screenshot text was extracted — run Live Evidence Claim Check to verify each factual claim against independent web sources.'
            : 'Visual pixels alone cannot prove a caption is true. Run reverse image search to check if an old photo is being reused out of context.',
    },
  };

  const top_reasons = findings.slice(0, 3);

  const what_to_do_next: string[] = [];
  if (scamShield?.is_payment_screenshot || options?.isPaymentReceipt) {
    what_to_do_next.push(
      'For payment screenshots, always check your own bank or UPI app directly — never rely on a forwarded screenshot.'
    );
  }
  if (scamShield?.flagged) {
    what_to_do_next.push(...scamShield.matches.map((m) => m.safe_next_step).slice(0, 2));
  } else {
    what_to_do_next.push(
      'Run Reverse Image Search (Google Lens, TinEye, or Yandex) to see if this photo appeared earlier in a different context.'
    );
    if (cleanOcr) {
      what_to_do_next.push(
        'Click "Run Live Evidence Claim Check" to check the extracted screenshot text against fact-checkers and news sources.'
      );
    } else {
      what_to_do_next.push(
        'If this is a WhatsApp or X screenshot, enable Screenshot OCR to extract and fact-check the text inside it.'
      );
    }
    what_to_do_next.push(
      'Remember: social platforms strip EXIF metadata automatically, so missing metadata never proves a photo is real or fake.'
    );
  }

  const explanation =
    label === 'Likely AI-generated'
      ? `Provenance & visual audit flagged synthetic or altered signals (${visualScorePct}% visual risk). ${findings[0]}`
      : label === 'Origin confirmed'
        ? `Signed Content Credentials match a camera capture (${exifInfo.c2pa_issuer || 'verified issuer'}). Still verify the caption via reverse image search — real photos are often reused out of context.`
        : label === 'Claim contradicted'
          ? `Screenshot text triggered high-risk Scam Shield patterns (${scamShield?.matches[0]?.title}). Do not act on urgency or pay money.`
          : `No signed provenance credentials were found (${visualScorePct}% supporting visual signal). Because missing metadata proves nothing and single-image heuristics are not standalone proof, check context via reverse image search.`;

  return {
    media_type: 'image',
    label,
    confidence,
    probability_fake: visualScorePct,
    probability_real: Math.round((100 - visualScorePct) * 10) / 10,
    visual_score: visualScorePct,
    text_score: ocrTextAnalysis ? ocrTextAnalysis.probability_fake : null,
    has_ocr_text: cleanOcr.length > 0,
    ocr_available: true,
    extracted_ocr_text: cleanOcr || undefined,
    is_payment_receipt: Boolean(options?.isPaymentReceipt || scamShield?.is_payment_screenshot),
    dual_assessment,
    top_reasons,
    what_to_do_next: Array.from(new Set(what_to_do_next)).slice(0, 4),
    scam_shield: scamShield,
    forensic_findings: findings,
    heatmap_base64: heatmapBase64,
    image_metrics: imageMetrics,
    image_exif: exifInfo,
    sub_models: [
      {
        name: 'C2PA / Header Provenance',
        weight: 0.26,
        signal_score: imageMetrics.exif_risk_score,
        fake_probability: imageMetrics.exif_risk_score,
        summary: exifInfo.notes,
      },
      {
        name: 'ELA Compression Clue',
        weight: 0.32,
        signal_score: imageMetrics.ela_score,
        fake_probability: imageMetrics.ela_score,
        summary: `Supporting clue · Hotspot: ${hotspotQuadrant}`,
      },
      {
        name: 'Laplacian PRNU Noise Clue',
        weight: 0.20,
        signal_score: imageMetrics.noise_variance_score,
        fake_probability: imageMetrics.noise_variance_score,
        summary: 'Supporting clue · 8×8 spatial high-pass uniformity',
      },
      {
        name: 'Chromatic Alignment Clue',
        weight: 0.12,
        signal_score: imageMetrics.chromatic_score,
        fake_probability: imageMetrics.chromatic_score,
        summary: 'Supporting clue · R-G / B-G edge alignment',
      },
      {
        name: 'JPEG 8×8 Grid Clue',
        weight: 0.10,
        signal_score: imageMetrics.blockiness_score,
        fake_probability: imageMetrics.blockiness_score,
        summary: 'Supporting clue · Double-compression boundary ratio',
      },
    ],
    explanation,
    suspicious_phrases: ocrTextAnalysis?.suspicious_phrases || [],
    annotated_spans: ocrTextAnalysis?.annotated_spans,
    text_stats: ocrTextAnalysis?.text_stats || {
      word_count: 0,
      sentence_count: 0,
      avg_sentence_length: 0,
      exclamation_marks: 0,
      question_marks: 0,
      uppercase_word_ratio_pct: 0,
    },
    top_features: ocrTextAnalysis?.top_features || [],
    deep_study: buildContextualDeepStudy('image', label, { queryText: cleanOcr }),
    image_metadata: {
      width: naturalWidth,
      height: naturalHeight,
      format: file.type.replace('image/', '').toUpperCase() || 'JPEG',
      size_kb: Math.max(1, Math.round(file.size / 1024)),
    },
    processing_time_ms: Math.max(1, Math.round(performance.now() - t0)),
  };
}

/**
 * Multi-Frame Video Forensics (Supporting Clues + Keyframe Extraction for Reverse Search)
 */
export async function analyzeVideo(file: File): Promise<AnalysisResult> {
  const t0 = performance.now();
  const videoUrl = URL.createObjectURL(file);

  const video = document.createElement('video');
  video.preload = 'metadata';
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Unable to decode this video format in the browser.'));
  });

  const duration = Math.max(0.5, video.duration || 1);
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 360;

  const numFrames = 8;
  const timestamps: number[] = [];
  for (let i = 1; i <= numFrames; i++) {
    timestamps.push((duration * i) / (numFrames + 1));
  }

  const cw = Math.min(width, 360);
  const ch = Math.max(32, Math.round(height * (cw / width)));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const recompCanvas = document.createElement('canvas');
  recompCanvas.width = cw;
  recompCanvas.height = ch;
  const recompCtx = recompCanvas.getContext('2d')!;

  const frameResults: FrameAnalysisItem[] = [];
  let prevHist: Float32Array | null = null;
  const sharpnessValues: number[] = [];

  for (const time of timestamps) {
    video.currentTime = time;
    await new Promise<void>((resolve) => {
      const done = () => {
        video.removeEventListener('seeked', done);
        resolve();
      };
      video.addEventListener('seeked', done);
    });

    ctx.drawImage(video, 0, 0, cw, ch);
    const thumb = canvas.toDataURL('image/jpeg', 0.78);
    const origData = ctx.getImageData(0, 0, cw, ch).data;

    const recompImg = await new Promise<HTMLImageElement>((resolve) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.src = thumb;
    });
    recompCtx.drawImage(recompImg, 0, 0, cw, ch);
    const recompData = recompCtx.getImageData(0, 0, cw, ch).data;

    let diffSum = 0;
    const hist = new Float32Array(24);
    const lum = new Float32Array(cw * ch);

    for (let p = 0; p < cw * ch; p++) {
      const idx = p * 4;
      diffSum +=
        (Math.abs(origData[idx] - recompData[idx]) +
          Math.abs(origData[idx + 1] - recompData[idx + 1]) +
          Math.abs(origData[idx + 2] - recompData[idx + 2])) /
        3;
      hist[origData[idx] >> 5]++;
      hist[8 + (origData[idx + 1] >> 5)]++;
      hist[16 + (origData[idx + 2] >> 5)]++;
      lum[p] = 0.299 * origData[idx] + 0.587 * origData[idx + 1] + 0.114 * origData[idx + 2];
    }

    const normFactor = cw * ch;
    for (let b = 0; b < 24; b++) hist[b] /= normFactor;

    let temporalDelta = 0.12;
    if (prevHist) {
      let chi = 0;
      for (let b = 0; b < 24; b++) {
        const sum = hist[b] + prevHist[b];
        if (sum > 0.0001) {
          chi += Math.pow(hist[b] - prevHist[b], 2) / sum;
        }
      }
      temporalDelta = Math.min(1, chi / 1.8);
    }
    prevHist = hist;

    let lapEnergy = 0;
    let lapCount = 0;
    for (let y = 2; y < ch - 2; y += 2) {
      for (let x = 2; x < cw - 2; x += 2) {
        const p = y * cw + x;
        lapEnergy += Math.abs(4 * lum[p] - lum[p - 1] - lum[p + 1] - lum[p - cw] - lum[p + cw]);
        lapCount++;
      }
    }
    const sharpness = Math.round((lapEnergy / Math.max(1, lapCount)) * 10) / 10;
    sharpnessValues.push(sharpness);

    const frameEla = Math.min(1, diffSum / normFactor / 8.5);
    const frameScore = Math.min(0.95, Math.max(0.08, 0.55 * frameEla + 0.45 * temporalDelta));
    const frameLabel: VerdictLabel =
      frameScore >= 0.65 ? 'Likely AI-generated' : 'Not enough evidence';

    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    frameResults.push({
      timestamp: `${m}:${String(s).padStart(2, '0')}`,
      score: Math.round(frameScore * 100) / 100,
      ela_score: Math.round(frameEla * 100),
      temporal_delta: Math.round(temporalDelta * 100),
      sharpness_index: sharpness,
      label: frameLabel,
      thumbnail_base64: thumb,
    });
  }

  URL.revokeObjectURL(videoUrl);

  const flagged = frameResults.filter((f) => f.score >= 0.62).length;
  const scores = frameResults.map((f) => f.score);
  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  const maxScore = Math.max(...scores);

  const meanSharp = sharpnessValues.reduce((a, b) => a + b, 0) / Math.max(1, sharpnessValues.length);
  const sharpStd = Math.sqrt(
    sharpnessValues.reduce((a, b) => a + Math.pow(b - meanSharp, 2), 0) /
      Math.max(1, sharpnessValues.length)
  );
  const sharpnessVarianceScore = Math.min(
    100,
    Math.round((sharpStd / Math.max(1, meanSharp) / 0.85) * 100)
  );
  const temporalInstabilityScore = Math.round(
    frameResults.reduce((acc, f) => acc + f.temporal_delta, 0) / frameResults.length
  );

  const finalScore = Math.min(
    0.95,
    0.5 * avgScore + 0.3 * maxScore + 0.2 * (sharpnessVarianceScore / 100)
  );
  const pFakePct = Math.round(finalScore * 1000) / 10;
  // Video frame heuristics are weak/supporting clues only; only flag Likely AI-generated if strongly elevated
  const label: VerdictLabel =
    pFakePct >= 66 && flagged >= 3 ? 'Likely AI-generated' : 'Not enough evidence';
  const confidence =
    label === 'Not enough evidence'
      ? Math.round((50 + Math.abs(pFakePct - 50) * 0.4) * 10) / 10
      : Math.round(Math.max(pFakePct, 100 - pFakePct) * 10) / 10;

  const peakFrame = frameResults.find((f) => f.score === maxScore);
  const top_reasons = [
    `Extracted ${numFrames} keyframes across ${Math.round(duration)}s; ${flagged} frame(s) showed elevated compression/temporal jumps${peakFrame ? ` (peak at ${peakFrame.timestamp})` : ''}.`,
    `Temporal histogram shift averaged ${temporalInstabilityScore}% with ${sharpnessVarianceScore}% sharpness variance (supporting visual clues, not standalone deepfake proof).`,
    'No cryptographic C2PA video provenance was verified; social re-compression weakens frame-only detectors.',
  ];

  const dual_assessment: DualQuestionAssessment = {
    ai_media_question: {
      status: label === 'Likely AI-generated' ? 'Likely AI-generated' : 'Not enough evidence',
      summary:
        label === 'Likely AI-generated'
          ? `Multiple keyframes showed elevated temporal & compression anomalies (${pFakePct}% clue index). Treat as a warning signal and check original broadcast footage.`
          : 'Not enough provenance evidence — frame heuristics are supporting clues only (as shown on Deepfake-Eval-2024, compressed viral videos require source corroboration).',
    },
    claim_truth_question: {
      status: 'Not enough evidence',
      summary:
        'Many viral video hoaxes are real older clips or trimmed speeches ("cheapfakes"). Reverse-search the extracted keyframes and find the full unedited recording.',
    },
  };

  const what_to_do_next = [
    'Save any extracted keyframe below and run Reverse Image Search (Google Lens / TinEye) to check if this footage is from an older event or game.',
    'Search the speaker’s exact spoken quote in quotation marks to locate the full unedited broadcast.',
    'Be wary of investment or endorsement clips featuring public figures — check their verified official channel before trusting.',
  ];

  const explanation = `Evaluated ${numFrames} extracted keyframes across ${Math.round(duration)}s using per-frame ELA, inter-frame RGB histogram chi-square distance, and Laplacian sharpness stability as supporting clues. ${flagged} frame(s) showed elevated anomalies${peakFrame ? ` (peak at ${peakFrame.timestamp})` : ''}.`;

  return {
    media_type: 'video',
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: Math.round((100 - pFakePct) * 10) / 10,
    dual_assessment,
    top_reasons,
    what_to_do_next,
    suspicious_phrases: [],
    text_stats: {
      word_count: 0,
      sentence_count: 0,
      avg_sentence_length: 0,
      exclamation_marks: 0,
      question_marks: 0,
      uppercase_word_ratio_pct: 0,
    },
    top_features: [],
    sub_models: [
      {
        name: 'Keyframe ELA Clue',
        weight: 0.5,
        signal_score: Math.round(avgScore * 100),
        fake_probability: Math.round(avgScore * 100),
        summary: `Supporting clue · ${flagged} of ${numFrames} frames elevated`,
      },
      {
        name: 'Temporal Histogram Clue',
        weight: 0.3,
        signal_score: temporalInstabilityScore,
        fake_probability: temporalInstabilityScore,
        summary: 'Supporting clue · Inter-frame color & cut jump',
      },
      {
        name: 'Sharpness Stability Clue',
        weight: 0.2,
        signal_score: sharpnessVarianceScore,
        fake_probability: sharpnessVarianceScore,
        summary: 'Supporting clue · Localized blur drift across frames',
      },
    ],
    explanation,
    frame_analysis: {
      total_frames_analyzed: numFrames,
      flagged_frames: flagged,
      frames: frameResults,
      avg_score: Math.round(avgScore * 100) / 100,
      max_score: maxScore,
      temporal_instability_score: temporalInstabilityScore,
      avg_sharpness_variance: sharpnessVarianceScore,
    },
    fusion_weights: { frame: 0.5, temporal: 0.3, meta: 0.2 },
    video_metadata: {
      duration_seconds: Math.round(duration * 10) / 10,
      width,
      height,
    },
    deep_study: buildContextualDeepStudy('video', label),
    processing_time_ms: Math.max(1, Math.round(performance.now() - t0)),
  };
}

/**
 * Web Audio API Acoustic Forensics (Supporting DSP Clues + Optional Transcript & Scam Shield)
 */
export async function analyzeAudio(
  file: File,
  optionalTranscript?: string
): Promise<AnalysisResult> {
  const t0 = performance.now();
  const arrayBuffer = await file.arrayBuffer();

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await ctx.close().catch(() => undefined);
  }

  const samples = decoded.getChannelData(0);
  const audioMetrics = computeAudioMetricsFromSamples(
    samples,
    decoded.sampleRate,
    decoded.numberOfChannels
  );

  const acousticRisk =
    0.42 * (audioMetrics.silence_floor_uniformity / 100) +
    0.34 * (audioMetrics.splice_discontinuity_score / 100) +
    0.24 * (audioMetrics.spectral_flatness_score / 100);

  let finalProb = acousticRisk;
  let textResult: AnalysisResult | null = null;
  let scamShield = undefined;
  if (optionalTranscript && optionalTranscript.trim().length >= 12) {
    textResult = classifyTextEnsemble(optionalTranscript.trim());
    scamShield = textResult.scam_shield;
    finalProb = 0.55 * acousticRisk + 0.45 * (textResult.probability_fake / 100);
  }

  const pFakePct = Math.round(finalProb * 1000) / 10;
  let label: VerdictLabel = 'Not enough evidence';
  if (
    acousticRisk >= 0.62 ||
    (audioMetrics.silence_floor_uniformity >= 70 && audioMetrics.splice_discontinuity_score >= 52)
  ) {
    label = 'Likely AI-generated';
  } else if (scamShield?.flagged && scamShield.highest_severity === 'high') {
    label = 'Claim contradicted';
  }

  const confidence =
    label === 'Not enough evidence'
      ? Math.round((50 + Math.abs(pFakePct - 50) * 0.4) * 10) / 10
      : Math.round(Math.max(pFakePct, 100 - pFakePct) * 10) / 10;

  const top_reasons: string[] = [];
  if (audioMetrics.silence_floor_uniformity >= 55) {
    top_reasons.push(
      `Dead digital silence floor detected (${audioMetrics.silence_floor_uniformity}% uniformity) — common in TTS synthesis or heavy editing.`
    );
  } else {
    top_reasons.push(
      `Silence floor uniformity measured ${audioMetrics.silence_floor_uniformity}% (supporting DSP clue; phone codecs can alter noise floors).`
    );
  }
  if (audioMetrics.anomaly_segments.length > 0) {
    top_reasons.push(
      `Detected ${audioMetrics.anomaly_segments.length} abrupt RMS/splice boundary jump(s) in the waveform.`
    );
  } else {
    top_reasons.push(
      `Splice discontinuity measured ${audioMetrics.splice_discontinuity_score}% across ${audioMetrics.duration_seconds}s of audio.`
    );
  }
  if (scamShield?.flagged && scamShield.matches[0]) {
    top_reasons.unshift(`Transcript Scam Shield (${scamShield.matches[0].title}): ${scamShield.matches[0].safe_next_step}`);
  } else {
    top_reasons.push(
      'Acoustic DSP clues alone cannot confirm identity — verify the speaker via an independent phone call or official channel.'
    );
  }

  const dual_assessment: DualQuestionAssessment = {
    ai_media_question: {
      status: label === 'Likely AI-generated' ? 'Likely AI-generated' : 'Not enough evidence',
      summary:
        label === 'Likely AI-generated'
          ? `Strong acoustic anomalies (silence uniformity ${audioMetrics.silence_floor_uniformity}%, ${audioMetrics.anomaly_segments.length} splice jump(s)) suggest synthetic TTS or spliced audio.`
          : 'Not enough acoustic proof — waveform metrics are supporting clues only, and WhatsApp/phone compression can mask or mimic vocoder artifacts.',
    },
    claim_truth_question: {
      status: scamShield?.flagged && scamShield.highest_severity === 'high' ? 'Claim contradicted' : 'Not enough evidence',
      summary: scamShield?.flagged
        ? `Spoken transcript matched ${scamShield.matches[0]?.title} patterns. Hang up or verify independently.`
        : optionalTranscript
          ? 'Transcript provided — run Live Evidence Claim Check to verify the spoken statements against reliable sources.'
          : 'Paste a short transcript of what is said to run Scam Shield and Live Evidence Claim Check.',
    },
  };

  const what_to_do_next = scamShield?.flagged
    ? scamShield.matches.map((m) => m.safe_next_step)
    : [
        'If a voice note demands urgent money or claims an emergency, call the person back on a number you already trust.',
        'Paste the spoken quote or transcript into the box and run Live Evidence Claim Check.',
        'Verify whether any accredited newsroom or official account has confirmed the recording.',
      ];

  const explanation =
    label === 'Likely AI-generated'
      ? `Acoustic DSP clues flagged strong synthetic or spliced anomalies (silence floor uniformity: ${audioMetrics.silence_floor_uniformity}%, splice discontinuity: ${audioMetrics.splice_discontinuity_score}%). Verify chain of custody before trusting.`
      : `Acoustic DSP signals are supporting clues only (${pFakePct}% acoustic clue index). Because noise cancellation and phone compression affect waveforms, verify the speaker and spoken claims independently.`;

  return {
    media_type: 'audio',
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: Math.round((100 - pFakePct) * 10) / 10,
    dual_assessment,
    top_reasons: top_reasons.slice(0, 3),
    what_to_do_next: what_to_do_next.slice(0, 4),
    scam_shield: scamShield,
    suspicious_phrases: textResult?.suspicious_phrases || [],
    text_stats: textResult?.text_stats || {
      word_count: 0,
      sentence_count: 0,
      avg_sentence_length: 0,
      exclamation_marks: 0,
      question_marks: 0,
      uppercase_word_ratio_pct: 0,
    },
    top_features: textResult?.top_features || [],
    annotated_spans: textResult?.annotated_spans,
    sub_models: [
      {
        name: 'Silence Floor Clue',
        weight: 0.42,
        signal_score: audioMetrics.silence_floor_uniformity,
        fake_probability: audioMetrics.silence_floor_uniformity,
        summary: 'Supporting clue · Digital zero-noise TTS pauses',
      },
      {
        name: 'Splice Boundary Clue',
        weight: 0.34,
        signal_score: audioMetrics.splice_discontinuity_score,
        fake_probability: audioMetrics.splice_discontinuity_score,
        summary: `Supporting clue · ${audioMetrics.anomaly_segments.length} abrupt jump(s)`,
      },
      {
        name: 'Spectral ZCR Clue',
        weight: 0.24,
        signal_score: audioMetrics.spectral_flatness_score,
        fake_probability: audioMetrics.spectral_flatness_score,
        summary: 'Supporting clue · Frequency stability proxy',
      },
    ],
    explanation,
    audio_forensics: audioMetrics,
    deep_study: buildContextualDeepStudy('audio', label, {
      queryText: optionalTranscript,
    }),
    processing_time_ms: Math.max(1, Math.round(performance.now() - t0)),
  };
}

// ============================================================
// BUILT-IN REALISTIC 1-CLICK TEST FIXTURES (BECON AI 2.0)
// ============================================================

function injectJpegComment(rawBytes: Uint8Array, commentStr: string): Uint8Array {
  const comBytes = new Uint8Array(4 + commentStr.length);
  comBytes[0] = 0xff;
  comBytes[1] = 0xfe;
  comBytes[2] = (commentStr.length + 2) >> 8;
  comBytes[3] = (commentStr.length + 2) & 0xff;
  for (let i = 0; i < commentStr.length; i++) {
    comBytes[4 + i] = commentStr.charCodeAt(i);
  }
  const merged = new Uint8Array(rawBytes.length + comBytes.length);
  merged.set(rawBytes.slice(0, 2), 0); // SOI
  merged.set(comBytes, 2);
  merged.set(rawBytes.slice(2), 2 + comBytes.length);
  return merged;
}

/**
 * Generates an image carrying honest C2PA AI Content Credentials (gpt-image-1 / OpenAI / trainedAlgorithmicMedia)
 * to demonstrate Becon 2.0's fixed C2PA origin check: honest AI credentials MUST yield "Likely AI-generated".
 */
export async function createC2paAiImageSampleFile(baseImageUrl: string): Promise<File> {
  const res = await fetch(baseImageUrl);
  const rawBytes = new Uint8Array(await res.arrayBuffer());
  const manifest =
    'c2pa jumb c2pa.assertions c2pa.created trainedAlgorithmicMedia OpenAI gpt-image-1 c2pa.signature';
  const merged = injectJpegComment(rawBytes, manifest);
  return new File([merged], 'sample_openai_gpt_image_c2pa.jpg', { type: 'image/jpeg' });
}

/**
 * Generates a realistic spliced composite JPEG with Adobe Photoshop marker + localized ELA hotspot.
 */
export async function createSplicedImageSampleFile(baseImageUrl: string): Promise<File> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = baseImageUrl;
  });

  const c1 = document.createElement('canvas');
  c1.width = 640;
  c1.height = 480;
  const ctx1 = c1.getContext('2d')!;
  ctx1.drawImage(img, 0, 0, 640, 480);
  const lowQ = c1.toDataURL('image/jpeg', 0.45);

  const compressedBase = await new Promise<HTMLImageElement>((resolve) => {
    const j = new Image();
    j.onload = () => resolve(j);
    j.src = lowQ;
  });

  const c2 = document.createElement('canvas');
  c2.width = 640;
  c2.height = 480;
  const ctx2 = c2.getContext('2d')!;
  ctx2.drawImage(compressedBase, 0, 0);

  ctx2.fillStyle = '#991b1b';
  ctx2.fillRect(350, 36, 260, 120);
  ctx2.strokeStyle = '#ffffff';
  ctx2.lineWidth = 4;
  ctx2.strokeRect(358, 44, 244, 104);
  ctx2.fillStyle = '#ffffff';
  ctx2.font = 'bold 26px sans-serif';
  ctx2.fillText('PORT CLOSED', 388, 92);
  ctx2.font = 'bold 16px sans-serif';
  ctx2.fillText('EMERGENCY ALERT', 392, 124);

  const blob: Blob = await new Promise((resolve) =>
    c2.toBlob((b) => resolve(b!), 'image/jpeg', 0.96)
  );
  const rawBytes = new Uint8Array(await blob.arrayBuffer());
  const merged = injectJpegComment(rawBytes, 'Adobe Photoshop 25.4 Composite');
  return new File([merged], 'sample_spliced_harbor_composite.jpg', { type: 'image/jpeg' });
}

/**
 * Generates an image with signed camera C2PA capture credentials (Leica M11 digitalCapture)
 * to demonstrate "Origin confirmed".
 */
export async function loadAuthenticImageSampleFile(baseImageUrl: string): Promise<File> {
  const res = await fetch(baseImageUrl);
  const rawBytes = new Uint8Array(await res.arrayBuffer());
  const manifest =
    'Exif c2pa jumb c2pa.signature digitalCapture Leica Camera AG LEICA M11-P Press Capture';
  const merged = injectJpegComment(rawBytes, manifest);
  return new File([merged], 'sample_signed_leica_capture.jpg', { type: 'image/jpeg' });
}

/**
 * Generates a realistic mock UPI Payment Successful screenshot so users can test
 * the Screenshot Checker + mandatory Payment Bank-Check Rule.
 */
export async function createPaymentScreenshotSampleFile(): Promise<File> {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 640;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 480, 640);

  ctx.fillStyle = '#065f46';
  ctx.beginPath();
  ctx.arc(240, 118, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(222, 118);
  ctx.lineTo(235, 132);
  ctx.lineTo(260, 104);
  ctx.stroke();

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UPI Payment Successful', 240, 198);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 46px monospace';
  ctx.fillText('₹ 14,500.00', 240, 266);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(42, 310, 396, 210);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 310, 396, 210);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px sans-serif';
  ctx.fillText('Paid to: Merchant Account', 68, 355);
  ctx.fillText('UTR Ref No: 431298041122', 68, 395);
  ctx.fillText('Status: Credited Instantly (Sample)', 68, 435);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Note: Screenshot sent via WhatsApp forward', 68, 482);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '13px sans-serif';
  ctx.fillText('SAMPLE RECEIPT FOR SCAM SHIELD TEST', 240, 585);

  const blob: Blob = await new Promise((resolve) =>
    c.toBlob((b) => resolve(b!), 'image/jpeg', 0.92)
  );
  return new File([blob], 'sample_upi_payment_screenshot.jpg', { type: 'image/jpeg' });
}

/**
 * Synthesizes a valid PCM WAV audio file in browser memory (synthetic TTS vs organic room speech).
 */
export function createSampleWavFile(variant: 'synthetic' | 'organic'): File {
  const sampleRate = 16000;
  const durationSec = 4;
  const numSamples = sampleRate * durationSec;
  const pcm = new Int16Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let val = 0;

    if (variant === 'synthetic') {
      const inPause = (t > 0.9 && t < 1.35) || (t > 2.3 && t < 2.8);
      if (inPause) {
        val = 0;
      } else {
        const freq = t > 2.0 ? 290 : 195;
        val =
          0.65 * Math.sin(2 * Math.PI * freq * t) + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t);
      }
    } else {
      const roomNoise = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 0.025;
      const env =
        0.28 + 0.22 * Math.sin(2 * Math.PI * 1.3 * t) * Math.cos(2 * Math.PI * 0.4 * t);
      const voice =
        Math.sin(2 * Math.PI * (165 + 45 * Math.sin(2 * Math.PI * 2.1 * t)) * t) * 0.45 +
        Math.sin(2 * Math.PI * (520 + 180 * Math.cos(2 * Math.PI * 3.7 * t)) * t) * 0.25;
      val = Math.max(-0.92, Math.min(0.92, roomNoise + env * voice));
    }

    pcm[i] = Math.round(val * 32767);
  }

  const buffer = new ArrayBuffer(44 + pcm.byteLength);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.byteLength, true);
  new Int16Array(buffer, 44).set(pcm);

  const fileName =
    variant === 'synthetic'
      ? 'sample_synthetic_spliced_voicenote.wav'
      : 'sample_organic_interview_clip.wav';

  return new File([buffer], fileName, { type: 'audio/wav' });
}
