import { randomUUID } from 'node:crypto';
import type {
  AttentionScore, AttentionTopic, Company, Decision, ExternalSignal, Insight,
  InternalDemand, Meeting, MeetingAnalysis, StrategicDocument, Transcript, User, WorkerJob,
} from '../../../shared/types';

/**
 * In-memory store used when USE_MEMORY_DB=true (MVP default).
 * Mirrors the Prisma schema so swapping to PostgreSQL is a repository change,
 * not a service-layer rewrite.
 */

export interface UserWithPassword extends User {
  passwordHash: string;
}

const now = () => new Date().toISOString();
export const uid = () => randomUUID();

class MemoryStore {
  companies = new Map<string, Company>();
  users = new Map<string, UserWithPassword>();
  meetings = new Map<string, Meeting>();
  transcripts = new Map<string, Transcript>();
  analyses = new Map<string, MeetingAnalysis>();
  decisions = new Map<string, Decision>();
  demands = new Map<string, InternalDemand>();
  documents = new Map<string, StrategicDocument>();
  topics = new Map<string, AttentionTopic>();
  signals = new Map<string, ExternalSignal>();
  insights = new Map<string, Insight>();
  scores = new Map<string, AttentionScore>();
  jobs = new Map<string, WorkerJob>();

  byCompany<T extends { companyId: string }>(map: Map<string, T>, companyId: string): T[] {
    return [...map.values()].filter((e) => e.companyId === companyId);
  }

  upsertTopic(companyId: string, name: string, category: string, opts?: { linkedDecision?: boolean }): AttentionTopic {
    const existing = [...this.topics.values()].find(
      (t) => t.companyId === companyId && t.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      existing.mentions += 1;
      existing.lastMentionedAt = now();
      if (opts?.linkedDecision) existing.decisionsLinked += 1;
      return existing;
    }
    const topic: AttentionTopic = {
      id: uid(),
      companyId,
      name,
      category,
      mentions: 1,
      decisionsLinked: opts?.linkedDecision ? 1 : 0,
      lastMentionedAt: now(),
      declaredPriority: false,
    };
    this.topics.set(topic.id, topic);
    return topic;
  }

  upsertSignal(companyId: string, partial: Omit<ExternalSignal, 'id' | 'companyId' | 'createdAt' | 'mentionedInMeetings'>): ExternalSignal {
    const existing = [...this.signals.values()].find(
      (s) => s.companyId === companyId && s.source.toLowerCase() === partial.source.toLowerCase(),
    );
    if (existing) {
      existing.mentionedInMeetings += 1;
      existing.influenceScore = Math.min(100, Math.round((existing.influenceScore + partial.influenceScore) / 2 + 5));
      return existing;
    }
    const signal: ExternalSignal = {
      ...partial,
      id: uid(),
      companyId,
      mentionedInMeetings: 1,
      createdAt: now(),
    };
    this.signals.set(signal.id, signal);
    return signal;
  }

  enqueueJob(kind: WorkerJob['kind'], payload: Record<string, unknown>): WorkerJob {
    const job: WorkerJob = { id: uid(), kind, payload, status: 'queued', createdAt: now() };
    this.jobs.set(job.id, job);
    return job;
  }

  nextJob(): WorkerJob | null {
    const queued = [...this.jobs.values()].find((j) => j.status === 'queued');
    if (queued) queued.status = 'processing';
    return queued ?? null;
  }
}

export const store = new MemoryStore();

// ---------------- seed ----------------

export const DEMO_COMPANY_ID = 'company-demo';
export const DEMO_USER_EMAIL = 'demo@modo.ai';
export const DEMO_USER_PASSWORD = 'modo123';

