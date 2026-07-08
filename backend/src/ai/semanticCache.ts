import { createHash } from 'node:crypto';

/**
 * RTK: semantic cache. Before calling an LLM we check whether a semantically
 * similar input was already processed. MVP uses a local bag-of-words embedding
 * + cosine similarity; swap `embed` for a pgvector/Pinecone-backed version later.
 */

const DIM = 256;

/** Cheap deterministic embedding: hashed bag-of-words into a fixed vector. */
export function embed(text: string): Float32Array {
  const vec = new Float32Array(DIM);
  const words = text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  for (const w of words) {
    const h = createHash('md5').update(w).digest();
    vec[h[0] % DIM] += 1;
    vec[(h[1] * 256 + h[2]) % DIM] += 0.5;
  }
  // L2 normalize
  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < DIM; i++) vec[i] /= norm;
  return vec;
}

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < DIM; i++) dot += a[i] * b[i];
  return dot;
}

interface CacheEntry<T> {
  key: string;
  vector: Float32Array;
  value: T;
  taskType: string;
  hits: number;
  createdAt: number;
}

const MAX_ENTRIES = 500;

export class SemanticCache<T = unknown> {
  private entries: CacheEntry<T>[] = [];

  constructor(private similarityThreshold = 0.92) {}

  /** Exact or semantic lookup. */
  get(taskType: string, input: string): { value: T; similarity: number } | null {
    const key = createHash('sha256').update(taskType + input).digest('hex');
    const vector = embed(input);

    let best: CacheEntry<T> | null = null;
    let bestSim = 0;
    for (const e of this.entries) {
      if (e.taskType !== taskType) continue;
      if (e.key === key) {
        e.hits++;
        return { value: e.value, similarity: 1 };
      }
      const sim = cosine(e.vector, vector);
      if (sim > bestSim) {
        bestSim = sim;
        best = e;
      }
    }
    if (best && bestSim >= this.similarityThreshold) {
      best.hits++;
      return { value: best.value, similarity: bestSim };
    }
    return null;
  }

  set(taskType: string, input: string, value: T): void {
    const key = createHash('sha256').update(taskType + input).digest('hex');
    this.entries.push({
      key,
      vector: embed(input),
      value,
      taskType,
      hits: 0,
      createdAt: Date.now(),
    });
    if (this.entries.length > MAX_ENTRIES) {
      // Evict least-used, oldest first.
      this.entries.sort((a, b) => a.hits - b.hits || a.createdAt - b.createdAt);
      this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    }
  }

  stats() {
    return {
      size: this.entries.length,
      totalHits: this.entries.reduce((s, e) => s + e.hits, 0),
    };
  }
}

/** Shared cache instance for analysis results. */
export const analysisCache = new SemanticCache<unknown>(0.9);
