import type { DashboardData } from '../../../../shared/types';
import { Card } from '../Card';

/** Branching decision-flow visualization (strategy -> decisions -> outcomes). */
export function DecisionDnaCard({ dna }: { dna: DashboardData['decisionDna'] }) {
  const decisions = dna.nodes.filter((n) => n.type !== 'strategy').slice(0, 5);
  const H = 230;
  const rowGap = H / (decisions.length + 1);

  const color = (t: string) =>
    t === 'action' ? 'var(--green)' : t === 'drift' ? 'var(--red)' : '#6EA5FF';

  return (
    <Card title="Decision DNA" pill={`ALINHAMENTO ${dna.alignment}% · DRIFT ${dna.driftPct}%`} className="col-6">
      <svg className="chart" viewBox={`0 0 560 ${H + 20}`}>
        <circle cx="36" cy={H / 2 + 10} r="9" fill="#2F7BFF" style={{ filter: 'drop-shadow(0 0 6px #2F7BFF)' }} />
        <text x="20" y={H / 2 + 38} fontFamily="'IBM Plex Mono',monospace" fontSize="10" fill="#7FB0FF">Estratégia</text>

        {decisions.map((d, i) => {
          const y = rowGap * (i + 1) + 10;
          const c = color(d.type);
          return (
            <g key={d.id}>
              <path
                d={`M45 ${H / 2 + 10} C 140 ${H / 2 + 10}, 160 ${y}, 240 ${y}`}
                stroke={c} strokeOpacity="0.75" strokeWidth="2" fill="none"
              />
              <rect x="240" y={y - 8} width="16" height="16" rx="4" fill="#0E1524" stroke={c} strokeWidth="1.5" />
              <text x="266" y={y + 4} fontFamily="Inter,sans-serif" fontSize="12" fill="var(--ink-dim)">
                {d.label.length > 40 ? d.label.slice(0, 40) + '…' : d.label}
              </text>
              <text x="530" y={y + 4} textAnchor="end" fontFamily="'IBM Plex Mono',monospace" fontSize="9" fill={c} letterSpacing="1">
                {d.type === 'action' ? 'DECIDIDO' : d.type === 'drift' ? 'BLOQUEADO' : 'PENDENTE'}
              </text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
}
