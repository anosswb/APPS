import { compareList, dealsFor, dedupeBanners, pickBest, rankDeals, toDeal } from './compare';
import { productType } from './match';
import { FlippItem } from './flipp';
import { EASTERN, fixtureItems, fixtureResults, NOW, NOW_DEC1 } from './testdata';

const mk = (o: Partial<FlippItem>): FlippItem => ({
  id: 1, merchant: 'A', merchantId: 1, name: 'Eggs', currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null,
  saleStory: null, validFrom: null, validTo: '2026-12-09T04:59:59+00:00', imageUrl: null, category: 'Food Items', ...o,
});
const deal = (o: Partial<FlippItem>) => toDeal(mk(o), NOW, EASTERN);

describe('pickBest', () => {
  it('cheapest by unit price when sizes are known', () => {
    const small = deal({ name: 'Eggs 6 ct', currentPrice: 1.5 }); // 0.25 each
    const big = deal({ name: 'Eggs 18 ct', currentPrice: 3 }); // 0.167 each
    expect(pickBest([small, big])).toMatchObject({ deal: big, by: 'unit' });
  });
  it('cheapest by price when one size is unknown', () => {
    const a = deal({ name: 'Eggs', currentPrice: 2 });
    const b = deal({ name: 'Eggs 18 ct', currentPrice: 3 });
    expect(pickBest([a, b])).toMatchObject({ deal: a, by: 'price' });
  });
  it('per lb and per oz are compared in one basis', () => {
    const lb = deal({ name: 'Chicken', currentPrice: 1.99, postPriceText: 'lb' });
    const oz = deal({ name: 'Chicken 32 oz', currentPrice: 4 }); // 2.00/lb
    expect(pickBest([oz, lb]).deal).toBe(lb);
  });
  it('count vs weight cannot be compared: falls back to price', () => {
    const ct = deal({ name: 'Cookies 12 ct', currentPrice: 3 });
    const oz = deal({ name: 'Cookies 10 oz', currentPrice: 2 });
    expect(pickBest([ct, oz])).toMatchObject({ deal: oz, by: 'price' });
  });
  it('multi-buy uses the price of one', () => {
    const multi = deal({ currentPrice: 5, prePriceText: '2/', name: 'Butter' });
    const single = deal({ currentPrice: 2.9, name: 'Butter' });
    expect(pickBest([single, multi]).deal).toBe(multi);
  });
  it('priced deals come before BOGO; only BOGO still returns it', () => {
    const bogo = deal({ currentPrice: null, prePriceText: 'Buy 1 Get 1 FREE*' });
    const priced = deal({ currentPrice: 9 });
    expect(pickBest([bogo, priced]).deal).toBe(priced);
    expect(pickBest([bogo]).deal).toBe(bogo);
    expect(pickBest([]).deal).toBeNull();
  });
  it('the same price twice: the one running longer wins', () => {
    const w1 = deal({ validTo: '2026-12-03T04:59:59+00:00' });
    const w2 = deal({ validTo: '2026-12-09T04:59:59+00:00' });
    expect(pickBest([w1, w2]).deal).toBe(w2);
  });
});

describe('dealsFor', () => {
  it('drops noise, ended ads and deals with nothing readable', () => {
    const items = [
      mk({ name: 'Bread', validTo: '2026-12-02T04:59:59+00:00' }), // ended
      mk({ name: 'Bread', currentPrice: null }), // none
      mk({ name: 'Spring Water' }),
      mk({ name: 'Bread' }),
    ];
    expect(dealsFor(items, 'bread', NOW, EASTERN)).toHaveLength(1);
  });
});

