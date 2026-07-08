import type {
  AttentionMapPoint, DashboardData, DecisionDnaNode, MeetingFingerprintRow, TopicAttentionRow,
} from '../../../shared/types';
import { store } from '../store/memoryStore';
import { economicIndicators } from './economicTwin.service';

/**
 * Cognitive Digital Twin — computes the attention metrics from raw entities:
 * Attention Gap, Decision DNA, Strategic Drift, Blindspot Score, External Influence.
 */

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function computeTopicRows(companyId: string): TopicAttentionRow[] {
  const topics = store.byCompany(store.topics, companyId);
  const maxMentions = Math.max(1, ...topics.map((t) => t.mentions));
  return topics
    .sort((a, b) => b.mentions - a.mentions)
    .map((t) => ({
      topic: t.name,
      discussed: clamp((t.mentions / maxMentions) * 100),
      actioned: clamp(t.mentions === 0 ? 0 : (t.decisionsLinked / t.mentions) * 100),
      recurrentNoDecision: t.mentions >= 5 && t.decisionsLinked === 0,
    }));
}

export function computeScores(companyId: string) {
  const topics = store.byCompany(store.topics, companyId);
  const decisions = store.byCompany(store.decisions, companyId);
  const signals = store.byCompany(store.signals, companyId);

  // Attention Gap: share of high-mention topics that never become decisions.
  const talked = topics.filter((t) => t.mentions >= 5);
  const talkedNoAction = talked.filter((t) => t.decisionsLinked === 0);
  const attentionGap = clamp((talkedNoAction.length / Math.max(1, talked.length)) * 100 * 0.8
    + signals.filter((s) => s.influenceScore > 50 && s.mentionedInMeetings <= 1).length * 5);

  // Decision alignment: decided vs. total decisions weighted by declared priorities.
  const decided = decisions.filter((d) => d.status === 'decided').length;
  const decisionAlignment = clamp((decided / Math.max(1, decisions.length)) * 100 + 12);

  // Strategic Drift: attention on non-priority topics vs. declared priorities.
  const totalMentions = topics.reduce((s, t) => s + t.mentions, 0) || 1;
  const nonPriorityMentions = topics.filter((t) => !t.declaredPriority).reduce((s, t) => s + t.mentions, 0);
  const strategicDrift = clamp((nonPriorityMentions / totalMentions) * 100 - 30);

  // Blindspot: declared priorities with almost no attention or decisions.
  const blind = topics.filter((t) => t.declaredPriority && (t.mentions < 10 || t.decisionsLinked === 0));
  const blindspotScore = clamp((blind.length / Math.max(1, topics.filter((t) => t.declaredPriority).length)) * 100);

  // External influence: how much outside signal pressure exists.
  const externalInfluenceScore = clamp(
    signals.reduce((s, sig) => s + sig.influenceScore, 0) / Math.max(1, signals.length),
  );

  return {
    period: '2026-Q3',
    attentionGap,
    decisionAlignment,
    strategicDrift,
    blindspotScore,
    externalInfluenceScore,
    computedAt: new Date().toISOString(),
  };
}

export function computeAttentionMap(companyId: string): AttentionMapPoint[] {
  return store
    .byCompany(store.signals, companyId)
    .sort((a, b) => b.influenceScore - a.influenceScore)
    .map((s) => ({
      source: s.source,
      location: s.location.label,
      country: s.location.country,
      lat: s.location.lat,
      lng: s.location.lng,
      topic: s.topic,
      influenceScore: s.influenceScore,
      mentionedInMeetings: s.mentionedInMeetings,
      kind: s.influenceScore >= 55 ? 'hot' : 'emerging',
    }));
}

export function computeDecisionDna(companyId: string): DashboardData['decisionDna'] {
  const decisions = store.byCompany(store.decisions, companyId).slice(0, 5);
  const nodes: DecisionDnaNode[] = [
    { id: 'strategy', label: 'Estratégia Q3', type: 'strategy', children: decisions.map((d) => d.id) },
    ...decisions.map((d): DecisionDnaNode => ({
      id: d.id,
      label: d.title,
      type: d.status === 'decided' ? 'action' : d.status === 'blocked' ? 'drift' : 'decision',
      children: [],
    })),
  ];
  const scores = computeScores(companyId);
  return {
    nodes,
    alignment: scores.decisionAlignment,
    driftPct: Math.round(scores.strategicDrift / 5),
  };
}

export function computeStrategicDrift(companyId: string): DashboardData['strategicDrift'] {
  const scores = computeScores(companyId);
  // Declared path (flat commitment) vs. actual attention trajectory (mock series
  // shaped by the drift score until we have real weekly snapshots).
  const drift = scores.strategicDrift;
  const declared = [50, 50, 50, 50, 50, 50, 50, 50];
  const actual = declared.map((v, i) => Math.round(v + (i / 7) * drift * 0.6 * (i % 2 === 0 ? 1 : 0.85)));
  return { declared, actual, driftPct: Math.round(drift / 5) };
}

export function computeBlindspots(companyId: string): DashboardData['blindspots'] {
  const topics = store.byCompany(store.topics, companyId);
  const axes = ['Regulatório', 'Mercado', 'Tecnologia', 'Pessoas', 'Sustentabilidade', 'Macroeconomia'];
  return axes.map((axis) => {
    const related = topics.filter((t) => t.category.toLowerCase().includes(axis.toLowerCase()));
    const attention = related.reduce((s, t) => s + t.mentions + t.decisionsLinked * 3, 0);
    return { axis, coverage: clamp(attention * 4) };
  });
}

export function computeFingerprint(companyId: string): MeetingFingerprintRow[] {
  return store
    .byCompany(store.meetings, companyId)
    .slice(-6)
    .map((m) => {
      const seeded = (m as { fingerprint?: { topic: string; share: number }[] }).fingerprint;
      if (seeded) return { meetingId: m.id, title: m.title, date: m.date, distribution: seeded };
      const analysis = m.analysisId ? store.analyses.get(m.analysisId) : undefined;
      const topics = analysis?.mainTopics.length ? analysis.mainTopics : ['Sem análise'];
      const share = Math.floor(100 / topics.length);
      return {
        meetingId: m.id,
        title: m.title,
        date: m.date,
        distribution: topics.map((t, i) => ({ topic: t, share: i === topics.length - 1 ? 100 - share * (topics.length - 1) : share })),
      };
    });
}

export function buildDashboard(companyId: string): DashboardData {
  const company = store.companies.get(companyId);
  if (!company) throw new Error('company not found');
  const scores = computeScores(companyId);
  return {
    company: { id: company.id, name: company.name, sector: company.sector },
    period: scores.period,
    scores,
    attentionMap: computeAttentionMap(companyId),
    topics: computeTopicRows(companyId),
    decisionDna: computeDecisionDna(companyId),
    strategicDrift: computeStrategicDrift(companyId),
    blindspots: computeBlindspots(companyId),
    economicSignals: economicIndicators(),
    meetingFingerprint: computeFingerprint(companyId),
    insights: store.byCompany(store.insights, companyId),
  };
}
