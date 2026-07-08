# Deploy on Vercel

MODO's monorepo deploys as **two separate Vercel projects** pointing at the
same GitHub repo — one for the React frontend, one for the Express backend
(as a serverless function). A third, optional project can serve the static
marketing landing page at the repo root.

This split is the standard pattern for a frontend+API monorepo on Vercel and
keeps each side independently deployable and scalable.

## 0. Push the repo to GitHub

Vercel deploys from a Git repo. Commit and push this project first (make
sure `backend/.env` is **not** committed — it's already gitignored).

## 1. Backend project (`/backend`)

1. In the Vercel dashboard: **Add New → Project**, import the repo.
2. **Root Directory**: `backend`.
3. **Framework Preset**: `Other` (no build step needed — Vercel builds
   `api/index.ts` automatically as a Node serverless function via
   `backend/vercel.json`).
4. **Environment Variables** (Project Settings → Environment Variables),
   mirroring `backend/.env.example`:
   - `JWT_SECRET` — a real random secret (**do not** leave the dev default).
   - `WORKER_TOKEN` — a real random token for the Java worker.
   - `USE_MEMORY_DB` — `true` for the MVP (see caveat below).
   - `LLM_MOCK_MODE` — `false` to use a real LLM, `true` to stay mock/free.
   - `ANTHROPIC_API_KEY` and/or `OPENAI_API_KEY` — only if `LLM_MOCK_MODE=false`.
   - `LLM_PROVIDER`, `ANTHROPIC_MODEL`, `LLM_TIMEOUT_MS` — optional, see `.env.example`.
   - `CORS_ORIGIN` — set to your frontend's exact Vercel URL once known
     (e.g. `https://modo-frontend.vercel.app`) to lock CORS down. Leave unset
     (`*`) to allow any origin during initial testing.
   - `NODE_ENV` — set to `production` (Vercel sets this automatically).
5. Deploy. Verify with `https://<backend-url>/api/health` — it should
   return `{ status: "ok", ... }`.

`backend/api/index.ts` exports the Express app (built by `backend/src/app.ts`)
as a serverless function; `backend/vercel.json` rewrites every request to
that function so Express's own internal routing (`/api/auth`, `/api/ingest`,
`/api/insights`, `/api/worker`) keeps working unchanged.

## 2. Frontend project (`/frontend`)

1. **Add New → Project**, same repo, different project.
2. **Root Directory**: `frontend`.
3. **Framework Preset**: `Vite` (auto-detected).
4. Because the frontend imports shared types from `../shared/types.ts`
   (outside its Root Directory) for the `tsc -b` build step, enable
   **Settings → General → "Include source files outside of the Root
   Directory in the Build Step"**. If that option isn't available in your
   Vercel account, use this fallback instead:
   - Root Directory: leave empty (repo root)
   - Build Command: `cd frontend && npm install && npm run build`
   - Output Directory: `frontend/dist`
5. **Environment Variables**:
   - `VITE_API_URL` — the backend project's URL from step 1
     (e.g. `https://modo-backend.vercel.app`), **no trailing slash**.
6. Deploy. `frontend/vercel.json` rewrites all paths to `index.html` so
   client-side routes (`/ingest`, direct refresh, etc.) work correctly.
7. Once you know the frontend's final URL, go back to the backend project
   and set `CORS_ORIGIN` to it, then redeploy the backend.

## 3. (Optional) Marketing landing page (repo root)

The root `index.html` / `styles.css` / `script.js` / `assets/` are a plain
static site with no build step. To deploy it as its own project:

1. **Add New → Project**, same repo, **Root Directory**: leave empty (repo
   root).
2. **Framework Preset**: `Other`.
3. No environment variables or build command needed — Vercel serves the
   static files as-is.

## Known limitation: in-memory store on serverless

The backend currently uses an in-memory store (`USE_MEMORY_DB=true`,
`backend/src/store/memoryStore.ts`) instead of Postgres. This is intentional
for the MVP demo, but on Vercel's serverless runtime:

- Demo seed data is always present (it's re-seeded on every cold start).
- Data written via `/api/ingest/*` (uploaded transcripts, decisions, etc.)
  lives only in that function instance's memory. A later request may hit a
  **different** instance (new cold start or a different warm container) and
  won't see it. This is fine for a live demo/walkthrough in one sitting, but
  not for real multi-user persistence.

To make ingestion durable, wire up the existing schema
(`backend/prisma/schema.prisma`) to a hosted Postgres (Vercel Postgres, Neon,
Supabase, ...) and swap `memoryStore` for a Prisma-backed repository layer —
the rest of the stack (routes, services, RTK layer) is already written
against the same entity shapes, so this is a contained change.

## Local dev is unaffected

`npm run dev` in `backend/` still runs `src/index.ts` (Express + `app.listen`)
and `npm run dev` in `frontend/` still uses Vite's dev server with its `/api`
proxy — nothing above changes the local workflow.
