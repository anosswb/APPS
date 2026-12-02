import { isMatch, matchItems, queryVariants } from './match';
import { fixtureItems } from './testdata';

const names = (q: string) => matchItems(fixtureItems(q), q).map((i) => i.name);

describe('noise filter on real Flipp answers', () => {
  it('bread drops the spring water and the breaded mushrooms, keeps bread', () => {
    const kept = names('bread');
    expect(kept).not.toContain('Deer Park Natural Spring Water');
    expect(kept.some((n) => n.includes('Breaded'))).toBe(false);
    expect(kept).toContain('Aunt Millie\'s Bread');
    expect(kept).toContain('Dave\'s Killer Bread');
  });
  it('coffee drops liqueur and rum, keeps coffee, pods and iced coffee', () => {
    const kept = names('coffee');
    expect(kept.some((n) => /kahlua|rum/i.test(n))).toBe(false);
    expect(kept).toContain('Starbucks Coffee');
    expect(kept).toContain('Kroger Coffee Pods');
    expect(kept).toContain('Starbucks Iced Coffee');
    expect(kept).toContain('Stok Cold Brew Coffee');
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
