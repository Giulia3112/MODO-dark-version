# MODO — Attention Intelligence Platform

MODO é uma plataforma de IA que analisa reuniões, decisões, documentos, demandas internas e sinais econômicos externos para revelar **como a empresa pensa, onde concentra atenção e quais variáveis estratégicas está ignorando**.

## Estrutura do monorepo

```
/MODO
├── frontend/       React + TypeScript + Vite — dashboard e ingestão
├── backend/        Node + Express + TypeScript — API, auth JWT, twins, camada RTK
├── java-workers/   Java 17 + Maven — workers de processamento assíncrono
├── shared/         Tipos TypeScript compartilhados (contrato de entidades/DTOs)
├── docs/           Arquitetura e referência de API
├── index.html      Landing page (site de marketing, estático)
└── assets/         Logo e ativos da marca
```

## Setup rápido

Pré-requisitos: Node 20+, npm. (Java 17 + Maven apenas para os workers; PostgreSQL apenas quando sair do modo memória.)

### 1. Backend (porta 4000)

```bash
cd backend
cp .env.example .env   # placeholders funcionam — nenhuma chave real é necessária
npm install
npm run dev
```

O MVP sobe com **store em memória** (`USE_MEMORY_DB=true`) já populado com dados demo e **LLM em modo mock** (`LLM_MOCK_MODE=true`).

### 2. Frontend (porta 5173)

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173 e entre com **demo@modo.ai / modo123**.

### 3. Java workers (opcional)

```bash
cd java-workers
mvn package
java -jar target/modo-workers-0.1.0.jar
```

O worker faz poll da fila do backend (`MODO_BACKEND_URL`, `MODO_WORKER_TOKEN`).

### 4. Landing page (opcional)

```bash
python -m http.server 8123   # na raiz do repo
```

## O que o MVP entrega

- **Dashboard** — Attention Map global (hotspots por influência), Attention Gap Score, Decision DNA, Strategic Drift, Blindspot Radar, Economic Signals (IBGE/BCB/news mockados) e Meeting Attention Fingerprint.
- **Ingestão** — upload de transcript (com análise imediata), documento estratégico, decisão, demanda interna e fonte externa.
- **Análise de reuniões** — extração de temas, decisões tomadas/pendentes, riscos, oportunidades e entidades externas com localização (ex.: "o CEO da NVIDIA falou sobre chips de IA" → NVIDIA · Santa Clara, USA · IA/semicondutores · influência alta).
- **Camada RTK** (`backend/src/ai/`) — ContextRouter com roteamento `rules → cache → llm`, compressão de prompt, cache semântico, budgets por tarefa, ledger de tokens e memory snapshots incrementais por empresa.
- **PostgreSQL** — schema Prisma completo em `backend/prisma/schema.prisma` (inclui pgvector para embeddings); o MVP roda em memória para zero-setup.

## Deploy

Pronto para deploy no Vercel como dois projetos (frontend estático + backend
serverless). Passo a passo completo em [`docs/deploy-vercel.md`](docs/deploy-vercel.md).

## Documentação

- [`docs/architecture.md`](docs/architecture.md) — arquitetura, fluxo RTK e métricas dos twins
- [`docs/api.md`](docs/api.md) — referência completa da API
- [`docs/deploy-vercel.md`](docs/deploy-vercel.md) — deploy no Vercel (frontend + backend)

## Segurança

Nenhuma API key real no código: tudo via `.env` (veja `backend/.env.example`). JWT expira em 12h; workers autenticam com token próprio.
