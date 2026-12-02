// Best deal per list item per store, best store, counts.
//  - Per store: the cheapest of that store's real matches. Cheapest by UNIT price when every priced candidate
//    has a known unit price in the same basis (per item or per ounce/pound), otherwise by price.
//  - Across stores: same rule on each store's winner. `comparedBy` says which rule was used so the UI can say
//    "size unknown, compared by price".
//  - Items with a price rank before price-less deals (BOGO, "$4 off"); a store with only those still counts as a deal.
//  - Deals with nothing readable ("none") and ads that already ended are ignored.
import { FlippItem, storeKey } from './flipp';
import { isMatch, productType, ProductType } from './match';
import { endsInfo, EndsInfo, notStarted, parsePrice, ParsedPrice } from './price';
import { comparable, parseSize, Size, unitPrice, UnitPrice } from './unit';

export interface Deal {
  item: FlippItem;
  price: ParsedPrice;
  size: Size;
  unit: UnitPrice | null;
  ends: EndsInfo;
  /** The ad has not started yet. */
  upcoming: boolean;
  /** What kind of product this is for the query ("Ground", "Pods"); null when we have no types for the item. */
  kind?: ProductType | null;
}

export interface StoreRef {
  /** Name as Flipp writes it; compared with storeKey (trimmed, lower case). */
  name: string;
}

export type ComparedBy = 'unit' | 'price';

export interface StoreResult {
  store: string;
  deal: Deal | null;
  /** How many matching deals this store had before picking the best. */
  candidates: number;
  /** All of this store's matching deals, best first (the first one is `deal`). */
  deals: Deal[];
}

export interface ItemResult {
  query: string;
  perStore: StoreResult[];
  /** The winner across stores (null = no deal this week). */
  best: Deal | null;
  bestStore: string | null;
  comparedBy: ComparedBy;
  /** True when at least two stores have a priced deal and the rule used was price only (size unknown). */
  sizeUnknown: boolean;
}

export interface ListComparison {
  items: ItemResult[];
  /** List items with a deal, per store (key = store name as given in `stores`). */
  counts: Record<string, number>;
  /** Store with the most items on sale; ties go to more cheapest-picks, then name. Null if no deals at all. */
  bestStore: { store: string; count: number; total: number } | null;
}

export function toDeal(item: FlippItem, now: Date, offsetMin?: number): Deal {
  const price = parsePrice(item);
  const size = parseSize(item.name, item.postPriceText);
  return {
    item,
    price,
    size,
    unit: unitPrice(price.perUnit, size, price.perLb),
    ends: endsInfo(item.validTo, now, offsetMin),
    upcoming: notStarted(item.validFrom, now),
  };
}

export interface Pick {
  deal: Deal | null;
  by: ComparedBy;
}

const rankOf = (d: Deal): number => d.kind?.rank ?? 0;

/**
 * Deals best first, and how they were compared. Main products (rank 0) come before side types (instant coffee);
 * priced deals come before price-less ones. See the file header for the price rule.
 */
export function rankDeals(deals: Deal[]): { deals: Deal[]; by: ComparedBy } {
  if (deals.length === 0) return { deals: [], by: 'price' };
  const priced = deals.filter((d) => d.price.perUnit !== null);
  const unpriced = deals.filter((d) => d.price.perUnit === null);
  if (priced.length === 0) return { deals: [...deals].sort((a, b) => rankOf(a) - rankOf(b)), by: 'price' };

  const tie = (a: Deal, b: Deal) =>
    Number(a.upcoming) - Number(b.upcoming) || (Date.parse(b.item.validTo ?? '') || 0) - (Date.parse(a.item.validTo ?? '') || 0);

  // Only compare like with like: the main type decides the rule and the basis.
  const top = Math.min(...priced.map(rankOf));
  const main = priced.filter((d) => rankOf(d) === top);
  const allUnit = main.every((d) => d.unit !== null);
  const bases = new Set(main.map((d) => (d.unit ? comparable(d.unit).basis : '')));
  const byUnit = allUnit && bases.size === 1;
  const value = (d: Deal) => (byUnit ? comparable(d.unit!).value : d.price.perUnit!);
  const sorted = [...priced].sort((a, b) => rankOf(a) - rankOf(b) || (rankOf(a) === top ? value(a) - value(b) : a.price.perUnit! - b.price.perUnit!) || tie(a, b));
  return { deals: [...sorted, ...unpriced], by: byUnit ? 'unit' : 'price' };
}

