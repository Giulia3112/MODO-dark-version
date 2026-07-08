import type { DashboardData, LoginResponse, MeetingAnalysis } from '../../../shared/types';

const TOKEN_KEY = 'modo.token';
const USER_KEY = 'modo.user';

// In dev, Vite proxies '/api' to localhost:4000 (see vite.config.ts), so this
// stays empty. In production, if frontend and backend are deployed as
// separate Vercel projects, set VITE_API_URL to the backend's URL
// (e.g. https://modo-backend.vercel.app). Same-origin deploys can leave it unset.
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const auth = {
  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  get user(): LoginResponse['user'] | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as LoginResponse['user']) : null;
  },
  save(res: LoginResponse) {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 401) {
    auth.clear();
    window.location.href = '/login';
    throw new Error('unauthorized');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  dashboard: () => request<DashboardData>('/api/insights/dashboard'),

  uploadMeeting: (payload: { title: string; date?: string; participants?: string[]; transcript: string }) =>
    request<{ analysis: MeetingAnalysis }>('/api/ingest/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createDocument: (payload: { title: string; type: string; content: string }) =>
    request('/api/ingest/documents', { method: 'POST', body: JSON.stringify(payload) }),

  createDecision: (payload: { title: string; description?: string; status: string }) =>
    request('/api/ingest/decisions', { method: 'POST', body: JSON.stringify(payload) }),

  createDemand: (payload: { title: string; description?: string; area: string; urgency: string }) =>
    request('/api/ingest/demands', { method: 'POST', body: JSON.stringify(payload) }),

  createSignal: (payload: { source: string; topic: string; influenceScore: number; entityType?: string }) =>
    request('/api/ingest/signals', { method: 'POST', body: JSON.stringify(payload) }),

  aiLedger: () => request<{ totals: Record<string, number> }>('/api/insights/ai/ledger'),
};
