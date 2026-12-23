// EXPERIMENTAL Walmart fetcher: the phone loads the search page and reads prices from the page data.
// Rules (logic/cacheRules.ts): good results are cached 24 h per query; a blocked or failed refresh never replaces them
// (the last good result stays, marked stale); one retry after 2 s; a bot page (URL has /blocked, or "Robot or human")
// is "blocked". Nothing here runs in a loop: it runs when the user searches or opens the list.
import { Platform } from 'react-native';
import type { FlippItem } from '../logic/flipp';
import { Attempt, isBotPage, isFresh, settle, Status, WALMART_TTL, withRetry } from '../logic/cacheRules';
import { extractNextData, parseWalmartHtml, WalmartProduct } from '../logic/walmart';
import { loadWalmartState, saveWalmartState } from '../state/storage';
import { demoWalmartProducts } from './fixtures';
import { webSim } from '../state/sim';
import { cacheKey, readCache, writeCache } from './cache';
import { getText } from './http';
import { readPage } from './pageReader';
import { pageStore } from '../logic/pages';

export interface WalmartResult {
  status: Status;
  items: FlippItem[];
  /** When the products shown were fetched; null when none are shown. */
  at: number | null;
  /** The refresh failed and `items` are the last good ones. */
  stale: boolean;
  /** When we last asked Walmart. */
  checkedAt: number;
}

export const WALMART_NAME = 'Walmart';
export const walmartUrl = (query: string): string => `https://www.walmart.com/search?q=${encodeURIComponent(query)}`;

/** A Walmart product shaped like a flyer item so the same comparison code can read it (no end date, no store id = not an ad). */
export function asItem(p: WalmartProduct, i: number): FlippItem {
  return {
    id: -1 - i,
    merchant: WALMART_NAME,
    merchantId: null,
    name: p.name,
    currentPrice: p.price,
    originalPrice: null,
    prePriceText: null,
    postPriceText: null,
    saleStory: null,
    validFrom: null,
    validTo: null,
    imageUrl: p.image,
    logo: null,
    category: 'Food Items',
  };
}

/** The hidden-WebView reader first (the phone opens the page like a visitor); the plain fetch below is the fallback. */
async function attempt(q: string, hadGood: boolean): Promise<Attempt<WalmartProduct[]>> {
  const viaPage = await readPage(pageStore('walmart'), q);
  if (viaPage.status === 'ok' && (viaPage.products.length > 0 || !hadGood)) {
    return { ok: true, data: viaPage.products.map((p) => ({ name: p.name, price: p.price, url: p.url, image: p.image ?? null })) };
  }
  return attemptDirect(q, hadGood);
}

async function attemptDirect(q: string, hadGood: boolean): Promise<Attempt<WalmartProduct[]>> {
  const res = await getText(walmartUrl(q), { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en-US,en;q=0.9' });
  if (!res.ok) return { ok: false, reason: res.status === 403 || res.status === 429 || res.status === 412 ? 'blocked' : 'error' };
  if (isBotPage(res.url, res.text)) return { ok: false, reason: 'blocked' };
  const products = parseWalmartHtml(res.text).slice(0, 20);
  if (products.length > 0) return { ok: true, data: products };
  // A real page with no products is a real "nothing found", unless we already had products for this query (then it is odd).
  if (extractNextData(res.text) === null) return { ok: false, reason: 'blocked' };
  return hadGood ? { ok: false, reason: 'error' } : { ok: true, data: [] };
}

export async function fetchWalmart(query: string, opts: { force?: boolean } = {}): Promise<WalmartResult> {
  const q = query.trim().toLowerCase();
  const now = Date.now();
  // A browser cannot read walmart.com (no cross-site access): web builds never try.
  if (Platform.OS === 'web') {
    // Demo mode (`?demo`) shows clearly labelled sample rows; plain web never tries.
    const demo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');
    const sim = webSim();
    if (sim === 'loading') return new Promise<WalmartResult>(() => {});
    const rows = demo && (!sim || sim === 'down') ? demoWalmartProducts(q) : [];
    if (sim === 'none') return { status: 'ok', items: [], at: null, stale: false, checkedAt: now };
    if (sim === 'offline') return { status: 'error', items: [], at: null, stale: false, checkedAt: now };
    return { status: rows.length ? 'ok' : 'blocked', items: rows.map(asItem), at: rows.length ? now : null, stale: false, checkedAt: now };
  }
  const key = cacheKey('walmart', '-', q);
  const prev = await readCache<WalmartProduct[]>(key);
  if (!opts.force && prev && isFresh(prev.at, now, WALMART_TTL)) {
    return { status: 'ok', items: prev.data.map(asItem), at: prev.at, stale: false, checkedAt: prev.at };
  }
  const tried = await withRetry(() => attempt(q, !!prev && prev.data.length > 0));
  const s = settle(prev, tried, Date.now());
  if (s.write) await writeCache(key, s.write.data, s.write.at);
  await saveWalmartState(s.status);
  return { status: s.status, items: s.shown ? s.shown.data.map(asItem) : [], at: s.shown ? s.shown.at : null, stale: !!s.shown?.stale, checkedAt: now };
}

export { loadWalmartState };
