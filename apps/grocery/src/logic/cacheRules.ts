// Cache rules for answers that can fail (Walmart blocks phones some of the time, Flipp can time out).
// The rule: a good answer is never replaced by a failure. On a failed refresh the last good answer stays on screen,
// marked as old. All pure functions: the storage and network live in src/data/.

export const HOUR = 3600000;
export const WALMART_TTL = 24 * HOUR;
export const FLIPP_TTL = 12 * HOUR;
/** A good answer older than this is dropped (a week-old price is worse than none). */
export const KEEP_MAX = 7 * 24 * HOUR;

export interface CacheEntry<T> {
  at: number;
  data: T;
}

export type Attempt<T> = { ok: true; data: T } | { ok: false; reason: 'blocked' | 'error' };
export type Status = 'ok' | 'blocked' | 'error';

export interface Settled<T> {
  /** What to store. Null = leave the stored entry as it is (never overwrite good data with a failure). */
  write: CacheEntry<T> | null;
  /** What to show: the new answer, the last good one (stale), or nothing. */
  shown: { data: T; at: number; stale: boolean } | null;
  status: Status;
}

export const isFresh = (at: number, now: number, ttl: number): boolean => at <= now + 60000 && now - at <= ttl;
export const isUsable = (at: number, now: number): boolean => at <= now + 60000 && now - at <= KEEP_MAX;

/** After one fetch attempt: decide what to store and show. */
export function settle<T>(prev: CacheEntry<T> | null, attempt: Attempt<T>, now: number): Settled<T> {
  if (attempt.ok) return { write: { at: now, data: attempt.data }, shown: { data: attempt.data, at: now, stale: false }, status: 'ok' };
  const old = prev && isUsable(prev.at, now) ? prev : null;
  return { write: null, shown: old ? { data: old.data, at: old.at, stale: true } : null, status: attempt.reason };
}

/** Walmart sends a robot check page, often through a redirect to /blocked. */
export function isBotPage(url: string | null | undefined, html: string): boolean {
  if (url && /\/blocked(\b|[/?#]|$)/i.test(url)) return true;
  return /robot or human|px-captcha|are you a human|blocked - redirecting/i.test(html);
}

/** "just now", "35 min ago", "2 h ago", "3 days ago". */
export function ageLabel(at: number, now: number): string {
  const min = Math.max(0, Math.round((now - at) / 60000));
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? '1 day ago' : `${d} days ago`;
}

/** Try, and on a failure wait and try once more. `sleep` is passed in so tests do not wait. */
export async function withRetry<T>(
  run: () => Promise<Attempt<T>>,
  opts: { waitMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<Attempt<T>> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const first = await run();
  if (first.ok) return first;
  await sleep(opts.waitMs ?? 2000);
  return run();
}

/** Walmart is one of the stores, its last read failed, and none of its prices are on screen. */
export function walmartNotRead(stores: { key: string; name: string }[], state: Status | null, counts: Record<string, number>): boolean {
  const w = stores.find((s) => s.key === 'walmart');
  return !!w && (state === 'blocked' || state === 'error') && !counts[w.name];
}
