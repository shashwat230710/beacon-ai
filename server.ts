import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchLiveNewsWire,
  verifyClaimWithGemini,
  WebVerifyRequestBody,
} from './src/services/serverApi';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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
    const outcome = await verifyClaimWithGemini(
      req.body as WebVerifyRequestBody,
      process.env.GEMINI_API_KEY
    );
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
