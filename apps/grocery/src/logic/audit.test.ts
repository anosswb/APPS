// Regression on real Flipp answers (captured 2 Dec 2026 for the search audit, research/2026-12-02-grocery-search-audit.md).
// Fixtures are trimmed to the fields flipp.ts reads. Each case is a wrong #1 the audit found in the old ranking.
import { FlippItem, mergeItems, parseItems } from './flipp';
import { buildSearch, SearchResult } from './search';

/* eslint-disable @typescript-eslint/no-require-imports */
const raw: Record<string, unknown> = {
  '90001-oil': require('./fixtures/audit/90001-oil.json'),
  '60601-oranges': require('./fixtures/audit/60601-oranges.json'),
  '60601-orange': require('./fixtures/audit/60601-orange.json'),
  '90001-tuna': require('./fixtures/audit/90001-tuna.json'),
  '45202-potatoes': require('./fixtures/audit/45202-potatoes.json'),
  '60601-apples': require('./fixtures/audit/60601-apples.json'),
  '60601-apple': require('./fixtures/audit/60601-apple.json'),
  '90001-apple': require('./fixtures/audit/90001-apple.json'),
  '45202-apple': require('./fixtures/audit/45202-apple.json'),
  '45202-cookies': require('./fixtures/audit/45202-cookies.json'),
  '60601-milk': require('./fixtures/audit/60601-milk.json'),
  '90001-eggs': require('./fixtures/audit/90001-eggs.json'),
  '45202-tomatoes': require('./fixtures/audit/45202-tomatoes.json'),
  '45202-lemons': require('./fixtures/audit/45202-lemons.json'),
  '60601-onions': require('./fixtures/audit/60601-onions.json'),
  '90001-frozen_pizza': require('./fixtures/audit/90001-frozen_pizza.json'),
  '60601-cream_cheese': require('./fixtures/audit/60601-cream_cheese.json'),
  '30303-grapes': require('./fixtures/audit/30303-grapes.json'),
  '77002-avocado': require('./fixtures/audit/77002-avocado.json'),
  '60601-oatmeal': require('./fixtures/audit/60601-oatmeal.json'),
};

const NOW = new Date('2026-12-02T17:00:00Z'); // noon Eastern
const items = (key: string): FlippItem[] => parseItems(raw[key]);
function run(key: string, query: string, extra: string[] = []): SearchResult {
  const all = extra.reduce((acc, k) => mergeItems(acc, items(k)), items(key));
  const storeNames = [...new Set(all.map((i) => i.merchant.trim()))];
  return buildSearch({ query, items: all, storeNames, now: NOW, offsetMin: -300 });
}
// Results that are another product with the same word (kind "Other products") come after everything else and are never in `top`.
const main = (r: SearchResult) => r.ranked.filter((d) => d.kind?.id !== 'other');
const names = (r: SearchResult) => r.top.map((d) => d.item.name);

