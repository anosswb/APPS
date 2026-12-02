// Best deal per list item per store, best store, counts.
//  - Per store: the cheapest of that store's real matches. Cheapest by UNIT price when every priced candidate
//    has a known unit price in the same basis (per item or per ounce/pound), otherwise by price.
//  - Across stores: same rule on each store's winner. `comparedBy` says which rule was used so the UI can say
//    "size unknown, compared by price".
//  - Items with a price rank before price-less deals (BOGO, "$4 off"); a store with only those still counts as a deal.
//  - Deals with nothing readable ("none", case-only wholesale lines) and ads that already ended are ignored.
//  - Order: main product before side types and before multi-product titles; ads already running before ads that start
//    later; then by unit price. A deal without a size is not pushed behind a sized one for that reason alone: it gets an
//    estimate from the family's usual pack (eggs 12, milk a gallon) or from the other packs in the list (never shown as a
//    real unit price).
import { FlippItem, storeKey } from './flipp';
import { isMatch, productType, ProductType, Tier, titleInfo } from './match';
import { endsInfo, EndsInfo, notStarted, parsePrice, ParsedPrice } from './price';
import { comparable, defaultSize, parseSize, Size, unitPrice, UnitPrice } from './unit';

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
  /** Several products under one price ("A or B 6 oz. or C 1 lb."): the price may belong to another product. */
  multi?: boolean;
  /** The part of the title that holds the query words (set for multi-product titles). */
  segment?: string;
  /** Unit price from a typical pack when the name has no size ("est."). Used for ranking only. */
  estUnit?: UnitPrice | null;
  /** How well the name fits the query (Search tab): exact/variant can be #1, combo_ad and derivative come after. */
  tier?: Tier;
  /** Sister banners that run the same ad (Vons, Albertsons ...), when they were merged into this row. */
  alsoAt?: string[];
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

/** Restaurant Depot and the like sell by the case: not a shopper's price. */
export const isWholesale = (merchant: string): boolean => /restaurant depot/i.test(merchant);

export function toDeal(item: FlippItem, now: Date, offsetMin?: number, query?: string): Deal {
  // Only weekly-ad titles list several products; a store website product ("Large Eggs - 12ct - Good & Gather") is one.
  const info = query && item.merchantId !== null ? titleInfo(item.name, query) : null;
  const multi = !!info?.multi;
  let price = parsePrice(item);
  // In a multi-product title a per-lb price counts only when the matching part says pounds.
  if (multi && price.perLb && !/\b(lbs?|pounds?)\b/i.test(info!.segment)) price = { ...price, perLb: false };
  const size = parseSize(multi ? info!.segment : item.name, item.postPriceText);
  const unit = unitPrice(price.perUnit, size, price.perLb);
  const def = !unit && !multi && query ? defaultSize(query) : null;
  const deal: Deal = {
    item,
    price,
    size,
    unit,
    ends: endsInfo(item.validTo, now, offsetMin),
    upcoming: notStarted(item.validFrom, now),
  };
  if (multi) { deal.multi = true; deal.segment = info!.segment; }
  if (def) deal.estUnit = unitPrice(price.perUnit, def);
  return deal;
}

export interface Pick {
  deal: Deal | null;
  by: ComparedBy;
}

/** Main product 0, side types 1; a multi-product title counts one rank lower than a single product. */
const rankOf = (d: Deal): number => (d.kind?.rank ?? 0) + (d.multi ? 1 : 0);

/** A condition the shopper cannot just meet at the shelf: "when you buy 4", member price. */
const hardConditional = (d: Deal): boolean => d.price.conditions.some((c) => c === 'member price' || c.startsWith('when you buy'));

const packSize = (d: Deal, basis: 'ct' | 'oz'): number | null => (basis === 'ct' ? d.size.count : d.size.oz);

/**
 * Deals best first, and how they were compared. Main products (rank 0) come before side types (instant coffee);
 * priced deals come before price-less ones; ads already running come before ads that start later.
 * See the file header for the price rule.
 */
