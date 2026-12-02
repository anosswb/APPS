// Search results with the head noun rule, on real Flipp answers (2 Dec 2026, trimmed) and on small made-up lists.
import { FlippItem, parseItems } from './flipp';
import { buildSearch, SearchResult } from './search';

/* eslint-disable @typescript-eslint/no-require-imports */
const FIX = ['90001-honey', '45202-honey', '60601-honey', '60601-ham', '90001-syrup', '60601-syrup', '90001-ranch', '90001-ice', '60601-ice', '90001-cake',
  '90001-peanuts', '60601-coffee_creamer', '45202-chicken_thighs', '60601-turkey', '90001-mango', '90001-sausage', '60601-cinnamon', '90001-almonds'];
const raw: Record<string, unknown> = {};
for (const k of FIX) raw[k] = require(`./fixtures/audit/${k}.json`);

const NOW = new Date('2026-12-02T17:00:00Z');
const run = (key: string): SearchResult => {
  const items = parseItems(raw[key]);
  const query = key.split('-')[1].replace(/_/g, ' ');
  return buildSearch({ query, items, storeNames: [...new Set(items.map((i) => i.merchant.trim()))], now: NOW, offsetMin: -300 });
};
const topNames = (r: SearchResult) => r.top.map((d) => d.item.name);

describe('every fixture', () => {
  it.each(FIX)('%s: top holds exact/variant results (combo ads only when there are none), never Other products', (key) => {
    const r = run(key);
    const single = r.ranked.some((d) => d.tier === 'exact' || d.tier === 'variant');
    expect(r.top.every((d) => (single ? d.tier === 'exact' || d.tier === 'variant' : d.tier === 'combo_ad'))).toBe(true);
    const order = r.ranked.map((d) => d.tier);
    const firstLate = order.findIndex((t) => t === 'combo_ad' || t === 'derivative');
    if (firstLate >= 0) expect(order.slice(firstLate).some((t) => t === 'exact' || t === 'variant')).toBe(false);
    const lastCombo = order.lastIndexOf('combo_ad');
    const firstDeriv = order.indexOf('derivative');
    if (lastCombo >= 0 && firstDeriv >= 0) expect(lastCombo).toBeLessThan(firstDeriv);
    for (const d of r.ranked) if (d.tier === 'derivative') expect(d.kind).toMatchObject({ id: 'other', label: 'Other products' });
  });
});

describe('new queries of 2 Dec 2026', () => {
  it('honey (90001): honey first; ham, cereal and potatoes are Other products', () => {
    const r = run('90001-honey');
    expect(topNames(r).sort()).toEqual(['Manukora Mānuka Raw Honey 600+ MGO', 'Wild Spoon Multi Flower Honey']);
    const others = r.ranked.filter((d) => d.kind?.id === 'other').map((d) => d.item.name);
    expect(others.some((n) => /bunches of oats/i.test(n))).toBe(true);
    expect(topNames(r).some((n) => /ham|bunches|potato|roasted/i.test(n))).toBe(false);
  });
  it('honey (45202, 60601): only honey in top', () => {
    for (const k of ['45202-honey', '60601-honey']) {
      const r = run(k);
      expect(r.top.length).toBeGreaterThan(0);
      expect(topNames(r).every((n) => /honey/i.test(n) && !/roasted|smoked|bunches|cereal/i.test(n))).toBe(true);
    }
  });
  it('ice: no ice cream in top; cake: no rice cakes; ranch: dressing is ranch, meat sticks are not', () => {
    expect(topNames(run('60601-ice')).some((n) => /ice cream/i.test(n))).toBe(false);
    expect(topNames(run('90001-cake')).some((n) => /rice cake/i.test(n))).toBe(false);
    expect(topNames(run('90001-ranch')).some((n) => /ranch (exotic|ground|beef)|meat/i.test(n))).toBe(false);
  });
  it('cinnamon: rolls are Other products; mango with only combo ads: the combo ads fill the top, never Other products', () => {
    expect(topNames(run('60601-cinnamon')).some((n) => /rolls/i.test(n))).toBe(false);
    const r = run('90001-mango');
    expect(r.top.length).toBeGreaterThan(0);
    expect(r.top.every((d) => d.tier === 'combo_ad')).toBe(true);
  });
  it('turkey, chicken thighs, coffee creamer, peanuts: the product itself', () => {
    expect(topNames(run('60601-turkey')).every((n) => /turkey/i.test(n))).toBe(true);
    expect(topNames(run('45202-chicken_thighs')).every((n) => /thigh/i.test(n))).toBe(true);
    expect(topNames(run('60601-coffee_creamer')).every((n) => /creamer/i.test(n))).toBe(true);
    expect(topNames(run('90001-peanuts')).every((n) => /peanut/i.test(n))).toBe(true);
  });
});

