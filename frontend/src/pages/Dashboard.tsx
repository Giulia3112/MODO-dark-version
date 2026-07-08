import { useEffect, useState } from 'react';
import type { DashboardData } from '../../../shared/types';
import { api, auth } from '../api/client';
import { fallbackDashboard } from '../mock/dashboard';
import { AttentionMapCard } from '../components/cards/AttentionMapCard';
import { BlindspotRadarCard } from '../components/cards/BlindspotRadarCard';
import { DecisionDnaCard } from '../components/cards/DecisionDnaCard';
import { EconomicSignalsCard } from '../components/cards/EconomicSignalsCard';
import { FingerprintCard } from '../components/cards/FingerprintCard';
import { GapScoreCard } from '../components/cards/ScoreCards';
import { InsightsCard } from '../components/cards/InsightsCard';
import { StrategicDriftCard } from '../components/cards/StrategicDriftCard';
import { TopicsCard } from '../components/cards/TopicsCard';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    api.dashboard()
      .then(setData)
      .catch(() => {
        setData(fallbackDashboard);
        setOffline(true);
      });
  }, []);

  if (!data) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh', color: 'var(--ink-faint)' }}>
        <svg className="spin" width="34" height="34" viewBox="0 0 34 34" fill="none">
          <circle cx="17" cy="17" r="14" stroke="rgba(255,212,0,0.2)" strokeWidth="3" />
          <path d="M31 17A14 14 0 0 0 17 3" stroke="#FFD400" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  const user = auth.user;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{data.company.name}</h1>
          <div className="sub">{data.company.sector} · Período {data.period}</div>
        </div>
        <div className="topbar-right">
          <span className={`badge ${offline ? '' : 'live'}`}>{offline ? 'MODO OFFLINE · DADOS LOCAIS' : 'TWIN COGNITIVO · AO VIVO'}</span>
          {user && <div className="avatar">{user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>}
        </div>
      </div>

      <div className="grid">
        <AttentionMapCard points={data.attentionMap} />
        <GapScoreCard scores={data.scores} />
        <DecisionDnaCard dna={data.decisionDna} />
        <StrategicDriftCard drift={data.strategicDrift} />
        <BlindspotRadarCard blindspots={data.blindspots} />
        <FingerprintCard rows={data.meetingFingerprint} />
        <TopicsCard topics={data.topics} />
        <EconomicSignalsCard indicators={data.economicSignals} />
        <InsightsCard insights={data.insights} />
      </div>
    </>
  );
}
