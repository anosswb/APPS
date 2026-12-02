import { FlippItem } from './flipp';
import { batchIsFood, isFoodQuery, isMatch, matchesSearch, matchItems, productType, queryVariants, splitTitle, titleInfo } from './match';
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
    // Was: null category = never food. The audit (R1) found real food there (Fairlife milk, Randalls chicken breast): a food query accepts it.
    expect(isMatch({ ...base, name: 'Bread', category: null }, 'bread')).toBe(true);
    expect(isMatch({ ...base, name: 'Bread Scented Candle', category: null }, 'bread')).toBe(false);
    expect(isMatch({ ...base, name: 'Bread', category: null, merchant: 'Restaurant Depot' }, 'bread')).toBe(false);
    expect(isMatch({ ...base, name: 'Bread', category: 'Household Supplies' }, 'bread')).toBe(false);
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

// ---- Search audit (2 Dec 2026): R1 food guard, R2 families, R3 multi-product titles, R7 synonyms ----
const mkItem = (o: Partial<FlippItem>): FlippItem => ({
  id: 1, merchant: 'Kroger', merchantId: 1, name: '', currentPrice: 1, originalPrice: null, prePriceText: null, postPriceText: null,
  saleStory: null, validFrom: null, validTo: null, imageUrl: null, logo: null, category: 'Food Items', ...o,
});
const search = (name: string, q: string, o: Partial<FlippItem> = {}) => matchesSearch(mkItem({ name, ...o }), q);

describe('R1 food guard by data, not by word list', () => {
  it('a food query never returns non-food (motor oil, perfume, candles, shoes, body wash)', () => {
    expect(search('Castrol® High Mileage Motor Oil 5W-20 qt.', 'oil', { category: 'Vehicle Parts & Accessories', merchant: 'Dollar General' })).toBe(false);
    expect(search('Nemat Amber Fragrance Oil Roll-On', 'oil', { category: null, merchant: 'ULTA' })).toBe(false);
    expect(search('Winter Candy Apple Wallflowers Fragrance Refill', 'apple', { category: null, merchant: 'Bath & Body Works' })).toBe(false);
    expect(search('Brooks Adrenaline GTS 25 Running Shoes for Men - White/Orange', 'orange', { category: 'Shoes', merchant: "Cabela's" })).toBe(false);
    expect(search('Softsoap® Body Wash Candy Cane Lane or Sugar Cookie Cottage 20 oz.', 'cookies', { category: 'Personal Care', merchant: 'Dollar General' })).toBe(false);
  });
  it('a missing category is accepted for food, not for a store or word that is not food', () => {
    expect(search('Organic Large Hass Avocados', 'avocado', { category: null, merchant: 'Sprouts Farmers Market' })).toBe(true);
    expect(search('Fairlife Milk', 'milk', { category: null, merchant: 'Walgreens' })).toBe(true);
    expect(search('Fresh Boneless, Skinless Chicken Breasts', 'chicken breast', { category: null, merchant: 'Randalls' })).toBe(true);
    expect(search('Lysol Trigger Lemon', 'lemons', { category: null, merchant: 'Restaurant Depot' })).toBe(false);
    expect(search('VINTERFINT Scented candle in metal cup, apple-shaped', 'apple', { category: null, merchant: 'Ikea' })).toBe(false);
  });
  it('non-food queries still find non-food ("motor oil", "batteries")', () => {
    expect(isFoodQuery('motor oil')).toBe(false);
    expect(search('Castrol® Motor Oil 5W-20 qt.', 'motor oil', { category: 'Vehicle Parts & Accessories' })).toBe(true);
    expect(isFoodQuery('oil')).toBe(true);
    expect(isFoodQuery('cooking oil')).toBe(true);
    expect(isFoodQuery('frozen pizza')).toBe(true);
    expect(isFoodQuery('hot dogs')).toBe(true);
    expect(isFoodQuery('dog food')).toBe(false);
  });
  it('a query not on our lists is food when the data says so', () => {
    const hummus = [mkItem({ name: 'Sabra Hummus 10 oz.' }), mkItem({ name: 'Hummus Scented Candle', category: 'Decor' })];
    expect(isFoodQuery('hummus')).toBe(true); // on the word list
    expect(batchIsFood([mkItem({ name: 'Harissa Paste', category: 'Food Items' })], 'harissa')).toBe(true);
    expect(batchIsFood([mkItem({ name: 'Dog Food', category: 'Pet Supplies' })], 'dog food')).toBe(false);
    expect(matchesSearch(hummus[1], 'harissa')).toBe(false);
    expect(matchesSearch(mkItem({ name: 'Harissa Candle', category: 'Decor' }), 'harissa', { food: true })).toBe(false);
    expect(matchesSearch(mkItem({ name: 'Harissa Candle', category: 'Decor' }), 'harissa')).toBe(true);
  });
});

