# MODO — API Reference (MVP)

Base URL: `http://localhost:4000`

Autenticação: `Authorization: Bearer <jwt>` (obtenha via login). Workers usam `x-worker-token`.

## Auth

| Método | Rota | Body | Retorno |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `{ token, user }` |

Credenciais demo: `demo@modo.ai` / `modo123`.

## Ingestão (`/api/ingest`)

| Método | Rota | Body | Descrição |
|---|---|---|---|
| POST | `/meetings` | `{ title, date?, participants?, transcript }` | Upload de transcript; retorna `MeetingAnalysis` |
| POST | `/documents` | `{ title, type?, content }` | Documento estratégico |
| POST | `/decisions` | `{ title, description?, status?, topicIds? }` | Decisão manual |
| POST | `/demands` | `{ title, description?, area, urgency? }` | Demanda interna |
| POST | `/signals` | `{ source, topic, influenceScore?, entityType?, location? }` | Fonte externa observada |

## Insights (`/api/insights`)

| Método | Rota | Retorno |
|---|---|---|
| GET | `/dashboard` | `DashboardData` completo (tudo que o front precisa) |
| GET | `/attention-map` | `AttentionMapPoint[]` |
| GET | `/metrics` | Scores (gap, alignment, drift, blindspot, external influence) |
| GET | `/topics` | `TopicAttentionRow[]` |
| GET | `/economic` | Indicadores do twin econômico (IBGE/BCB/news) |
| GET | `/ai/ledger` | Ledger de tokens da camada RTK |
| GET | `/ai/memory` | Memory snapshot incremental da empresa |

## Workers (`/api/worker`, header `x-worker-token`)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/jobs/next` | Próximo job da fila (ou `null`) |
| POST | `/jobs/:id/complete` | Marca job como done/failed |

## Exemplo — upload e análise de reunião

```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@modo.ai","password":"modo123"}' | jq -r .token)

curl -s -X POST http://localhost:4000/api/ingest/meetings \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Reunião de estratégia","transcript":"O CEO da NVIDIA falou sobre chips de IA. Decidimos iniciar a cotação do cluster de GPU. Fica pendente o orçamento. O risco é o câmbio subir."}' | jq .analysis
```
