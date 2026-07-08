import { randomUUID } from 'node:crypto';
import type { AiTaskType, TokenLedgerEntry } from '../../../shared/types';

/**
 * RTK: token accounting. Every AI-adjacent operation registers an estimate so
 * we can prove how many tokens the routing layer saved vs. naive full-context calls.
 */

// ~4 chars per token is a good-enough heuristic for pt/en mixed text.
export const estimateTokens = (text: string): number => Math.ceil(text.length / 4);

// Max tokens each task type is allowed to send to an LLM.
export const TASK_BUDGETS: Record<AiTaskType, number> = {
  meeting_extraction: 1800,
  summary_incremental: 900,
  entity_linking: 600,
  insight_generation: 1200,
};

const ledger: TokenLedgerEntry[] = [];

export function recordLedger(entry: Omit<TokenLedgerEntry, 'id' | 'createdAt'>): TokenLedgerEntry {
  const full: TokenLedgerEntry = {
    ...entry,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  ledger.push(full);
  return full;
}

export function getLedger(): TokenLedgerEntry[] {
  return [...ledger].reverse();
}

export function ledgerTotals() {
  return ledger.reduce(
    (acc, e) => {
      acc.calls += 1;
      acc.tokensIn += e.tokenEstimateIn;
      acc.tokensOut += e.tokenEstimateOut;
      acc.saved += e.savedTokens;
      if (e.route !== 'llm') acc.avoidedLlmCalls += 1;
      return acc;
    },
    { calls: 0, tokensIn: 0, tokensOut: 0, saved: 0, avoidedLlmCalls: 0 },
  );
}

export function fitsBudget(taskType: AiTaskType, text: string): boolean {
  return estimateTokens(text) <= TASK_BUDGETS[taskType];
}
