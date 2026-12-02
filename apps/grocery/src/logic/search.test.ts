import { FlippItem } from './flipp';
import { matchesSearch } from './match';
import { comparable } from './unit';
import { buildSearch, isAdDeal } from './search';
import { fixtureResults, EASTERN, NOW } from './testdata';

const item = (o: Partial<FlippItem>): FlippItem => ({
  id: 1, merchant: 'Walmart', merchantId: null, name: '', currentPrice: null, originalPrice: null, prePriceText: null, postPriceText: null,
  saleStory: null, validFrom: null, validTo: null, imageUrl: null, logo: null, category: 'Food Items', ...o,
});

describe('matchesSearch', () => {
  it('multi-word brand query needs every word', () => {
    const q = 'durex condoms';
    expect(matchesSearch(item({ name: 'Durex Real Feel Condoms, 12 ct', category: null }), q)).toBe(true);
    expect(matchesSearch(item({ name: 'Durex Condom Extra Safe 10 ct', category: null }), q)).toBe(true);
    expect(matchesSearch(item({ name: 'Trojan Condoms 12 ct', category: null }), q)).toBe(false);
    expect(matchesSearch(item({ name: 'Durex Lubricant 4 oz', category: null }), q)).toBe(false);
  });
  it('non-food queries may match non-food items; food queries may not', () => {
    expect(matchesSearch(item({ name: 'Duracell AA Batteries 24 ct', category: null }), 'batteries')).toBe(true);
    expect(matchesSearch(item({ name: 'Paas Easter Egg Dye Kit', category: null }), 'eggs')).toBe(false);
  });
  it('keeps the food rules for food (no egg noodles for eggs)', () => {
    expect(matchesSearch(item({ name: 'Large Eggs 12 ct' }), 'eggs')).toBe(true);
    expect(matchesSearch(item({ name: 'Egg Noodles 12 oz' }), 'eggs')).toBe(false);
  });
});

describe('buildSearch', () => {
  const flipp = fixtureResults().eggs;
  const names = [...new Set(flipp.map((i) => i.merchant.trim()))];
  const walmart = [
    item({ name: 'Demo Large White Eggs, 18 Count', currentPrice: 3.48 }),
    item({ name: 'Demo Brown Eggs 12 ct', currentPrice: 4.98 }),
  ];
  const run = (stores: string[]) => buildSearch({ query: 'eggs', items: [...flipp, ...walmart], storeNames: stores, now: NOW, offsetMin: EASTERN });

  it('top 5: ordered by unit price; an unsized deal is placed by its estimate (eggs = 12), not pushed behind every sized one', () => {
    const r = run([...names, 'Walmart']);
    expect(r.top.length).toBeLessThanOrEqual(5);
    expect(r.top.length).toBeGreaterThan(1);
    expect(r.comparedBy).toBe('unit');
    const sized = r.top.filter((d) => d.unit !== null);
    // Was: every unsized deal after every sized one. The audit (RC6) shows that hides cheap deals behind dear packs.
    expect(r.top.some((d) => d.unit === null && d.estUnit)).toBe(true);
    // The #1 guard may push a unit price far below the others (under 35% of their median) to the end of the group.
    const vals = sized.map((d) => comparable(d.unit!).value);
    const rest = vals.slice(0, -1);
    expect(rest).toEqual([...rest].sort((a, b) => a - b));
  });
  it('18 eggs for $1.77 beats 12 eggs for $1.67 although one store has no size', () => {
    const wm = [item({ name: 'Great Value Cage-Free Large White Eggs, 12 Count', currentPrice: 1.67 })];
    const r = buildSearch({ query: 'eggs', items: [...flipp, ...wm], storeNames: [...names, 'Walmart'], now: NOW, offsetMin: EASTERN });
    expect(r.top[0].item.name).toBe('18 ct Kroger Eggs');
  });
  it('with only sized results the ranking is per egg', () => {
    const r = buildSearch({ query: 'eggs', items: walmart, storeNames: ['Walmart'], now: NOW, offsetMin: EASTERN });
    expect(r.comparedBy).toBe('unit');
    expect(r.top[0].item.name).toContain('18 Count'); // 3.48 / 18 = $0.193 per egg beats 4.98 / 12
  });
  it('uses the chosen stores only', () => {
    const r = run(['Walmart']);
    expect(r.ranked.every((d) => d.item.merchant === 'Walmart')).toBe(true);
  });
  it('"more" holds the rest, grouped by store, and nothing from the top 5', () => {
    const r = run([...names, 'Walmart']);
    const shown = new Set(r.top);
    for (const g of r.more) for (const d of g.deals) expect(shown.has(d)).toBe(false);
  });
  it('only weekly-ad items are deals; Walmart is a regular price', () => {
    const r = run([...names, 'Walmart']);
    const w = r.ranked.find((d) => d.item.merchant === 'Walmart')!;
    expect(isAdDeal(w)).toBe(false);
    const f = r.ranked.find((d) => d.item.merchant !== 'Walmart');
    if (f) expect(isAdDeal(f)).toBe(true);
  });
  it('nothing found gives an empty result', () => {
    const r = buildSearch({ query: 'durex condoms', items: flipp, storeNames: names, now: NOW, offsetMin: EASTERN });
    expect(r.top).toEqual([]);
    expect(r.more).toEqual([]);
  });
});

