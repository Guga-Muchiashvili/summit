// ============================================================
// app.ts — express app (listen-ის გარეშე). იყენებს ლოკალური index.ts-იც
// და serverless function-იც (Vercel).
// ============================================================
import express from 'express';
import cors from 'cors';
import { config, llmActive, googleActive } from './config.js';
import { api } from './routes/api.js';

export const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, genProvider: config.gen.provider, aiActive: llmActive(), googleActive: googleActive() });
});

app.use('/api', api);

// JSON error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[api error]', err?.message ?? err);
  res.status(500).json({ error: 'internal', message: String(err?.message ?? err) });
});
