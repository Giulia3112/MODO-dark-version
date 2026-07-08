import { createApp } from './app';
import { config, resolveLlmProvider } from './config';
import { hashPassword } from './routes/auth.routes';
import { seed } from './store/memoryStore';

/**
 * Local dev / traditional-server entrypoint. Not used on Vercel — the
 * serverless deployment imports `createApp()` directly from `api/index.ts`.
 */
const app = createApp();

// Seed demo data (in-memory MVP).
seed(hashPassword);

app.listen(config.port, () => {
  console.log(`[modo-backend] listening on http://localhost:${config.port}`);
  console.log(`[modo-backend] demo login: demo@modo.ai / modo123`);
  console.log(`[modo-backend] LLM provider: ${resolveLlmProvider()}`);
});
