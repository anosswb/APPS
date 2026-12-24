// Prices from the stores' own public search pages, read by the phone (data/pageReader.tsx), one search at a time.
// Cache rules (logic/cacheRules.ts): 24 h per store + query; a blocked or failed refresh never replaces good results; the last
// good answer is shown with its age. Walmart keeps its own entry in data/walmart.ts (reader first, plain fetch as fallback).
import { Platform } from 'react-native';
import type { FlippItem } from '../logic/flipp';
import { Attempt, isFresh, settle, Status, WALMART_TTL } from '../logic/cacheRules';
import { PageProduct, pageStore, PageStoreId } from '../logic/pages';
import type { StoreCheckRow } from '../state/storage';
import { webSim } from '../state/sim';
import { cacheKey, readCache, writeCache } from './cache';
import { demoPageProducts } from './fixtures';
import { readPage } from './pageReader';
import { fetchWalmart } from './walmart';

export const PAGE_TTL = WALMART_TTL;

export interface StoreResult {
  id: PageStoreId;
  /** The store name the items carry (the user's own spelling when they picked the store). */
  merchant: string;
  status: Status;
  items: FlippItem[];
  /** When the products shown were read; null when none are shown. */
  at: number | null;
  /** The refresh failed and `items` are the last good ones. */
  stale: boolean;
  checkedAt: number;
}

/** A page product shaped like a flyer item so the same comparison code reads it (no store id = a regular price, not an ad). */
export function pageAsItem(p: PageProduct, i: number, merchant: string): FlippItem {
  return {
    id: -1 - i,
    merchant,
    merchantId: null,
    name: p.name,
    currentPrice: p.price,
    originalPrice: p.wasPrice ?? null,
    prePriceText: null,
    postPriceText: p.size ?? null,
    saleStory: null,
    validFrom: null,
    validTo: null,
    imageUrl: p.image ?? null,
    logo: null,
    category: 'Food Items',
  };
}

const isDemo = (): boolean => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

async function attempt(id: PageStoreId, q: string, hadGood: boolean): Promise<Attempt<PageProduct[]>> {
  const o = await readPage(pageStore(id), q);
  if (o.status !== 'ok') return { ok: false, reason: o.status };
  // A real page with no products is a real "nothing found", unless we already had products for this query (then it is odd).
  if (o.products.length === 0 && hadGood) return { ok: false, reason: 'error' };
  return { ok: true, data: o.products };
}

export async function fetchPageStore(id: PageStoreId, merchant: string, query: string, opts: { force?: boolean } = {}): Promise<StoreResult> {
  const q = query.trim().toLowerCase();
  const now = Date.now();
  if (id === 'walmart') {
    const w = await fetchWalmart(q, opts);
    return { id, merchant, status: w.status, items: w.items.map((it) => ({ ...it, merchant })), at: w.at, stale: w.stale, checkedAt: w.checkedAt };
  }
  // A browser cannot run the reader: web builds show the saved samples in demo mode only.
  if (Platform.OS === 'web') {
    const sim = webSim();
    if (sim === 'loading') return new Promise<StoreResult>(() => {});
    const rows = isDemo() && (!sim || sim === 'down') ? demoPageProducts(id, q) : [];
    return { id, merchant, status: rows.length ? 'ok' : sim === 'offline' ? 'error' : sim === 'none' ? 'ok' : 'blocked', items: rows.map((p, i) => pageAsItem(p, i, merchant)), at: rows.length ? now : null, stale: false, checkedAt: now };
  }
  const key = cacheKey(`page-${id}`, '-', q);
  const prev = await readCache<PageProduct[]>(key);
  if (!opts.force && prev && isFresh(prev.at, now, PAGE_TTL)) {
    return { id, merchant, status: 'ok', items: prev.data.map((p, i) => pageAsItem(p, i, merchant)), at: prev.at, stale: false, checkedAt: prev.at };
  }
  const hadGood = !!prev && prev.data.length > 0;
  let tried = await attempt(id, q, hadGood);
  // One retry after 2 s, only when the page failed to load. A robot check will not go away by asking again.
  if (!tried.ok && tried.reason === 'error') {
    await new Promise<void>((r) => setTimeout(r, 2000));
    tried = await attempt(id, q, hadGood);
  }
  const s = settle(prev, tried, Date.now());
  if (s.write) await writeCache(key, s.write.data, s.write.at);
  return { id, merchant, status: s.status, items: s.shown ? s.shown.data.map((p, i) => pageAsItem(p, i, merchant)) : [], at: s.shown ? s.shown.at : null, stale: !!s.shown?.stale, checkedAt: now };
}

/** Store check: one live read of the test search, no cache in between and nothing written to the answer cache. */
export async function runStoreCheck(id: PageStoreId, query: string = 'eggs'): Promise<StoreCheckRow> {
  const at = Date.now();
  if (Platform.OS === 'web') {
    const rows = isDemo() ? demoPageProducts(id, query) : [];
    return rows.length
      ? { status: 'ok', count: rows.length, cheapest: Math.min(...rows.map((r) => r.price)), reason: 'demo data', at }
      : { status: 'blocked', count: 0, cheapest: null, reason: 'the web preview cannot read store pages', at };
  }
  const o = await readPage(pageStore(id), query);
  if (o.status !== 'ok') return { status: o.status, count: 0, cheapest: null, reason: o.reason, at: Date.now() };
  if (o.products.length === 0) return { status: 'blocked', count: 0, cheapest: null, reason: 'no products found', at: Date.now() };
  return { status: 'ok', count: o.products.length, cheapest: Math.min(...o.products.map((p) => p.price)), reason: null, at: Date.now() };
}
