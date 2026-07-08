import type { DashboardData } from '../../../../shared/types';
import { Card } from '../Card';

/** Declared strategy (flat) vs. actual attention trajectory. */
export function StrategicDriftCard({ drift }: { drift: DashboardData['strategicDrift'] }) {
  const W = 520;
  const H = 180;
  const pad = 16;
  const all = [...drift.declared, ...drift.actual];
  const min = Math.min(...all) - 5;
  const max = Math.max(...all) + 5;
  const x = (i: number, len: number) => pad + (i / (len - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - min) / (max - min)) * (H - pad * 2);
  const line = (arr: number[]) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i, arr.length)} ${y(v)}`).join(' ');

  return (
    <Card title="Strategic Drift" pill={`DESVIO ATUAL ${drift.driftPct}%`} className="col-6">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
        <path
          d={`${line(drift.actual)} L ${x(drift.actual.length - 1, drift.actual.length)} ${y(drift.declared.at(-1)!)} L ${pad} ${y(drift.declared[0])} Z`}
          fill="rgba(255,77,77,0.12)"
        />
        <path d={line(drift.declared)} stroke="#FFD400" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="4 6" fill="none" />
        <path d={line(drift.actual)} stroke="#FF4D4D" strokeWidth="2.5" fill="none" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 5px rgba(255,77,77,0.6))' }} />
        <circle cx={x(drift.actual.length - 1, drift.actual.length)} cy={y(drift.actual.at(-1)!)} r="5" fill="#FF4D4D" />
      </svg>
      <div style={{ display: 'flex', gap: 20, marginTop: 10, fontSize: 11.5, color: 'var(--ink-dim)' }}>
        <span><i style={{ display: 'inline-block', width: 18, height: 2, background: 'repeating-linear-gradient(90deg,#FFD400 0 4px,transparent 4px 8px)', verticalAlign: 3, marginRight: 7 }} />Estratégia declarada</span>
        <span><i style={{ display: 'inline-block', width: 18, height: 2, background: '#FF4D4D', verticalAlign: 3, marginRight: 7 }} />Atenção real</span>
      </div>
    </Card>
  );
}
