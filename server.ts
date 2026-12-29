import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createServerCheck,
  createShareableReportRecord,
  fetchAndExtractArticle,
  fetchLiveNewsWire,
  getServerCheck,
  getShareableReportRecord,
  listReviewFeedbackRecords,
  markReviewFeedbackStatus,
  ocrScreenshotWithGemini,
  OcrScreenshotRequestBody,
  submitReviewFeedbackRecord,
  verifyClaimWithGemini,
  WebVerifyRequestBody,
} from './src/services/serverApi';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'local';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '7mb' }));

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

  app.post('/api/fetch-article', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const outcome = await fetchAndExtractArticle(rawUrl, getClientIp(req));
    res.status(outcome.status).json(outcome.body);
  });

  app.post('/api/ocr-screenshot', async (req, res) => {
    const outcome = await ocrScreenshotWithGemini(
      req.body as OcrScreenshotRequestBody,
      process.env.GEMINI_API_KEY,
      getClientIp(req)
    );
    res.status(outcome.status).json(outcome.body);
  });

  app.post('/api/web-verify', async (req, res) => {
    const outcome = await verifyClaimWithGemini(
      req.body as WebVerifyRequestBody,
      process.env.GEMINI_API_KEY,
      getClientIp(req)
    );
    res.status(outcome.status).json(outcome.body);
  });

  // Becon AI 2.0 Core API Endpoints (/v1/*)
  app.post('/v1/checks', (req, res) => {
    const outcome = createServerCheck(req.body || {}, getClientIp(req));
    res.status(outcome.status).json(outcome.body);
  });

  app.get('/v1/checks/:id', (req, res) => {
    const outcome = getServerCheck(req.params.id);
    res.status(outcome.status).json(outcome.body);
  });

  app.post('/v1/reports', (req, res) => {
    const outcome = createShareableReportRecord(req.body || {}, getClientIp(req));
    res.status(outcome.status).json(outcome.body);
  });

  app.get('/v1/reports/:slug', (req, res) => {
    const outcome = getShareableReportRecord(req.params.slug);
    res.status(outcome.status).json(outcome.body);
  });

  app.get('/v1/feedback', (_req, res) => {
    res.json({ items: listReviewFeedbackRecords() });
  });

  app.post('/v1/feedback', (req, res) => {
    const outcome = submitReviewFeedbackRecord(req.body || {}, getClientIp(req));
    res.status(outcome.status).json(outcome.body);
  });

  app.patch('/v1/feedback/:id', (req, res) => {
    const nextStatus = req.body?.status === 'reviewed' ? 'reviewed' : 'open';
    const outcome = markReviewFeedbackStatus(req.params.id, nextStatus);
    res.status(outcome.status).json(outcome.body);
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
