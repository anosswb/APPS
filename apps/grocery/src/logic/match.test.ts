import { isMatch, matchItems, productType, queryVariants } from './match';
import { fixtureItems } from './testdata';

const coffee = (q: string) => matchItems(fixtureItems('coffee'), q).map((i) => i.name);
const names = (q: string) => matchItems(fixtureItems(q), q).map((i) => i.name);

describe('noise filter on real Flipp answers', () => {
  it('bread drops the spring water and the breaded mushrooms, keeps bread', () => {
    const kept = names('bread');
    expect(kept).not.toContain('Deer Park Natural Spring Water');
    expect(kept.some((n) => n.includes('Breaded'))).toBe(false);
    expect(kept).toContain('Aunt Millie\'s Bread');
    expect(kept).toContain('Dave\'s Killer Bread');
  });
  it('coffee drops liqueur and rum, keeps ground, whole bean and pods', () => {
    const kept = names('coffee');
    expect(kept.some((n) => /kahlua|rum/i.test(n))).toBe(false);
    expect(kept).toContain('Starbucks Coffee');
    expect(kept).toContain('Kroger Coffee Pods');
    expect(kept).toContain('Folgers Ground Coffee');
    expect(kept).toContain('Lavazza Espresso Gran Crema Whole Bean Coffee, Medium, 2.2 lbs');
  });
  it('plain coffee leaves out ready-to-drink and mushroom coffee', () => {
    const kept = names('coffee');
    expect(kept.some((n) => /iced|cold brew/i.test(n))).toBe(false);
    expect(kept.some((n) => /mushroom/i.test(n))).toBe(false);
  });
  it('iced coffee and cold brew find the drinks', () => {
    expect(coffee('iced coffee')).toEqual(expect.arrayContaining(['Starbucks Iced Coffee']));
    expect(coffee('iced coffee').every((n) => /iced/i.test(n))).toBe(true);
    expect(coffee('cold brew')).toEqual(expect.arrayContaining(['Stok Cold Brew Coffee']));
  });
  it('coffee powder finds ground coffee, not drinks or plain pods', () => {
    const kept = coffee('coffee powder');
    expect(kept.length).toBeGreaterThan(3);
    expect(kept).toContain('Folgers Ground Coffee');
    expect(kept.every((n) => /ground/i.test(n))).toBe(true);
  });
  it('ground coffee, coffee beans, k cups and pods', () => {
    expect(coffee('ground coffee').every((n) => /ground/i.test(n))).toBe(true);
    expect(coffee('coffee beans')).toEqual(['Lavazza Espresso Gran Crema Whole Bean Coffee, Medium, 2.2 lbs']);
    expect(coffee('k cups')).toEqual(expect.arrayContaining(['Kroger Coffee Pods', '100-Count Single Serve Coffee Brew Pods']));
    expect(coffee('pods')).toEqual(expect.arrayContaining(['Kroger Coffee Pods']));
    expect(coffee('pods').some((n) => /ground/i.test(n))).toBe(false);
  });
  it('mushroom coffee only when asked', () => {
    expect(coffee('mushroom coffee')).toEqual(['Ryze Mushroom Coffee BOGO*']);
  });
  it('milk drops marshmallows, milk shakes, chocolate, cocoa, condensed and plant milks', () => {
    const kept = names('milk');
    expect(kept.sort()).toEqual(['Kroger Milk', 'Kroger Milk', 'Simple Truth Organic Milk']);
  });
  it('a typed look-alike word is allowed: almond milk', () => {
    const kept = matchItems(fixtureItems('milk'), 'almond milk').map((i) => i.name);
    expect(kept).toEqual(['Simple Truth Almond Milk']);
  });
  it('bananas has no real banana: nut mix with banana rum and banana leaves are dropped', () => {
    expect(names('bananas')).toEqual([]);
  });
  it('eggs drops the quiche, keeps eggs and the BOGO', () => {
    const kept = names('eggs');
    expect(kept).not.toContain('La Terra Fina Egg White Quiche');
    expect(kept).toContain('Vital Farms Brown Eggs BOGO*');
    expect(kept).toContain('18 ct Kroger Eggs');
    expect(kept).toHaveLength(7);
  });
  it('butter drops cookies and croissants, keeps butter', () => {
    const kept = names('butter');
    expect(kept.some((n) => /cookie|croissant|mushroom/i.test(n))).toBe(false);
    expect(kept).toContain('Land O\'Lakes Butter');
  });
  it('cereal drops cereal bars, keeps boxed cereal', () => {
    const kept = names('cereal');
    expect(kept.some((n) => /Bars/.test(n))).toBe(false);
    expect(kept).toContain('Post Cereal');
  });
  it('chicken breast keeps plain breasts, drops stuffed, breaded, strips and the nameless row', () => {
    const kept = names('chicken breast');
    expect(kept).toContain('Publix Boneless Skinless Chicken Breasts†');
    expect(kept.some((n) => /stuffed|breaded|strips/i.test(n))).toBe(false);
    expect(kept).toHaveLength(7);
  });
});

