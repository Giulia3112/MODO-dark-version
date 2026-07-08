import type { Insight } from '../../../../shared/types';
import { Card } from '../Card';

export function InsightsCard({ insights }: { insights: Insight[] }) {
  return (
    <Card title="Insights & Próximo Foco" pill={`${insights.length} ATIVOS`} className="col-12">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0 28px' }}>
        {insights.map((i) => (
          <div key={i.id} className="insight-row">
            <span className={`sev ${i.severity}`} />
            <div>
              <b>{i.title}</b>
              <p>{i.body}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
