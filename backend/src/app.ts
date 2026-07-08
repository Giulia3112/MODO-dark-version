import cors from 'cors';
import express from 'express';
import { config, resolveLlmProvider } from './config';
import { requireAuth, requireWorker } from './middleware/auth';
import { authRouter } from './routes/auth.routes';
import { ingestRouter } from './routes/ingest.routes';
import { insightsRouter } from './routes/insights.routes';
import { workerRouter } from './routes/worker.routes';

/**
 * Express app assembly, deliberately free of `app.listen()` so it can be
 * reused both by the local dev server (src/server-entry.ts) and by the
 * Vercel serverless function (api/index.ts).
 */
export function createApp() {
  const app = express();

  const allowedOrigins = config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((o) => o.trim());
  app.use(cors({ origin: allowedOrigins }));
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    // Never returns key material — only which provider is active.
    res.json({
      status: 'ok',
      service: 'modo-backend',
      memoryDb: config.useMemoryDb,
      llmProvider: resolveLlmProvider(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/worker', requireWorker, workerRouter);
  app.use('/api/ingest', requireAuth, ingestRouter);
  app.use('/api/insights', requireAuth, insightsRouter);

  return app;
}