describe('compareList on the real samples (ZIP 45202, Tue 1 Dec 2026)', () => {
  const stores = [{ name: 'Kroger' }, { name: 'Meijer' }, { name: 'Publix' }, { name: 'Ruler Foods' }, { name: 'Costco' }];
  const out = compareList({ queries: ['eggs', 'milk', 'bread', 'coffee', 'bananas'], results: fixtureResults(), stores, now: NOW_DEC1, offsetMin: EASTERN });

  it('eggs on Tue 1 Dec: the Kroger ad starts Wed, so the ad already running (Ruler) comes first', () => {
    // Was: Kroger won on Dec 1 although its ad had not started. The audit (R6) says a running deal comes before an upcoming one.
    expect(out.items[0].bestStore).toBe('Ruler Foods');
    expect(out.items[0].best?.upcoming).toBe(false);
    expect(out.items[0].perStore.find((r) => r.store === 'Publix')?.deal?.price.kind).toBe('bogo');
  });
  it('eggs: Kroger 18 ct at 1.77 wins on unit price (Wed 2 Dec, its ad is running)', () => {
    const wed = compareList({ queries: ['eggs', 'milk', 'bread', 'coffee', 'bananas'], results: fixtureResults(), stores, now: NOW, offsetMin: EASTERN });
    const eggs = wed.items[0];
    expect(eggs.bestStore).toBe('Kroger');
    expect(eggs.best?.unit?.per).toBe('ct');
    expect(eggs.comparedBy).toBe('price'); // Meijer and Ruler eggs have no size, so unit price is not used
    expect(eggs.sizeUnknown).toBe(true);
    expect(eggs.perStore.find((r) => r.store === 'Kroger')?.candidates).toBe(1); // the duplicate row is removed by dedupeDeals
    expect(eggs.perStore.find((r) => r.store === 'Costco')?.deal).toBeNull();
  });
  it('milk: Kroger Milk 1.59 is the only real deal besides Ruler', () => {
    const milk = out.items[1];
    expect(milk.perStore.filter((r) => r.deal).map((r) => r.store).sort()).toEqual(['Kroger', 'Ruler Foods']);
    expect(milk.bestStore).toBe('Kroger');
  });
  it('bananas: no deal at all', () => {
    expect(out.items[4]).toMatchObject({ best: null, bestStore: null });
  });
  it('counts and best store', () => {
    expect(out.counts.Costco).toBe(1); // Folgers coffee
    expect(out.counts.Kroger).toBe(4); // eggs, milk, bread, coffee
    expect(out.bestStore).toEqual({ store: 'Kroger', count: 4, total: 5 });
  });
  it('matches the store by name, trimmed, so "Costco " works', () => {
    expect(fixtureItems('coffee').some((i) => i.merchant === 'Costco ')).toBe(true);
    expect(out.items[3].perStore.find((r) => r.store === 'Costco')?.deal?.item.name).toContain('Folgers');
  });
  it('the day of capture (Dec 1): the ads that end that night are "ends today"', () => {
    const o = compareList({ queries: ['milk'], results: fixtureResults(), stores: [{ name: 'Kroger' }], now: NOW_DEC1, offsetMin: EASTERN });
    expect(o.items[0].best?.ends.today).toBe(true);
  });
  it('no stores or no data gives no best store', () => {
    expect(compareList({ queries: ['eggs'], results: {}, stores, now: NOW }).bestStore).toBeNull();
    expect(compareList({ queries: [], results: {}, stores: [], now: NOW }).items).toEqual([]);
  });
});

describe('dealsFor de-duplication', () => {
  it('keeps one Kroger eggs deal although Flipp sends it from two flyers', () => {
    const deals = dealsFor(fixtureItems('eggs'), 'eggs', NOW, EASTERN);
    const kroger = deals.filter((d) => d.item.merchant.trim() === 'Kroger' && d.item.name === '18 ct Kroger Eggs');
    expect(kroger).toHaveLength(1);
  });
  it('keeps one Kroger milk deal', () => {
    const deals = dealsFor(fixtureItems('milk'), 'milk', NOW_DEC1, EASTERN);
    expect(deals.filter((d) => d.item.name === 'Kroger Milk')).toHaveLength(1);
  });
});

