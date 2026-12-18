/** The NZT API (ielts-nzt-back). The same accounts, mock tests and billing as nzt48.uk: this site only asks. */
export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.MODE === 'development' ? '/nzt-api' : 'https://api.nzt48.uk')).replace(/\/$/, '');
export const MAIN_URL = (import.meta.env.VITE_MAIN_APP_URL || 'https://nzt48.uk').replace(/\/$/, '');

const KEY = 'nzt.quest.token';
export const TOKEN_KEY = KEY;

export const token = {
  get(): string | null {
    try { return localStorage.getItem(KEY); } catch { return null; }
  },
  set(value: string | null) {
    try { value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY); } catch { /* private window */ }
  },
};

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: string; message: string };

let onSignedOut: () => void = () => {};
export function whenSignedOut(fn: () => void) { onSignedOut = fn; }

export async function api<T>(path: string, init: { method?: string; body?: unknown; audio?: Blob; timeout?: number; signal?: AbortSignal } = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  const bearer = token.get();
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  if (init.audio) headers['Content-Type'] = init.audio.type || 'audio/webm';
  else if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    const r = await fetch(API_URL + path, {
      method: init.method ?? 'GET',
      headers,
      body: init.audio ?? (init.body === undefined ? undefined : JSON.stringify(init.body)),
      signal: init.signal ?? AbortSignal.timeout(init.timeout ?? 20000),
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, status: r.status, data: data as T };
    if (r.status === 401 && bearer && !path.startsWith('/v1/auth/')) {
      token.set(null);
      onSignedOut();
    }
    return { ok: false, status: r.status, error: data.error ?? 'error', message: data.message ?? 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, status: 0, error: 'offline', message: 'The NZT server can’t be reached. Check your connection.' };
  }
}
