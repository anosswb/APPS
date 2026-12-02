// Search tab: one typed query -> the 5 cheapest prices across the chosen stores, then "more at each store".
// Pure: the fetching lives in src/data/ and src/state/useSearch.ts.
//  - Items from the chosen stores only; every word of the query must be in the name (match.ts `matchesSearch`).
//  - Ranked by unit price when two or more priced results share a size basis (count, oz, lb), else by price (compare.ts).
//  - Case-only wholesale lines are dropped; sister banners with the same ad are one row (`alsoAt`).
//  - A result is a "weekly-ad deal" when it comes from a flyer (Flipp). Walmart's own prices are regular prices.
import { Deal, dedupeBanners, dedupeDeals, isWholesale, rankDeals, toDeal, ComparedBy } from './compare';
import { FlippItem, storeKey } from './flipp';
import { batchIsFood, matchesSearch, productType } from './match';

export const TOP_N = 5;
export const MORE_PER_STORE = 5;

export interface StoreGroup {
  store: string;
  deals: Deal[];
}

export interface SearchResult {
  query: string;
  /** Everything found at the chosen stores, cheapest first. */
  ranked: Deal[];
  /** The 5 cheapest (priced only). `top[0]` is the hero. */
  top: Deal[];
  /** The rest, grouped by store (stores in order of their cheapest result). */
  more: StoreGroup[];
  comparedBy: ComparedBy;
}

/** True for a weekly-ad item (it has a store id from Flipp); false for a regular shelf price (Walmart). */
export const isAdDeal = (d: Deal): boolean => d.item.merchantId !== null && !d.ends.ended && !d.upcoming;

export function buildSearch(args: { query: string; items: FlippItem[]; storeNames: string[]; now: Date; offsetMin?: number }): SearchResult {
  const { query, items, storeNames, now, offsetMin } = args;
  const keys = new Set(storeNames.map(storeKey));
  const deals: Deal[] = [];
  const food = batchIsFood(items, query);
  for (const it of items) {
    if (!keys.has(storeKey(it.merchant)) || isWholesale(it.merchant) || !matchesSearch(it, query, { food })) continue;
    const d = { ...toDeal(it, now, offsetMin, query), kind: productType(it.name, query) };
    if (d.ends.ended || d.price.kind === 'none') continue;
    deals.push(d);
  }
  const { deals: ranked, by } = rankDeals(dedupeBanners(dedupeDeals(deals)));
  const priced = ranked.filter((d) => d.price.perUnit !== null);
  const top = priced.slice(0, TOP_N);
  const rest = ranked.filter((d) => !top.includes(d));
  const groups = new Map<string, StoreGroup>();
  for (const d of rest) {
    const k = storeKey(d.item.merchant);
    const g = groups.get(k) ?? { store: d.item.merchant.trim(), deals: [] };
    if (g.deals.length < MORE_PER_STORE) g.deals.push(d);
    groups.set(k, g);
  }
  return { query, ranked, top, more: [...groups.values()], comparedBy: by };
}
