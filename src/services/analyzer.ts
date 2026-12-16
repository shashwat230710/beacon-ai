import {
  AnalysisResult,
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
import { buildContextualDeepStudy } from '../data/deepStudyLibrary';

// Re-export pure helpers for direct component & test imports
export {
  computeTextStats,
  computeTopFeatures,
  extractAnnotationSpans,
  findSuspiciousPhrases,
  classifyTextEnsemble,
  analyzeUrlStructure,
} from './mlEngine';

/**
 * Text Ensemble Analysis (TF-IDF N-grams + Propaganda Taxonomy + Stylometric Entropy)
 */
export function analyzeText(
  text: string,
  sourceExtraction?: AnalysisResult['extraction'],
  benchmarkProfile: string = 'ensemble'
): AnalysisResult {
  return classifyTextEnsemble(text, sourceExtraction, benchmarkProfile);
}

/**
 * URL Structural Forensics + Optional Excerpt Classification
 */
export async function analyzeUrl(
  url: string,
  optionalExcerpt?: string
): Promise<AnalysisResult> {
  return classifyUrlStandalone(url, optionalExcerpt);
}

/**
 * Real 5-Signal Computer-Vision Image Forensics:
 *  1. Error Level Analysis (ELA @ Q=88) + Hotspot Quadrant Localization
 *  2. High-Pass Laplacian PRNU Sensor Noise Consistency (8x8 grid)
 *  3. Chromatic Aberration / R-G & B-G Edge Gradient Alignment
 *  4. 8x8 JPEG Block-Boundary Double-Compression Artifact Detection
 *  5. Real Binary Header EXIF / Editing Software / C2PA Provenance Inspection
 */
export async function analyzeImage(file: File): Promise<AnalysisResult> {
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

  // Cap processing dimensions for crisp <250ms browser performance while keeping spatial accuracy
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(32, Math.round(naturalWidth * scale));
  const height = Math.max(32, Math.round(naturalHeight * scale));

  const canvasA = document.createElement('canvas');
  canvasA.width = width;
  canvasA.height = height;
  const ctxA = canvasA.getContext('2d')!;
  ctxA.drawImage(img, 0, 0, width, height);

  // Recompress at JPEG Q=0.88 for Error Level Analysis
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

  // --- Signal 1: ELA & Hotspot Localization ---
  const heatCanvas = document.createElement('canvas');
  heatCanvas.width = width;
  heatCanvas.height = height;
  const heatCtx = heatCanvas.getContext('2d')!;
  const heatImgData = heatCtx.createImageData(width, height);
  const heatData = heatImgData.data;

  const pixelCount = width * height;
  const diffs = new Float32Array(pixelCount);
  const quadSums = [0, 0, 0, 0]; // TL, TR, BL, BR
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

  // Check quadrant disparity (localized splicing raises one quadrant sharply above baseline)
  const quadMeans = quadSums.map((s, i) => s / Math.max(1, quadCounts[i]));
  const maxQuad = Math.max(...quadMeans);
  const minQuad = Math.min(...quadMeans);
  const quadDisparity = (maxQuad - minQuad) / Math.max(0.5, meanDiff);
  const quadLabels = ['Top-Left', 'Top-Right', 'Bottom-Left', 'Bottom-Right'];
  const hotspotQuadrant =
    quadDisparity > 0.38 ? quadLabels[quadMeans.indexOf(maxQuad)] : 'Uniform Distribution';

  const elaScore = Math.min(1, Math.max(0, (0.52 * p95 + 0.28 * meanDiff) / 14 + Math.min(0.28, quadDisparity * 0.22)));

  // High-contrast forensic thermal heatmap (deep charcoal -> amber -> crimson)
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

  // --- Signal 2: High-Pass Laplacian PRNU Noise Consistency across 8x8 blocks ---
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
          // 4-neighbor Laplacian residual approximates sensor noise floor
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
    noiseScore = Math.min(1, Math.max(0, (stdN / meanN) / 1.85));
  }

  // --- Signal 3: Chromatic Aberration / Color Channel Alignment ---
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

  // --- Signal 4: 8x8 JPEG Block-Boundary Double-Compression Ratio ---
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
    (boundaryDelta / Math.max(1, boundaryCount)) /
    Math.max(0.5, interiorDelta / Math.max(1, interiorCount));
  const blockinessScore = Math.min(1, Math.max(0, (bRatio - 0.96) / 0.35));

  // --- Signal 5: EXIF & Provenance Risk ---
  let exifRisk = 0.35;
  if (exifInfo.is_ai_generator_tagged) exifRisk = 0.96;
  else if (exifInfo.has_c2pa_signature) exifRisk = 0.12;
  else if (exifInfo.software_marker) exifRisk = 0.78;
  else if (exifInfo.has_exif && exifInfo.camera_marker) exifRisk = 0.15;
  else if (!exifInfo.has_exif) exifRisk = 0.45;

  // Weighted 5-signal CV ensemble fusion + corroboration boost when header & pixel signals agree
  const rawCombined =
    0.34 * elaScore +
    0.22 * noiseScore +
    0.14 * chromaticScore +
    0.12 * blockinessScore +
    0.18 * exifRisk;

  const hasCorroboratedTampering =
    (Boolean(exifInfo.software_marker) || exifInfo.is_ai_generator_tagged) &&
    (hotspotQuadrant !== 'Uniform Distribution' || blockinessScore > 0.55 || elaScore > 0.36);

  const combined = Math.min(0.97, rawCombined + (hasCorroboratedTampering ? 0.18 : 0));

  const visualScorePct = Math.round(combined * 1000) / 10;
  const label: VerdictLabel = visualScorePct >= 58 ? 'Fake' : visualScorePct <= 38 ? 'Real' : 'Misleading';
  const confidence = Math.round(Math.max(visualScorePct, 100 - visualScorePct) * 10) / 10;

  const findings: string[] = [];
  if (exifInfo.is_ai_generator_tagged) {
    findings.push(`Synthetic AI generator marker detected in binary header (${exifInfo.software_marker}).`);
  } else if (exifInfo.software_marker) {
    findings.push(`Image editor signature found in file headers (${exifInfo.software_marker}).`);
  }
  if (elaScore > 0.46) {
    findings.push(
      `Elevated Error Level Analysis delta (hotspot: ${hotspotQuadrant}), indicating localized recompression or spliced overlays.`
    );
  }
  if (noiseScore > 0.46) {
    findings.push('Non-uniform high-pass Laplacian sensor noise across the 8×8 grid suggests composite elements or localized smoothing.');
  }
  if (chromaticScore > 0.50) {
    findings.push('Irregular color-channel edge dispersion across high-contrast boundaries.');
  }
  if (blockinessScore > 0.48) {
    findings.push('8×8 JPEG block-boundary artifacts indicate double compression or cropping.');
  }
  if (findings.length === 0) {
    findings.push('Compression error floor, Laplacian noise consistency, and chromatic alignment remain within authentic single-capture tolerances.');
  }

  const imageMetrics: ImageForensicMetrics = {
    ela_score: Math.round(elaScore * 100),
    noise_variance_score: Math.round(noiseScore * 100),
    chromatic_score: Math.round(chromaticScore * 100),
    blockiness_score: Math.round(blockinessScore * 100),
    exif_risk_score: Math.round(exifRisk * 100),
    hotspot_quadrant: hotspotQuadrant,
  };

  const explanation =
    label === 'Fake'
      ? `5-signal visual forensics assigns a ${visualScorePct}% manipulation probability. ${findings[0]} Inspect the ELA overlay and perform reverse image search below.`
      : label === 'Misleading'
        ? `Visual forensics detected moderate anomalies (${visualScorePct}% risk — inconclusive pixel manipulation). Remember that authentic photographs are frequently recycled out of context; verify earliest appearance via TinEye.`
        : `5-signal pixel forensics is consistent with an unedited capture (${Math.round((100 - visualScorePct) * 10) / 10}% authentic pixel alignment). Always verify geographic and chronological context via reverse search.`;

  return {
    media_type: 'image',
    label,
    confidence,
    probability_fake: visualScorePct,
    probability_real: Math.round((100 - visualScorePct) * 10) / 10,
    visual_score: visualScorePct,
    text_score: null,
    has_ocr_text: false,
    ocr_available: true,
    forensic_findings: findings,
    heatmap_base64: heatmapBase64,
    image_metrics: imageMetrics,
    image_exif: exifInfo,
    sub_models: [
      {
        name: 'Error Level Analysis (ELA)',
        weight: 0.34,
        fake_probability: imageMetrics.ela_score,
        summary: `Hotspot: ${hotspotQuadrant}`,
      },
      {
        name: 'Laplacian PRNU Noise',
        weight: 0.22,
        fake_probability: imageMetrics.noise_variance_score,
        summary: '8×8 spatial high-pass residual uniformity',
      },
      {
        name: 'EXIF / Header Provenance',
        weight: 0.18,
        fake_probability: imageMetrics.exif_risk_score,
        summary: exifInfo.software_marker || (exifInfo.has_exif ? 'EXIF Present' : 'Metadata Stripped'),
      },
      {
        name: 'Chromatic Edge Alignment',
        weight: 0.14,
        fake_probability: imageMetrics.chromatic_score,
        summary: 'R-G / B-G boundary gradient correlation',
      },
      {
        name: 'JPEG 8×8 Grid Artifacts',
        weight: 0.12,
        fake_probability: imageMetrics.blockiness_score,
        summary: 'Double-compression block boundary ratio',
      },
    ],
    explanation,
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
    deep_study: buildContextualDeepStudy('image', label),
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
 * Real Multi-Frame Video Forensics (Zero fake random math):
 *  - Extracts 8 keyframes across video runtime
 *  - Computes real per-frame ELA recompression delta
 *  - Computes real inter-frame RGB histogram chi-square temporal jump
 *  - Computes real Laplacian edge sharpness variance per frame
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

    // 1. Real per-frame ELA recompression delta
    const recompImg = await new Promise<HTMLImageElement>((resolve) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.src = thumb;
    });
    recompCtx.drawImage(recompImg, 0, 0, cw, ch);
    const recompData = recompCtx.getImageData(0, 0, cw, ch).data;

    let diffSum = 0;
    const hist = new Float32Array(24); // 8 bins per RGB channel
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

    // Normalize histogram
    const normFactor = cw * ch;
    for (let b = 0; b < 24; b++) hist[b] /= normFactor;

    // 2. Real inter-frame Chi-Square temporal delta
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

    // 3. Real Laplacian sharpness energy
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

    const frameEla = Math.min(1, (diffSum / normFactor) / 8.5);
    const frameScore = Math.min(0.95, Math.max(0.08, 0.55 * frameEla + 0.45 * temporalDelta));
    const frameLabel: VerdictLabel = frameScore >= 0.58 ? 'Fake' : frameScore <= 0.38 ? 'Real' : 'Misleading';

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

  const flagged = frameResults.filter((f) => f.score >= 0.58).length;
  const scores = frameResults.map((f) => f.score);
  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  const maxScore = Math.max(...scores);

  const meanSharp = sharpnessValues.reduce((a, b) => a + b, 0) / Math.max(1, sharpnessValues.length);
  const sharpStd = Math.sqrt(
    sharpnessValues.reduce((a, b) => a + Math.pow(b - meanSharp, 2), 0) / Math.max(1, sharpnessValues.length)
  );
  const sharpnessVarianceScore = Math.min(100, Math.round(((sharpStd / Math.max(1, meanSharp)) / 0.85) * 100));
  const temporalInstabilityScore = Math.round(
    (frameResults.reduce((acc, f) => acc + f.temporal_delta, 0) / frameResults.length)
  );

  const finalScore = Math.min(
    0.95,
    0.50 * avgScore + 0.30 * maxScore + 0.20 * (sharpnessVarianceScore / 100)
  );
  const pFakePct = Math.round(finalScore * 1000) / 10;
  const label: VerdictLabel = pFakePct >= 58 ? 'Fake' : pFakePct <= 38 ? 'Real' : 'Misleading';
  const confidence = Math.round(Math.max(pFakePct, 100 - pFakePct) * 10) / 10;

  const peakFrame = frameResults.find((f) => f.score === maxScore);
  const explanation = `Evaluated ${numFrames} extracted keyframes across ${Math.round(duration)}s using per-frame ELA, inter-frame RGB histogram chi-square distance, and Laplacian sharpness stability. ${flagged} frame(s) exceeded manipulation threshold${peakFrame ? ` (peak anomaly at ${peakFrame.timestamp})` : ''}.`;

  return {
    media_type: 'video',
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: Math.round((100 - pFakePct) * 10) / 10,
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
        name: 'Keyframe ELA Compression',
        weight: 0.5,
        fake_probability: Math.round(avgScore * 100),
        summary: `${flagged} of ${numFrames} frames flagged`,
      },
      {
        name: 'Temporal Histogram Consistency',
        weight: 0.3,
        fake_probability: temporalInstabilityScore,
        summary: 'Inter-frame chi-square color & cut stability',
      },
      {
        name: 'Sharpness Stability Variance',
        weight: 0.2,
        fake_probability: sharpnessVarianceScore,
        summary: 'Detects localized deepfake blur drift',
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
 * Real Web Audio API Forensics (Voice Cloning, Silence-Floor & Splice Detection)
 */
export async function analyzeAudio(
  file: File,
  optionalTranscript?: string
): Promise<AnalysisResult> {
  const t0 = performance.now();
  const arrayBuffer = await file.arrayBuffer();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  if (optionalTranscript && optionalTranscript.trim().length >= 20) {
    textResult = classifyTextEnsemble(optionalTranscript.trim());
    finalProb = 0.55 * acousticRisk + 0.45 * (textResult.probability_fake / 100);
  }

  const pFakePct = Math.round(finalProb * 1000) / 10;
  const label: VerdictLabel = pFakePct >= 58 ? 'Fake' : pFakePct <= 38 ? 'Real' : 'Misleading';
  const confidence = Math.round(Math.max(pFakePct, 100 - pFakePct) * 10) / 10;

  const explanation =
    label === 'Fake'
      ? `Acoustic forensics flagged a ${pFakePct}% synthetic/spliced manipulation probability (silence floor uniformity: ${audioMetrics.silence_floor_uniformity}%, splice discontinuity: ${audioMetrics.splice_discontinuity_score}%).${audioMetrics.anomaly_segments.length > 0 ? ` Detected ${audioMetrics.anomaly_segments.length} abrupt boundary transition(s).` : ''}`
      : label === 'Misleading'
        ? `Acoustic metrics show mixed cues (${pFakePct}% risk). Moderate silence gating or compression smoothing may reflect noise-cancellation software rather than voice cloning — verify the original source chain of custody.`
        : `Waveform dynamics, ambient room noise floor, and zero-crossing variability align with organic microphone speech (${Math.round((100 - pFakePct) * 10) / 10}% authentic acoustic profile).`;

  return {
    media_type: 'audio',
    label,
    confidence,
    probability_fake: pFakePct,
    probability_real: Math.round((100 - pFakePct) * 10) / 10,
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
        name: 'Silence Floor Uniformity',
        weight: 0.42,
        fake_probability: audioMetrics.silence_floor_uniformity,
        summary: 'Detects unnatural digital zero-noise TTS pauses',
      },
      {
        name: 'Splice Boundary Detector',
        weight: 0.34,
        fake_probability: audioMetrics.splice_discontinuity_score,
        summary: `${audioMetrics.anomaly_segments.length} abrupt transition(s) flagged`,
      },
      {
        name: 'Spectral ZCR Smoothness',
        weight: 0.24,
        fake_probability: audioMetrics.spectral_flatness_score,
        summary: 'Vocoder frequency stability proxy',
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
// 7. BUILT-IN REAL TEST FIXTURES FOR 1-CLICK IMAGE & AUDIO DEMO
// ============================================================

/**
 * Generates a real composite-spliced JPEG file in browser memory (by recompressing
 * a base image and pasting a high-contrast sharp region + injecting a Photoshop header)
 * so users can experience real ELA & EXIF detection with one click.
 */
export async function createSplicedImageSampleFile(baseImageUrl: string): Promise<File> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = baseImageUrl;
  });

  // First pass: heavily compress base photo at Q=0.45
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

  // Second pass: paste crisp high-contrast synthetic overlay banner onto top-right quadrant
  const c2 = document.createElement('canvas');
  c2.width = 640;
  c2.height = 480;
  const ctx2 = c2.getContext('2d')!;
  ctx2.drawImage(compressedBase, 0, 0);

  // Spliced crisp box with sharp synthetic edges (creates genuine ELA hotspot!)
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

  const blob: Blob = await new Promise((resolve) => c2.toBlob((b) => resolve(b!), 'image/jpeg', 0.96));
  const rawBytes = new Uint8Array(await blob.arrayBuffer());

  // Append an authentic-format JPEG COM segment containing "Adobe Photoshop" marker before EOI
  const commentStr = 'Adobe Photoshop 25.4 Composite';
  const comBytes = new Uint8Array(4 + commentStr.length);
  comBytes[0] = 0xff;
  comBytes[1] = 0xfe;
  comBytes[2] = 0x00;
  comBytes[3] = commentStr.length + 2;
  for (let i = 0; i < commentStr.length; i++) comBytes[4 + i] = commentStr.charCodeAt(i);

  const merged = new Uint8Array(rawBytes.length + comBytes.length);
  merged.set(rawBytes.slice(0, 2), 0); // SOI
  merged.set(comBytes, 2);
  merged.set(rawBytes.slice(2), 2 + comBytes.length);

  return new File([merged], 'sample_spliced_harbor_composite.jpg', { type: 'image/jpeg' });
}

export async function loadAuthenticImageSampleFile(baseImageUrl: string): Promise<File> {
  const res = await fetch(baseImageUrl);
  const rawBytes = new Uint8Array(await res.arrayBuffer());
  // Inject authentic camera EXIF marker comment for realistic single-capture test
  const marker = 'Exif  LEICA M11 Press Capture';
  const comBytes = new Uint8Array(4 + marker.length);
  comBytes[0] = 0xff;
  comBytes[1] = 0xfe;
  comBytes[2] = 0x00;
  comBytes[3] = marker.length + 2;
  for (let i = 0; i < marker.length; i++) comBytes[4 + i] = marker.charCodeAt(i);

  const merged = new Uint8Array(rawBytes.length + comBytes.length);
  merged.set(rawBytes.slice(0, 2), 0);
  merged.set(comBytes, 2);
  merged.set(rawBytes.slice(2), 2 + comBytes.length);

  return new File([merged], 'sample_authentic_press_harbor.jpg', { type: 'image/jpeg' });
}

/**
 * Synthesizes a valid PCM WAV audio file in browser memory (either a natural ambient
 * field recording or a spliced/synthetic TTS-style clip with dead digital silence gaps).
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
      // Simulate synthetic TTS: dead zero-amplitude silence blocks + sharp abrupt splices + smooth carrier
      const inPause = (t > 0.9 && t < 1.35) || (t > 2.3 && t < 2.8);
      if (inPause) {
        val = 0; // Unnatural dead digital silence floor
      } else {
        const freq = t > 2.0 ? 290 : 195; // Abrupt pitch splice at 2.0s
        val = 0.65 * Math.sin(2 * Math.PI * freq * t) + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t);
      }
    } else {
      // Simulate organic room speech: continuous natural ambient room tone + smooth harmonic envelope
      const roomNoise = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.025;
      const env = 0.28 + 0.22 * Math.sin(2 * Math.PI * 1.3 * t) * Math.cos(2 * Math.PI * 0.4 * t);
      const voice =
        Math.sin(2 * Math.PI * (165 + 45 * Math.sin(2 * Math.PI * 2.1 * t)) * t) * 0.45 +
        Math.sin(2 * Math.PI * (520 + 180 * Math.cos(2 * Math.PI * 3.7 * t)) * t) * 0.25;
      val = Math.max(-0.92, Math.min(0.92, roomNoise + env * voice));
    }

    pcm[i] = Math.round(val * 32767);
  }

  // Standard 44-byte WAV RIFF header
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
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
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
