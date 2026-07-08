import type { EconomicIndicator } from '../../../shared/types';
import { config } from '../config';

/**
 * Banco Central do Brasil adapter — Economic Digital Twin data source.
 * Real integration will call `${config.bcbApiUrl}` (SGS series / Olinda).
 * MVP returns representative mock series.
 */
export const bcbAdapter = {
  baseUrl: config.bcbApiUrl,

  async fetchIndicators(): Promise<EconomicIndicator[]> {
    // TODO(real): GET `${this.baseUrl}/dados/serie/bcdata.sgs.432/dados/ultimos/12?formato=json`
    return [
      {
        source: 'BCB', name: 'Selic meta', value: 12.25, unit: '% a.a.',
        trend: 'down', series: [13.75, 13.75, 13.5, 13.25, 13.0, 12.75, 12.5, 12.25],
      },
      {
        source: 'BCB', name: 'Câmbio USD/BRL', value: 5.32, unit: 'R$',
        trend: 'up', series: [4.95, 5.02, 5.08, 5.1, 5.18, 5.21, 5.27, 5.32],
      },
    ];
  },
};
