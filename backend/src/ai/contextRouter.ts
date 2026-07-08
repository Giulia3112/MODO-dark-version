import type { AiTaskType } from '../../../shared/types';
import { compress } from './promptCompressor';
import { analysisCache } from './semanticCache';
import { callLlm, LlmError } from './llmClient';
import { estimateTokens, fitsBudget, recordLedger, TASK_BUDGETS } from './tokenBudget';

/**
 * RTK: ContextRouter — the intelligence-routing layer.
 *
 * Decides, per task, the cheapest path that still produces a correct result:
 *   1. rules   — deterministic extraction, zero LLM tokens
 *   2. cache   — semantically similar input already processed
 *   3. llm     — only relevant, compressed chunks inside a strict budget
 *
 * It also keeps incremental per-company memory snapshots so we never resend
 * full historical context to a model.
 */

// ---------- task classification ----------

/** Classify what kind of AI task an incoming payload requires (rules first). */
export function classifyTask(payload: { kind: string; textLength: number }): AiTaskType {
  if (payload.kind === 'transcript') return 'meeting_extraction';
  if (payload.kind === 'document') return 'summary_incremental';
  if (payload.kind === 'signal') return 'entity_linking';
  return 'insight_generation';
}

// ---------- chunking + local relevance ----------

export interface Chunk {
  index: number;
  text: string;
  tokens: number;
  relevance: number; // 0..1, computed locally without any LLM
}

const RELEVANCE_SIGNALS: { pattern: RegExp; weight: number }[] = [
  { pattern: /\b(decidimos|decidiu|ficou definido|aprovado|vamos (fazer|investir|contratar|lançar))\b/gi, weight: 3 },
  { pattern: /\b(decided|approved|we will|agreed to)\b/gi, weight: 3 },
  { pattern: /\b(pendente|adiar|próxima reunião|sem definição|em aberto)\b/gi, weight: 2.5 },
  { pattern: /\b(risco|ameaça|preocupa|exposição|vulnerá)\w*/gi, weight: 2.5 },
  { pattern: /\b(oportunidade|potencial|crescimento|expansão)\b/gi, weight: 2 },
  { pattern: /\b(concorrente|mercado|regulação|juros|câmbio|inflação|taxa)\b/gi, weight: 2 },
  { pattern: /\b[A-ZÀ-Ü][a-zà-ü]+ (S\.?A\.?|Inc\.?|Ltda|Corp)\b/g, weight: 1.5 },
  { pattern: /\b(CEO|CFO|CTO|diretor|presidente|ministro)\b/gi, weight: 1.5 },
];

/** Score a chunk locally: how likely it contains decisions/entities/signals. */
export function scoreRelevance(text: string): number {
  let score = 0;
  for (const { pattern, weight } of RELEVANCE_SIGNALS) {
    const matches = text.match(pattern);
    if (matches) score += matches.length * weight;
  }
  const per100Tokens = score / Math.max(1, estimateTokens(text) / 100);
  return Math.min(1, per100Tokens / 5);
}

/** Split text into ~budget-sized chunks at paragraph/sentence boundaries. */
export function chunkText(text: string, maxTokensPerChunk = 400): Chunk[] {
  const paragraphs = text.split(/\n{2,}|\n(?=[A-ZÀ-Ü][\wà-ü]+:)/g).filter((p) => p.trim());
  const chunks: Chunk[] = [];
  let buffer = '';

  const flush = () => {
    if (!buffer.trim()) return;
    chunks.push({
      index: chunks.length,
      text: buffer.trim(),
      tokens: estimateTokens(buffer),
      relevance: scoreRelevance(buffer),
    });
    buffer = '';
  };

  for (const p of paragraphs) {
    if (estimateTokens(buffer + p) > maxTokensPerChunk) flush();
    buffer += (buffer ? '\n' : '') + p;
  }
  flush();
  return chunks;
}

// ---------- memory snapshots (per company) ----------

interface Snapshot {
  companyId: string;
  summary: string;
  version: number;
  updatedAt: string;
}

const snapshots = new Map<string, Snapshot>();

export function getMemorySnapshot(companyId: string): Snapshot | undefined {
  return snapshots.get(companyId);
}

/**
 * Incremental summarization: fold new content into the existing snapshot.
 * If the LLM call fails (bad key, rate limit, timeout), we degrade to a
 * rules-based one-liner instead of losing the ingestion request.
 */
