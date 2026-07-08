import type { MeetingFingerprintRow } from '../../../../shared/types';
import { Card } from '../Card';

const PALETTE = ['#FFD400', '#2F7BFF', '#37E08D', '#FF9F45', '#A98BFF', '#FF4D4D'];

/** Each meeting's attention distribution as a stacked bar — its "fingerprint". */
export function FingerprintCard({ rows }: { rows: MeetingFingerprintRow[] }) {
  const topicColors = new Map<string, string>();
  let colorIdx = 0;
  for (const row of rows) {
    for (const d of row.distribution) {
      if (!topicColors.has(d.topic)) {
        topicColors.set(d.topic, d.topic === 'Outros' ? 'rgba(255,255,255,0.18)' : PALETTE[colorIdx++ % PALETTE.length]);
      }
    }
  }

  return (
    <Card title="Meeting Attention Fingerprint" pill="DISTRIBUIÇÃO DE ATENÇÃO POR REUNIÃO" className="col-8">
      <div style={{ display: 'grid', gap: 14 }}>
        {rows.map((row) => (
          <div key={row.meetingId}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
              <span style={{ fontWeight: 600 }}>{row.title}</span>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--ink-faint)' }}>{row.date.slice(0, 10)}</span>
            </div>
            <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2 }}>
              {row.distribution.map((d) => (
                <div
                  key={d.topic}
                  title={`${d.topic}: ${d.share}%`}
                  style={{ width: `${d.share}%`, background: topicColors.get(d.topic), opacity: 0.9 }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: 16 }}>
        {[...topicColors.entries()].map(([topic, color]) => (
          <span key={topic} style={{ fontSize: 10.5, color: 'var(--ink-dim)' }}>
            <i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: color, marginRight: 6 }} />
            {topic}
          </span>
        ))}
      </div>
    </Card>
  );
}
