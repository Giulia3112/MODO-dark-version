import type { EconomicIndicator } from '../../../../shared/types';
import { Card } from '../Card';

function Spark({ series, color }: { series: number[]; color: string }) {
  const W = 110;
  const H = 30;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const d = series
    .map((v, i) => `${i ? 'L' : 'M'}${(i / (series.length - 1)) * W} ${H - 3 - ((v - min) / span) * (H - 6)}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: W, height: H, flex: 'none' }}>
      <path d={d} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EconomicSignalsCard({ indicators }: { indicators: EconomicIndicator[] }) {
  const trendColor = (t: EconomicIndicator['trend']) =>
    t === 'up' ? 'var(--green)' : t === 'down' ? '#6EA5FF' : 'var(--ink-dim)';
  const arrow = (t: EconomicIndicator['trend']) => (t === 'up' ? '▲' : t === 'down' ? '▼' : '–');

  return (
    <Card title="Economic Signals" pill="TWIN ECONÔMICO · IBGE / BCB / NEWS" className="col-6">
      <div style={{ display: 'grid', gap: 4 }}>
        {indicators.map((ind) => (
          <div
            key={ind.name}
            style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '9px 2px', borderBottom: '1px solid var(--stroke)',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ind.name}</div>
              <div className="mono" style={{ fontSize: 8.5, color: 'var(--ink-faint)', letterSpacing: '0.16em' }}>{ind.source}</div>
            </div>
            <Spark series={ind.series} color={trendColor(ind.trend)} />
            <div style={{ textAlign: 'right', width: 86, flex: 'none' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>{ind.value}</span>
              <span style={{ fontSize: 10, color: 'var(--ink-faint)', marginLeft: 4 }}>{ind.unit}</span>
              <span style={{ color: trendColor(ind.trend), fontSize: 10, marginLeft: 6 }}>{arrow(ind.trend)}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