describe('coffee on the real samples', () => {
  const stores = [{ name: 'Kroger' }, { name: 'Meijer' }, { name: 'Publix' }, { name: 'Fresh Thyme Market' }, { name: 'Target' }, { name: 'Family Dollar' }];
  const out = compareList({ queries: ['coffee'], results: fixtureResults(), stores, now: NOW_DEC1, offsetMin: EASTERN });
  const coffee = out.items[0];
  it('the best coffee deal is never a cold brew or iced coffee cup', () => {
    expect(coffee.best?.item.name).not.toMatch(/iced|cold brew/i);
    for (const r of coffee.perStore) for (const d of r.deals) expect(d.item.name).not.toMatch(/iced|cold brew|kahlua/i);
  });
  it('stores with only a cold brew have no coffee deal', () => {
    expect(coffee.perStore.find((r) => r.store === 'Fresh Thyme Market')?.deal?.item.name).toBe('Ferris Seasonal Ground Coffee');
    expect(coffee.perStore.find((r) => r.store === 'Target')?.deal).toBeNull();
  });
  it('keeps every matching deal of a store, best first, and the first is the store deal', () => {
    const meijer = coffee.perStore.find((r) => r.store === 'Meijer')!;
    expect(meijer.deals.length).toBe(meijer.candidates);
    expect(meijer.deals.length).toBeGreaterThan(1);
    expect(meijer.deals[0]).toBe(meijer.deal);
  });
  it('each deal knows its type', () => {
    const kroger = coffee.perStore.find((r) => r.store === 'Kroger')!;
    expect(kroger.deals.find((d) => d.item.name === 'Kroger Coffee Pods')?.kind?.label).toBe('Pods');
  });
  it('a side type (instant) never beats the main type', () => {
    const inst = (id: number, price: number) => ({ ...deal({ id, name: 'Instant Coffee 8 oz', currentPrice: price }), kind: { id: 'instant', label: 'Instant', rank: 1 } });
    const ground = { ...deal({ id: 9, name: 'Ground Coffee 12 oz', currentPrice: 9 }), kind: { id: 'ground', label: 'Ground', rank: 0 } };
    expect(pickBest([inst(1, 2), ground]).deal).toBe(ground);
    expect(rankDeals([inst(1, 2), ground]).deals[0]).toBe(ground);
  });
});

// ---- Search audit (2 Dec 2026): R6 ranking ----
const live = (o: Partial<FlippItem>, query?: string) => {
  const it = mk({ validFrom: '2026-11-25T05:00:00+00:00', ...o });
  const d = toDeal(it, NOW, EASTERN, query);
  return query ? { ...d, kind: productType(it.name, query) } : d;
};