/** Cheapest of a set of deals. */
export function pickBest(deals: Deal[]): Pick {
  const r = rankDeals(deals);
  return { deal: r.deals[0] ?? null, by: r.by };
}

/** Real deals for one query from the raw Flipp items. */
export function dealsFor(items: FlippItem[], query: string, now: Date, offsetMin?: number): Deal[] {
  const out: Deal[] = [];
  for (const it of items) {
    if (!isMatch(it, query)) continue;
    const d = { ...toDeal(it, now, offsetMin), kind: productType(it.name, query) };
    if (d.ends.ended) continue;
    if (d.price.kind === 'none') continue;
    out.push(d);
  }
  return dedupeDeals(out);
}

/**
 * The same deal often comes twice (a store has several flyers, or this week's and next week's ad).
 * Keep one per store + name + price: the one already running, else the first.
 */
export function dedupeDeals(deals: Deal[]): Deal[] {
  const seen = new Map<string, number>();
  const out: Deal[] = [];
  for (const d of deals) {
    const key = [storeKey(d.item.merchant), d.item.name.trim().toLowerCase(), d.price.price ?? d.price.note ?? '', d.price.qty].join('|');
    const at = seen.get(key);
    if (at === undefined) { seen.set(key, out.length); out.push(d); }
    else if (out[at].upcoming && !d.upcoming) out[at] = d;
  }
  return out;
}

export function compareList(args: {
  queries: string[];
  /** Raw Flipp items per query (as fetched for the ZIP). Missing query = no data = no deal. */
  results: Record<string, FlippItem[]>;
  stores: StoreRef[];
  now: Date;
  /** Minutes east of UTC; defaults to the phone's. Tests pass -300. */
  offsetMin?: number;
}): ListComparison {
  const { queries, results, stores, now, offsetMin } = args;
  const keys = stores.map((s) => storeKey(s.name));
  const counts: Record<string, number> = {};
  const wins: Record<string, number> = {};
  for (const s of stores) {
    counts[s.name] = 0;
    wins[s.name] = 0;
  }

  const items: ItemResult[] = queries.map((query) => {
    const all = dealsFor(results[query] ?? [], query, now, offsetMin);
    const perStore: StoreResult[] = stores.map((s, i) => {
      const mine = all.filter((d) => storeKey(d.item.merchant) === keys[i]);
      const ranked = rankDeals(mine).deals;
      return { store: s.name, deal: ranked[0] ?? null, candidates: mine.length, deals: ranked };
    });
    const winners = perStore.filter((r) => r.deal);
    const top = pickBest(winners.map((r) => r.deal!));
    const best = top.deal;
    const bestStore = best ? (winners.find((r) => r.deal === best)?.store ?? null) : null;
    for (const r of winners) counts[r.store] += 1;
    if (bestStore) wins[bestStore] += 1;
    const pricedStores = winners.filter((r) => r.deal!.price.perUnit !== null).length;
    return { query, perStore, best, bestStore, comparedBy: top.by, sizeUnknown: top.by === 'price' && pricedStores >= 2 };
  });

  const ranked = stores
    .map((s) => ({ store: s.name, count: counts[s.name], wins: wins[s.name] }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count || b.wins - a.wins || a.store.localeCompare(b.store));
  return {
    items,
    counts,
    bestStore: ranked.length ? { store: ranked[0].store, count: ranked[0].count, total: queries.length } : null,
  };
}
