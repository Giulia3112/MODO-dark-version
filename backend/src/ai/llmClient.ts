import { config, resolveLlmProvider } from '../config';
import { estimateTokens } from './tokenBudget';

/**
 * RTK: single LLM gateway. Every model call in the codebase goes through here,
 * so budgets, retries and provider switching live in one place.
 *
 * In LLM_MOCK_MODE (default for the MVP) it returns deterministic structured
 * output so the whole product works end-to-end without real API keys.
 *
 * Once a real key is present (OPENAI_API_KEY or ANTHROPIC_API_KEY) and
 * LLM_MOCK_MODE=false, this gateway:
 *   - picks a provider automatically (Anthropic first, then OpenAI — override
 *     with LLM_PROVIDER=openai|anthropic)
 *   - enforces a hard request timeout (LLM_TIMEOUT_MS)
 *   - retries once on transient failures (429/5xx/network) with backoff
 *   - requests strict JSON output for structured-extraction tasks
 *   - throws a typed LlmError so callers can degrade gracefully instead of 500ing
 *   - never logs or echoes the API key
 */

export interface LlmRequest {
  taskType: string;
  system: string;
  prompt: string;
  maxOutputTokens?: number;
  jsonSchemaHint?: string;
}

export interface LlmResponse {
  text: string;
  model: string;
  tokenEstimateIn: number;
  tokenEstimateOut: number;
}

export class LlmError extends Error {
  constructor(message: string, public readonly retryable: boolean) {
    super(message);
    this.name = 'LlmError';
  }
}

const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS ?? 15000);
const MAX_RETRIES = 1;

export async function callLlm(req: LlmRequest): Promise<LlmResponse> {
  const tokenEstimateIn = estimateTokens(req.system + req.prompt);
  const provider = resolveLlmProvider();

  if (provider === 'mock') {
    const text = mockCompletion(req);
    return { text, model: 'modo-mock-1', tokenEstimateIn, tokenEstimateOut: estimateTokens(text) };
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const text = provider === 'anthropic' ? await callAnthropic(req) : await callOpenAi(req);
      const model = provider === 'anthropic' ? config.anthropicModel : 'gpt-4o-mini';
      return { text, model, tokenEstimateIn, tokenEstimateOut: estimateTokens(text) };
    } catch (err) {
      lastError = err;
      const retryable = err instanceof LlmError ? err.retryable : true;
      if (!retryable || attempt === MAX_RETRIES) break;
      await sleep(400 * (attempt + 1)); // linear backoff
    }
  }
  throw lastError instanceof Error ? lastError : new LlmError('unknown LLM failure', false);
}

async function callOpenAi(req: LlmRequest): Promise<string> {
  return withTimeout(async (signal) => {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        // Key is read from env at request time and never logged or echoed back.
        Authorization: `Bearer ${config.openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: req.maxOutputTokens ?? 800,
        temperature: 0.2,
        ...(req.jsonSchemaHint ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.prompt },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await safeErrorBody(res);
      throw new LlmError(`OpenAI provider error: ${res.status}${detail}`, res.status === 429 || res.status >= 500);
    }
    const data = (await res.json()) as { choices: { message: { content: string } }[] };
    return data.choices[0]?.message?.content ?? '';
  });
}

async function callAnthropic(req: LlmRequest): Promise<string> {
  return withTimeout(async (signal) => {
    const system = req.jsonSchemaHint
      ? `${req.system}\n\nResponda apenas com um JSON válido (sem markdown, sem texto extra), seguindo este formato: ${req.jsonSchemaHint}`
      : req.system;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        // Key is read from env at request time and never logged or echoed back.
        'x-api-key': config.anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.anthropicModel,
        max_tokens: req.maxOutputTokens ?? 800,
        temperature: 0.2,
        system,
        messages: [{ role: 'user', content: req.prompt }],
      }),
    });

    if (!res.ok) {
      const detail = await safeErrorBody(res);
      throw new LlmError(`Anthropic provider error: ${res.status}${detail}`, res.status === 429 || res.status >= 500);
    }
    const data = (await res.json()) as { content: { type: string; text?: string }[] };
    return data.content?.map((c) => c.text ?? '').join('') ?? '';
  });
}

async function withTimeout(fn: (signal: AbortSignal) => Promise<string>): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fn(controller.signal);
  } catch (err) {
    if (err instanceof LlmError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new LlmError(`LLM request timed out after ${TIMEOUT_MS}ms`, true);
    }
    throw new LlmError(`LLM network error: ${(err as Error).message}`, true);
  } finally {
    clearTimeout(timer);
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Best-effort provider error detail for logs — bounded length, never throws. */
async function safeErrorBody(res: Response): Promise<string> {
  try {
    const text = await res.text();
    return text ? ` — ${text.slice(0, 300)}` : '';
  } catch {
    return '';
  }
}

/** Deterministic mock so the pipeline is testable offline. */
function mockCompletion(req: LlmRequest): string {
  if (req.taskType === 'summary_incremental') {
    const firstLines = req.prompt.split('\n').slice(0, 3).join(' ');
    return `Resumo incremental (mock): ${firstLines.slice(0, 240)}…`;
  }
  if (req.jsonSchemaHint) {
    return req.jsonSchemaHint; // routes echo a valid empty JSON skeleton
  }
  return 'mock-completion';
}