describe('R2 families and look-alikes', () => {
  it('orange: fresh oranges and mandarins; juice, chicken and soda only when typed', () => {
    expect(search('Orange Chicken Bowl', 'orange')).toBe(false);
    expect(search('Orange Crush Soda', 'orange')).toBe(false);
    expect(search('Tropicana Orange Juice', 'orange')).toBe(false);
    expect(search('Tropicana Orange Juice', 'orange juice')).toBe(true);
    expect(search('Navel Oranges 4 lb. bag', 'oranges')).toBe(true);
    expect(productType('Navel Oranges 4 lb. bag', 'oranges')).toMatchObject({ label: 'Navel', rank: 0 });
    expect(productType('Cuties California Seedless Mandarins', 'oranges')).toMatchObject({ label: 'Mandarins', rank: 0 });
    expect(productType('Oranges', 'orange')).toMatchObject({ label: 'Fresh', rank: 0 });
  });
  it('apple: fresh apples; juice, pie, vinegar only when typed', () => {
    expect(search('Apple Juice 64 oz', 'apple')).toBe(false);
    expect(search('Apple Juice 64 oz', 'apple juice')).toBe(true);
    expect(search('Mrs. Smith Apple Pie 37 oz.', 'apples')).toBe(false);
    expect(search('Lombardi Organic Apple Cider Vinegar 1 Ltr', 'apple')).toBe(false);
    expect(search('Honeycrisp Apples or Bartlett Pears', 'apples')).toBe(true);
    expect(productType('Gala Apples', 'apples')?.label).toBe('Fresh');
  });
  it('potatoes, tomatoes: the fresh product; boxed, instant, chips, canned only when typed', () => {
    expect(search('Meijer Instant Potatoes', 'potatoes')).toBe(false);
    expect(search("Lay's Potato Chips", 'potatoes', { category: null })).toBe(false);
    expect(search('Betty Crocker Potatoes Au Gratin', 'potatoes')).toBe(false);
    expect(search('Meijer Instant Potatoes', 'instant potatoes')).toBe(true);
    expect(productType('Sweet Potatoes', 'potatoes')).toMatchObject({ label: 'Sweet potatoes', rank: 1 });
    expect(search('Rotel Diced Tomatoes 10 oz.', 'tomatoes')).toBe(false);
    expect(search("Hunt's Tomato Sauce 15 oz.", 'tomatoes')).toBe(false);
    expect(search('Clamato Tomato Cocktail', 'tomatoes')).toBe(false);
    expect(search('Rotel Diced Tomatoes 10 oz.', 'diced tomatoes')).toBe(true);
    expect(search('Vine-Ripe Tomatoes', 'tomatoes')).toBe(true);
    expect(search('Grape Tomatoes 10 oz.', 'tomatoes')).toBe(true);
  });
  it('grapes, tuna, oatmeal, corn, pizza, lemons, rice, pasta', () => {
    expect(search('Grape-Nuts cereal 20.5 oz.', 'grapes')).toBe(false);
    expect(search('Seedless Grapes', 'grapes')).toBe(true);
    expect(search('Grape Tomatoes', 'grapes')).toBe(false);
    expect(search("Beck's Smoked Tuna Dip", 'tuna')).toBe(false);
    expect(search('StarKist Tuna Pouch 6.4 oz.', 'tuna')).toBe(true);
    expect(search("Nature's Bakery Oatmeal Fig Bars", 'oatmeal')).toBe(false);
    expect(search('Quaker Instant Oatmeal', 'oatmeal')).toBe(true);
    expect(search('Quaker Old Fashioned Oats 42 oz.', 'oatmeal')).toBe(true);
    expect(search('Corn Husks', 'corn')).toBe(false);
    expect(search('Corn Oil', 'corn')).toBe(false);
    expect(search('Sweet Corn on the Cob', 'corn')).toBe(true);
    expect(productType('Green Giant Corn on Cob', 'corn')?.label).toBe('On the cob');
    expect(search('Pizza Rolls', 'pizza')).toBe(false);
    expect(search('Pillsbury Pizza Crust', 'pizza')).toBe(false);
    expect(search('Pizza Rolls', 'pizza rolls')).toBe(true);
    expect(search('DiGiorno Pizza', 'pizza')).toBe(true);
    expect(search('RICOLA Lemon Mint Sugar Free Drops', 'lemons')).toBe(false);
    expect(search('Lysol Trigger Lemon', 'lemons')).toBe(false);
    expect(search('Fancy Lemons', 'lemons')).toBe(true);
    expect(search('Rice Krispies Cereal', 'rice')).toBe(false);
    expect(search('Rice-A-Roni Spanish Rice', 'rice')).toBe(false);
    expect(search('Jambalaya, Dirty Rice, Gumbo or Red Beans & Rice Creole Dinner Mix', 'rice')).toBe(false);
    expect(search('Long Grain Rice', 'rice')).toBe(true);
    expect(productType('Deli Fresh Fettuccine Pasta Salad', 'pasta')).toMatchObject({ rank: 1 });
    expect(search('Ragu Pasta Sauce 24 oz.', 'pasta')).toBe(false);
    expect(search('Ragu Pasta Sauce 24 oz.', 'pasta sauce')).toBe(true);
    expect(search('Prego Spaghetti Sauce', 'pasta sauce')).toBe(true);
  });
  it('chips, butter, water, cheese, cookies, milk', () => {
    expect(search('Nestle Chocolate Chips 12 oz.', 'chips')).toBe(false);
    expect(search('Nestle Chocolate Chips 12 oz.', 'chocolate chips')).toBe(true);
    expect(search("Lay's Potato Chips", 'chips')).toBe(true);
    expect(productType('Mission Tortilla Chips', 'chips')?.label).toBe('Tortilla');
    expect(search('Jif Peanut Butter', 'butter')).toBe(false);
    expect(search('Peanut Butter Morsels', 'peanut butter')).toBe(false);
    expect(search('Peanut Butter & Choc Muddy Buddies', 'peanut butter')).toBe(false);
    expect(search('Skippy Peanut Butter', 'peanut butter')).toBe(true);
    expect(search('Land O Lakes Butter', 'butter')).toBe(true);
    expect(search('Water Chestnuts', 'water')).toBe(false);
    expect(search('Zevia Zero Sugar Water', 'water')).toBe(false);
    expect(search('Niagara Drinking Water', 'water')).toBe(true);
    expect(search('Dutch Farms Cream Cheese Bar', 'cheese')).toBe(false);
    expect(search('Dutch Farms Cream Cheese Bar', 'cream cheese')).toBe(true);
    expect(search('Dutch Farms Bagels or English Muffins 5-6 Ct. - Cream Cheese 8 Oz. Bar', 'cream cheese')).toBe(true); // matches by its part; it is a multi-product title
    expect(search('Betty Crocker Cookie Mix', 'cookies')).toBe(false);
    expect(search('Oreo Mini House Cookie Kit', 'cookies')).toBe(false);
    expect(search('Chips Ahoy Cookies', 'cookies')).toBe(true);
    expect(search('Muscle Milk Protein Shake', 'milk')).toBe(false);
    expect(search('Lifeway Kefir Low Fat Milk Smoothie 32 oz.', 'milk')).toBe(false);
    expect(search('Fairlife Milk', 'milk')).toBe(true);
  });
  it('side types keep a label for the type chips', () => {
    expect(productType('Sweet Potatoes', 'potatoes')?.label).toBe('Sweet potatoes');
    expect(productType('Green Giant Frozen Corn', 'corn')).toMatchObject({ label: 'Frozen', rank: 1 });
    expect(productType('Cold Smoked Salmon', 'salmon')).toMatchObject({ label: 'Smoked', rank: 1 });
    expect(productType('Sparkling Water', 'water')).toMatchObject({ label: 'Sparkling', rank: 1 });
  });
});

