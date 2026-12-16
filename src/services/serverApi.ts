import { GoogleGenAI } from '@google/genai';
import {
  LIVE_NEWS_FEEDS,
  buildLiveNewsDigest,
  parseRssFeedXml,
  RawFeedEntry,
} from './liveNewsParser';
import { LiveNewsResponse, WebVerificationResult } from '../types';

let liveNewsCache: { data: LiveNewsResponse; expiresAt: number } | null = null;
const LIVE_NEWS_TTL_MS = 60_000;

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

  const digest = buildLiveNewsDigest(allEntries, 30);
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

export interface WebVerifyRequestBody {
  mediaType?: string;
  content?: string;
  url?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export type WebVerifyOutcome =
  | { status: 200; body: WebVerificationResult }
  | { status: 400 | 502 | 503; body: { error: string } };

export async function verifyClaimWithGemini(
  reqBody: WebVerifyRequestBody,
  apiKey: string | undefined
): Promise<WebVerifyOutcome> {
  if (!apiKey || !apiKey.trim()) {
    return {
      status: 503,
      body: {
        error:
          'Live web verification is unavailable because GEMINI_API_KEY is not configured in environment variables. Local multi-modal forensics and deep study resources remain fully operational.',
      },
    };
  }

  const trimmedContent = typeof reqBody.content === 'string' ? reqBody.content.trim().slice(0, 4000) : '';
  const trimmedUrl = typeof reqBody.url === 'string' ? reqBody.url.trim().slice(0, 500) : '';

  if (!trimmedContent && !trimmedUrl && !reqBody.imageBase64) {
    return {
      status: 400,
      body: { error: 'Provide claim text, a URL, or an image for web verification.' },
    };
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction =
    'You are an objective investigative fact-checking editor. Use Google Search to check whether the submitted claim, URL, or visual context matches accredited reporting or documented fact-checks. Be concise, neutral, and transparent about uncertainty. Structure your response in 2 short paragraphs: (1) Verification Assessment & Primary Context, and (2) Recommended Verification Angle. Never invent sources.';

  const promptText = [
    `Media Type: ${reqBody.mediaType || 'text'}`,
    trimmedUrl ? `Submitted URL: ${trimmedUrl}` : '',
    trimmedContent ? `Submitted Excerpt / Claim:\n${trimmedContent}` : '',
    'Cross-check this against reputable wire services, primary registries, and IFCN fact-checking archives.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const input: unknown =
      reqBody.imageBase64 && reqBody.imageMimeType
        ? [
            {
              type: 'image',
              mime_type: reqBody.imageMimeType,
              data: reqBody.imageBase64,
            },
            {
              type: 'text',
              text: `${promptText}\n\nAlso note any visible editorial, provenance, or contextual clues in the image.`,
            },
          ]
        : promptText;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: input as Parameters<typeof ai.interactions.create>[0]['input'],
      system_instruction: systemInstruction,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const summary = interaction.output_text?.trim() || '';
    const sourcesByUrl = new Map<string, { title: string; url: string }>();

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

    return {
      status: 200,
      body: {
        summary: summary || 'Verification completed without additional narrative text.',
        assessment: 'Grounded Web Cross-Check',
        sources: Array.from(sourcesByUrl.values()).slice(0, 8),
        verified_at: new Date().toISOString(),
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upstream web verification request failed.';
    return {
      status: 502,
      body: { error: `Live web verification error: ${message}` },
    };
  }
}