export function rankDeals(deals: Deal[]): { deals: Deal[]; by: ComparedBy } {
  if (deals.length === 0) return { deals: [], by: 'price' };
  const priced = deals.filter((d) => d.price.perUnit !== null);
  const unpriced = deals.filter((d) => d.price.perUnit === null);
  if (priced.length === 0) return { deals: [...deals].sort((a, b) => rankOf(a) - rankOf(b)), by: 'price' };

  const tie = (a: Deal, b: Deal) => (Date.parse(b.item.validTo ?? '') || 0) - (Date.parse(a.item.validTo ?? '') || 0);

  // Only compare like with like: the main type decides the rule and the basis.
  // When two or more main-type results share a size basis (per egg, per oz, per lb), those are ranked by
  // unit price first. One unknown size no longer switches everything to "by price" (18 eggs for $1.77 must beat 12 for $1.67).
  const top = Math.min(...priced.map(rankOf));
  const main = priced.filter((d) => rankOf(d) === top);
  const counts = new Map<string, number>();
  for (const d of main) if (d.unit) { const b = comparable(d.unit).basis; counts.set(b, (counts.get(b) ?? 0) + 1); }
  let basis: 'ct' | 'oz' = 'oz';
  let best = 0;
  for (const [b, n] of counts) if (n > best) { basis = b as 'ct' | 'oz'; best = n; }
  const byUnit = best >= 2;

  // The pack size of the others, for a deal that has no size and no family default.
  const sizes = main
    .filter((d) => d.unit && !d.price.perLb && comparable(d.unit).basis === basis)
    .map((d) => packSize(d, basis))
    .filter((n): n is number => n !== null && n > 0)
    .sort((a, b) => a - b);
  const median = sizes.length ? sizes[Math.floor(sizes.length / 2)] : null;

  /** Dollars per ct or per oz in the chosen basis: confirmed, else estimated from the family pack, else (when 2+ are confirmed) from the median pack. */
  const value = (d: Deal): number | null => {
    if (rankOf(d) !== top) return null;
    if (d.unit) return comparable(d.unit).basis === basis ? comparable(d.unit).value : null;
    if (d.estUnit && comparable(d.estUnit).basis === basis) return comparable(d.estUnit).value;
    if (byUnit && median && !d.price.perLb && d.price.perUnit! > 0) return d.price.perUnit! / median;
    return null;
  };
  const withValue = main.filter((d) => value(d) !== null).length;
  const useValue = byUnit || withValue >= 2;
  const inBasis = (d: Deal) => useValue && value(d) !== null;
  const metric = (d: Deal, both: boolean) => (both ? value(d)! : d.price.perUnit!);

  const sorted = [...priced].sort((a, b) => {
    if (rankOf(a) !== rankOf(b)) return rankOf(a) - rankOf(b);
    if (a.upcoming !== b.upcoming) return Number(a.upcoming) - Number(b.upcoming);
    const ia = inBasis(a), ib = inBasis(b);
    if (ia !== ib) return ia ? -1 : 1;
    return metric(a, ia && ib) - metric(b, ia && ib) || tie(a, b);
  });

  // A deal that needs "when you buy 4" or a member price is not #1 over an unconditional one that costs at most twice as much.
  const lead = sorted[0];
  if (hardConditional(lead)) {
    const j = sorted.findIndex((d, i) => {
      if (i === 0 || hardConditional(d) || rankOf(d) !== rankOf(lead) || d.upcoming !== lead.upcoming) return false;
      const both = inBasis(lead) && inBasis(d);
      return metric(d, both) <= 2 * metric(lead, both);
    });
    if (j > 0) sorted.unshift(...sorted.splice(j, 1));
  }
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
    if (isWholesale(it.merchant) || !isMatch(it, query)) continue;
    const d = { ...toDeal(it, now, offsetMin, query), kind: productType(it.name, query) };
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

// Sister banners run the same ad under another name (Vons, Albertsons and Pavilions; Ralphs and Food 4 Less).
const SISTERS: string[][] = [
  ['albertsons', 'vons', 'pavilions', 'safeway', 'randalls', 'tom thumb', 'acme markets', "shaw's", 'star market', 'jewel-osco', 'carrs', 'haggen'],
  ['kroger', "mariano's", 'ralphs', 'food 4 less', 'fred meyer', 'king soopers', "smith's", "fry's food stores", 'dillons', 'qfc', 'city market', 'pay less', "baker's", 'jay c food stores', "pick 'n save", 'metro market', 'harris teeter', 'ruler foods', 'foods co', 'gerbes'],
];
const sisterGroup = (merchant: string): number => SISTERS.findIndex((g) => g.includes(storeKey(merchant)));

/**
 * One row for an ad that sister banners share: same name + price + end date. The other banners are listed in `alsoAt`.
 * Different stores that merely sell a similar product are never merged.
 */
export function dedupeBanners(deals: Deal[]): Deal[] {
  const seen = new Map<string, number>();
  const out: Deal[] = [];
  for (const d of deals) {
    const g = sisterGroup(d.item.merchant);
    if (g < 0) { out.push(d); continue; }
    const name = d.item.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const key = [g, name, d.price.price ?? d.price.note ?? '', d.price.qty, d.item.validTo ?? ''].join('|');
    const at = seen.get(key);
    if (at === undefined) { seen.set(key, out.length); out.push(d); continue; }
    const kept = out[at];
    const also = new Set(kept.alsoAt ?? []);
    if (storeKey(d.item.merchant) !== storeKey(kept.item.merchant)) also.add(d.item.merchant.trim());
    out[at] = { ...kept, alsoAt: [...also] };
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