describe('R6 ranking', () => {
  it('a deal that is running comes before one that starts later, even when the later one is cheaper', () => {
    const later = live({ name: 'Navel Oranges', currentPrice: 0.5, postPriceText: 'lb', validFrom: '2026-12-03T05:00:00+00:00' });
    const now = live({ name: 'Navel Oranges', currentPrice: 0.69, postPriceText: 'lb' });
    expect(later.upcoming).toBe(true);
    expect(rankDeals([later, now]).deals[0]).toBe(now);
    expect(pickBest([later, now]).deal).toBe(now);
  });
  it('an upcoming deal is still listed after the running ones', () => {
    const later = live({ name: 'Navel Oranges', currentPrice: 0.5, postPriceText: 'lb', validFrom: '2026-12-03T05:00:00+00:00' });
    const now = live({ name: 'Navel Oranges', currentPrice: 0.69, postPriceText: 'lb' });
    expect(rankDeals([later, now]).deals).toEqual([now, later]);
  });
  it('a priced deal without a size is placed by the usual pack (eggs 12), not behind every sized deal', () => {
    const vital = live({ name: 'Vital Farms Pasture-Raised Eggs Dozen', currentPrice: 5.99 }, 'eggs'); // dozen: 12 ct, $0.50 each
    const brown = live({ name: 'Large Brown Eggs', currentPrice: 2.79, postPriceText: 'Ea.' }, 'eggs'); // est. 12 ct, $0.23 each
    const kroger = live({ name: 'Kroger Cage Free Eggs', currentPrice: 1.77 }, 'eggs'); // est. 12 ct
    expect(vital.unit).not.toBeNull();
    expect(brown.unit).toBeNull();
    expect(brown.estUnit?.per).toBe('ct');
    expect(rankDeals([vital, brown, kroger]).deals).toEqual([kroger, brown, vital]);
  });
  it('an estimate never shows up as a real unit price', () => {
    const d = live({ name: 'Large Brown Eggs', currentPrice: 2.79 }, 'eggs');
    expect(d.unit).toBeNull();
    expect(d.estUnit?.value).toBeCloseTo(0.2325, 3);
  });
  it('without a family pack, an unsized deal is compared with the median pack of the sized ones (two sized needed)', () => {
    const big1 = live({ name: 'Zapp 36 ct variety chips', currentPrice: 13.69 });
    const big2 = live({ name: 'Boulder Canyon chips 36 ct', currentPrice: 15.49 });
    const cheap = live({ name: 'Pringles', currentPrice: 1.75 });
    const r = rankDeals([big1, big2, cheap]);
    expect(r.by).toBe('unit');
    expect(r.deals[0]).toBe(cheap);
  });
  it('one sized deal and one unsized: still by price, as before', () => {
    const a = live({ name: 'Chips', currentPrice: 2 });
    const b = live({ name: 'Chips 36 ct', currentPrice: 13 });
    expect(rankDeals([b, a])).toMatchObject({ by: 'price' });
    expect(rankDeals([b, a]).deals[0]).toBe(a);
  });
  it('a multi-product title never beats a single product', () => {
    const multi = live({ name: 'Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb.', currentPrice: 0.69 }, 'oranges');
    const single = live({ name: 'California Navel Oranges 4 lb.', currentPrice: 2.69 }, 'oranges');
    expect(multi.multi).toBe(true);
    expect(multi.segment).toBe('Navel Oranges 1 lb.');
    expect(rankDeals([multi, single]).deals[0]).toBe(single);
  });
  it('multi-product titles take size and per-lb only from the matching part', () => {
    const apples = live({ name: 'Red Mangos, Washington Granny Smith Apples, D\'Aligot Potatoes, Red Grapefruit', currentPrice: 0.99, postPriceText: 'lb' }, 'apples');
    expect(apples.multi).toBe(true);
    expect(apples.unit).toBeNull(); // was $0.062 / oz
    const yogurt = live({ name: 'Los Altos Cheese, 16 oz., Chobani Yogurt 4 Pk.', currentPrice: 3.99 }, 'yogurt');
    expect(yogurt.multi).toBe(true);
    expect(yogurt.size).toEqual({ count: 4, oz: null }); // not the 16 oz of the cheese
  });
  it('a "when you buy N" deal is not #1 over an unconditional one that costs at most twice as much', () => {
    const cond = live({ name: 'Large Eggs 12 ct', currentPrice: 0.75, postPriceText: 'When you buy 3' });
    const plain = live({ name: 'Large Eggs 12 ct', currentPrice: 1.2 });
    const dear = live({ name: 'Large Eggs 12 ct', currentPrice: 2.5 });
    expect(cond.price.conditions).toEqual(['when you buy 3']);
    expect(rankDeals([cond, dear, plain]).deals[0]).toBe(plain);
    expect(rankDeals([cond, dear]).deals[0]).toBe(cond); // dear costs more than twice: the conditional deal may lead
  });
  it('wholesale lines are dropped from list results too', () => {
    const rd = mk({ merchant: 'Restaurant Depot', name: 'Old World Salted or Unsalted Grade A butter', currentPrice: 1.99, postPriceText: 'LB', saleStory: 'CASE ONLY' });
    const rd2 = mk({ merchant: 'Restaurant Depot', name: 'Kroger Butter', currentPrice: 3 });
    expect(dealsFor([rd, rd2], 'butter', NOW, EASTERN)).toEqual([]);
  });
});

describe('R6 banner twins', () => {
  const chicken = (merchant: string, id: number, o: Partial<FlippItem> = {}) =>
    toDeal(mk({ id, merchant, name: 'Fresh Bulk Boneless Skinless Chicken Breasts', currentPrice: 1.99, postPriceText: 'lb', ...o }), NOW, EASTERN);
  it('the same ad at Vons and Albertsons is one row that lists the other banner', () => {
    const r = dedupeBanners([chicken('Vons', 1), chicken('Albertsons', 2)]);
    expect(r).toHaveLength(1);
    expect(r[0].item.merchant).toBe('Vons');
    expect(r[0].alsoAt).toEqual(['Albertsons']);
  });
  it('different price, different end date, or stores that are not sisters stay apart', () => {
    expect(dedupeBanners([chicken('Vons', 1), chicken('Albertsons', 2, { currentPrice: 2.19 })])).toHaveLength(2);
    expect(dedupeBanners([chicken('Vons', 1), chicken('Albertsons', 2, { validTo: '2026-12-16T04:59:59+00:00' })])).toHaveLength(2);
    expect(dedupeBanners([chicken('ALDI', 1), chicken('Meijer', 2)])).toHaveLength(2);
    expect(dedupeBanners([chicken('Kroger', 1), chicken('Ralphs', 2), chicken('Food 4 Less', 3)])).toHaveLength(1);
  });
});