describe('product types', () => {
  const label = (name: string, q: string) => productType(name, q)?.label ?? null;
  it('coffee types', () => {
    expect(label('Folgers Ground Coffee', 'coffee')).toBe('Ground');
    expect(label('Kroger Coffee Pods', 'coffee')).toBe('Pods');
    expect(label('Lavazza Whole Bean Coffee', 'coffee')).toBe('Whole bean');
    expect(label('Starbucks Iced Coffee', 'coffee')).toBe('Ready to drink');
    expect(label('Good & Gather 48-oz. cold brew coffee.', 'coffee')).toBe('Ready to drink');
    expect(label('Instant Coffee 8 oz', 'coffee')).toBe('Instant');
    expect(label('Starbucks Coffee', 'coffee')).toBeNull();
  });
  it('milk types, and plant and flavored only when typed', () => {
    expect(label('Kroger Milk', 'milk')).toBe('Dairy');
    expect(label('Kroger Whole Milk Gallon', 'milk')).toBe('Gallon');
    expect(label('Kroger Milk Half Gallon', 'milk')).toBe('Half gallon');
    expect(label('Silk Almond Milk', 'milk')).toBe('Plant-based');
    const base = { id: 1, merchant: 'X', merchantId: 1, currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null, saleStory: null, validFrom: null, validTo: null, imageUrl: null, category: 'Food Items' as string | null };
    expect(isMatch({ ...base, name: 'Oat Milk' }, 'milk')).toBe(false);
    expect(isMatch({ ...base, name: 'Oat Milk' }, 'oat milk')).toBe(true);
    expect(isMatch({ ...base, name: 'Whole Milk Gallon' }, 'milk')).toBe(true);
    expect(isMatch({ ...base, name: 'Whole Milk Gallon' }, 'oat milk')).toBe(false);
  });
  it('eggs, bread and chicken breast', () => {
    const base = { id: 1, merchant: 'X', merchantId: 1, currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null, saleStory: null, validFrom: null, validTo: null, imageUrl: null, category: 'Food Items' as string | null };
    const m = (name: string, q: string) => isMatch({ ...base, name }, q);
    expect(label('18 ct Kroger Eggs', 'eggs')).toBe('Shell eggs');
    expect(label('Cage Free Large Eggs', 'eggs')).toBe('Cage-free');
    expect(m('Liquid Egg Whites', 'eggs')).toBe(false);
    expect(m('Hard Boiled Eggs 6 ct', 'eggs')).toBe(false);
    expect(m('Hard Boiled Eggs 6 ct', 'hard boiled eggs')).toBe(true);
    expect(m('Garlic Bread', 'bread')).toBe(false);
    expect(m('Banana Bread', 'bread')).toBe(false);
    expect(m('Garlic Bread', 'garlic bread')).toBe(true);
    expect(label('Sourdough Bread', 'bread')).toBe('Sourdough');
    expect(m('Rotisserie Chicken Breast', 'chicken breast')).toBe(false);
    expect(label('Boneless Skinless Chicken Breasts', 'chicken breast')).toBe('Boneless');
    expect(label('Bone-In Chicken Breast', 'chicken breast')).toBe('Bone-in');
  });
  it('items without types have none', () => {
    expect(productType('Land O Lakes Butter', 'butter')).toBeNull();
  });
});

describe('rules', () => {
  const base = { id: 1, merchant: 'X', merchantId: 1, currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null, saleStory: null, validFrom: null, validTo: null, imageUrl: null, category: 'Food Items' as string | null };
  it('needs a food category', () => {
    expect(isMatch({ ...base, name: 'Bread' }, 'bread')).toBe(true);
    expect(isMatch({ ...base, name: 'Bread', category: null }, 'bread')).toBe(false);
    expect(isMatch({ ...base, name: 'Bread', category: 'Beverages' }, 'bread')).toBe(true);
  });
  it('whole words only, singular and plural both ways', () => {
    expect(isMatch({ ...base, name: 'Breadsticks' }, 'bread')).toBe(false);
    expect(isMatch({ ...base, name: 'Large Egg' }, 'eggs')).toBe(true);
    expect(isMatch({ ...base, name: 'Large Eggs' }, 'egg')).toBe(true);
    expect(isMatch({ ...base, name: 'Fresh Strawberries' }, 'strawberry')).toBe(true);
  });
  it('rejects alcohol, pet food and non-food stores', () => {
    expect(isMatch({ ...base, name: 'Chicken Breast Dog Food' }, 'chicken breast')).toBe(false);
    expect(isMatch({ ...base, name: 'Coffee Stout Beer' }, 'coffee')).toBe(false);
    expect(isMatch({ ...base, name: 'Coffee', merchant: 'Publix Liquors' }, 'coffee')).toBe(false);
    expect(isMatch({ ...base, name: 'Hot Dog Buns' }, 'buns')).toBe(true);
  });
  it('synonyms', () => {
    expect(queryVariants('Yogurt')).toContain('yoghurt');
    expect(isMatch({ ...base, name: 'Hamburger Patties 80/20' }, 'ground beef')).toBe(true);
  });
  it('an empty name never matches', () => {
    expect(isMatch({ ...base, name: '' }, 'bread')).toBe(false);
  });
});
