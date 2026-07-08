import type { DashboardData } from '../../../../shared/types';
import { Card } from '../Card';

/** Circular gauge used by the Attention Gap Score. */
function Gauge({ value, color = 'var(--yellow)' }: { value: number; color?: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 130 130" style={{ width: 118, height: 118 }}>
      <circle cx="65" cy="65" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
      <circle
        cx="65" cy="65" r={r} stroke={color} strokeWidth="10" fill="none"
        strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        transform="rotate(-90 65 65)"
        style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1)' }}
      />
      <text x="65" y="60" textAnchor="middle" fontFamily="'Space Grotesk',sans-serif" fontWeight="700" fontSize="28" fill="var(--ink)">{value}</text>
      <text x="65" y="80" textAnchor="middle" fontFamily="'IBM Plex Mono',monospace" fontSize="9" fill="var(--ink-faint)" letterSpacing="2">/ 100</text>
    </svg>
  );
}

export function GapScoreCard({ scores }: { scores: DashboardData['scores'] }) {
  const gap = scores.attentionGap;
  const level = gap >= 60 ? 'CRÍTICO' : gap >= 35 ? 'ATENÇÃO' : 'SAUDÁVEL';
  return (
    <Card title="Attention Gap Score" pill={scores.period} className="col-4">
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <Gauge value={gap} color={gap >= 60 ? 'var(--red)' : 'var(--yellow)'} />
        <div>
          <div className="mono" style={{ fontSize: 10, color: gap >= 60 ? 'var(--red)' : 'var(--yellow)', letterSpacing: '0.18em' }}>{level}</div>
          <p style={{ fontSize: 12.5, color: 'var(--ink-dim)', marginTop: 8 }}>
            Distância entre onde a atenção está e onde os sinais dizem que ela deveria estar.
          </p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
        <MiniScore label="DRIFT" value={scores.strategicDrift} tone="r" />
        <MiniScore label="BLINDSPOT" value={scores.blindspotScore} tone="o" />
        <MiniScore label="ALINHAMENTO" value={scores.decisionAlignment} tone="g" />
        <MiniScore label="INFL. EXTERNA" value={scores.externalInfluenceScore} tone="b" />
      </div>
    </Card>
  );
}

function MiniScore({ label, value, tone }: { label: string; value: number; tone: 'r' | 'g' | 'b' | 'o' }) {
  const colors = { r: 'var(--red)', g: 'var(--green)', b: '#6EA5FF', o: 'var(--orange)' };
  return (
    <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid var(--stroke)', borderRadius: 12, padding: '10px 12px' }}>
      <div className="mono" style={{ fontSize: 8.5, color: 'var(--ink-faint)', letterSpacing: '0.16em' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, color: colors[tone] }}>{value}</div>
    </div>
  );
}
