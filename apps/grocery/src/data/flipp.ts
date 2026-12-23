// Flipp fetchers (keyless). Answers are cached 12 hours per ZIP + query. Errors come back as values, never thrown.
// A failed refresh never replaces a good cached answer: the last good one is returned with `stale: true`.
import { Platform } from 'react-native';
import { altForm, FlippItem, Flyer, mergeItems, parseFlyers, parseItems } from '../logic/flipp';
import { FLIPP_TTL, isFresh, settle } from '../logic/cacheRules';
import { batchIsFood, matchesSearch, matchItems } from '../logic/match';
import { learnLogos } from '../state/logos';
import { webSim } from '../state/sim';
import { cacheKey, readCache, writeCache } from './cache';
import { webFlyers, webItems, webSearchItems } from './fixtures';
import { getText } from './http';
import type { FetchFail, Fetched } from './types';

const BASE = 'https://backflipp.wishabi.com/flipp';
export const itemsUrl = (zip: string, query: string): string =>
  `${BASE}/items/search?locale=en-us&postal_code=${encodeURIComponent(zip)}&q=${encodeURIComponent(query)}`;
export const flyersUrl = (zip: string): string => `${BASE}/flyers?locale=en-us&postal_code=${encodeURIComponent(zip)}`;

const isWeb = Platform.OS === 'web';

/** Web demo of a bad moment (state/sim.ts); null everywhere else. */
function simulated<T>(empty: T): Promise<Fetched<T>> | null {
  const sim = webSim();
  if (sim === 'offline') return Promise.resolve({ ok: false, error: 'offline' });
  if (sim === 'down') return Promise.resolve({ ok: false, error: 'server' });
  if (sim === 'loading') return new Promise(() => {});
  if (sim === 'none') return Promise.resolve({ ok: true, data: empty, cached: false, at: Date.now() });
  return null;
}

/** Cache first (fresh = 12 h), then the network; a failure keeps the last good answer. */
async function cached<T>(key: string, force: boolean | undefined, load: () => Promise<{ ok: true; data: T } | { ok: false; error: FetchFail }>): Promise<Fetched<T>> {
  const prev = await readCache<T>(key);
  const now = Date.now();
  if (!force && prev && isFresh(prev.at, now, FLIPP_TTL)) return { ok: true, data: prev.data, cached: true, at: prev.at };
  const res = await load();
  if (res.ok) {
    const s = settle(prev, { ok: true, data: res.data }, now);
    if (s.write) await writeCache(key, s.write.data, s.write.at);
    return { ok: true, data: res.data, cached: false, at: now };
  }
  const s = settle(prev, { ok: false, reason: 'error' }, now);
  if (s.shown) return { ok: true, data: s.shown.data, cached: true, at: s.shown.at, stale: true };
  return { ok: false, error: res.error };
}

async function loadJson(url: string): Promise<{ ok: true; json: unknown } | { ok: false; error: FetchFail }> {
  const res = await getText(url);
  if (!res.ok) return { ok: false, error: res.error };
  try {
    return { ok: true, json: JSON.parse(res.text) };
  } catch (e) {
    console.warn(`[flipp] not json: ${String(e)}`);
    return { ok: false, error: 'parse' };
  }
}

/**
 * The answer for a query merged with the answer for its other form (oranges + orange), both asked at once so it is not
 * slower. One answer failing is fine as long as the other works.
 */
async function loadItems(zip: string, q: string): Promise<{ ok: true; items: FlippItem[] } | { ok: false; error: FetchFail }> {
  const alt = altForm(q);
  const [a, b] = await Promise.all([loadJson(itemsUrl(zip, q)), alt ? loadJson(itemsUrl(zip, alt)) : Promise.resolve(null)]);
  if (!a.ok && !(b && b.ok)) return { ok: false, error: a.error };
  return { ok: true, items: mergeItems(a.ok ? parseItems(a.json) : [], b && b.ok ? parseItems(b.json) : []) };
}

/** Real food matches for one query (the noise filter runs before caching, so the cache stays small). */
export async function fetchItems(zip: string, query: string, opts: { force?: boolean } = {}): Promise<Fetched<FlippItem[]>> {
  const q = query.trim().toLowerCase();
  const sim = simulated<FlippItem[]>([]);
  if (sim) return sim;
  const r: Fetched<FlippItem[]> = isWeb
    ? { ok: true, data: webItems(q), cached: false, at: Date.now() }
    : await cached(cacheKey('items3', zip, q), opts.force, async () => {
        const r = await loadItems(zip, q);
        return r.ok ? { ok: true, data: matchItems(r.items, q) } : r;
      });
  if (r.ok) learnLogos([], r.data);
  return r;
}

/** Search tab: every word of the query must be in the name; non-food items are allowed. All stores (the screen filters). */
export async function fetchSearchItems(zip: string, query: string, opts: { force?: boolean } = {}): Promise<Fetched<FlippItem[]>> {
  const q = query.trim().toLowerCase();
  const sim = simulated<FlippItem[]>([]);
  if (sim) return sim;
  const r: Fetched<FlippItem[]> = isWeb
    ? { ok: true, data: webSearchItems(q), cached: false, at: Date.now() }
    : await cached(cacheKey('search2', zip, q), opts.force, async () => {
        const r = await loadItems(zip, q);
        if (!r.ok) return r;
        const food = batchIsFood(r.items, q);
        return { ok: true, data: r.items.filter((i) => matchesSearch(i, q, { food })) };
      });
  if (r.ok) learnLogos([], r.data);
  return r;
}

export async function fetchFlyers(zip: string, opts: { force?: boolean } = {}): Promise<Fetched<Flyer[]>> {
  const sim = simulated<Flyer[]>([]);
  if (sim) return sim;
  const r: Fetched<Flyer[]> = isWeb
    ? { ok: true, data: webFlyers(), cached: false, at: Date.now() }
    : await cached(cacheKey('flyers2', zip, ''), opts.force, async () => {
        const r = await loadJson(flyersUrl(zip));
        return r.ok ? { ok: true, data: parseFlyers(r.json) } : r;
      });
  if (r.ok) learnLogos(r.data, []);
  return r;
}
