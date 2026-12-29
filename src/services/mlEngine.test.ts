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
import { runReproducibleEvalSuite } from './evalSuite';
import { buildContextualDeepStudy, MEDIA_STUDY_GUIDES } from '../data/deepStudyLibrary';

test('Becon AI 2.0 Style Signals never overclaim truth on calm text and catch high-risk scams', () => {
  const calmUnverified =
    'According to a widely circulated notice today, the central bank will discontinue all paper banknotes starting next Monday.';
  const calmRes = classifyTextEnsemble(calmUnverified);
  assert.equal(calmRes.label, 'Not enough evidence');
  assert.equal(calmRes.dual_assessment.ai_media_question.status, 'Not applicable');

  const scamText =
    'URGENT: You are under digital arrest by CBI and Mumbai Police. Stay on video call and transfer Rs 50,000 immediately to RBI verification account.';
  const scamRes = classifyTextEnsemble(scamText);
  assert.equal(scamRes.label, 'Claim contradicted');
  assert.equal(scamRes.scam_shield?.flagged, true);
  assert.ok(scamRes.scam_shield?.matches.some((m) => m.category === 'digital_arrest'));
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
  assert.equal(spoofedResult.label, 'Claim contradicted');

  const trusted = analyzeUrlStructure('https://www.reuters.com/world/europe/energy-audit-2026');
  assert.equal(trusted.is_accredited_domain, true);
  assert.equal(trusted.typosquat_target, null);
  const trustedResult = classifyUrlStandalone('https://www.reuters.com/world/europe/energy-audit-2026');
  assert.equal(trustedResult.label, 'Not enough evidence'); // Domain pedigree alone does not prove an unread article claim
});

test('C2PA & binary header parser reads manifest origin honestly (gpt-image AI vs Leica signed capture vs stripped)', () => {
  const encode = (str: string) => new TextEncoder().encode(str);

  // Honest C2PA AI manifest MUST be classified as ai_generated (never lowers risk!)
  const gptC2pa = encode('JFIF c2pa jumb c2pa.signature trainedAlgorithmicMedia OpenAI gpt-image-1');
  const gptInfo = inspectImageBinaryHeaders(gptC2pa);
  assert.equal(gptInfo.has_c2pa_signature, true);
  assert.equal(gptInfo.c2pa_origin, 'ai_generated');
  assert.equal(gptInfo.is_ai_generator_tagged, true);

  // Signed camera capture C2PA manifest
  const leicaC2pa = encode('Exif c2pa jumb c2pa.signature digitalCapture Leica Camera AG');
  const leicaInfo = inspectImageBinaryHeaders(leicaC2pa);
  assert.equal(leicaInfo.c2pa_origin, 'trusted_capture');
  assert.equal(leicaInfo.c2pa_signature_valid, true);
  assert.equal(leicaInfo.is_ai_generator_tagged, false);

  // Stripped metadata proves nothing
  const stripped = encode('JFIF random image bytes without headers');
  const strippedInfo = inspectImageBinaryHeaders(stripped);
  assert.equal(strippedInfo.c2pa_origin, 'none');
  assert.equal(strippedInfo.has_exif, false);
});

test('Audio DSP forensics distinguishes dead-silence synthetic splices from organic noisy recordings', () => {
  const sampleRate = 16000;
  const n = sampleRate * 2;
  const synthetic = new Float32Array(n);
  const organic = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    synthetic[i] = t < 0.8 ? 0 : 0.75 * Math.sin(2 * Math.PI * 240 * t);
    const noise = (((i * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 0.04;
    organic[i] = noise + 0.35 * Math.sin(2 * Math.PI * (160 + 50 * Math.sin(t * 7)) * t);
  }

  const synMetrics = computeAudioMetricsFromSamples(synthetic, sampleRate, 1);
  const orgMetrics = computeAudioMetricsFromSamples(organic, sampleRate, 1);

  assert.ok(synMetrics.silence_floor_uniformity > orgMetrics.silence_floor_uniformity);
  assert.equal(synMetrics.waveform_peaks.length, 64);
  assert.ok(synMetrics.splice_discontinuity_score > 20);
});

test('Reproducible in-repo evaluation suite passes 100% of deterministic checks', () => {
  const report = runReproducibleEvalSuite();
  assert.ok(report.total_cases >= 8);
  assert.equal(
    report.passed_cases,
    report.total_cases,
    `Failed cases: ${JSON.stringify(report.cases.filter((c) => !c.passed))}`
  );
  assert.equal(report.pass_rate_pct, 100);
});

test('Deep Study & Resources generator supports all 5 media types and Becon 2.0 verdicts', () => {
  const types = ['text', 'image', 'video', 'audio', 'url'] as const;
  for (const mediaType of types) {
    assert.ok(MEDIA_STUDY_GUIDES[mediaType], `Missing study guide for ${mediaType}`);
    const report = buildContextualDeepStudy(mediaType, 'Not enough evidence', {
      queryText: 'Sample viral claim for verification',
      url: 'https://example-news.xyz/story',
    });
    assert.equal(report.media_type, mediaType);
    assert.ok(report.verification_checklist.length >= 4);
    assert.ok(report.resources.length >= 4);
  }
});
