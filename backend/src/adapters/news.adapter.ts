import type { EconomicIndicator } from '../../../shared/types';

/**
 * News/market adapter — placeholder for a news intelligence provider
 * (GDELT, NewsAPI, Bloomberg, etc). API key stays in env, never in code.
 */
export const newsAdapter = {
  apiKey: process.env.NEWS_API_KEY ?? 'YOUR_NEWS_API_KEY_HERE',

  async fetchIndicators(): Promise<EconomicIndicator[]> {
    // TODO(real): query provider filtered by the company's attention topics.
    return [
      {
        source: 'NEWS', name: 'Menções: IA + semicondutores', value: 184, unit: 'artigos/sem',
        trend: 'up', series: [92, 101, 98, 120, 134, 150, 171, 184],
      },
      {
        source: 'MARKET', name: 'Índice setorial — Indústria', value: 1043, unit: 'pts',
        trend: 'flat', series: [1020, 1032, 1040, 1028, 1035, 1047, 1041, 1043],
      },
    ];
  },
};
