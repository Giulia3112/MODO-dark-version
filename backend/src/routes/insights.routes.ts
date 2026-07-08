import { Router } from 'express';
import {
  buildDashboard, computeAttentionMap, computeScores, computeTopicRows,
} from '../services/cognitiveTwin.service';
import { refreshIndicators } from '../services/economicTwin.service';
import { getLedger, ledgerTotals } from '../ai/tokenBudget';
import { getMemorySnapshot } from '../ai/contextRouter';

export const insightsRouter = Router();

/** Everything the dashboard needs in one call. */
insightsRouter.get('/dashboard', (req, res) => {
  res.json(buildDashboard(req.auth!.companyId));
});

insightsRouter.get('/attention-map', (req, res) => {
  res.json(computeAttentionMap(req.auth!.companyId));
});

insightsRouter.get('/metrics', (req, res) => {
  res.json(computeScores(req.auth!.companyId));
});

insightsRouter.get('/topics', (req, res) => {
  res.json(computeTopicRows(req.auth!.companyId));
});

insightsRouter.get('/economic', async (_req, res) => {
  res.json(await refreshIndicators());
});

/** RTK visibility: token ledger + memory snapshot. */
insightsRouter.get('/ai/ledger', (_req, res) => {
  res.json({ totals: ledgerTotals(), entries: getLedger().slice(0, 50) });
});

insightsRouter.get('/ai/memory', (req, res) => {
  res.json(getMemorySnapshot(req.auth!.companyId) ?? null);
});
