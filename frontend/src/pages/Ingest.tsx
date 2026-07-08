import { useState } from 'react';
import type { MeetingAnalysis } from '../../../shared/types';
import { api } from '../api/client';

type Tab = 'meeting' | 'document' | 'decision' | 'demand' | 'signal';

const TABS: { id: Tab; label: string }[] = [
  { id: 'meeting', label: 'Transcript de reunião' },
  { id: 'document', label: 'Documento estratégico' },
  { id: 'decision', label: 'Decisão' },
  { id: 'demand', label: 'Demanda interna' },
  { id: 'signal', label: 'Fonte externa' },
];

const SAMPLE_TRANSCRIPT = `Reunião de estratégia — 07/07/2026

Eliza: Precisamos discutir a infraestrutura de IA. O CEO da NVIDIA falou sobre chips de IA na keynote e isso muda nosso planejamento de capacidade.
Marcos: Concordo. O risco é o custo de GPU subir com o câmbio. O Banco Central sinalizou manutenção dos juros.
Eliza: Decidimos então iniciar a cotação do cluster de GPU este mês.
Marcos: Fica pendente a definição do orçamento final para a próxima reunião.
Julia: Vejo uma oportunidade de usar o cluster também para o time de vendas, com previsão de demanda.
Marcos: Precisamos também olhar a LGPD — a regulação de dados pode impactar o projeto.`;

