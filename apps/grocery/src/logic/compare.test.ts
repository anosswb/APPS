import { compareList, dealsFor, pickBest, rankDeals, toDeal } from './compare';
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

  it('eggs: Kroger 18 ct at 1.77 wins on unit price', () => {
    const eggs = out.items[0];
    expect(eggs.bestStore).toBe('Kroger');
    expect(eggs.best?.unit?.per).toBe('ct');
    expect(eggs.comparedBy).toBe('price'); // Meijer and Ruler eggs have no size, so unit price is not used
    expect(eggs.sizeUnknown).toBe(true);
    expect(eggs.perStore.find((r) => r.store === 'Kroger')?.candidates).toBe(1); // the duplicate row is removed by dedupeDeals
    expect(eggs.perStore.find((r) => r.store === 'Publix')?.deal?.price.kind).toBe('bogo');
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