describe('R7 synonyms', () => {
  it('oranges also finds mandarins, clementines, Cuties and Halos', () => {
    expect(search('Cuties California Seedless Mandarins', 'oranges', { currentPrice: 4.99, postPriceText: 'With Card' })).toBe(true);
    expect(search('Halos Mandarins 3 lb.', 'orange')).toBe(true);
    expect(search('Clementines 2 lb.', 'oranges')).toBe(true);
  });
  it('a synonym is not a type the shopper asked for: oranges keep the navels', () => {
    expect(search('Navel Oranges', 'oranges')).toBe(true);
    expect(queryVariants('oranges', false)).toEqual(['oranges']);
    expect(queryVariants('oranges')).toEqual(expect.arrayContaining(['oranges', 'mandarins', 'cuties']));
  });
  it('ground beef also finds ground chuck; lettuce also finds romaine', () => {
    expect(search('Ground Chuck', 'ground beef', { currentPrice: 4.99, postPriceText: 'lb' })).toBe(true);
    expect(search('80% Lean Ground Chuck', 'ground beef')).toBe(true);
    expect(search('Romaine Hearts', 'lettuce')).toBe(true);
    expect(search('Iceberg Lettuce', 'lettuce')).toBe(true);
  });
});

describe('R3 multi-product titles', () => {
  it('splits on "or", commas and sentence ends; a bare size stays with its product', () => {
    expect(splitTitle('Los Altos Cheese, 16 oz., Chobani Yogurt 4 Pk.')).toEqual(['Los Altos Cheese 16 oz.', 'Chobani Yogurt 4 Pk.']);
    expect(splitTitle('Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb.')).toEqual(['Raspberries', 'Blackberries 6 oz.', 'Navel Oranges 1 lb.']);
    expect(splitTitle('12 OZ. DANISH STYLE BUTTER COOKIES')).toEqual(['12 OZ DANISH STYLE BUTTER COOKIES']);
    expect(splitTitle('Canada Dry, 7-Up or Dr Pepper 1.25 liter, The Greek Gods Yogurt 5 oz. Bumble Bee Tuna Pouches 2.5 oz.')).toHaveLength(5);
  });
  it('several products: the matching part speaks for the title', () => {
    expect(titleInfo('Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb.', 'oranges')).toEqual({ multi: true, segment: 'Navel Oranges 1 lb.' });
    expect(titleInfo('Red Mangos, Washington Granny Smith Apples, D\'Aligot Potatoes, Red Grapefruit', 'apples').multi).toBe(true);
    expect(titleInfo('Los Altos Cheese, 16 oz., Chobani Yogurt 4 Pk.', 'yogurt')).toEqual({ multi: true, segment: 'Chobani Yogurt 4 Pk.' });
    expect(titleInfo('Maradol Papaya lb., Jicama lb., Plantains lb., Jalapeño Peppers lb., Cilantro Bunch, Aloe Vera Leaves ea. or Knob Onions Bunch', 'onions').multi).toBe(true);
    expect(titleInfo('Canada Dry, 7-Up or Dr Pepper 1.25 liter, The Greek Gods Yogurt 5 oz. Bumble Bee Tuna Pouches 2.5 oz.', 'tuna')).toMatchObject({ multi: true, segment: 'Bumble Bee Tuna Pouches 2.5 oz.' });
    expect(titleInfo('Fresh Thyme Pasture-Raised Eggs or Butter', 'eggs').multi).toBe(true);
    expect(titleInfo("Michelina's Entrées or Pizza 4.5-8.5 oz. Green Giant Box Vegetables 7-8 oz. Frozen The Greek Gods Yogurt 5 oz.", 'frozen pizza').multi).toBe(true);
  });
  it('a variety line is one product', () => {
    expect(titleInfo('Honeycrisp or Sugar Bee Apples', 'apples').multi).toBe(false);
    expect(titleInfo('Fuji, Granny Smith or Gala Apples', 'apples').multi).toBe(false);
    expect(titleInfo('Boneless Pork Chops or Half Cut Bone-In', 'pork chops').multi).toBe(false);
    expect(titleInfo('Fresh Boneless, Skinless Chicken Breasts', 'chicken breast').multi).toBe(false);
    expect(titleInfo('Pleasant View Milk Whole, 2%, 1%, Skim Gallon', 'milk').multi).toBe(false);
    expect(titleInfo('H-E-B Premium Red or White Grapes', 'grapes').multi).toBe(false);
    expect(titleInfo('Navel Oranges 8 lb. bag or Mandarins 3 lb. bag', 'oranges').multi).toBe(false); // both are oranges
  });
  it('a look-alike in another part of the title does not drop the real product', () => {
    expect(search('Bettino Jasmine Rice 5 lb or Lombardi Organic Apple Cider Vinegar 1 Ltr', 'apple')).toBe(false); // the matching part is the vinegar
    expect(search('Florida\'s Natural Juice 89 oz., Navel Oranges 4 lb. bag', 'oranges')).toBe(true);
    expect(productType("San Pellegrino Fruit Drinks, Cage Free Eggs 12 ct.", 'eggs')).toMatchObject({ id: 'cagefree' });
  });
});
