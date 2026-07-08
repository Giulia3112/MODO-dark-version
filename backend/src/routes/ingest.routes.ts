import { Router } from 'express';
import type { Decision, ExternalSignal, InternalDemand, Meeting, StrategicDocument, Transcript } from '../../../shared/types';
import { analyzeTranscript, transcriptTokenEstimate } from '../services/meetingAnalysis.service';
import { store, uid } from '../store/memoryStore';

/** Data ingestion: meetings/transcripts, documents, decisions, demands, external signals. */
export const ingestRouter = Router();

const now = () => new Date().toISOString();

// Upload de transcript de reunião (JSON body; file upload can layer on top later)
ingestRouter.post('/meetings', async (req, res) => {
  const { title, date, participants, transcript } = req.body as {
    title?: string; date?: string; participants?: string[]; transcript?: string;
  };
  if (!title || !transcript) {
    res.status(400).json({ error: 'title and transcript are required' });
    return;
  }
  const companyId = req.auth!.companyId;

  const meeting: Meeting = {
    id: uid(), companyId, title,
    date: date ?? now(),
    participants: participants ?? [],
  };
  const t: Transcript = {
    id: uid(), meetingId: meeting.id, content: transcript,
    language: 'pt-BR', tokenEstimate: transcriptTokenEstimate(transcript), createdAt: now(),
  };
  meeting.transcriptId = t.id;
  store.meetings.set(meeting.id, meeting);
  store.transcripts.set(t.id, t);

  // Async job for heavy processing (Java worker) + inline analysis for the MVP.
  store.enqueueJob('transcript_analysis', { meetingId: meeting.id, transcriptId: t.id });
  const analysis = await analyzeTranscript(companyId, meeting.id, transcript);
  meeting.analysisId = analysis.id;

  res.status(201).json({ meeting, transcript: { ...t, content: undefined }, analysis });
});

// Upload de documento estratégico
ingestRouter.post('/documents', (req, res) => {
  const { title, type, content } = req.body as Partial<StrategicDocument>;
  if (!title || !content) {
    res.status(400).json({ error: 'title and content are required' });
    return;
  }
  const doc: StrategicDocument = {
    id: uid(), companyId: req.auth!.companyId, title,
    type: type ?? 'other', content, topicIds: [], createdAt: now(),
  };
  store.documents.set(doc.id, doc);
  res.status(201).json(doc);
});

// Cadastro manual de decisão
ingestRouter.post('/decisions', (req, res) => {
  const { title, description, status, topicIds } = req.body as Partial<Decision>;
  if (!title) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const decision: Decision = {
    id: uid(), companyId: req.auth!.companyId, title,
    description: description ?? title,
    status: status ?? 'pending',
    topicIds: topicIds ?? [],
    createdAt: now(),
    decidedAt: status === 'decided' ? now() : undefined,
  };
  store.decisions.set(decision.id, decision);
  res.status(201).json(decision);
});

// Cadastro de demanda interna
ingestRouter.post('/demands', (req, res) => {
  const { title, description, area, urgency } = req.body as Partial<InternalDemand>;
  if (!title || !area) {
    res.status(400).json({ error: 'title and area are required' });
    return;
  }
  const demand: InternalDemand = {
    id: uid(), companyId: req.auth!.companyId, title,
    description: description ?? title, area,
    urgency: urgency ?? 'medium', status: 'open', topicIds: [], createdAt: now(),
  };
  store.demands.set(demand.id, demand);
  res.status(201).json(demand);
});

// Cadastro de fonte externa observada
ingestRouter.post('/signals', (req, res) => {
  const body = req.body as Partial<ExternalSignal> & { location?: ExternalSignal['location'] };
  if (!body.source || !body.topic) {
    res.status(400).json({ error: 'source and topic are required' });
    return;
  }
  const score = body.influenceScore ?? 50;
  const signal = store.upsertSignal(req.auth!.companyId, {
    source: body.source,
    entityType: body.entityType ?? 'other',
    location: body.location ?? { label: 'Unknown', country: '??', lat: 0, lng: 0 },
    topic: body.topic,
    influenceScore: score,
    influenceLevel: score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low',
    relatedDecisionIds: body.relatedDecisionIds ?? [],
  });
  res.status(201).json(signal);
});
