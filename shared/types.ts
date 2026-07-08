/**
 * MODO — shared domain types (contract between frontend, backend and workers).
 * Keep this file dependency-free: types only.
 */

// ---------- Core entities ----------

export interface Company {
  id: string;
  name: string;
  sector: string;
  createdAt: string;
}

export interface User {
  id: string;
  companyId: string;
  name: string;
  email: string;
  role: 'admin' | 'analyst' | 'viewer';
}

export interface Meeting {
  id: string;
  companyId: string;
  title: string;
  date: string;
  participants: string[];
  transcriptId?: string;
  analysisId?: string;
}

export interface Transcript {
  id: string;
  meetingId: string;
  content: string;
  language: string;
  tokenEstimate: number;
  createdAt: string;
}

export type DecisionStatus = 'decided' | 'pending' | 'blocked' | 'abandoned';

export interface Decision {
  id: string;
  companyId: string;
  meetingId?: string;
  title: string;
  description: string;
  status: DecisionStatus;
  topicIds: string[];
  decidedAt?: string;
  createdAt: string;
}

export interface InternalDemand {
  id: string;
  companyId: string;
  title: string;
  description: string;
  area: string;
  urgency: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'done';
  topicIds: string[];
  createdAt: string;
}

export interface StrategicDocument {
  id: string;
  companyId: string;
  title: string;
  type: 'strategy' | 'okr' | 'report' | 'other';
  content: string;
  topicIds: string[];
  createdAt: string;
}

export interface AttentionTopic {
  id: string;
  companyId: string;
  name: string;
  category: string;
  mentions: number;
  decisionsLinked: number;
  lastMentionedAt: string;
  declaredPriority: boolean;
}

export type InfluenceLevel = 'low' | 'medium' | 'high';

export interface ExternalSignal {
  id: string;
  companyId: string;
  source: string;                     // e.g. "NVIDIA", "Banco Central do Brasil"
  entityType: 'company' | 'government' | 'market' | 'regulation' | 'media' | 'other';
  location: { label: string; country: string; lat: number; lng: number };
  topic: string;
  influenceScore: number;             // 0-100
  influenceLevel: InfluenceLevel;
  mentionedInMeetings: number;
  relatedDecisionIds: string[];
  createdAt: string;
}

export interface Insight {
  id: string;
  companyId: string;
  kind: 'blindspot' | 'drift' | 'gap' | 'recommendation';
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'critical';
  createdAt: string;
}

export interface AttentionScore {
  id: string;
  companyId: string;
  period: string;                     // e.g. "2026-Q3"
  attentionGap: number;               // 0-100 (higher = bigger gap)
  decisionAlignment: number;          // 0-100
  strategicDrift: number;             // 0-100
  blindspotScore: number;             // 0-100
  externalInfluenceScore: number;     // 0-100
  computedAt: string;
}

// ---------- Meeting analysis ----------

export interface ExtractedEntity {
  name: string;
  type: 'company' | 'person' | 'government' | 'institution' | 'other';
  location?: { label: string; country: string; lat: number; lng: number };
  topics: string[];
  influenceLevel: InfluenceLevel;
  relatedToDecision?: string;
}

export interface MeetingAnalysis {
  id: string;
  meetingId: string;
  mainTopics: string[];
  decisionsMade: string[];
  decisionsPending: string[];
  risks: string[];
  opportunities: string[];
  entities: ExtractedEntity[];
  externalInfluences: string[];
  tokenEstimate: number;
  processedBy: 'rules' | 'llm' | 'hybrid';
  createdAt: string;
}

// ---------- Dashboard DTOs ----------

export interface AttentionMapPoint {
  source: string;
  location: string;
  country: string;
  lat: number;
  lng: number;
  topic: string;
  influenceScore: number;
  mentionedInMeetings: number;
  kind: 'hot' | 'emerging';
}

export interface DecisionDnaNode {
  id: string;
  label: string;
  type: 'strategy' | 'decision' | 'meeting' | 'action' | 'document' | 'drift';
  children: string[];
}

export interface TopicAttentionRow {
  topic: string;
  discussed: number;      // share of discussion, 0-100
  actioned: number;       // share turned into decisions, 0-100
  recurrentNoDecision: boolean;
}

export interface MeetingFingerprintRow {
  meetingId: string;
  title: string;
  date: string;
  distribution: { topic: string; share: number }[];
}

export interface EconomicIndicator {
  source: 'IBGE' | 'BCB' | 'NEWS' | 'MARKET';
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'flat';
  series: number[];
}

export interface DashboardData {
  company: Pick<Company, 'id' | 'name' | 'sector'>;
  period: string;
  scores: Omit<AttentionScore, 'id' | 'companyId'>;
  attentionMap: AttentionMapPoint[];
  topics: TopicAttentionRow[];
  decisionDna: { nodes: DecisionDnaNode[]; alignment: number; driftPct: number };
  strategicDrift: { declared: number[]; actual: number[]; driftPct: number };
  blindspots: { axis: string; coverage: number }[];
  economicSignals: EconomicIndicator[];
  meetingFingerprint: MeetingFingerprintRow[];
  insights: Insight[];
}

// ---------- Auth ----------

export interface LoginRequest { email: string; password: string; }
export interface LoginResponse { token: string; user: User; }

// ---------- AI / RTK ----------

export type AiTaskType =
  | 'meeting_extraction'
  | 'summary_incremental'
  | 'entity_linking'
  | 'insight_generation';

export interface TokenLedgerEntry {
  id: string;
  taskType: AiTaskType;
  route: 'rules' | 'cache' | 'llm' | 'fallback';
  tokenEstimateIn: number;
  tokenEstimateOut: number;
  savedTokens: number;
  model?: string;
  createdAt: string;
}

export interface WorkerJob {
  id: string;
  kind: 'transcript_analysis' | 'embedding_backfill' | 'economic_sync';
  payload: Record<string, unknown>;
  status: 'queued' | 'processing' | 'done' | 'failed';
  createdAt: string;
}
