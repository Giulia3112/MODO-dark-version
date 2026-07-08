import type { DashboardData } from '../../../shared/types';

/** Offline fallback so the dashboard renders even without the backend running. */
export const fallbackDashboard: DashboardData = {
  company: { id: 'demo', name: 'Aurora Industrial S.A. (offline)', sector: 'Manufatura & Tecnologia' },
  period: '2026-Q3',
  scores: {
    period: '2026-Q3',
    attentionGap: 38,
    decisionAlignment: 72,
    strategicDrift: 46,
    blindspotScore: 51,
    externalInfluenceScore: 60,
    computedAt: new Date().toISOString(),
  },
  attentionMap: [
    { source: 'NVIDIA', location: 'Santa Clara, USA', country: 'US', lat: 37.35, lng: -121.95, topic: 'AI infrastructure', influenceScore: 91, mentionedInMeetings: 4, kind: 'hot' },
    { source: 'Banco Central do Brasil', location: 'Brasília, Brazil', country: 'BR', lat: -15.79, lng: -47.88, topic: 'Interest rates', influenceScore: 76, mentionedInMeetings: 3, kind: 'hot' },
    { source: 'EU AI Act', location: 'Brussels, EU', country: 'BE', lat: 50.85, lng: 4.35, topic: 'AI regulation', influenceScore: 58, mentionedInMeetings: 2, kind: 'hot' },
    { source: 'TSMC', location: 'Hsinchu, Taiwan', country: 'TW', lat: 24.81, lng: 120.97, topic: 'Semiconductor supply', influenceScore: 64, mentionedInMeetings: 2, kind: 'hot' },
    { source: 'Mercado de carbono', location: 'London, UK', country: 'GB', lat: 51.5, lng: -0.12, topic: 'Energy transition', influenceScore: 22, mentionedInMeetings: 1, kind: 'emerging' },
  ],
  topics: [
    { topic: 'Expansão de vendas', discussed: 100, actioned: 26, recurrentNoDecision: false },
    { topic: 'Infraestrutura de IA', discussed: 82, actioned: 11, recurrentNoDecision: false },
    { topic: 'Custos operacionais', discussed: 65, actioned: 36, recurrentNoDecision: false },
    { topic: 'Juros e crédito', discussed: 53, actioned: 11, recurrentNoDecision: false },
    { topic: 'Regulação de dados', discussed: 26, actioned: 0, recurrentNoDecision: true },
    { topic: 'Concorrência asiática', discussed: 18, actioned: 0, recurrentNoDecision: true },
  ],
  decisionDna: { nodes: [], alignment: 72, driftPct: 9 },
  strategicDrift: { declared: [50, 50, 50, 50, 50, 50, 50, 50], actual: [50, 52, 55, 57, 61, 63, 68, 71], driftPct: 9 },
  blindspots: [
    { axis: 'Regulatório', coverage: 18 },
    { axis: 'Mercado', coverage: 58 },
    { axis: 'Tecnologia', coverage: 82 },
    { axis: 'Pessoas', coverage: 40 },
    { axis: 'Sustentabilidade', coverage: 14 },
    { axis: 'Macroeconomia', coverage: 62 },
  ],
  economicSignals: [
    { source: 'BCB', name: 'Selic meta', value: 12.25, unit: '% a.a.', trend: 'down', series: [13.75, 13.75, 13.5, 13.25, 13.0, 12.75, 12.5, 12.25] },
    { source: 'BCB', name: 'Câmbio USD/BRL', value: 5.32, unit: 'R$', trend: 'up', series: [4.95, 5.02, 5.08, 5.1, 5.18, 5.21, 5.27, 5.32] },
    { source: 'IBGE', name: 'Produção industrial', value: 2.4, unit: '% a/a', trend: 'up', series: [-1.2, -0.4, 0.3, 0.8, 1.1, 1.9, 2.2, 2.4] },
    { source: 'NEWS', name: 'Menções: IA + chips', value: 184, unit: 'art/sem', trend: 'up', series: [92, 101, 98, 120, 134, 150, 171, 184] },
  ],
  meetingFingerprint: [
    {
      meetingId: 'm1', title: 'Reunião executiva semanal', date: '2026-06-29',
      distribution: [
        { topic: 'Expansão de vendas', share: 42 }, { topic: 'Custos operacionais', share: 31 },
        { topic: 'Infraestrutura de IA', share: 18 }, { topic: 'Outros', share: 9 },
      ],
    },
    {
      meetingId: 'm2', title: 'Comitê de investimentos', date: '2026-07-01',
      distribution: [
        { topic: 'Infraestrutura de IA', share: 46 }, { topic: 'Juros e crédito', share: 34 },
        { topic: 'Expansão de vendas', share: 12 }, { topic: 'Outros', share: 8 },
      ],
    },
    {
      meetingId: 'm3', title: 'Revisão de estratégia Q3', date: '2026-07-03',
      distribution: [
        { topic: 'Expansão de vendas', share: 38 }, { topic: 'Concorrência asiática', share: 24 },
        { topic: 'Custos operacionais', share: 22 }, { topic: 'Outros', share: 16 },
      ],
    },
  ],
  insights: [
    { id: 'i1', companyId: 'demo', kind: 'blindspot', severity: 'critical', title: 'Regulação de dados sem decisões', body: 'Tema prioritário mencionado 9x sem nenhuma decisão em 90 dias.', createdAt: '' },
    { id: 'i2', companyId: 'demo', kind: 'drift', severity: 'warning', title: 'Atenção migrando para operação', body: '31% do tempo de reunião foi para custos — o dobro do declarado.', createdAt: '' },
  ],
};
