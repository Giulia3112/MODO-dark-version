import type { EconomicIndicator } from '../../../shared/types';
import { bcbAdapter } from '../adapters/bcb.adapter';
import { ibgeAdapter } from '../adapters/ibge.adapter';
import { newsAdapter } from '../adapters/news.adapter';

/**
 * Economic Digital Twin — aggregates external context (IBGE, BCB, news, market)
 * to compare against internal attention. Adapters are mocked for the MVP;
 * each already points to the real API base URL from env.
 */

let cache: { data: EconomicIndicator[]; at: number } | null = null;
const TTL_MS = 5 * 60 * 1000;

export async function refreshIndicators(): Promise<EconomicIndicator[]> {
  const [ibge, bcb, news] = await Promise.all([
    ibgeAdapter.fetchIndicators(),
    bcbAdapter.fetchIndicators(),
    newsAdapter.fetchIndicators(),
  ]);
  cache = { data: [...bcb, ...ibge, ...news], at: Date.now() };
  return cache.data;
}

/** Synchronous accessor used by the dashboard builder (mock data is static). */
export function economicIndicators(): EconomicIndicator[] {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  // Cold path: kick off refresh, return deterministic defaults immediately.
  void refreshIndicators();
  return [
    { source: 'BCB', name: 'Selic meta', value: 12.25, unit: '% a.a.', trend: 'down', series: [13.75, 13.75, 13.5, 13.25, 13.0, 12.75, 12.5, 12.25] },
    { source: 'BCB', name: 'Câmbio USD/BRL', value: 5.32, unit: 'R$', trend: 'up', series: [4.95, 5.02, 5.08, 5.1, 5.18, 5.21, 5.27, 5.32] },
    { source: 'IBGE', name: 'Produção industrial (PIM)', value: 2.4, unit: '% a/a', trend: 'up', series: [-1.2, -0.4, 0.3, 0.8, 1.1, 1.9, 2.2, 2.4] },
    { source: 'NEWS', name: 'Menções: IA + semicondutores', value: 184, unit: 'artigos/sem', trend: 'up', series: [92, 101, 98, 120, 134, 150, 171, 184] },
  ];
}
