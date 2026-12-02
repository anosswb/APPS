import type { FetchFail } from './types';

export const TIMEOUT_MS = 12000;

export type HttpResult = { ok: true; text: string; status: number; url: string } | { ok: false; error: FetchFail; status?: number };

/** GET with a timeout. Never throws: failures come back as a value. */
export async function getText(url: string, headers?: Record<string, string>, timeoutMs: number = TIMEOUT_MS): Promise<HttpResult> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: 'server', status: res.status };
    return { ok: true, text, status: res.status, url: res.url ?? url };
  } catch (e) {
    const aborted = ctl.signal.aborted;
    if (!aborted) console.warn(`[http] ${String(e)}`);
    return { ok: false, error: aborted ? 'timeout' : 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