// ---- Search audit (2 Dec 2026) ----
describe('buildSearch after the audit', () => {
  const kr = (o: Partial<FlippItem>) => item({ merchant: 'Kroger', merchantId: 1, validFrom: '2026-11-25T05:00:00+00:00', validTo: '2026-12-09T04:59:59+00:00', ...o });
  const run = (q: string, items: FlippItem[]) => buildSearch({ query: q, items, storeNames: [...new Set(items.map((i) => i.merchant))], now: NOW, offsetMin: EASTERN });

  it('case-only Restaurant Depot lines never show', () => {
    const r = run('butter', [
      item({ merchant: 'Restaurant Depot', merchantId: 9, name: 'Old World Salted or Unsalted Grade A butter', currentPrice: 1.99, postPriceText: 'LB', saleStory: 'CASE ONLY' }),
      item({ merchant: 'Restaurant Depot', merchantId: 9, name: 'Land O Lakes Butter', currentPrice: 3 }),
      kr({ name: 'Kroger Butter Sticks', currentPrice: 3.49 }),
    ]);
    expect(r.ranked.map((d) => d.item.merchant)).toEqual(['Kroger']);
  });
  it('sister banners with the same ad are one entry in the top', () => {
    const ad = { name: 'Fresh Bulk Boneless Skinless Chicken Breasts', currentPrice: 1.99, postPriceText: 'lb' };
    const r = run('chicken breast', [kr({ id: 1, merchant: 'Vons', ...ad }), kr({ id: 2, merchant: 'Albertsons', ...ad })]);
    expect(r.top).toHaveLength(1);
    expect(r.top[0].alsoAt).toHaveLength(1);
  });
  it('the Dollar General "INSTANTLY SAVE" saving is not a price', () => {
    const r = run('oil', [
      kr({ merchant: 'Dollar General', name: 'Castrol® High Mileage Motor Oil 5W-20 qt.', category: 'Vehicle Parts & Accessories', currentPrice: 1.95, prePriceText: 'INSTANTLY SAVE' }),
      kr({ merchant: 'Kroger', name: 'Kroger Canola Oil 48 oz.', currentPrice: 3.99 }),
    ]);
    expect(r.top.map((d) => d.item.name)).toEqual(['Kroger Canola Oil 48 oz.']);
  });
  it('fresh oranges first; juice and chicken left out; mandarins kept', () => {
    const r = run('oranges', [
      kr({ name: 'Tropicana Orange Juice 52 oz.', currentPrice: 2.99 }),
      kr({ name: 'Orange Chicken Bowl', currentPrice: 3 }),
      kr({ name: 'Cuties California Seedless Mandarins 3 lb.', currentPrice: 3.99 }),
      kr({ name: 'California Navel Oranges 4 lb.', currentPrice: 4.99 }),
    ]);
    expect(r.top.map((d) => d.item.name).sort()).toEqual(['California Navel Oranges 4 lb.', 'Cuties California Seedless Mandarins 3 lb.']);
    expect(r.top[0].item.name).toBe('California Navel Oranges 4 lb.'); // $0.078 / oz against $0.083 for the mandarins: both are main products, ranked together
  });
});

describe('store website names with dashes', () => {
  it('are one product, not a multi-product ad', () => {
    const base = { merchantId: null, prePriceText: null, postPriceText: null, saleStory: null, validFrom: null, validTo: null, imageUrl: null, logo: null, originalPrice: null, category: 'Food Items' };
    const items = [
      { ...base, id: -1, merchant: 'Target', name: 'Grade A Large Eggs - 12ct/1dz - Good & Gather', currentPrice: 1.79 },
      { ...base, id: -2, merchant: 'Kroger', name: 'Kroger Grade A Jumbo White Eggs 12 ct', currentPrice: 2.19 },
    ];
    const r = buildSearch({ query: 'eggs', items, storeNames: ['Target', 'Kroger'], now: new Date('2026-12-02T17:00:00Z'), offsetMin: -300 });
    expect(r.top[0].item.merchant).toBe('Target');
    expect(r.top[0].multi).toBeFalsy();
  });
});

describe('the #1 guard', () => {
  it('keeps a real sale first even when premium items make the overall median high', () => {
    const base = { merchantId: 1, prePriceText: null, postPriceText: null, saleStory: null, validFrom: null, validTo: null, imageUrl: null, logo: null, originalPrice: null, category: 'Food Items' };
    const mk = (id: number, merchant: string, name: string, price: number) => ({ ...base, id, merchant, name, currentPrice: price });
    const items = [
      mk(1, 'Kroger', '18 ct Kroger Eggs', 1.77),
      mk(2, 'Walmart', 'Great Value Large White Eggs, 12 Count', 1.67),
      mk(3, 'Target', 'Large Eggs 12 ct', 1.79),
      mk(4, 'Walmart', 'Pasture Raised Large Brown Eggs, 12 Count', 5.12),
      mk(5, 'Walmart', 'Organic Large Brown Eggs, 12 Count', 4.98),
      mk(6, 'Kroger', 'Free Range Organic Eggs 12 ct', 5.49),
      mk(7, 'Target', 'Pasture Raised Eggs 12 ct', 6.29),
    ];
    const r = buildSearch({ query: 'eggs', items, storeNames: ['Kroger', 'Walmart', 'Target'], now: new Date('2026-12-02T17:00:00Z'), offsetMin: -300 });
    expect(r.top[0].item.name).toBe('18 ct Kroger Eggs');
  });
});
