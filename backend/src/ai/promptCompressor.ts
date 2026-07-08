import { estimateTokens } from './tokenBudget';

/**
 * RTK: prompt compression. Cheap, deterministic transforms applied before any
 * text is considered for an LLM call — cutting filler, duplicates and noise.
 */

const FILLER_PATTERNS: RegExp[] = [
  /\b(uh+|hm+|ahn?|né|tipo assim|enfim|basicamente|na verdade|ou seja)\b/gi,
  /\b(you know|i mean|like,|sort of|kind of)\b/gi,
  /\[(inaudível|inaudible|risos|laughter|pausa|crosstalk)\]/gi,
];

/** Remove filler words, timestamps, speaker noise and blank lines. */
export function stripNoise(text: string): string {
  let out = text
    .replace(/\r/g, '')
    .replace(/^\s*\d{1,2}:\d{2}(:\d{2})?\s*/gm, '') // leading timestamps
    .replace(/\s{2,}/g, ' ');
  for (const p of FILLER_PATTERNS) out = out.replace(p, '');
  return out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

/** Drop near-duplicate lines (people repeating themselves in meetings). */
export function dedupeLines(text: string): string {
  const seen = new Set<string>();
  return text
    .split('\n')
    .filter((line) => {
      const key = line.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 80);
      if (key.length < 12) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join('\n');
}

/** Hard-truncate to a token budget, cutting at sentence boundaries when possible. */
export function truncateToBudget(text: string, maxTokens: number): string {
  if (estimateTokens(text) <= maxTokens) return text;
  const maxChars = maxTokens * 4;
  const slice = text.slice(0, maxChars);
  const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('\n'));
  return lastStop > maxChars * 0.6 ? slice.slice(0, lastStop + 1) : slice;
}

export interface CompressionResult {
  text: string;
  tokensBefore: number;
  tokensAfter: number;
}

/** Full pipeline: noise removal -> dedupe -> budget truncation. */
export function compress(text: string, maxTokens: number): CompressionResult {
  const tokensBefore = estimateTokens(text);
  const cleaned = dedupeLines(stripNoise(text));
  const bounded = truncateToBudget(cleaned, maxTokens);
  return { text: bounded, tokensBefore, tokensAfter: estimateTokens(bounded) };
}
