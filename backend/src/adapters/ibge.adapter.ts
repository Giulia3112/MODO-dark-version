import type { EconomicIndicator } from '../../../shared/types';
import { config } from '../config';

/**
 * IBGE adapter — Economic Digital Twin data source.
 * Real integration will call `${config.ibgeApiUrl}` (agregados/PIM/PNAD).
 * MVP returns representative mock series.
 */
export const ibgeAdapter = {
  baseUrl: config.ibgeApiUrl,

  async fetchIndicators(): Promise<EconomicIndicator[]> {
    // TODO(real): GET `${this.baseUrl}/agregados/8888/periodos/-12/variaveis/11601`
    return [
      {
        source: 'IBGE', name: 'Produção industrial (PIM)', value: 2.4, unit: '% a/a',
        trend: 'up', series: [-1.2, -0.4, 0.3, 0.8, 1.1, 1.9, 2.2, 2.4],
      },
      {
        source: 'IBGE', name: 'IPCA acumulado 12m', value: 4.1, unit: '%',
        trend: 'down', series: [5.3, 5.1, 4.9, 4.8, 4.6, 4.4, 4.2, 4.1],
      },
    ];
  },
};
