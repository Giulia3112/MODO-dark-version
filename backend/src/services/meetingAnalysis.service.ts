import type { ExtractedEntity, InfluenceLevel, MeetingAnalysis } from '../../../shared/types';
import { routeExtraction, updateMemorySnapshot } from '../ai/contextRouter';
import { estimateTokens } from '../ai/tokenBudget';
import { store, uid } from '../store/memoryStore';

/**
 * Meeting analysis: transcript in -> structured MeetingAnalysis out.
 * Rules run first (free); the ContextRouter decides if an LLM pass adds value.
 */

// Known-entity gazetteer for deterministic linking (grows over time; the LLM
// path handles the long tail).
const GAZETTEER: Record<string, Omit<ExtractedEntity, 'relatedToDecision'>> = {
  nvidia: {
    name: 'NVIDIA', type: 'company',
    location: { label: 'Santa Clara, California, USA', country: 'US', lat: 37.35, lng: -121.95 },
    topics: ['IA', 'semicondutores', 'infraestrutura computacional'],
    influenceLevel: 'high',
  },
  'banco central': {
    name: 'Banco Central do Brasil', type: 'government',
    location: { label: 'Brasília, Brazil', country: 'BR', lat: -15.79, lng: -47.88 },
    topics: ['juros', 'crédito', 'política monetária'],
    influenceLevel: 'high',
  },
  tsmc: {
    name: 'TSMC', type: 'company',
    location: { label: 'Hsinchu, Taiwan', country: 'TW', lat: 24.81, lng: 120.97 },
    topics: ['semicondutores', 'cadeia de suprimentos'],
    influenceLevel: 'medium',
  },
  openai: {
    name: 'OpenAI', type: 'company',
    location: { label: 'San Francisco, USA', country: 'US', lat: 37.77, lng: -122.42 },
    topics: ['IA', 'modelos de linguagem'],
    influenceLevel: 'high',
  },
  ibge: {
    name: 'IBGE', type: 'institution',
    location: { label: 'Rio de Janeiro, Brazil', country: 'BR', lat: -22.9, lng: -43.2 },
    topics: ['estatística', 'indicadores econômicos'],
    influenceLevel: 'medium',
  },
  'ai act': {
    name: 'EU AI Act', type: 'institution',
    location: { label: 'Brussels, EU', country: 'BE', lat: 50.85, lng: 4.35 },
    topics: ['regulação de IA', 'compliance'],
    influenceLevel: 'medium',
  },
};

const TOPIC_KEYWORDS: Record<string, RegExp> = {
  'Infraestrutura de IA': /\b(ia|ai|intelig[êe]ncia artificial|gpu|modelo|chips?)\b/i,
  'Juros e crédito': /\b(juros|selic|cr[ée]dito|taxa|financiamento)\b/i,
  'Expansão de vendas': /\b(vendas|expans[ãa]o|clientes|mercado|receita)\b/i,
  'Custos operacionais': /\b(custos?|or[çc]amento|efici[êe]ncia|log[íi]stica)\b/i,
  'Regulação de dados': /\b(lgpd|regula[çc][ãa]o|compliance|privacidade)\b/i,
  'Retenção de talentos': /\b(talentos?|contrata[çc][ãa]o|turnover|equipe)\b/i,
  'Cadeia de suprimentos': /\b(suprimentos|fornecedor|supply|importa[çc][ãa]o)\b/i,
};

interface RulesExtraction {
  mainTopics: string[];
  decisionsMade: string[];
  decisionsPending: string[];
  risks: string[];
  opportunities: string[];
  entities: ExtractedEntity[];
  externalInfluences: string[];
}

function sentencesMatching(text: string, pattern: RegExp): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15 && pattern.test(s))
    .slice(0, 8);
}

