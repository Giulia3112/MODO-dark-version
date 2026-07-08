import { Router } from 'express';
import { store } from '../store/memoryStore';

/**
 * Queue endpoints for the Java workers (poll-based for the MVP;
 * swap for RabbitMQ/SQS when volume justifies it).
 */
export const workerRouter = Router();

workerRouter.get('/jobs/next', (_req, res) => {
  res.json(store.nextJob());
});

workerRouter.post('/jobs/:id/complete', (req, res) => {
  const job = store.jobs.get(req.params.id);
  if (!job) {
    res.status(404).json({ error: 'job not found' });
    return;
  }
  job.status = req.body?.failed ? 'failed' : 'done';
  res.json(job);
});
