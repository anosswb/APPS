// Search tab: one typed query -> the 5 cheapest prices across the chosen stores, then "more at each store".
// Pure: the fetching lives in src/data/ and src/state/useSearch.ts.
//  - Items from the chosen stores only; every word of the query must be in the name, and the query must be the product's
//    head noun (match.ts `searchTier`): "Honey Smoked Ham" is not honey. Tiers: exact/variant may be #1; combo_ad (one price for
//    several products) and derivative ("Other products": the query is only a modifier) are listed after them; mismatch is dropped.
//    With no exact/variant result `top` is empty.
//  - #1 guard: a unit price under 35% of the median of the other exact results (same unit basis) is not #1.
//  - Ranked by unit price when two or more priced results share a size basis (count, oz, lb), else by price (compare.ts).
//  - Case-only wholesale lines are dropped; sister banners with the same ad are one row (`alsoAt`).
//  - A result is a "weekly-ad deal" when it comes from a flyer (Flipp). Walmart's own prices are regular prices.
import { Deal, dedupeBanners, dedupeDeals, isWholesale, rankDeals, toDeal, ComparedBy } from './compare';
import { FlippItem, storeKey } from './flipp';
import { batchIsFood, correctQuery, OTHER_KIND, productType, searchTier, Tier } from './match';
import { comparable } from './unit';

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

/** The cheapest result is suspect when its unit price is far below the next cheapest ones (a wrong size or a mix-up). */
const GUARD = 0.35;
export function guardLead(ranked: Deal[]): Deal[] {
  const out = [...ranked];
  for (let guard = 0; guard < out.length; guard++) {
    const lead = out[0];
    if (!lead || !lead.unit) break;
    const lv = comparable(lead.unit);
    // Compare with the next cheapest few, not with every result: premium items (organic, pasture-raised) cost 3-5x more
    // and would make a real sale look like a mistake.
    const others = out.slice(1).filter((d) => d.unit && comparable(d.unit).basis === lv.basis).map((d) => comparable(d.unit!).value).sort((a, b) => a - b).slice(0, 3);
    if (others.length < 2) break;
    const median = others[Math.floor(others.length / 2)];
    if (lv.value >= GUARD * median) break;
    // Down to after the other priced results; deals without a price stay last.
    const lastPriced = out.reduce((n, d, i) => (d.price.perUnit !== null ? i : n), 0);
    out.splice(lastPriced + 1, 0, out.shift()!);
  }
  return out;
}

export function buildSearch(args: { query: string; items: FlippItem[]; storeNames: string[]; now: Date; offsetMin?: number }): SearchResult {
  const { query: typed, items, storeNames, now, offsetMin } = args;
  const query = correctQuery(typed, items.map((i) => i.name));
  const keys = new Set(storeNames.map(storeKey));
  const food = batchIsFood(items, query);
  const deals: Deal[] = [];
  for (const it of items) {
    if (!keys.has(storeKey(it.merchant)) || isWholesale(it.merchant)) continue;
    const tier = searchTier(it, query, { food });
    if (tier === 'mismatch') continue;
    const d: Deal = { ...toDeal(it, now, offsetMin, query), tier, kind: tier === 'derivative' ? OTHER_KIND : productType(it.name, query) };
    if (d.ends.ended || d.price.kind === 'none') continue;
    deals.push(d);
  }
  const kept = dedupeBanners(dedupeDeals(deals));
  const tierOfDeal = (d: Deal): Tier => d.tier ?? 'exact';
  const group = (...t: Tier[]) => kept.filter((d) => t.includes(tierOfDeal(d)));
  const main = rankDeals(group('exact', 'variant'));
  const lead = guardLead(main.deals);
  const combos = rankDeals(group('combo_ad')).deals;
  const others = rankDeals(group('derivative')).deals;
  const ranked = [...lead, ...combos, ...others];
  // Ads that list several products ("Raspberries or Blackberries 6 oz $2.50") are real prices for each of them:
  // they fill the top only when no single product matched, so "mango" is not empty when the only mango is in a combo.
  const pool = lead.length > 0 ? lead : combos;
  const top = pool.filter((d) => d.price.perUnit !== null).slice(0, TOP_N);
  const groups = new Map<string, StoreGroup>();
  for (const d of pool.filter((x) => !top.includes(x))) {
    const k = storeKey(d.item.merchant);
    const g = groups.get(k) ?? { store: d.item.merchant.trim(), deals: [] };
    if (g.deals.length < MORE_PER_STORE) g.deals.push(d);
    groups.set(k, g);
  }
  return { query: typed, ranked, top, more: [...groups.values()], comparedBy: main.by };
}
