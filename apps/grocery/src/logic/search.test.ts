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

  it('top 5: sized results first by unit price, then unsized ones by price', () => {
    const r = run([...names, 'Walmart']);
    expect(r.top.length).toBeLessThanOrEqual(5);
    expect(r.top.length).toBeGreaterThan(1);
    expect(r.comparedBy).toBe('unit');
    const sized = r.top.filter((d) => d.unit !== null);
    const firstUnsized = r.top.findIndex((d) => d.unit === null);
    if (firstUnsized >= 0) expect(r.top.slice(firstUnsized).every((d) => d.unit === null)).toBe(true);
    const vals = sized.map((d) => comparable(d.unit!).value);
    expect(vals).toEqual([...vals].sort((a, b) => a - b));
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
