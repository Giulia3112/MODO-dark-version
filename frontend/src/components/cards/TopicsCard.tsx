import type { TopicAttentionRow } from '../../../../shared/types';
import { Card } from '../Card';

/** Discussed vs. actioned per topic — recurrent topics without decisions get flagged. */
export function TopicsCard({ topics }: { topics: TopicAttentionRow[] }) {
  return (
    <Card title="Atenção vs. Ação por Tema" pill="DISCUTIDO × DECIDIDO" className="col-6">
      <div className="hbar">
        {topics.slice(0, 7).map((t) => (
          <div key={t.topic}>
            <div className="hbar-row">
              <span className="label" style={{ color: t.recurrentNoDecision ? 'var(--red)' : undefined }}>
                {t.recurrentNoDecision ? '⚠ ' : ''}{t.topic}
              </span>
              <div className="hbar-track"><div className="hbar-fill" style={{ width: `${t.discussed}%` }} /></div>
              <span className="hbar-val">{t.discussed}</span>
            </div>
            <div className="hbar-row" style={{ marginTop: 3 }}>
              <span />
              <div className="hbar-track"><div className="hbar-fill dim" style={{ width: `${t.actioned}%` }} /></div>
              <span className="hbar-val">{t.actioned}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 20, marginTop: 14, fontSize: 11, color: 'var(--ink-faint)' }}>
        <span><i style={{ display: 'inline-block', width: 14, height: 5, borderRadius: 3, background: 'var(--yellow)', marginRight: 6 }} />Discutido</span>
        <span><i style={{ display: 'inline-block', width: 14, height: 5, borderRadius: 3, background: 'var(--blue)', marginRight: 6 }} />Virou decisão</span>
      </div>
    </Card>
  );
}
