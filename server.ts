import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  LIVE_NEWS_FEEDS,
  buildLiveNewsDigest,
  parseRssFeedXml,
  RawFeedEntry,
} from './src/services/liveNewsParser';
import { LiveNewsResponse } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let liveNewsCache: { data: LiveNewsResponse; expiresAt: number } | null = null;
const LIVE_NEWS_TTL_MS = 60_000;

async function fetchLiveNewsWire(forceRefresh = false): Promise<LiveNewsResponse> {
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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/live-news', async (req, res) => {
    try {
      const force = req.query.refresh === '1';
      const data = await fetchLiveNewsWire(force);
      if (data.items.length === 0) {
        res.status(503).json({
          error: 'Live news wire feeds are temporarily unreachable. Try refreshing shortly.',
          items: [],
          fetched_at: new Date().toISOString(),
          active_sources: [],
          cached: false,
        });
        return;
      }
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live news wire.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/web-verify', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Live web verification is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets. Local multi-modal forensics and deep study resources remain fully operational.',
      });
      return;
    }

    const { mediaType, content, url, imageBase64, imageMimeType } = req.body as {
      mediaType?: string;
      content?: string;
      url?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const trimmedContent = typeof content === 'string' ? content.trim().slice(0, 4000) : '';
    const trimmedUrl = typeof url === 'string' ? url.trim().slice(0, 500) : '';

    if (!trimmedContent && !trimmedUrl && !imageBase64) {
      res.status(400).json({ error: 'Provide claim text, a URL, or an image for web verification.' });
      return;
    }

    const systemInstruction =
      'You are an objective investigative fact-checking editor. Use Google Search to check whether the submitted claim, URL, or visual context matches accredited reporting or documented fact-checks. Be concise, neutral, and transparent about uncertainty. Structure your response in 2 short paragraphs: (1) Verification Assessment & Primary Context, and (2) Recommended Verification Angle. Never invent sources.';

    const promptText = [
      `Media Type: ${mediaType || 'text'}`,
      trimmedUrl ? `Submitted URL: ${trimmedUrl}` : '',
      trimmedContent ? `Submitted Excerpt / Claim:\n${trimmedContent}` : '',
      'Cross-check this against reputable wire services, primary registries, and IFCN fact-checking archives.',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const input: unknown =
        imageBase64 && imageMimeType
          ? [
              {
                type: 'image',
                mime_type: imageMimeType,
                data: imageBase64,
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

      res.json({
        summary: summary || 'Verification completed without additional narrative text.',
        assessment: 'Grounded Web Cross-Check',
        sources: Array.from(sourcesByUrl.values()).slice(0, 8),
        verified_at: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upstream web verification request failed.';
      res.status(502).json({
        error: `Live web verification error: ${message}`,
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Becon AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
