import 'dotenv/config';

export const config = {
  nodeEnv: process.env.NODE_ENV ?? process.env.VERCEL_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  // Comma-separated list of allowed origins, or '*' to allow any (fine for
  // an MVP demo, but lock this down once frontend/backend domains are final).
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  useMemoryDb: (process.env.USE_MEMORY_DB ?? 'true') === 'true',
  llmMockMode: (process.env.LLM_MOCK_MODE ?? 'true') === 'true',
  workerToken: process.env.WORKER_TOKEN ?? 'dev-worker-token',
  openaiKey: process.env.OPENAI_API_KEY ?? 'YOUR_OPENAI_API_KEY_HERE',
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? 'YOUR_ANTHROPIC_API_KEY_HERE',
  anthropicModel: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001',
  pineconeKey: process.env.PINECONE_API_KEY ?? 'YOUR_PINECONE_API_KEY_HERE',
  ibgeApiUrl: process.env.IBGE_API_URL ?? 'https://servicodados.ibge.gov.br/api/v1',
  bcbApiUrl: process.env.BCB_API_URL ?? 'https://api.bcb.gov.br',
  // Explicit override ('openai' | 'anthropic'). Empty = auto-detect below.
  llmProviderOverride: (process.env.LLM_PROVIDER ?? '').toLowerCase(),
};

const isRealKey = (key: string) => key.length > 0 && !key.startsWith('YOUR_');

if (config.nodeEnv === 'production' && config.jwtSecret === 'dev-only-secret-change-me') {
  console.warn(
    '[modo-backend] WARNING: JWT_SECRET is unset in production — set a real secret in your Vercel project env vars.'
  );
}

export type LlmProvider = 'openai' | 'anthropic' | 'mock';

/**
 * Resolve which provider actually serves LLM calls. Never throws, never logs
 * the key itself — only whether one is present.
 *   1. LLM_MOCK_MODE=true always wins (safe default, zero cost).
 *   2. LLM_PROVIDER, if set, forces a provider (as long as its key is real).
 *   3. Otherwise: prefer Anthropic if configured, else OpenAI, else mock.
 */
export function resolveLlmProvider(): LlmProvider {
  if (config.llmMockMode) return 'mock';
  const { llmProviderOverride: forced, anthropicKey, openaiKey } = config;
  if (forced === 'anthropic' && isRealKey(anthropicKey)) return 'anthropic';
  if (forced === 'openai' && isRealKey(openaiKey)) return 'openai';
  if (isRealKey(anthropicKey)) return 'anthropic';
  if (isRealKey(openaiKey)) return 'openai';
  return 'mock';
}

/** @deprecated use resolveLlmProvider() — kept for any external callers. */
export const hasRealLlmKey = () => resolveLlmProvider() !== 'mock';