describe('wrong #1 of the audit, now right', () => {
  it('oil (90001): corn oil, never the Castrol saving shown as a price', () => {
    const r = run('90001-oil', 'oil');
    expect(r.top[0].item.name).toBe('Corn Oil');
    expect(main(r).some((d) => /castrol|motor|fragrance|perfume/i.test(d.item.name))).toBe(false);
  });
  it('oranges (60601): fresh navel oranges, with the mandarins from the "orange" answer after them', () => {
    const r = run('60601-oranges', 'oranges', ['60601-orange']);
    expect(r.top[0].item.name).toBe('California Navel Oranges');
    expect(r.top[0].kind?.label).toBe('Navel');
    expect(names(r).some((n) => /mandarin/i.test(n))).toBe(true);
    expect(main(r).some((d) => /juice|chicken|crush|soda|shoes|raspberr/i.test(d.item.name) && !d.multi)).toBe(false);
  });
  it('tuna (90001): a tuna product, never the Canada Dry / yogurt ad', () => {
    const r = run('90001-tuna', 'tuna');
    expect(r.top[0].item.name).toMatch(/Tuny Tuna|Sadaf Tuna/);
    expect(r.top[0].multi).toBeFalsy();
    expect(r.top.some((d) => d.multi && d.unit)).toBe(false); // a multi-product title may be listed, but not with a unit price taken from another product
  });
  it('potatoes (45202): Kroger Russet 2.39, not instant potatoes or chips', () => {
    const r = run('45202-potatoes', 'potatoes');
    expect(r.top[0].item.name).toBe('Kroger Russet Potatoes');
    expect(r.top[0].price.price).toBe(2.39);
    expect(main(r).some((d) => /instant|chips|betty crocker|pancake/i.test(d.item.name))).toBe(false);
  });
  it('apples (60601): apples first, never the ad with mangos, potatoes and squash', () => {
    const r = run('60601-apples', 'apples', ['60601-apple']);
    expect(r.top[0].item.name).toMatch(/Apples/);
    expect(r.top[0].multi).toBeFalsy();
    expect(r.top[0].item.name).not.toMatch(/mango|potato|squash/i);
    expect(main(r).some((d) => /juice|pie|cider|vinegar|candle|wallflower/i.test(d.item.name) && !d.multi)).toBe(false);
  });
  it('apple (90001, 45202): no vinegar, no candles', () => {
    const a = run('90001-apple', 'apple');
    expect(a.top[0].item.name).toMatch(/Apples/);
    expect(main(a).some((d) => /vinegar|jasmine/i.test(d.item.name) && !d.multi)).toBe(false);
    const b = run('45202-apple', 'apple');
    expect(main(b).some((d) => /candle|wallflower|fragrance/i.test(d.item.name))).toBe(false);
  });
  it('cookies (45202): a cookie, never Softsoap body wash', () => {
    const r = run('45202-cookies', 'cookies');
    expect(r.top[0].item.name).toMatch(/cookies/i);
    expect(main(r).some((d) => /softsoap|body wash|cookie sheet|cookie kit/i.test(d.item.name))).toBe(false);
  });
  it('milk (60601): the gallon first; no Muscle Milk, no kefir', () => {
    const r = run('60601-milk', 'milk');
    expect(r.top[0].item.name).toBe('Pleasant View Milk Whole, 2%, 1%, Skim Gallon');
    expect(r.top[0].multi).toBeFalsy(); // "Whole, 2%, 1%, Skim Gallon" is one product with its kinds
    expect(main(r).some((d) => /muscle|kefir|smoothie/i.test(d.item.name))).toBe(false);
  });
  it('eggs (90001): the dozen of Vital Farms does not beat the cheaper eggs without a size', () => {
    const r = run('90001-eggs', 'eggs');
    const at = (re: RegExp) => r.ranked.findIndex((d) => re.test(d.item.name));
    expect(r.top[0].item.name).toMatch(/Kroger Cage Free Eggs/);
    if (at(/Vital Farms/) >= 0) expect(at(/Vital Farms/)).toBeGreaterThan(at(/Large Brown Eggs/));
  });
  it('tomatoes (45202): vine-ripe tomatoes, no Rotel in the top 5', () => {
    const r = run('45202-tomatoes', 'tomatoes');
    expect(r.top[0].item.name).toMatch(/Vine-Ripe Tomatoes/);
    expect(names(r).some((n) => /rotel|diced|paste|sauce/i.test(n))).toBe(false);
  });
  it('lemons (45202): nothing real, so nothing (no Ricola, no Lysol, no ReaLemon)', () => {
    expect(run('45202-lemons', 'lemons').top).toEqual([]);
  });
  it('frozen pizza (90001): a pizza ad with a list of products is never #1 over a single pizza', () => {
    const r = run('90001-frozen_pizza', 'frozen pizza');
    const single = r.ranked.find((d) => !d.multi && d.price.perUnit !== null);
    if (single) expect(r.top[0].multi).toBeFalsy();
  });
  it('cream cheese (60601): not the bagel ad price', () => {
    const r = run('60601-cream_cheese', 'cream cheese');
    expect(r.top[0].item.name).toMatch(/Cream Cheese/);
    expect(r.top[0].item.name).not.toMatch(/bagel|muffin/i);
  });
  it('grapes (30303): no Grape-Nuts cereal', () => {
    const r = run('30303-grapes', 'grapes');
    expect(main(r).some((d) => /grape.nuts|cereal/i.test(d.item.name))).toBe(false);
  });
  it('avocado (77002): avocados, not the restaurant toast plate or the pulp', () => {
    const r = run('77002-avocado', 'avocado');
    expect(r.top[0].item.name).toMatch(/Avocado/i);
    expect(main(r).some((d) => /toast|pulp/i.test(d.item.name))).toBe(false);
  });
  it('onions (60601): the Maradol/Jicama list is not #1', () => {
    const r = run('60601-onions', 'onions');
    expect(r.top[0].multi).toBeFalsy();
  });
  it('oatmeal (60601): bars are not oatmeal', () => {
    const r = run('60601-oatmeal', 'oatmeal');
    expect(main(r).some((d) => /fig bars/i.test(d.item.name) && !d.multi)).toBe(false);
  });
});

describe('invariants on all these answers', () => {
  const cases: [string, string, string[]][] = [
    ['90001-oil', 'oil', []], ['60601-oranges', 'oranges', ['60601-orange']], ['90001-tuna', 'tuna', []], ['45202-potatoes', 'potatoes', []],
    ['60601-apples', 'apples', ['60601-apple']], ['90001-apple', 'apple', []], ['45202-cookies', 'cookies', []], ['60601-milk', 'milk', []],
    ['90001-eggs', 'eggs', []], ['45202-tomatoes', 'tomatoes', []], ['60601-onions', 'onions', []], ['60601-cream_cheese', 'cream cheese', []],
    ['30303-grapes', 'grapes', []], ['77002-avocado', 'avocado', []],
  ];
  it.each(cases)('%s', (key, query, extra) => {
    const r = run(key, query, extra);
    for (const d of r.ranked) expect(d.item.category === null || d.item.category === 'Food Items' || d.item.category === 'Beverages').toBe(true);
    const single = r.top.some((d) => !d.multi);
    if (single) expect(r.top[0].multi).toBeFalsy();
    for (const d of r.top) {
      if (d.unit?.per === 'oz') expect(d.unit.value).toBeGreaterThan(0.005);
      if (d.unit?.per === 'lb') expect(d.unit.value).toBeLessThan(25);
      expect(d.item.merchant).not.toMatch(/restaurant depot/i);
    }
    // current deals before upcoming ones
    const eff = (d: (typeof r.top)[number]) => (d.kind?.rank ?? 0) + (d.multi ? 1 : 0);
    for (let i = 1; i < r.top.length; i++) if (eff(r.top[i]) === eff(r.top[i - 1])) expect(Number(r.top[i - 1].upcoming) <= Number(r.top[i].upcoming)).toBe(true);
  });
});