export function rulesExtract(text: string): RulesExtraction {
  const lower = text.toLowerCase();

  const entities: ExtractedEntity[] = [];
  for (const [key, entity] of Object.entries(GAZETTEER)) {
    if (lower.includes(key)) {
      const mentionCount = lower.split(key).length - 1;
      const influenceLevel: InfluenceLevel =
        mentionCount >= 3 ? 'high' : mentionCount === 2 ? 'medium' : entity.influenceLevel;
      entities.push({ ...entity, influenceLevel });
    }
  }

  const mainTopics = Object.entries(TOPIC_KEYWORDS)
    .filter(([, re]) => re.test(text))
    .map(([name]) => name);

  return {
    mainTopics,
    decisionsMade: sentencesMatching(text, /\b(decidimos|ficou definido|aprovamos|aprovado|vamos (investir|contratar|abrir|lan[çc]ar))\b/i),
    decisionsPending: sentencesMatching(text, /\b(pendente|fica para|pr[óo]xima reuni[ãa]o|sem defini[çc][ãa]o|precisamos decidir|em aberto)\b/i),
    risks: sentencesMatching(text, /\b(risco|preocupa|amea[çc]a|exposi[çc][ãa]o|pode impactar)\b/i),
    opportunities: sentencesMatching(text, /\b(oportunidade|potencial|podemos aproveitar|espa[çc]o para crescer)\b/i),
    entities,
    externalInfluences: entities.map((e) => `${e.name} — ${e.topics[0] ?? 'geral'}`),
  };
}

export async function analyzeTranscript(companyId: string, meetingId: string, content: string): Promise<MeetingAnalysis> {
  const routed = await routeExtraction<RulesExtraction>({
    taskType: 'meeting_extraction',
    fullText: content,
    rulesExtractor: rulesExtract,
    llmSystem:
      'Extraia de um transcript de reunião: temas, decisões tomadas, decisões pendentes, riscos, oportunidades e entidades externas citadas. Responda apenas JSON.',
    jsonSchemaHint:
      '{"mainTopics":[],"decisionsMade":[],"decisionsPending":[],"risks":[],"opportunities":[],"entities":[],"externalInfluences":[]}',
    llmMerge: (rules, llmText) => {
      // In mock mode the LLM echoes the schema skeleton; merge keeps rules output.
      try {
        const parsed = JSON.parse(llmText) as Partial<RulesExtraction>;
        return {
          ...rules,
          mainTopics: [...new Set([...rules.mainTopics, ...(parsed.mainTopics ?? [])])],
          decisionsMade: [...new Set([...rules.decisionsMade, ...(parsed.decisionsMade ?? [])])],
          decisionsPending: [...new Set([...rules.decisionsPending, ...(parsed.decisionsPending ?? [])])],
          risks: [...new Set([...rules.risks, ...(parsed.risks ?? [])])],
          opportunities: [...new Set([...rules.opportunities, ...(parsed.opportunities ?? [])])],
        };
      } catch {
        return rules;
      }
    },
  });

  const r = routed.value;
  const analysis: MeetingAnalysis = {
    id: uid(),
    meetingId,
    mainTopics: r.mainTopics,
    decisionsMade: r.decisionsMade,
    decisionsPending: r.decisionsPending,
    risks: r.risks,
    opportunities: r.opportunities,
    entities: r.entities,
    externalInfluences: r.externalInfluences,
    tokenEstimate: routed.tokenEstimate,
    processedBy: routed.route === 'llm' ? 'hybrid' : 'rules',
    createdAt: new Date().toISOString(),
  };
  store.analyses.set(analysis.id, analysis);

  // Feed the attention graph.
  for (const topicName of r.mainTopics) {
    store.upsertTopic(companyId, topicName, 'Detectado em reunião');
  }
  for (const entity of r.entities) {
    if (!entity.location) continue;
    store.upsertSignal(companyId, {
      source: entity.name,
      entityType: entity.type === 'person' ? 'other' : entity.type === 'institution' ? 'government' : entity.type,
      location: entity.location,
      topic: entity.topics[0] ?? 'geral',
      influenceScore: entity.influenceLevel === 'high' ? 85 : entity.influenceLevel === 'medium' ? 60 : 35,
      influenceLevel: entity.influenceLevel,
      relatedDecisionIds: [],
    });
  }

  // Incremental company memory (summary snapshot), never full history.
  const digest = [
    `Reunião analisada: temas ${r.mainTopics.join(', ') || 'n/a'}.`,
    r.decisionsMade.length ? `Decisões: ${r.decisionsMade.slice(0, 3).join(' | ')}` : '',
    r.risks.length ? `Riscos: ${r.risks.slice(0, 2).join(' | ')}` : '',
  ].filter(Boolean).join('\n');
  await updateMemorySnapshot(companyId, digest);

  return analysis;
}

export function transcriptTokenEstimate(content: string): number {
  return estimateTokens(content);
}
