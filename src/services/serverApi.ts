import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import {
  LIVE_NEWS_FEEDS,
  buildLiveNewsDigest,
  parseRssFeedXml,
  RawFeedEntry,
} from './liveNewsParser';
import {
  assertSafeExternalUrl,
  extractArticleFromHtml,
  hashCacheKey,
  SlidingWindowRateLimiter,
  TimedCache,
} from './serverSecurity';
import {
  AtomicClaimEvidence,
  ClaimType,
  ExtractedArticlePayload,
  LiveNewsResponse,
  ReviewQueueItem,
  ScreenshotOcrResult,
  ShareableReportCard,
  VerdictLabel,
  WebVerificationResult,
} from '../types';
import { classifyTextEnsemble, classifyUrlStandalone } from './mlEngine';

const LIVE_NEWS_TTL_MS = 60_000;
let liveNewsCache: { data: LiveNewsResponse; expiresAt: number } | null = null;

// Per-IP rate limiters & SHA-256 caches (Becon AI 2.0 backend safety)
const verifyRateLimiter = new SlidingWindowRateLimiter(20, 10 * 60_000);
const articleFetchRateLimiter = new SlidingWindowRateLimiter(30, 10 * 60_000);
const writeRateLimiter = new SlidingWindowRateLimiter(35, 10 * 60_000);

const webVerifyCache = new TimedCache<WebVerificationResult>(15 * 60_000, 200);
const articleCache = new TimedCache<ExtractedArticlePayload>(15 * 60_000, 150);
const ocrCache = new TimedCache<ScreenshotOcrResult>(15 * 60_000, 100);

// Bounded in-memory stores for /v1/checks, /v1/reports, and /v1/feedback
interface StoredCheckRecord {
  id: string;
  status: 'completed';
  media_type: ClaimType;
  created_at: string;
  steps: Array<{ name: string; status: 'done' | 'skipped'; note: string }>;
  result: unknown;
}

const checksStore = new Map<string, StoredCheckRecord>();
const reportsStore = new Map<string, ShareableReportCard>();
const reviewQueueStore: ReviewQueueItem[] = [
  {
    id: 'rev_seed_1',
    timestamp: '2026-12-28T10:15:00Z',
    input_mode: 'text',
    excerpt_preview:
      'Forwarded WhatsApp message claiming municipal water supply will be disconnected unless residents update KYC via a .xyz link.',
    predicted_label: 'Claim contradicted',
    correct: true,
    notes: 'Confirmed phishing link impersonating local water utility; added to Scam Shield patterns.',
    status: 'reviewed',
  },
  {
    id: 'rev_seed_2',
    timestamp: '2026-12-29T08:40:00Z',
    input_mode: 'image',
    excerpt_preview: 'WhatsApp-compressed photograph of coastal flooding with stripped EXIF metadata.',
    predicted_label: 'Not enough evidence',
    correct: false,
    notes: 'Reporter spotted matching landmark from 2019 news archive — needs reverse image search confirmation.',
    status: 'open',
  },
];

function capMapSize<K, V>(map: Map<K, V>, max: number): void {
  if (map.size > max) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
}

export async function fetchLiveNewsWire(forceRefresh = false): Promise<LiveNewsResponse> {
  const now = Date.now();
  if (!forceRefresh && liveNewsCache && liveNewsCache.expiresAt > now) {
    return { ...liveNewsCache.data, cached: true };
  }

  const allEntries: RawFeedEntry[] = [];
  const activeSources: string[] = [];

  await Promise.all(
    LIVE_NEWS_FEEDS.map(async (feed) => {
      try {
        const response = await fetch(feed.url, {
          signal: AbortSignal.timeout(5000),
          headers: {
            'User-Agent': 'BeconAI-NewsVerificationDesk/2.0',
            Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
          },
        });
        if (!response.ok) return;
        const xml = await response.text();
        const parsed = parseRssFeedXml(xml, feed.name, feed.category, 8);
        if (parsed.length > 0) {
          activeSources.push(feed.name);
          allEntries.push(...parsed);
        }
      } catch {
        // Individual feed timeout/network failure tolerated cleanly
      }
    })
  );

  const digest = buildLiveNewsDigest(allEntries, 32);
  const payload: LiveNewsResponse = {
    items: digest,
    fetched_at: new Date().toISOString(),
    active_sources: activeSources,
    cached: false,
  };

  if (digest.length > 0) {
    liveNewsCache = { data: payload, expiresAt: now + LIVE_NEWS_TTL_MS };
  }

  return payload;
}

