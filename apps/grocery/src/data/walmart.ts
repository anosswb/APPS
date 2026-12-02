// EXPERIMENTAL Walmart fetcher: the phone loads the search page and reads prices from the page data.
// The result status (ok / blocked / error) is returned so Settings can show it. Nothing breaks when blocked.
import { Platform } from 'react-native';
import type { FlippItem } from '../logic/flipp';
import { parseWalmartHtml, walmartStatus, WalmartProduct } from '../logic/walmart';
import { cacheKey, readCache, writeCache } from './cache';
import { getText } from './http';

export type WalmartResult =
  | { status: 'ok'; items: FlippItem[] }
  | { status: 'blocked'; items: [] }
  | { status: 'error'; items: [] };

export const WALMART_NAME = 'Walmart';
export const walmartUrl = (query: string): string => `https://www.walmart.com/search?q=${encodeURIComponent(query)}`;

/** A Walmart product shaped like a flyer item so the same comparison code can read it (no end date). */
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
    category: 'Food Items',
  };
}

export async function fetchWalmart(query: string, opts: { force?: boolean } = {}): Promise<WalmartResult> {
  const q = query.trim().toLowerCase();
  // A browser cannot read walmart.com (no cross-site access): web builds never try.
  if (Platform.OS === 'web') return { status: 'blocked', items: [] };
  const key = cacheKey('walmart', '-', q);
  if (!opts.force) {
    const hit = await readCache<WalmartProduct[]>(key);
    if (hit) return { status: 'ok', items: hit.data.map(asItem) };
  }
  const res = await getText(walmartUrl(q), {
    Accept: 'text/html,application/xhtml+xml',
    'Accept-Language': 'en-US,en;q=0.9',
  });
  if (!res.ok) return res.status === 403 || res.status === 429 || res.status === 412 ? { status: 'blocked', items: [] } : { status: 'error', items: [] };
  if (walmartStatus(res.text) !== 'working') return { status: 'blocked', items: [] };
  const products = parseWalmartHtml(res.text).slice(0, 20);
  await writeCache(key, products);
  return { status: 'ok', items: products.map(asItem) };
}
