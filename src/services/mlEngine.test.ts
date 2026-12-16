import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTextEnsemble,
  computeStylometrics,
  analyzeUrlStructure,
  classifyUrlStandalone,
  inspectImageBinaryHeaders,
  computeAudioMetricsFromSamples,
} from './mlEngine';
import { buildContextualDeepStudy, MEDIA_STUDY_GUIDES } from '../data/deepStudyLibrary';

test('Ensemble text classifier clearly separates sensational fake claims from credible wire reporting', () => {
  const fakeClaim =
    "BREAKING: Insiders confirm government scientists secretly admitted they plan to poison the water supply! Big pharma is hiding this cover-up! Share before it's deleted!!! Wake up people!";
  const realClaim =
    'WASHINGTON (Reuters) - According to a report published Tuesday by the public health agency, researchers confirmed in a peer-reviewed clinical trial that regional water quality tests met federal safety standards for the third consecutive quarter.';

  const fakeRes = classifyTextEnsemble(fakeClaim);
  const realRes = classifyTextEnsemble(realClaim);

  assert.equal(fakeRes.label, 'Fake');
  assert.ok(fakeRes.probability_fake >= 75, `Expected high fake probability, got ${fakeRes.probability_fake}`);
  assert.ok(fakeRes.propaganda_techniques && fakeRes.propaganda_techniques.length >= 2);

  assert.equal(realRes.label, 'Real');
  assert.ok(realRes.probability_real >= 70, `Expected high real probability, got ${realRes.probability_real}`);
  assert.ok(realRes.sub_models && realRes.sub_models.length === 3);
});

test('Stylometric analyzer produces finite bounded metrics on edge cases', () => {
  const res = computeStylometrics('Preliminary findings suggest 42% improvement in 2026.');
  assert.ok(Number.isFinite(res.lexical_entropy) && res.lexical_entropy > 0);
  assert.ok(res.type_token_ratio > 0 && res.type_token_ratio <= 1);
  assert.ok(res.numeric_specificity >= 2);
  assert.ok(res.hedging_count >= 1);
});

test('URL structural forensics detects subdomain spoofing and accredited wire domains', () => {
  const spoofed = analyzeUrlStructure('http://reuters.com.breaking-alerts.xyz/secret-cure-exposed');
  assert.equal(spoofed.is_accredited_domain, false);
  assert.equal(spoofed.typosquat_target, 'reuters.com');
  assert.equal(spoofed.tld_risk, 'high');
  assert.ok(spoofed.risk_factors.length >= 2);

  const spoofedResult = classifyUrlStandalone('http://reuters.com.breaking-alerts.xyz/secret-cure-exposed');
  assert.equal(spoofedResult.label, 'Fake');

  const trusted = analyzeUrlStructure('https://www.reuters.com/world/europe/energy-audit-2026');
  assert.equal(trusted.is_accredited_domain, true);
  assert.equal(trusted.typosquat_target, null);
  const trustedResult = classifyUrlStandalone('https://www.reuters.com/world/europe/energy-audit-2026');
  assert.equal(trustedResult.label, 'Real');
});

test('Binary image header parser detects AI generators, editing software, and authentic EXIF', () => {
  const encode = (str: string) => new TextEncoder().encode(str);

  const aiBytes = encode('PNG... parameters Steps: 30 Stable Diffusion XL');
  const aiInfo = inspectImageBinaryHeaders(aiBytes);
  assert.equal(aiInfo.is_ai_generator_tagged, true);

  const psBytes = encode('JFIF... Adobe Photoshop 25.0 ...');
  const psInfo = inspectImageBinaryHeaders(psBytes);
  assert.equal(psInfo.is_ai_generator_tagged, false);
  assert.equal(psInfo.software_marker, 'Adobe Photoshop');

  const camBytes = encode('Exif  LEICA M11 Press Original');
  const camInfo = inspectImageBinaryHeaders(camBytes);
  assert.equal(camInfo.has_exif, true);
  assert.equal(camInfo.camera_marker, 'LEICA');
  assert.equal(camInfo.software_marker, null);
});

test('Audio DSP forensics distinguishes dead-silence synthetic splices from organic noisy recordings', () => {
  const sampleRate = 16000;
  const n = sampleRate * 2;
  const synthetic = new Float32Array(n);
  const organic = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    // Synthetic: dead zero silence for 0.5s, then abrupt high amplitude sine jump
    synthetic[i] = t < 0.8 ? 0 : 0.75 * Math.sin(2 * Math.PI * 240 * t);

    // Organic: continuous room noise + modulated speech-like signal
    const noise = (((i * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 0.04;
    organic[i] = noise + 0.35 * Math.sin(2 * Math.PI * (160 + 50 * Math.sin(t * 7)) * t);
  }

  const synMetrics = computeAudioMetricsFromSamples(synthetic, sampleRate, 1);
  const orgMetrics = computeAudioMetricsFromSamples(organic, sampleRate, 1);

  assert.ok(synMetrics.silence_floor_uniformity > orgMetrics.silence_floor_uniformity);
  assert.equal(synMetrics.waveform_peaks.length, 64);
  assert.ok(synMetrics.splice_discontinuity_score > 20);
});

test('Deep Study & Resources generator supplies tailored checklists and tools for all 5 media types', () => {
  const types = ['text', 'image', 'video', 'audio', 'url'] as const;
  for (const mediaType of types) {
    assert.ok(MEDIA_STUDY_GUIDES[mediaType], `Missing study guide for ${mediaType}`);
    const report = buildContextualDeepStudy(mediaType, 'Fake', {
      queryText: 'Sample viral claim for verification',
      url: 'https://example-news.xyz/story',
    });
    assert.equal(report.media_type, mediaType);
    assert.ok(report.verification_checklist.length >= 4);
    assert.ok(report.resources.length >= 4);
  }
});