// ============================================================
// 1. REAL SERVER-SIDE ARTICLE FETCHING WITH SSRF PROTECTION
// ============================================================

export type FetchArticleOutcome =
  | { status: 200; body: ExtractedArticlePayload }
  | { status: 400 | 429 | 502; body: { error: string; retryAfterSec?: number } };

export async function fetchAndExtractArticle(
  rawUrl: string,
  clientIp: string = 'local'
): Promise<FetchArticleOutcome> {
  const limit = articleFetchRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return {
      status: 429,
      body: {
        error: `Rate limit reached for URL fetching. Please retry in ${limit.retryAfterSec}s.`,
        retryAfterSec: limit.retryAfterSec,
      },
    };
  }

  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { status: 400, body: { error: 'Please provide a valid HTTP or HTTPS URL.' } };
  }

  const trimmedInput = rawUrl.trim();
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmedInput);
  const normalizedInput = hasExplicitScheme ? trimmedInput : `https://${trimmedInput}`;

  const cacheKey = hashCacheKey(['article', normalizedInput]);
  const cached = articleCache.get(cacheKey);
  if (cached) {
    return { status: 200, body: cached };
  }

  let currentUrl = normalizedInput;
  const MAX_REDIRECTS = 3;
  let finalResponse: Response | null = null;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      let safeUrl: URL;
      try {
        safeUrl = await assertSafeExternalUrl(currentUrl);
      } catch (ssrfErr) {
        return {
          status: 400,
          body: { error: ssrfErr instanceof Error ? ssrfErr.message : 'Blocked unsafe URL.' },
        };
      }

      const res = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(6500),
        headers: {
          'User-Agent': 'BeconAI-ArticleVerifier/2.0 (+https://becon.ai)',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.8,*/*;q=0.5',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return { status: 502, body: { error: 'Upstream server returned an invalid redirect.' } };
        }
        currentUrl = new URL(location, safeUrl).toString();
        continue;
      }

      finalResponse = res;
      currentUrl = safeUrl.toString();
      break;
    }

    if (!finalResponse) {
      return { status: 502, body: { error: 'Too many redirects while fetching article.' } };
    }

    if (!finalResponse.ok) {
      return {
        status: 502,
        body: {
          error: `Target website returned HTTP ${finalResponse.status}. You can still paste the article text manually.`,
        },
      };
    }

    const contentType = (finalResponse.headers.get('content-type') || '').toLowerCase();
    if (
      contentType &&
      !contentType.includes('text/html') &&
      !contentType.includes('application/xhtml') &&
      !contentType.includes('text/plain')
    ) {
      return {
        status: 400,
        body: {
          error: 'URL does not point to a readable HTML article page.',
        },
      };
    }

    // Cap download size to 1.5 MB to protect memory
    const reader = finalResponse.body?.getReader();
    const MAX_BYTES = 1_500_000;
    let html = '';
    if (reader) {
      const decoder = new TextDecoder();
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        html += decoder.decode(value, { stream: true });
        if (received >= MAX_BYTES) {
          await reader.cancel().catch(() => undefined);
          break;
        }
      }
    } else {
      html = (await finalResponse.text()).slice(0, MAX_BYTES);
    }

    const hostname = new URL(currentUrl).hostname.replace(/^www\./, '');
    const extracted = extractArticleFromHtml(html, hostname);
    if (!extracted.title && extracted.word_count < 10) {
      return {
        status: 502,
        body: {
          error:
            'Could not extract readable article text from this page (it may require login or client-side rendering). Paste the excerpt manually to analyze it.',
        },
      };
    }

    const payload: ExtractedArticlePayload = {
      url: normalizedInput,
      final_url: currentUrl,
      hostname,
      title: extracted.title,
      author: extracted.author,
      published: extracted.published,
      excerpt: extracted.excerpt,
      word_count: extracted.word_count,
      fetched_at: new Date().toISOString(),
    };

    articleCache.set(cacheKey, payload);
    return { status: 200, body: payload };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to fetch article URL.';
    return {
      status: 502,
      body: {
        error: `Could not reach target article (${message}). Paste the headline or excerpt below instead.`,
      },
    };
  }
}

// ============================================================
// 2. SCREENSHOT OCR (WHATSAPP / X / PAYMENT RECEIPT)
// ============================================================

export interface OcrScreenshotRequestBody {
  imageBase64?: string;
  imageMimeType?: string;
}

export type OcrScreenshotOutcome =
  | { status: 200; body: ScreenshotOcrResult }
  | { status: 400 | 429 | 502 | 503; body: { error: string; retryAfterSec?: number } };

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function ocrScreenshotWithGemini(
  reqBody: OcrScreenshotRequestBody,
  apiKey: string | undefined,
  clientIp: string = 'local'
): Promise<OcrScreenshotOutcome> {
  const limit = verifyRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return {
      status: 429,
      body: {
        error: `Rate limit exceeded. Please wait ${limit.retryAfterSec}s before running another screenshot scan.`,
        retryAfterSec: limit.retryAfterSec,
      },
    };
  }

  if (!apiKey || !apiKey.trim()) {
    return {
      status: 503,
      body: {
        error:
          'Server screenshot OCR requires GEMINI_API_KEY. Local pixel forensics and Scam Shield text checks still work offline.',
      },
    };
  }

  const base64 = typeof reqBody.imageBase64 === 'string' ? reqBody.imageBase64.trim() : '';
  const mime = typeof reqBody.imageMimeType === 'string' ? reqBody.imageMimeType.trim().toLowerCase() : 'image/jpeg';

  if (!base64 || base64.length > 6_200_000) {
    return {
      status: 400,
      body: { error: 'Screenshot payload is missing or exceeds the 4.5MB limit.' },
    };
  }
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    return {
      status: 400,
      body: { error: 'Only JPEG, PNG, and WebP images are supported for screenshot OCR.' },
    };
  }

  const cacheKey = hashCacheKey(['ocr', mime, base64.slice(0, 2000), String(base64.length)]);
  const cached = ocrCache.get(cacheKey);
  if (cached) {
    return { status: 200, body: cached };
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are an OCR & screenshot triage assistant for Becon AI.',
        'Transcribe all readable text accurately, preserving English, Hindi, Marathi, or Hinglish text as written.',
        'Respond ONLY with a single valid JSON object matching this exact schema:',
        '{"extracted_text":"...","detected_language":"en|hi|mr|hinglish|mixed","platform_hint":"WhatsApp|X/Twitter|Payment Receipt|SMS|General Image","is_payment_receipt":false,"visual_notes":"Brief note about layout or visible edits"}',
      ].join('\n'),
      input: [
        {
          type: 'image',
          mime_type: mime,
          data: base64,
        },
        {
          type: 'text',
          text: 'Read all visible text from this image and identify if it is a WhatsApp forward, X/Twitter post, SMS, news card, or UPI/bank payment screenshot. Return JSON only.',
        },
      ],
      store: false,
    });

    const raw = (interaction.output_text || '').trim();
    const parsed = parseJsonFromModelText(raw) || {};
    const result: ScreenshotOcrResult = {
      extracted_text: typeof parsed.extracted_text === 'string' ? parsed.extracted_text.trim().slice(0, 3500) : '',
      detected_language: typeof parsed.detected_language === 'string' ? parsed.detected_language : 'en',
      platform_hint: typeof parsed.platform_hint === 'string' ? parsed.platform_hint : 'General Image',
      is_payment_receipt: Boolean(parsed.is_payment_receipt),
      visual_notes: typeof parsed.visual_notes === 'string' ? parsed.visual_notes.slice(0, 300) : '',
    };

    ocrCache.set(cacheKey, result);
    return { status: 200, body: result };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Screenshot OCR failed.';
    return { status: 502, body: { error: `Screenshot OCR error: ${message}` } };
  }
}

// ============================================================
// 3. EVIDENCE-BASED CLAIM CHECKING (FACT CHECK API + GEMINI SEARCH)
// ============================================================

export interface WebVerifyRequestBody {
  mediaType?: string;
  content?: string;
  url?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export type WebVerifyOutcome =
  | { status: 200; body: WebVerificationResult }
  | { status: 400 | 429 | 502 | 503; body: { error: string; retryAfterSec?: number } };

async function queryGoogleFactCheckApi(
  queryText: string
): Promise<Array<{ publisher: string; claim_text: string; rating: string; url: string }>> {
  const fcKey = process.env.GOOGLE_FACT_CHECK_API_KEY?.trim();
  if (!fcKey || !queryText.trim()) return [];
  try {
    const cleanQuery = queryText.replace(/\s+/g, ' ').trim().slice(0, 180);
    const endpoint = `https://factchecktools.googleapis.com/v1alpha1/claims:search?query=${encodeURIComponent(
      cleanQuery
    )}&pageSize=4&key=${encodeURIComponent(fcKey)}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      claims?: Array<{
        text?: string;
        claimReview?: Array<{
          publisher?: { name?: string };
          title?: string;
          textualRating?: string;
          url?: string;
        }>;
      }>;
    };
    const matches: Array<{ publisher: string; claim_text: string; rating: string; url: string }> = [];
    for (const item of data.claims || []) {
      for (const review of item.claimReview || []) {
        if (review.url && review.textualRating) {
          matches.push({
            publisher: review.publisher?.name || 'Fact-Checker',
            claim_text: review.title || item.text || 'Published Fact-Check',
            rating: review.textualRating,
            url: review.url,
          });
        }
      }
    }
    return matches.slice(0, 4);
  } catch {
    return [];
  }
}

function normalizeClaimVerdict(raw: unknown): WebVerificationResult['verdict_label'] {
  if (raw === 'Claim supported' || raw === 'Claim contradicted' || raw === 'Not enough evidence') {
    return raw;
  }
  const lower = String(raw || '').toLowerCase();
  if (lower.includes('contradict') || lower.includes('false') || lower.includes('debunk') || lower.includes('scam')) {
    return 'Claim contradicted';
  }
  if (lower.includes('support') || lower.includes('confirm') || lower.includes('verified')) {
    return 'Claim supported';
  }
  return 'Not enough evidence';
}

function parseJsonFromModelText(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyClaimWithGemini(
  reqBody: WebVerifyRequestBody,
  apiKey: string | undefined,
  clientIp: string = 'local'
): Promise<WebVerifyOutcome> {
  const limit = verifyRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return {
      status: 429,
      body: {
        error: `Per-IP rate limit reached (20 checks / 10 min). Try again in ${limit.retryAfterSec}s.`,
        retryAfterSec: limit.retryAfterSec,
      },
    };
  }

  if (!apiKey || !apiKey.trim()) {
    return {
      status: 503,
      body: {
        error:
          'Live evidence claim checking is unavailable because GEMINI_API_KEY is not configured in environment variables. Local provenance checks, Scam Shield, and deep study guides remain operational.',
      },
    };
  }

  const trimmedContent =
    typeof reqBody.content === 'string' ? reqBody.content.trim().slice(0, 4000) : '';
  const trimmedUrl = typeof reqBody.url === 'string' ? reqBody.url.trim().slice(0, 500) : '';
  const hasImage = Boolean(reqBody.imageBase64 && reqBody.imageMimeType);

  if (!trimmedContent && !trimmedUrl && !hasImage) {
    return {
      status: 400,
      body: { error: 'Provide claim text, a URL, or an image for evidence checking.' },
    };
  }

  if (hasImage && (!ALLOWED_IMAGE_MIMES.has((reqBody.imageMimeType || '').toLowerCase()) || (reqBody.imageBase64?.length || 0) > 6_200_000)) {
    return {
      status: 400,
      body: { error: 'Invalid image type or size exceeds 4.5MB limit.' },
    };
  }

  const cacheKey = hashCacheKey([
    'verify',
    reqBody.mediaType || 'text',
    trimmedUrl,
    trimmedContent,
    hasImage ? (reqBody.imageBase64 || '').slice(0, 1200) : '',
  ]);

  const cached = webVerifyCache.get(cacheKey);
  if (cached) {
    return { status: 200, body: { ...cached, cached: true } };
  }

  const factCheckMatches = await queryGoogleFactCheckApi(trimmedContent || trimmedUrl);

  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = [
    'You are Becon AI, an evidence-based verification editor. Use Google Search to check factual claims in English, Hindi, Marathi, or Hinglish against primary reporting and IFCN fact-checkers.',
    'STRICT GROUNDING RULE: Only cite facts backed by retrieved search results. If sources are missing or inconclusive, return "Not enough evidence".',
    'Never accuse text of being AI-written. Separate media origin from claim truth.',
    'Respond ONLY with valid JSON matching this schema:',
    '{',
    '  "verdict_label": "Claim supported" | "Claim contradicted" | "Not enough evidence",',
    '  "assessment": "Short 4-8 word headline",',
    '  "summary": "2 concise neutral sentences summarizing what reliable retrieved sources actually show.",',
    '  "supporting_points": ["..."],',
    '  "contradicting_points": ["..."],',
    '  "extracted_claims": [{"claim":"...","status":"Claim supported|Claim contradicted|Not enough evidence","supporting":["..."],"contradicting":["..."]}]',
    '}',
  ].join('\n');

  const promptText = [
    `Media Type: ${reqBody.mediaType || 'text'}`,
    trimmedUrl ? `Submitted URL: ${trimmedUrl}` : '',
    trimmedContent ? `Submitted Content:\n${trimmedContent}` : '',
    factCheckMatches.length > 0
      ? `Existing Google Fact Check Registry Hits:\n${factCheckMatches
          .map((m) => `- [${m.publisher}] ${m.claim_text}: Rating = ${m.rating} (${m.url})`)
          .join('\n')}`
      : '',
    'Extract up to 3 atomic checkable claims, list what supports vs contradicts them based ONLY on retrieved sources, and assign the evidence verdict.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const input: unknown = hasImage
      ? [
          {
            type: 'image',
            mime_type: reqBody.imageMimeType!,
            data: reqBody.imageBase64!,
          },
          {
            type: 'text',
            text: `${promptText}\n\nInspect visible claims, captions, or landmarks in the image and check them via Google Search.`,
          },
        ]
      : promptText;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: input as Parameters<typeof ai.interactions.create>[0]['input'],
      system_instruction: systemInstruction,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const rawText = interaction.output_text?.trim() || '';
    const parsedJson = parseJsonFromModelText(rawText);

    const sourcesByUrl = new Map<string, { title: string; url: string }>();
    for (const fc of factCheckMatches) {
      if (!sourcesByUrl.has(fc.url)) {
        sourcesByUrl.set(fc.url, { title: `${fc.publisher}: ${fc.claim_text}`, url: fc.url });
      }
    }

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
                sourcesByUrl.set(ann.url, {
                  title: ann.title || ann.url,
                  url: ann.url,
                });
              }
            }
          }
        }
      }
    }

    const atomicClaimsRaw = Array.isArray(parsedJson?.extracted_claims)
      ? parsedJson.extracted_claims
      : Array.isArray(parsedJson?.atomic_claims)
        ? parsedJson.atomic_claims
        : [];
    const extracted_claims: AtomicClaimEvidence[] = atomicClaimsRaw
      .slice(0, 4)
      .map((item) => {
        const rec = item as Record<string, unknown>;
        return {
          claim: String(rec.claim || '').trim(),
          status: normalizeClaimVerdict(rec.status),
          supporting: Array.isArray(rec.supporting)
            ? rec.supporting.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
            : [],
          contradicting: Array.isArray(rec.contradicting)
            ? rec.contradicting.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
            : [],
        };
      })
      .filter((c) => c.claim.length > 0);

    const supporting_points = Array.isArray(parsedJson?.supporting_points)
      ? parsedJson.supporting_points.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      : [];

    const contradicting_points = Array.isArray(parsedJson?.contradicting_points)
      ? parsedJson.contradicting_points.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      : [];

    const summary =
      typeof parsedJson?.summary === 'string' && parsedJson.summary.trim()
        ? parsedJson.summary.trim()
        : rawText.replace(/```json|```/g, '').trim() ||
          'Web check completed; review the cited sources below.';

    const verdict_label = normalizeClaimVerdict(parsedJson?.verdict_label ?? parsedJson?.verdict);
    const assessment =
      typeof parsedJson?.assessment === 'string' && parsedJson.assessment.trim()
        ? parsedJson.assessment.trim()
        : verdict_label;

    const result: WebVerificationResult = {
      summary,
      assessment,
      verdict_label,
      extracted_claims,
      supporting_points,
      contradicting_points,
      fact_check_matches: factCheckMatches,
      sources: Array.from(sourcesByUrl.values()).slice(0, 8),
      verified_at: new Date().toISOString(),
      cached: false,
    };

    webVerifyCache.set(cacheKey, result);
    return { status: 200, body: result };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Upstream web verification request failed.';
    return {
      status: 502,
      body: { error: `Live evidence check error: ${message}` },
    };
  }
}

// ============================================================
// 4. CORE BECON AI 2.0 /v1/* ENDPOINTS
// ============================================================

export function createServerCheck(
  body: { media_type?: ClaimType; content?: string; url?: string },
  clientIp: string = 'local'
): { status: number; body: unknown } {
  const limit = writeRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return { status: 429, body: { error: 'Rate limit exceeded for check creation.' } };
  }

  const id = `chk_${crypto.randomBytes(6).toString('hex')}`;
  const mediaType: ClaimType =
    body.media_type && ['text', 'url', 'image', 'video', 'audio'].includes(body.media_type)
      ? body.media_type
      : body.url
        ? 'url'
        : 'text';

  const result =
    mediaType === 'url' && body.url
      ? classifyUrlStandalone(body.url, body.content)
      : classifyTextEnsemble(body.content || body.url || 'No content provided.');

  const record: StoredCheckRecord = {
    id,
    status: 'completed',
    media_type: mediaType,
    created_at: new Date().toISOString(),
    steps: [
      { name: 'Provenance', status: 'done', note: 'Checked metadata & domain pedigree' },
      { name: 'Detectors & Scam Shield', status: 'done', note: 'Evaluated style clues and multilingual scam patterns' },
      { name: 'Sources', status: 'done', note: 'Ready for live web evidence grounding' },
    ],
    result,
  };

  checksStore.set(id, record);
  capMapSize(checksStore, 250);
  return { status: 201, body: record };
}

export function getServerCheck(id: string): { status: number; body: unknown } {
  const record = checksStore.get(id);
  if (!record) return { status: 404, body: { error: 'Check job not found.' } };
  return { status: 200, body: record };
}

export function createShareableReportRecord(
  body: Partial<ShareableReportCard>,
  clientIp: string = 'local'
): { status: number; body: unknown } {
  const limit = writeRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return { status: 429, body: { error: 'Too many report links created. Please wait shortly.' } };
  }

  const validVerdicts: VerdictLabel[] = [
    'Origin confirmed',
    'Likely AI-generated',
    'Claim contradicted',
    'Claim supported',
    'Not enough evidence',
  ];

  const verdict: VerdictLabel =
    body.verdict && validVerdicts.includes(body.verdict) ? body.verdict : 'Not enough evidence';

  const slug = crypto.randomBytes(4).toString('hex');
  const dual = body.dual_assessment || {
    ai_media_question: { status: 'Not applicable' as const, summary: 'No media origin signal recorded.' },
    claim_truth_question: { status: 'Not enough evidence' as const, summary: 'Needs source verification.' },
  };

  const card: ShareableReportCard = {
    slug,
    created_at: new Date().toISOString(),
    media_type:
      body.media_type && ['text', 'url', 'image', 'video', 'audio'].includes(body.media_type)
        ? body.media_type
        : 'text',
    verdict,
    dual_assessment: {
      ai_media_question: {
        status: dual.ai_media_question?.status || 'Not applicable',
        summary: String(dual.ai_media_question?.summary || '').slice(0, 400),
      },
      claim_truth_question: {
        status: dual.claim_truth_question?.status || 'Not enough evidence',
        summary: String(dual.claim_truth_question?.summary || '').slice(0, 400),
      },
    },
    top_reasons: Array.isArray(body.top_reasons)
      ? body.top_reasons.map((r) => String(r).slice(0, 260)).slice(0, 3)
      : [],
    next_step: String(body.next_step || '').slice(0, 320),
    excerpt_preview: String(body.excerpt_preview || '').slice(0, 400),
    scam_category: body.scam_category ? String(body.scam_category).slice(0, 100) : undefined,
    sources: Array.isArray(body.sources)
      ? body.sources
          .filter((s) => s && typeof s.url === 'string' && /^https?:\/\//i.test(s.url))
          .slice(0, 6)
          .map((s) => ({ title: String(s.title || s.url).slice(0, 140), url: s.url }))
      : [],
  };

  reportsStore.set(slug, card);
  capMapSize(reportsStore, 300);
  return { status: 201, body: card };
}

export function getShareableReportRecord(slug: string): { status: number; body: unknown } {
  const clean = String(slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const card = reportsStore.get(clean);
  if (!card) {
    return { status: 404, body: { error: 'Shared report card not found or expired.' } };
  }
  return { status: 200, body: card };
}

export function submitReviewFeedbackRecord(
  body: Partial<ReviewQueueItem>,
  clientIp: string = 'local'
): { status: number; body: unknown } {
  const limit = writeRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return { status: 429, body: { error: 'Rate limit exceeded for feedback submissions.' } };
  }

  const item: ReviewQueueItem = {
    id: `rev_${crypto.randomBytes(5).toString('hex')}`,
    timestamp: new Date().toISOString(),
    input_mode:
      body.input_mode && ['text', 'url', 'image', 'video', 'audio'].includes(body.input_mode)
        ? body.input_mode
        : 'text',
    excerpt_preview: String(body.excerpt_preview || 'Submitted check').trim().slice(0, 320),
    predicted_label: (body.predicted_label as VerdictLabel) || 'Not enough evidence',
    correct: Boolean(body.correct),
    notes: String(body.notes || '').trim().slice(0, 500),
    status: 'open',
  };

  reviewQueueStore.unshift(item);
  if (reviewQueueStore.length > 120) reviewQueueStore.length = 120;
  return { status: 201, body: item };
}

export function listReviewFeedbackRecords(): ReviewQueueItem[] {
  return reviewQueueStore.slice(0, 60);
}

export function markReviewFeedbackStatus(
  id: string,
  status: 'open' | 'reviewed'
): { status: number; body: unknown } {
  const target = reviewQueueStore.find((item) => item.id === id);
  if (!target) return { status: 404, body: { error: 'Review item not found.' } };
  target.status = status;
  return { status: 200, body: target };
}