export async function updateMemorySnapshot(companyId: string, newContent: string): Promise<Snapshot> {
  const prev = snapshots.get(companyId);
  const budget = TASK_BUDGETS.summary_incremental;

  // Only the delta + previous summary go to the model — never full history.
  const compressed = compress(newContent, Math.floor(budget * 0.7));
  const prompt = `${prev ? `RESUMO ATUAL:\n${prev.summary}\n\n` : ''}NOVO CONTEÚDO:\n${compressed.text}`;

  let summaryText: string;
  let model: string | undefined;
  let tokenEstimateIn = 0;
  let tokenEstimateOut = 0;
  let route: 'llm' | 'fallback' = 'llm';

  try {
    const res = await callLlm({
      taskType: 'summary_incremental',
      system: 'Você mantém um resumo executivo incremental da empresa. Integre o novo conteúdo ao resumo, máximo 10 linhas.',
      prompt,
      maxOutputTokens: 350,
    });
    summaryText = res.text;
    model = res.model;
    tokenEstimateIn = res.tokenEstimateIn;
    tokenEstimateOut = res.tokenEstimateOut;
  } catch (err) {
    route = 'fallback';
    const reason = err instanceof LlmError ? err.message : 'unknown error';
    console.error(`[contextRouter] summary LLM call failed (${reason}); degrading to rules-based digest`);
    summaryText = `${prev ? prev.summary + '\n' : ''}${compressed.text.split('\n').slice(0, 3).join(' ')}`.slice(0, 900);
  }

  recordLedger({
    taskType: 'summary_incremental',
    route,
    tokenEstimateIn,
    tokenEstimateOut,
    savedTokens: Math.max(0, compressed.tokensBefore - compressed.tokensAfter),
    model,
  });

  const next: Snapshot = {
    companyId,
    summary: summaryText,
    version: (prev?.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  snapshots.set(companyId, next);
  return next;
}

// ---------- routed execution ----------

export interface RoutedResult<T> {
  value: T;
  route: 'rules' | 'cache' | 'llm';
  tokenEstimate: number;
  relevantChunks: number;
  totalChunks: number;
}

/**
 * Route a transcript-scale task:
 *  - chunk + local classification (free)
 *  - rules extractor runs on everything (free)
 *  - only high-relevance chunks are compressed and offered to the LLM path
 *  - semantic cache short-circuits repeated/similar inputs
 */
export async function routeExtraction<T>(opts: {
  taskType: AiTaskType;
  fullText: string;
  rulesExtractor: (text: string) => T;
  llmMerge?: (rulesResult: T, llmText: string) => T;
  llmSystem?: string;
  jsonSchemaHint?: string;
}): Promise<RoutedResult<T>> {
  const { taskType, fullText, rulesExtractor } = opts;
  const budget = TASK_BUDGETS[taskType];

  // 1) Rules pass — always runs, costs zero tokens.
  const rulesResult = rulesExtractor(fullText);

  // 2) Chunk + keep only what matters.
  const chunks = chunkText(fullText);
  const relevant = chunks.filter((c) => c.relevance >= 0.25);
  const relevantText = relevant.map((c) => c.text).join('\n');

  // Small/simple input where rules already saturate the signal? Stop here.
  if (relevant.length === 0 || fitsBudget(taskType, '') === false) {
    recordLedger({
      taskType,
      route: 'rules',
      tokenEstimateIn: 0,
      tokenEstimateOut: 0,
      savedTokens: estimateTokens(fullText),
    });
    return {
      value: rulesResult,
      route: 'rules',
      tokenEstimate: 0,
      relevantChunks: relevant.length,
      totalChunks: chunks.length,
    };
  }

  // 3) Semantic cache.
  const cached = analysisCache.get(taskType, relevantText);
  if (cached) {
    recordLedger({
      taskType,
      route: 'cache',
      tokenEstimateIn: 0,
      tokenEstimateOut: 0,
      savedTokens: estimateTokens(relevantText),
    });
    return {
      value: cached.value as T,
      route: 'cache',
      tokenEstimate: 0,
      relevantChunks: relevant.length,
      totalChunks: chunks.length,
    };
  }

  // 4) LLM with the smallest possible prompt. If the provider call fails
  // (invalid key, rate limit, timeout), degrade to the rules-only result
  // instead of failing the whole ingestion request — the caller still gets
  // a usable analysis, just without the LLM-extracted long tail.
  const compressed = compress(relevantText, budget);
  try {
    const res = await callLlm({
      taskType,
      system: opts.llmSystem ?? 'Extraia informações estruturadas do texto. Responda apenas JSON.',
      prompt: compressed.text,
      jsonSchemaHint: opts.jsonSchemaHint,
      maxOutputTokens: 600,
    });

    const value = opts.llmMerge ? opts.llmMerge(rulesResult, res.text) : rulesResult;
    analysisCache.set(taskType, relevantText, value);

    recordLedger({
      taskType,
      route: 'llm',
      tokenEstimateIn: res.tokenEstimateIn,
      tokenEstimateOut: res.tokenEstimateOut,
      savedTokens: estimateTokens(fullText) - res.tokenEstimateIn,
      model: res.model,
    });

    return {
      value,
      route: 'llm',
      tokenEstimate: res.tokenEstimateIn + res.tokenEstimateOut,
      relevantChunks: relevant.length,
      totalChunks: chunks.length,
    };
  } catch (err) {
    const reason = err instanceof LlmError ? err.message : (err as Error).message;
    console.error(`[contextRouter] ${taskType} LLM call failed (${reason}); degrading to rules-only result`);
    recordLedger({
      taskType,
      route: 'fallback',
      tokenEstimateIn: 0,
      tokenEstimateOut: 0,
      savedTokens: estimateTokens(fullText),
    });
    return {
      value: rulesResult,
      route: 'rules',
      tokenEstimate: 0,
      relevantChunks: relevant.length,
      totalChunks: chunks.length,
    };
  }
}