export function seed(passwordHasher: (pw: string) => string): void {
  const c: Company = { id: DEMO_COMPANY_ID, name: 'Aurora Industrial S.A.', sector: 'Manufatura & Tecnologia', createdAt: now() };
  store.companies.set(c.id, c);

  store.users.set('user-demo', {
    id: 'user-demo',
    companyId: c.id,
    name: 'Dr. Eliza Reed',
    email: DEMO_USER_EMAIL,
    role: 'admin',
    passwordHash: passwordHasher(DEMO_USER_PASSWORD),
  });

  const topicSeed: Array<[string, string, number, number, boolean]> = [
    // name, category, mentions, decisionsLinked, declaredPriority
    ['Expansão de vendas', 'Comercial', 34, 9, true],
    ['Infraestrutura de IA', 'Tecnologia', 28, 3, true],
    ['Custos operacionais', 'Operações', 22, 8, false],
    ['Juros e crédito', 'Macroeconomia', 18, 2, false],
    ['Regulação de dados', 'Regulatório', 9, 0, true],
    ['Retenção de talentos', 'Pessoas', 8, 1, false],
    ['Concorrência asiática', 'Mercado', 6, 0, false],
    ['Transição energética', 'Sustentabilidade', 3, 0, false],
  ];
  for (const [name, category, mentions, decisionsLinked, declaredPriority] of topicSeed) {
    const t: AttentionTopic = {
      id: uid(), companyId: c.id, name, category, mentions, decisionsLinked,
      lastMentionedAt: now(), declaredPriority,
    };
    store.topics.set(t.id, t);
  }

  const signalSeed: Array<Omit<ExternalSignal, 'id' | 'companyId' | 'createdAt'>> = [
    {
      source: 'NVIDIA', entityType: 'company',
      location: { label: 'Santa Clara, USA', country: 'US', lat: 37.35, lng: -121.95 },
      topic: 'AI infrastructure', influenceScore: 91, influenceLevel: 'high',
      mentionedInMeetings: 4, relatedDecisionIds: [],
    },
    {
      source: 'Banco Central do Brasil', entityType: 'government',
      location: { label: 'Brasília, Brazil', country: 'BR', lat: -15.79, lng: -47.88 },
      topic: 'Interest rates', influenceScore: 76, influenceLevel: 'high',
      mentionedInMeetings: 3, relatedDecisionIds: [],
    },
    {
      source: 'EU AI Act', entityType: 'regulation',
      location: { label: 'Brussels, EU', country: 'BE', lat: 50.85, lng: 4.35 },
      topic: 'AI regulation', influenceScore: 58, influenceLevel: 'medium',
      mentionedInMeetings: 2, relatedDecisionIds: [],
    },
    {
      source: 'TSMC', entityType: 'company',
      location: { label: 'Hsinchu, Taiwan', country: 'TW', lat: 24.81, lng: 120.97 },
      topic: 'Semiconductor supply', influenceScore: 64, influenceLevel: 'medium',
      mentionedInMeetings: 2, relatedDecisionIds: [],
    },
    {
      source: 'IBGE — PIM', entityType: 'government',
      location: { label: 'Rio de Janeiro, Brazil', country: 'BR', lat: -22.9, lng: -43.2 },
      topic: 'Industrial output', influenceScore: 47, influenceLevel: 'medium',
      mentionedInMeetings: 1, relatedDecisionIds: [],
    },
    {
      source: 'Mercado de carbono', entityType: 'market',
      location: { label: 'London, UK', country: 'GB', lat: 51.5, lng: -0.12 },
      topic: 'Energy transition', influenceScore: 22, influenceLevel: 'low',
      mentionedInMeetings: 1, relatedDecisionIds: [],
    },
  ];
  for (const s of signalSeed) {
    store.signals.set(uid(), { ...s, id: uid(), companyId: c.id, createdAt: now() });
  }

  const meetingSeed: Array<[string, string, { topic: string; share: number }[]]> = [
    ['Reunião executiva semanal', '2026-06-29', [
      { topic: 'Expansão de vendas', share: 42 }, { topic: 'Custos operacionais', share: 31 },
      { topic: 'Infraestrutura de IA', share: 18 }, { topic: 'Outros', share: 9 },
    ]],
    ['Comitê de investimentos', '2026-07-01', [
      { topic: 'Infraestrutura de IA', share: 46 }, { topic: 'Juros e crédito', share: 34 },
      { topic: 'Expansão de vendas', share: 12 }, { topic: 'Outros', share: 8 },
    ]],
    ['Revisão de estratégia Q3', '2026-07-03', [
      { topic: 'Expansão de vendas', share: 38 }, { topic: 'Concorrência asiática', share: 24 },
      { topic: 'Custos operacionais', share: 22 }, { topic: 'Outros', share: 16 },
    ]],
  ];
  for (const [title, date, dist] of meetingSeed) {
    const m: Meeting = { id: uid(), companyId: c.id, title, date, participants: ['Eliza Reed', 'M. Costa', 'J. Tanaka'] };
    store.meetings.set(m.id, m);
    // fingerprint distribution stored via analysis mainTopics for the MVP
    const a: MeetingAnalysis = {
      id: uid(), meetingId: m.id,
      mainTopics: dist.map((d) => d.topic),
      decisionsMade: [], decisionsPending: [], risks: [], opportunities: [],
      entities: [], externalInfluences: [],
      tokenEstimate: 0, processedBy: 'rules', createdAt: now(),
    };
    store.analyses.set(a.id, a);
    m.analysisId = a.id;
    (m as Meeting & { fingerprint?: typeof dist }).fingerprint = dist;
  }

  const decisionsSeed: Array<[string, Decision['status'], string]> = [
    ['Abrir 2 novos centros de distribuição no Sul', 'decided', 'Expansão de vendas'],
    ['Contratar cluster GPU para modelos internos', 'pending', 'Infraestrutura de IA'],
    ['Renegociar contratos logísticos', 'decided', 'Custos operacionais'],
    ['Programa de adequação à LGPD/AI Act', 'blocked', 'Regulação de dados'],
    ['Hedge cambial para importação de componentes', 'pending', 'Juros e crédito'],
  ];
  for (const [title, status, topicName] of decisionsSeed) {
    const topic = [...store.topics.values()].find((t) => t.name === topicName);
    const d: Decision = {
      id: uid(), companyId: c.id, title, description: title, status,
      topicIds: topic ? [topic.id] : [], createdAt: now(),
      decidedAt: status === 'decided' ? now() : undefined,
    };
    store.decisions.set(d.id, d);
  }

  const demandSeed: Array<[string, string, InternalDemand['urgency']]> = [
    ['Dashboard de margem por linha de produto', 'Financeiro', 'high'],
    ['Automatizar onboarding de fornecedores', 'Operações', 'medium'],
    ['Mapa de riscos regulatórios 2027', 'Jurídico', 'low'],
  ];
  for (const [title, area, urgency] of demandSeed) {
    const d: InternalDemand = {
      id: uid(), companyId: c.id, title, description: title, area, urgency,
      status: 'open', topicIds: [], createdAt: now(),
    };
    store.demands.set(d.id, d);
  }

  const insightSeed: Array<[Insight['kind'], string, string, Insight['severity']]> = [
    ['blindspot', 'Regulação de dados declarada como prioridade, mas sem decisões',
      'O tema aparece como prioridade estratégica e foi mencionado 9 vezes, porém nenhuma decisão foi tomada em 90 dias.', 'critical'],
    ['drift', 'Atenção migrando de estratégia declarada para apagar incêndios operacionais',
      '31% do tempo de reunião foi para custos operacionais — o dobro do peso declarado no planejamento Q3.', 'warning'],
    ['gap', 'Sinais externos de semicondutores sub-atendidos',
      'TSMC e cadeias de suprimento aparecem em decisões pendentes, mas não há dono nem demanda interna associada.', 'warning'],
    ['recommendation', 'Próximo foco sugerido: destravar programa regulatório',
      'Desbloquear a decisão sobre LGPD/AI Act reduziria o Blindspot Score em ~18 pontos.', 'info'],
  ];
  for (const [kind, title, body, severity] of insightSeed) {
    const i: Insight = { id: uid(), companyId: c.id, kind, title, body, severity, createdAt: now() };
    store.insights.set(i.id, i);
  }
}
