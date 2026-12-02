import { altForm, mergeItems, groceryStores, sortStoresForSetup, parseFlyers, parseItem, parseItems, storeKey } from './flipp';
import { fixtureFlyers, fixtureItems } from './testdata';

describe('parse Flipp items', () => {
  it('reads every field of a real item', () => {
    const it = fixtureItems('eggs')[2];
    expect(it).toMatchObject({
      merchant: 'Kroger', merchantId: 2774, name: '18 ct Kroger Eggs', currentPrice: 1.77,
      postPriceText: 'ea with digital coupon', category: 'Food Items', id: 1057056199,
    });
    expect(it.imageUrl).toContain('f.wishabi.net');
  });
  it('keeps all rows of a real answer', () => {
    expect(fixtureItems('coffee')).toHaveLength(34);
    expect(fixtureItems('bread')).toHaveLength(24);
  });
  it('a null name becomes an empty name, not a crash', () => {
    const chicken = fixtureItems('chicken breast');
    expect(chicken.find((i) => i.merchant === 'Restaurant Depot')?.name).toBe('');
  });
  it('drops junk rows and accepts a bare array', () => {
    expect(parseItems(null)).toEqual([]);
    expect(parseItems({ items: [1, null, { name: 'x' }] })).toEqual([]);
    expect(parseItems([{ merchant_name: 'A', name: 'Milk', current_price: 1 }])).toHaveLength(1);
    expect(parseItem({ merchant_name: 'A', current_price: '3' })?.currentPrice).toBeNull();
  });
});

describe('flyers and stores', () => {
  it('parses the 70 flyers', () => {
    expect(fixtureFlyers()).toHaveLength(70);
    expect(parseFlyers({ flyers: [] })).toEqual([]);
  });
  it('keeps only grocery flyers, one entry per store name (Kroger has two ids)', () => {
    const stores = groceryStores(fixtureFlyers());
    const names = stores.map((s) => s.name);
    expect(names).toEqual([...names].sort());
    expect(names).toContain('Kroger');
    expect(names).toContain('Costco');
    expect(names).not.toContain('PetSmart');
    expect(new Set(names).size).toBe(names.length);
    const kroger = stores.find((s) => s.key === 'kroger')!;
    expect(kroger.merchantIds.sort()).toEqual([2707, 2774]);
    expect(kroger.validTo).toBe('2026-12-08T23:59:59-05:00');
  });
  it('storeKey trims and lower-cases', () => {
    expect(storeKey('Costco ')).toBe('costco');
  });
});

describe('stores in setup', () => {
  it('real grocery stores first, then others, then dollar stores, pharmacies and Restaurant Depot', () => {
    const names = ['Walgreens', 'Dollar General', 'Fresh Thyme Market', 'Restaurant Depot', 'Costco ', 'Family Dollar', 'Publix', 'Kroger', 'Target', 'Meijer', 'ALDI', 'Walmart'].map((name) => ({ name }));
    expect(sortStoresForSetup(names).map((x) => x.name.trim())).toEqual([
      'Kroger', 'ALDI', 'Target', 'Meijer', 'Publix', 'Walmart', 'Costco', 'Fresh Thyme Market', 'Dollar General', 'Family Dollar', 'Restaurant Depot', 'Walgreens',
    ]);
  });
  it('on the real ZIP 45202 list, no dollar store or pharmacy comes before a grocery store', () => {
    const sorted = sortStoresForSetup(groceryStores(fixtureFlyers()));
    const firstLow = sorted.findIndex((x) => /dollar|walgreens|restaurant depot|cvs/i.test(x.name));
    if (firstLow >= 0) expect(sorted.slice(firstLow).every((x) => /dollar|walgreens|restaurant depot|cvs|menards|rite aid/i.test(x.name))).toBe(true);
  });
});

describe('both forms of a query (audit R7)', () => {
  it('altForm gives the plural or the singular, nothing for mass nouns', () => {
    expect(altForm('oranges')).toBe('orange');
    expect(altForm('orange')).toBe('oranges');
    expect(altForm('apples')).toBe('apple');
    expect(altForm('tomatoes')).toBe('tomato');
    expect(altForm('potato')).toBe('potatoes');
    expect(altForm('strawberries')).toBe('strawberry');
    expect(altForm('cherry')).toBe('cherries');
    expect(altForm('chicken breast')).toBe('chicken breasts');
    expect(altForm('Eggs ')).toBe('egg');
    expect(altForm('ground beef')).toBeNull();
    expect(altForm('milk')).toBeNull();
    expect(altForm('lettuce')).toBeNull();
    expect(altForm('')).toBeNull();
    expect(altForm('10 oz')).toBeNull();
  });
  it('mergeItems keeps the first answer and adds what only the second has (same id = same item)', () => {
    const a = fixtureItems('eggs').slice(0, 3);
    const b = [...a.slice(1), ...fixtureItems('milk').slice(0, 2)];
    const merged = mergeItems(a, b);
    expect(merged).toHaveLength(5);
    expect(merged.slice(0, 3)).toEqual(a);
    expect(mergeItems(a, [])).toEqual(a);
    expect(mergeItems([], a)).toEqual(a);
  });
});
