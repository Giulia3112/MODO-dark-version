# MODO — Arquitetura

MODO analisa reuniões, decisões, documentos, demandas internas e sinais econômicos externos para revelar **como a organização pensa, onde concentra atenção e o que está ignorando**.

## Visão geral

```mermaid
flowchart LR
  subgraph Ingestão
    T[Transcripts] --> API
    D[Documentos] --> API
    DEC[Decisões] --> API
    DEM[Demandas] --> API
    S[Sinais externos] --> API
  end

  API[Backend Node/Express] --> CR[ContextRouter · RTK]
  CR -->|rules| EX[Extração determinística]
  CR -->|cache| SC[Semantic Cache]
  CR -->|llm| LLM[LLM Gateway]

  API --> Q[(Job Queue)]
  Q --> JW[Java Workers]
  JW -->|embeddings / enriquecimento| API

  EX & SC & LLM --> TWIN[Twin Cognitivo]
  ECO[Twin Econômico · IBGE/BCB/News] --> TWIN
  TWIN --> DASH[Dashboard React]
```

## Componentes

| Camada | Tecnologia | Papel |
|---|---|---|
| `frontend/` | React + TypeScript + Vite | Dashboard (Attention Map, Decision DNA, Drift, Blindspots, Fingerprint, Economic Signals) e ingestão |
| `backend/` | Node + Express + TypeScript | API REST, auth JWT, twin cognitivo/econômico, camada RTK |
| `java-workers/` | Java 17 + Maven | Processamento assíncrono (análise pesada, embeddings, sync econômico) |
| `shared/` | TypeScript types | Contrato único de entidades e DTOs |
| PostgreSQL | Prisma (`backend/prisma/schema.prisma`) | Persistência + pgvector para embeddings |

O MVP roda com **store em memória** (`USE_MEMORY_DB=true`) e **LLM mock** (`LLM_MOCK_MODE=true`) — nenhuma chave real é necessária. O schema Prisma é o contrato para a migração ao PostgreSQL.

## Camada RTK (economia de tokens)

Arquivos em `backend/src/ai/`:

| Arquivo | Responsabilidade |
|---|---|
| `contextRouter.ts` | Classifica a tarefa, divide em chunks, pontua relevância localmente, decide a rota `rules → cache → llm`, mantém memory snapshots incrementais por empresa |
| `promptCompressor.ts` | Remove ruído/filler, deduplica falas repetidas, trunca no orçamento de tokens |
| `semanticCache.ts` | Embedding local (bag-of-words) + similaridade de cosseno; evita reprocessar entradas semelhantes |
| `llmClient.ts` | Gateway único para provedores (OpenAI-compatível); mock determinístico offline |
| `tokenBudget.ts` | Orçamento por tipo de tarefa + ledger com `tokenEstimate` e tokens economizados por chamada |

### Fluxo de um transcript

1. Transcript entra via `POST /api/ingest/meetings`.
2. `chunkText` divide em blocos de ~400 tokens.
3. Cada chunk recebe um score de relevância **local** (regex de decisões, riscos, entidades).
4. O extrator por regras roda em tudo (custo zero).
5. Apenas chunks relevantes, comprimidos, são candidatos ao LLM — dentro do budget da tarefa.
6. Cache semântico intercepta entradas repetidas/similares.
7. O resultado JSON alimenta topics, signals, Attention Map e Decision DNA.
8. Um digest curto atualiza o memory snapshot da empresa (nunca o histórico completo).

Todas as rotas ficam visíveis em `GET /api/insights/ai/ledger`.

## Twin Cognitivo — métricas

| Métrica | Cálculo (MVP) |
|---|---|
| Attention Gap | Temas muito discutidos que nunca viram decisão + sinais externos fortes sub-atendidos |
| Decision Alignment | Decisões concluídas ÷ total, ponderado por prioridades declaradas |
| Strategic Drift | Fatia de atenção em temas fora das prioridades declaradas |
| Blindspot Score | Prioridades declaradas com pouca menção ou zero decisões |
| External Influence | Média de `influenceScore` dos sinais externos ativos |

## Twin Econômico

Adapters em `backend/src/adapters/` (IBGE, BCB, news/market) com URLs reais em env e dados mockados. A troca para chamadas reais é local a cada adapter — o serviço agregador (`economicTwin.service.ts`) não muda.
