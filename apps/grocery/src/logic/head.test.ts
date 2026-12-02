// Head noun rule: the query must be the product itself, not a modifier of another product.
// Names are real (Flipp answers of 2 Dec 2026 and store websites) unless marked; the cases follow the task and the outside
// design (research/2026-12-02-grocery-gemini-matching.md).
import { FlippItem } from './flipp';
import { correctQuery, isHead, OTHER_KIND, productType, searchTier, Tier, tierOf } from './match';

const base: FlippItem = {
  id: 1, merchant: 'Store', merchantId: 10, name: '', currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null,
  saleStory: null, validFrom: null, validTo: null, imageUrl: null, category: 'Food Items',
};
const tier = (name: string, query: string, extra: Partial<FlippItem> = {}): Tier => tierOf({ ...base, name, ...extra }, query);
const ok = (t: Tier) => t === 'exact' || t === 'variant';

// [name, query, is it the product the shopper means?]
const HEAD: [string, string, boolean][] = [
  // honey (the phone test, ZIP 90001)
  ['Ruby or Honey Gold Bite-Size Potatoes', 'honey', false],
  ['Honey Smoked Ham', 'honey', false],
  ['Wild Spoon Multi Flower Honey', 'honey', true],
  ['Post Honey Bunches of Oats', 'honey', false],
  ['Post Honey Bunches of Oats or Pebbles Cereal', 'honey', false],
  ["Nature Nate's Raw Honey 16 oz", 'honey', true],
  ['Honey Maid Graham Crackers', 'honey', false],
  ['Honey Mustard Dressing', 'honey', false],
  ['Honey Roasted Peanuts', 'honey', false],
  ['Cereal with Real Honey', 'honey', false],
  ['Signature Honey Bear', 'honey', true],
  ['Local Hive Honey', 'honey', true],
  ['Bottle of Raw Honey', 'honey', true],
  ['Manukora Mānuka Raw Honey 600+ MGO', 'honey', true],
  // eggs
  ['No Yolks Egg Noodles', 'eggs', false],
  ['Egg Noodles 12 oz', 'eggs', false],
  ['Cadbury Creme Eggs', 'eggs', false],
  ['Egg Bites', 'eggs', false],
  ["Eggland's Best Large Eggs", 'eggs', true],
  ['Simple Truth Natural Cage Free Large Eggs', 'eggs', true],
  ['18 ct Kroger Eggs', 'eggs', true],
  ['Happy Egg Co. Large Brown Eggs Free Range Grade A', 'eggs', true],
  // chicken
  ['Chicken of the Sea Tuna', 'chicken', false],
  ['Cream of Chicken Soup', 'chicken', false],
  ['Chicken Broth 32 oz', 'chicken', false],
  ['Tyson Chicken Nuggets', 'chicken', false],
  ['Orange Chicken Bowl', 'chicken', false],
  ['Chicken Breast', 'chicken', true],
  ['Boneless Skinless Chicken Thighs', 'chicken', true],
  ['Fresh Chicken Leg Quarters', 'chicken', true],
  ['Fresh from Meijer Family Pack Chicken Breasts', 'chicken breast', true],
  ['Springer Mountain Farms Chicken Breast Strips BOGO*', 'chicken breast', false],
  // orange
  ['California Navel Oranges', 'orange', true],
  ['Cuties Seedless Mandarins 3 lb.', 'orange', true],
  ['Tropicana Orange Juice', 'orange', false],
  ['Orange Bell Peppers', 'orange', false],
  ['Orange Chicken', 'orange', false],
  // butter, milk, coffee, apples
  ["Land O'Lakes Butter", 'butter', true],
  ['Dutch Farms Sweet Cream Butter Quarters', 'butter', true],
  ['Jif Peanut Butter', 'butter', false],
  ['Butter Lettuce', 'butter', false],
  ['Whole Milk Gallon', 'milk', true],
  ['Simple Truth Almond Milk', 'milk', false],
  ['Folgers Classic Roast Ground Coffee, Medium, 43.5 oz', 'coffee', true],
  ['Coffee mate Coffee Creamer', 'coffee', false],
  ['Fuji, Gala or Granny Smith Apples', 'apples', true],
  ['Honeycrisp or Sugar Bee Apples', 'apples', true],
  // the compounds of the task
  ['Strawberry Yogurt', 'strawberries', false],
  ['Peanut Butter Cookies', 'butter', false],
  ['Peanut Butter Cookies', 'peanut butter', false],
  ['Peanut Butter Cookies', 'cookies', true],
  ['Apple Cider Vinegar', 'apple', false],
  ['Egg Noodles', 'eggs', false],
  ['Cheese Pizza', 'cheese', false],
  ['Garlic Bread', 'garlic', false],
  ['Cream Cheese', 'cream', false],
  ['Cream Cheese', 'cheese', false], // cream cheese is its own product: the look-alike list of "cheese"
  ['Philadelphia Cream Cheese 8 oz.', 'cream cheese', true],
  ['Coconut Water', 'coconut', false],
  ['Ice Cream', 'ice', false],
  ['Breyers Ice Cream', 'ice cream', true],
  ['Rice Cakes', 'cake', false],
  ['Marinela Cake', 'cake', true],
  ['Chili No Beans', 'beans', false],
  // more real names
  ['Apple Juice', 'apple', false],
  ['Cheese Crackers', 'cheese', false],
  ['Butter Cookies', 'butter', false],
  ['Kroger Cinnamon Rolls with Icing', 'cinnamon', false],
  ['Sri Lankan True Cinnamon', 'cinnamon', true],
  ['Great Value Honey Roasted Peanuts', 'honey', false],
  ['Great Value Pure Clover Honey, 12 oz', 'honey', true],
  ['Heinz Upside Down Squeeze Ketchup', 'ketchup', true],
  ['Hidden Valley Ranch Dressings', 'ranch', true],
  ['Hidden Valley Ranch Mix 0.4-1.1 oz. Select Varieties', 'ranch', false],
  ['Pearson Ranch Exotic Meat Sticks Tackle Box', 'ranch', false],
  ['Log Cabin Syrup', 'syrup', true],
  ['Meijer Spiral Sliced Half Ham*', 'ham', true],
  ['Bone-In Chicken Thighs', 'chicken thighs', true],
  ['Kroger 80% Lean Ground Beef', 'ground beef', true],
  ['Jennie-O 93% Lean Ground Turkey', 'turkey', true],
  ['Sweet Onions', 'onions', true],
  ['Onion Rings', 'onions', false],
  ['Long Grain Rice', 'rice', true],
  ['Rice Krispies Treats', 'rice', false],
];

