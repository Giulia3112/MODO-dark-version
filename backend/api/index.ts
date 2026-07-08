import { createApp } from '../src/app';
import { hashPassword } from '../src/routes/auth.routes';
import { seed } from '../src/store/memoryStore';

/**
 * Vercel serverless entrypoint. The app is built and seeded once per cold
 * start and reused across warm invocations of this function instance.
 *
 * Caveat: with USE_MEMORY_DB=true, state (uploaded meetings, decisions,
 * etc.) lives only in this instance's memory. Vercel may route requests to
 * different instances or spin up a fresh one at any time, so data written
 * via /api/ingest/* is not guaranteed to be visible on a later request.
 * The demo-seeded data is always present since seed() reruns on every cold
 * start. For real persistence, wire the existing Prisma schema
 * (backend/prisma/schema.prisma) to a hosted Postgres (Vercel Postgres,
 * Neon, Supabase, ...) and swap memoryStore for a Prisma-backed store.
 */
const app = createApp();
seed(hashPassword);

export default app;
