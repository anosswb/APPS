// Flipp fetchers (keyless). Answers are cached 12 hours per ZIP + query. Errors come back as values, never thrown.
import { Platform } from 'react-native';
import { FlippItem, Flyer, parseFlyers, parseItems } from '../logic/flipp';
import { matchItems } from '../logic/match';
import { cacheKey, readCache, writeCache } from './cache';
import { webFlyers, webItems } from './fixtures';
import { getText } from './http';
import type { Fetched } from './types';

const BASE = 'https://backflipp.wishabi.com/flipp';
export const itemsUrl = (zip: string, query: string): string =>
  `${BASE}/items/search?locale=en-us&postal_code=${encodeURIComponent(zip)}&q=${encodeURIComponent(query)}`;
export const flyersUrl = (zip: string): string => `${BASE}/flyers?locale=en-us&postal_code=${encodeURIComponent(zip)}`;

const isWeb = Platform.OS === 'web';

/** Real food matches for one query (the noise filter runs before caching, so the cache stays small). */
export async function fetchItems(zip: string, query: string, opts: { force?: boolean } = {}): Promise<Fetched<FlippItem[]>> {
  const q = query.trim().toLowerCase();
  if (isWeb) return { ok: true, data: webItems(q), cached: false, at: Date.now() };
  const key = cacheKey('items', zip, q);
  if (!opts.force) {
    const hit = await readCache<FlippItem[]>(key);
    if (hit) return { ok: true, data: hit.data, cached: true, at: hit.at };
  }
  const res = await getText(itemsUrl(zip, q));
  if (!res.ok) return { ok: false, error: res.error };
  let json: unknown;
  try {
    json = JSON.parse(res.text);
  } catch (e) {
    console.warn(`[flipp] items not json: ${String(e)}`);
    return { ok: false, error: 'parse' };
  }
  const data = matchItems(parseItems(json), q);
  const at = Date.now();
  await writeCache(key, data, at);
  return { ok: true, data, cached: false, at };
}

export async function fetchFlyers(zip: string, opts: { force?: boolean } = {}): Promise<Fetched<Flyer[]>> {
  if (isWeb) return { ok: true, data: webFlyers(), cached: false, at: Date.now() };
  const key = cacheKey('flyers', zip, '');
  if (!opts.force) {
    const hit = await readCache<Flyer[]>(key);
    if (hit) return { ok: true, data: hit.data, cached: true, at: hit.at };
  }
  const res = await getText(flyersUrl(zip));
  if (!res.ok) return { ok: false, error: res.error };
  let json: unknown;
  try {
    json = JSON.parse(res.text);
  } catch (e) {
    console.warn(`[flipp] flyers not json: ${String(e)}`);
    return { ok: false, error: 'parse' };
  }
  const data = parseFlyers(json);
  const at = Date.now();
  await writeCache(key, data, at);
  return { ok: true, data, cached: false, at };
}