describe('head noun: the query is the product, not a modifier', () => {
  it.each(HEAD)('%s for "%s" -> %s', (name, query, yes) => {
    expect(ok(tier(name, query))).toBe(yes);
    if (yes) expect(isHead(name, query)).toBe(true);
  });
  it('has at least 60 real names', () => expect(HEAD.length).toBeGreaterThanOrEqual(60));
});

describe('tiers', () => {
  it('exact: the head is the last word; variant: a cut or form follows', () => {
    expect(tier('Wild Spoon Multi Flower Honey', 'honey')).toBe('exact');
    expect(tier('Boneless Skinless Chicken Thighs', 'chicken')).toBe('variant');
  });
  it('derivative: another product with the same word, labelled Other products', () => {
    expect(tier('Honey Smoked Ham', 'honey')).toBe('derivative');
    expect(productType('Honey Smoked Ham', 'honey')).toEqual(OTHER_KIND);
    expect(OTHER_KIND).toMatchObject({ id: 'other', label: 'Other products' });
  });
  it('mismatch: dropped (not food, no query word, alcohol)', () => {
    expect(tier("Burt's Bees Honey Lip Balm", 'honey', { category: null, merchant: 'Ulta' })).toBe('mismatch');
    expect(tier('Orange Scent Dish Soap', 'orange', { category: 'Household' })).toBe('mismatch');
    expect(tier('Butterball Turkey', 'butter')).toBe('mismatch');
    expect(tier("Jack Daniel's Black or Honey Tennessee Whiskey", 'honey')).toBe('mismatch');
  });
  it('combo_ad: one price for several products, never one of them', () => {
    expect(tier('Pick 4: Mangos, Apples, Potatoes or Onions', 'apples')).toBe('combo_ad');
    expect(tier('Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb.', 'oranges')).toBe('combo_ad');
    expect(tier('Hot Pockets 4 ct., Frozen O Organics® Milk 64 oz. Selected varieties Arrowhead Water 24 pack 16.9 oz., +CRV or O Organics® Honey 16 oz.', 'honey')).toBe('combo_ad');
  });
  it('a store website name is one product (never a combo), and follows the head rule', () => {
    expect(tier('Large Eggs - 12ct - Good & Gather', 'eggs', { merchantId: null, merchant: 'Target' })).toBe('exact');
    expect(tier('Honey - Kroger', 'honey', { merchantId: null, merchant: 'Kroger' })).toBe('exact');
    expect(tier('Great Value Honey Roasted Peanuts', 'honey', { merchantId: null, merchant: 'Walmart' })).toBe('derivative');
    expect(tier('Great Value Pure Clover Honey, 12 oz', 'honey', { merchantId: null, merchant: 'Walmart' })).toBe('exact');
  });
  it('searchTier keeps non-food queries out of the head rule', () => {
    expect(searchTier({ ...base, name: 'Durex Condoms 12 ct', category: null }, 'condoms')).toBe('exact');
    expect(searchTier({ ...base, name: 'Huggies Little Movers Diapers Size 5', category: null }, 'diapers')).toBe('exact');
  });
});

describe('query typos (only against the words of the answer)', () => {
  const names = ['Boneless Skinless Chicken Breasts', 'Large Eggs', 'Honey Smoked Ham', 'Jam'];
  it('fixes one slip in a long word, never a short word', () => {
    expect(correctQuery('chiken breast', names)).toBe('chicken breast');
    expect(correctQuery('egs', names)).toBe('egs'); // 3 letters: no typo allowed
    expect(correctQuery('ham', names)).toBe('ham'); // a word of the answer: never becomes jam
  });
  it('leaves a known word and an unknown word alone', () => {
    expect(correctQuery('honey', names)).toBe('honey');
    expect(correctQuery('quinoa', names)).toBe('quinoa');
  });
});