export function Ingest() {
  const [tab, setTab] = useState<Tab>('meeting');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(null);

  async function submit(fn: () => Promise<unknown>) {
    setBusy(true);
    setResult(null);
    setAnalysis(null);
    try {
      const res = await fn();
      const a = (res as { analysis?: MeetingAnalysis }).analysis;
      if (a) setAnalysis(a);
      else setResult(JSON.stringify(res, null, 2));
    } catch (e) {
      setResult(`Erro: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Ingestão de dados</h1>
          <div className="sub">Alimente o twin cognitivo com reuniões, decisões, demandas e sinais externos</div>
        </div>
        <span className="badge">CONTEXT ROUTER ATIVO · RTK</span>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`tab${tab === t.id ? ' active' : ''}`} onClick={() => { setTab(t.id); setResult(null); setAnalysis(null); }}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid">
        <div className="card col-7">
          {tab === 'meeting' && <MeetingForm busy={busy} onSubmit={submit} />}
          {tab === 'document' && <DocumentForm busy={busy} onSubmit={submit} />}
          {tab === 'decision' && <DecisionForm busy={busy} onSubmit={submit} />}
          {tab === 'demand' && <DemandForm busy={busy} onSubmit={submit} />}
          {tab === 'signal' && <SignalForm busy={busy} onSubmit={submit} />}
        </div>

        <div className="card col-5">
          <div className="card-head">
            <div className="card-title"><span className="dot" />Resultado da análise</div>
          </div>
          {!result && !analysis && (
            <p style={{ color: 'var(--ink-faint)', fontSize: 13 }}>
              Envie um dado ao lado. Transcripts passam pelo ContextRouter: chunking, classificação local,
              cache semântico e extração — o LLM só é chamado quando necessário.
            </p>
          )}
          {analysis && <AnalysisView a={analysis} />}
          {result && <pre className="result-box">{result}</pre>}
        </div>
      </div>
    </>
  );
}

type SubmitFn = (fn: () => Promise<unknown>) => Promise<void>;

function MeetingForm({ busy, onSubmit }: { busy: boolean; onSubmit: SubmitFn }) {
  const [title, setTitle] = useState('Reunião de estratégia');
  const [transcript, setTranscript] = useState('');
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void onSubmit(() => api.uploadMeeting({ title, transcript })); }}>
      <label className="field">Título da reunião
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="field">Transcript
        <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="Cole o transcript aqui…" required />
      </label>
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Analisando…' : 'Enviar e analisar'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setTranscript(SAMPLE_TRANSCRIPT)}>Usar exemplo</button>
      </div>
    </form>
  );
}

function DocumentForm({ busy, onSubmit }: { busy: boolean; onSubmit: SubmitFn }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('strategy');
  const [content, setContent] = useState('');
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void onSubmit(() => api.createDocument({ title, type, content })); }}>
      <label className="field">Título
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="field">Tipo
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="strategy">Estratégia</option>
          <option value="okr">OKR</option>
          <option value="report">Relatório</option>
          <option value="other">Outro</option>
        </select>
      </label>
      <label className="field">Conteúdo
        <textarea value={content} onChange={(e) => setContent(e.target.value)} required />
      </label>
      <button className="btn btn-primary" disabled={busy}>Salvar documento</button>
    </form>
  );
}

function DecisionForm({ busy, onSubmit }: { busy: boolean; onSubmit: SubmitFn }) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('pending');
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void onSubmit(() => api.createDecision({ title, status })); }}>
      <label className="field">Decisão
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="field">Status
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="decided">Decidida</option>
          <option value="pending">Pendente</option>
          <option value="blocked">Bloqueada</option>
        </select>
      </label>
      <button className="btn btn-primary" disabled={busy}>Registrar decisão</button>
    </form>
  );
}

function DemandForm({ busy, onSubmit }: { busy: boolean; onSubmit: SubmitFn }) {
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('');
  const [urgency, setUrgency] = useState('medium');
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void onSubmit(() => api.createDemand({ title, area, urgency })); }}>
      <label className="field">Demanda
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="field">Área
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="ex.: Financeiro" required />
      </label>
      <label className="field">Urgência
        <select value={urgency} onChange={(e) => setUrgency(e.target.value)}>
          <option value="low">Baixa</option>
          <option value="medium">Média</option>
          <option value="high">Alta</option>
        </select>
      </label>
      <button className="btn btn-primary" disabled={busy}>Registrar demanda</button>
    </form>
  );
}

function SignalForm({ busy, onSubmit }: { busy: boolean; onSubmit: SubmitFn }) {
  const [source, setSource] = useState('');
  const [topic, setTopic] = useState('');
  const [influenceScore, setScore] = useState(50);
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void onSubmit(() => api.createSignal({ source, topic, influenceScore })); }}>
      <label className="field">Fonte externa
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="ex.: NVIDIA, Banco Central…" required />
      </label>
      <label className="field">Tema
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="ex.: AI infrastructure" required />
      </label>
      <label className="field">Influência estimada ({influenceScore})
        <input type="range" min={0} max={100} value={influenceScore} onChange={(e) => setScore(Number(e.target.value))} />
      </label>
      <button className="btn btn-primary" disabled={busy}>Registrar sinal</button>
    </form>
  );
}

function AnalysisView({ a }: { a: MeetingAnalysis }) {
  const section = (label: string, items: string[]) =>
    items.length > 0 && (
      <div style={{ marginBottom: 14 }}>
        <div className="section-label" style={{ margin: '0 0 6px' }}>{label}</div>
        <ul style={{ paddingLeft: 18, fontSize: 12.5, color: 'var(--ink-dim)', display: 'grid', gap: 4 }}>
          {items.map((i) => <li key={i}>{i}</li>)}
        </ul>
      </div>
    );

  return (
    <div>
      <div className="mono" style={{ fontSize: 9.5, color: 'var(--green)', letterSpacing: '0.16em', marginBottom: 14 }}>
        PROCESSADO VIA {a.processedBy.toUpperCase()} · ~{a.tokenEstimate} TOKENS LLM
      </div>
      {section('TEMAS PRINCIPAIS', a.mainTopics)}
      {section('DECISÕES TOMADAS', a.decisionsMade)}
      {section('DECISÕES PENDENTES', a.decisionsPending)}
      {section('RISCOS', a.risks)}
      {section('OPORTUNIDADES', a.opportunities)}
      {a.entities.length > 0 && (
        <div>
          <div className="section-label" style={{ margin: '0 0 6px' }}>ENTIDADES EXTERNAS</div>
          {a.entities.map((e) => (
            <div key={e.name} className="insight-row">
              <span className={`sev ${e.influenceLevel === 'high' ? 'critical' : e.influenceLevel === 'medium' ? 'warning' : 'info'}`} />
              <div>
                <b>{e.name} <span className="mono" style={{ fontSize: 9, color: 'var(--ink-faint)' }}>{e.type.toUpperCase()}</span></b>
                <p>{e.location?.label ?? 'localização desconhecida'} · {e.topics.join(', ')} · influência {e.influenceLevel}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