const item = (over: Partial<FlippItem>): FlippItem => ({
  id: 1, merchant: 'Ralphs', merchantId: 7, name: '', currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null,
  saleStory: null, validFrom: null, validTo: null, imageUrl: null, category: 'Food Items', ...over,
});
const search = (query: string, items: FlippItem[]) => buildSearch({ query, items, storeNames: [...new Set(items.map((i) => i.merchant))], now: NOW, offsetMin: -300 });

describe('the owner phone test, ZIP 90001, "honey"', () => {
  const items = [
    item({ name: 'Ruby or Honey Gold Bite-Size Potatoes', currentPrice: 0.99, merchant: 'A' }),
    item({ name: 'Honey Smoked Ham', currentPrice: 3.99, merchant: 'B' }),
    item({ name: 'Wild Spoon Multi Flower Honey', currentPrice: 6.99, merchant: 'C' }),
    item({ name: 'Post Honey Bunches of Oats', currentPrice: 2.49, merchant: 'D' }),
  ];
  it('only the honey is "Cheapest"; the rest are Other products after it', () => {
    const r = search('honey', items);
    expect(topNames(r)).toEqual(['Wild Spoon Multi Flower Honey']);
    expect(r.ranked.map((d) => d.item.name)[0]).toBe('Wild Spoon Multi Flower Honey');
    expect(r.ranked.slice(1).every((d) => d.kind?.label === 'Other products')).toBe(true);
  });
  it('no honey at all: top is empty, nothing is called Cheapest', () => {
    const r = search('honey', items.filter((i) => !/Wild Spoon/.test(i.name)));
    expect(r.top).toEqual([]);
    expect(r.ranked).toHaveLength(3);
    expect(r.ranked.every((d) => d.kind?.id === 'other')).toBe(true);
  });
  it('store websites follow the same rule', () => {
    const web = { merchantId: null, merchant: 'Walmart' };
    const r = search('honey', [
      item({ ...web, name: 'Great Value Honey Roasted Peanuts', currentPrice: 2.5 }),
      item({ ...web, name: 'Great Value Pure Clover Honey, 12 oz', currentPrice: 4.5 }),
    ]);
    expect(topNames(r)).toEqual(['Great Value Pure Clover Honey, 12 oz']);
    expect(r.ranked[1].kind?.id).toBe('other');
  });
});

describe('#1 guard: a unit price far below the others is not #1', () => {
  const eggs = (name: string, price: number, merchant: string) => item({ name, currentPrice: price, merchant });
  it('0.50 for 12 eggs next to 3.00-3.50 packs goes behind the other exact results', () => {
    const r = search('eggs', [
      eggs('Kroger Large Eggs 12 ct', 0.5, 'Kroger'),
      eggs('Large Eggs 12 ct', 3, 'Ralphs'),
      eggs('Grade A Large Eggs 12 ct', 3.2, 'Vons'),
      eggs('Cage Free Large Eggs 12 ct', 3.5, 'Target'),
    ]);
    expect(r.top[0].item.currentPrice).toBe(3);
    expect(r.ranked.map((d) => d.item.currentPrice)).toEqual([3, 3.2, 3.5, 0.5]);
  });
  it('a normal spread keeps the cheapest first', () => {
    const r = search('eggs', [eggs('Large Eggs 12 ct', 2.5, 'Kroger'), eggs('Large Eggs 12 ct', 3, 'Ralphs'), eggs('Large Eggs 12 ct', 3.2, 'Vons')]);
    expect(r.top[0].item.currentPrice).toBe(2.5);
  });
});

describe('typo in the query', () => {
  it('"chiken thighs" finds chicken thighs when the answer holds the words', () => {
    const r = search('chiken thighs', [item({ name: 'Boneless Skinless Chicken Thighs', currentPrice: 2 }), item({ name: 'Bone-In Chicken Thighs', currentPrice: 1.5, merchant: 'Vons' })]);
    expect(r.top).toHaveLength(2);
  });
});
