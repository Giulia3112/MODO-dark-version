import type { DashboardData } from '../../../../shared/types';
import { Card } from '../Card';

/** Radar: attention coverage per strategic axis; low coverage = blindspot. */
export function BlindspotRadarCard({ blindspots }: { blindspots: DashboardData['blindspots'] }) {
  const cx = 150;
  const cy = 130;
  const R = 92;
  const n = blindspots.length;

  const point = (i: number, radius: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  };

  const polygon = blindspots
    .map((b, i) => point(i, (b.coverage / 100) * R).join(','))
    .join(' ');

  const worst = [...blindspots].sort((a, b) => a.coverage - b.coverage)[0];

  return (
    <Card title="Blindspot Radar" pill={`MAIOR RISCO: ${worst?.axis.toUpperCase() ?? '—'}`} className="col-4">
      <svg className="chart" viewBox="0 0 300 265">
        {[0.33, 0.66, 1].map((f) => (
          <polygon
            key={f}
            points={blindspots.map((_, i) => point(i, R * f).join(',')).join(' ')}
            fill="none" stroke="rgba(255,255,255,0.08)"
          />
        ))}
        {blindspots.map((b, i) => {
          const [lx, ly] = point(i, R + 22);
          return (
            <g key={b.axis}>
              <line x1={cx} y1={cy} x2={point(i, R)[0]} y2={point(i, R)[1]} stroke="rgba(255,255,255,0.07)" />
              <text
                x={lx} y={ly} textAnchor="middle"
                fontFamily="'IBM Plex Mono',monospace" fontSize="9.5"
                fill={b.coverage < 25 ? 'var(--red)' : 'var(--ink-faint)'} letterSpacing="0.6"
              >
                {b.axis.toUpperCase()}
              </text>
            </g>
          );
        })}
        <polygon points={polygon} fill="rgba(255,212,0,0.14)" stroke="#FFD400" strokeWidth="2" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px rgba(255,212,0,0.35))' }} />
        {blindspots.map((b, i) => {
          const [x, y] = point(i, (b.coverage / 100) * R);
          return <circle key={b.axis} cx={x} cy={y} r="3.5" fill={b.coverage < 25 ? 'var(--red)' : '#FFD400'} />;
        })}
      </svg>
      <p style={{ fontSize: 11.5, color: 'var(--ink-faint)', marginTop: 4 }}>
        Eixos com baixa cobertura de atenção são pontos cegos estratégicos.
      </p>
    </Card>
  );
}
