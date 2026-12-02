// Keeps only real matches for a shopping-list item. Flipp returns noise ("Deer Park water" for bread,
// "Kahlua" for coffee, marshmallows for milk). An item is kept when ALL of these hold:
//  1. every word of the query (or of a synonym) is in the name as a whole word, singular or plural;
//  2. Flipp's food category is "Food Items" or "Beverages". A missing category (null) is accepted only for a
//     food query and only when the name has no non-food word and the store is not a craft/decor/beauty shop;
//  3. it is not alcohol, pet food or a pet store, and not a known look-alike for that word
//     (milk: shakes, chocolate, plant milks ...). A look-alike word is allowed again if the user typed it
//     ("almond milk", "peanut butter");
//  4. HEAD NOUN (food queries): the query must be the product itself, not a modifier of another product.
//     "Honey Smoked Ham", "Honey Roasted Peanuts", "Honey Gold Potatoes", "Orange Chicken", "Apple Juice" are not honey,
//     oranges or apples. See `isHead`. A name that fails 1-4 only because of rule 3 or 4 is "Other products" in the Search tab.
import type { FlippItem } from './flipp';

const FOOD_CATEGORIES = new Set(['Food Items', 'Beverages']);

/** A few synonyms. Each entry is another full query that counts as the same thing. */
const SYNONYMS: Record<string, string[]> = {
  yogurt: ['yoghurt'],
  soda: ['pop', 'cola'],
  'ground beef': ['hamburger', 'ground chuck', 'ground sirloin', 'ground round'],
  'orange juice': ['oj'],
  'chicken breast': ['chicken breasts'],
  'bell pepper': ['pepper'],
  scallion: ['green onion'],
  cilantro: ['coriander'],
  // "coffee powder" is how many people say ground or instant coffee.
  'coffee powder': ['ground coffee', 'instant coffee'],
  'coffee bean': ['whole bean coffee'],
  'whole bean': ['whole bean coffee'],
  'k cup': ['coffee pods', 'k cup coffee'],
  pod: ['coffee pods', 'k cup coffee'],
  'coffee pod': ['k cup coffee'],
  'single serve coffee': ['coffee pods', 'k cup coffee'],
};

/**
 * Soft synonyms: extra names for the same shelf product. They help the name match, but they are never read as a
 * type the shopper asked for ("oranges" also finds Cuties, yet must not narrow to the mandarin type).
 */
const SOFT_SYNONYMS: Record<string, string[]> = {
  orange: ['mandarins', 'clementines', 'cuties', 'halos', 'tangerines', 'peelz'],
  'ground beef': ['ground chuck', 'ground sirloin', 'ground round'],
  lettuce: ['romaine', 'iceberg'],
  oatmeal: ['old fashioned oats', 'rolled oats', 'quick oats', 'instant oats'],
  'pasta sauce': ['spaghetti sauce', 'marinara sauce'],
};

const ALCOHOL = [
  'liqueur', 'liquor', 'rum', 'vodka', 'whiskey', 'whisky', 'bourbon', 'tequila', 'gin', 'cognac', 'brandy',
  'wine', 'beer', 'lager', 'ipa', 'stout', 'pilsner', 'prosecco', 'champagne', 'cask', 'mezcal', 'sake',
];
const PET = ['dog', 'puppy', 'cat', 'kitten', 'pet', 'cats', 'dogs'];
const NOT_FOOD_STORE = /liquor|petsmart|petco/i;

/** Words that make a name a different product for this head word of the query. */
const LOOKALIKES: Record<string, string[]> = {
  milk: [
    'shake', 'chocolate', 'cocoa', 'condensed', 'evaporated', 'marshmallow', 'ricotta', 'yogurt', 'yoghurt',
    'cheese', 'almond', 'oat', 'soy', 'plant', 'coconut', 'cashew', 'nut', 'rice', 'cookie', 'cereal',
    'muscle', 'protein', 'kefir', 'smoothie',
  ],
  butter: [
    'peanut', 'almond', 'cashew', 'sunflower', 'cocoa', 'shea', 'cookie', 'croissant', 'popcorn', 'bean', 'cracker', 'cake', 'cup',
    'pickle', 'bread', 'spread', 'spreadable', 'pecan', 'toffee',
  ],
  peanut: ['morsel', 'christmas', 'tree', 'muddy', 'buddies', 'reese', 'reeses', 'candy', 'brittle', 'cereal', 'pretzel'],
  egg: ['quiche', 'noodle', 'roll', 'salad', 'sandwich', 'nog', 'replacer', 'substitute', 'dye', 'kit', 'scramble'],
  cereal: ['bar', 'treat'],
  bread: ['pudding', 'crumb', 'crumbs'],
  coffee: ['creamer', 'cake', 'filter', 'maker', 'mug', 'ice cream', 'yogurt', 'energy'],
  breast: ['stuffed', 'breaded', 'strip', 'nugget', 'tender', 'patty', 'canned', 'popcorn', 'cordon', 'parmesan', 'cutlet', 'bite'],
  banana: ['chip', 'bread', 'pudding', 'leaf', 'leave', 'tart'],
  cheese: [
    'cake', 'cracker', 'puff', 'sauce', 'dip', 'cream', 'bagel', 'muffin', 'pizza', 'macaroni', 'mac', 'ravioli', 'tortellini', 'quesadilla',
  ],
  juice: ['box', 'pouch'],
  chicken: ['stuffed', 'breaded', 'nugget', 'soup', 'broth', 'noodle', 'flavor', 'parmesan', 'orange', 'teriyaki', 'sesame', 'tso', 'kung', 'popcorn'],
  grape: ['nut', 'cereal', 'jelly', 'jam', 'soda', 'tomato', 'gummy', 'popsicle', 'candy'],
  tuna: ['dip', 'salad', 'casserole', 'helper', 'kit', 'sushi'],
  cookie: ['mix', 'kit', 'milk', 'calendar', 'cottage', 'house', 'sheet', 'waffle', 'cone', 'fruit', 'body', 'wash', 'cutter', 'scented', 'candle', 'ice cream', 'cream', 'cereal', 'yogurt', 'soap'],
  steak: ['pork', 'salmon', 'tuna', 'swordfish', 'halibut', 'sauce', 'seasoning', 'fries', 'cheesesteak', 'sandwich', 'knife', 'knives'],
  salmon: ['canned', 'dip', 'burger', 'patty', 'jerky', 'spread', 'pate'],
  shrimp: ['breaded', 'dip', 'ramen', 'noodle', 'chip', 'seasoning', 'tray'],
  bacon: ['bit', 'pepperoni', 'jam', 'dressing', 'seasoning', 'tortilla', 'salt', 'sandwich', 'wrapped', 'topping', 'macaroni'],
  water: ['chestnut', 'cracker', 'filter', 'pitcher', 'bottle', 'heater', 'softener', 'gun', 'toy', 'balloon', 'bead', 'proof', 'cooler'],
};

/** Lower case, no accents/punctuation, apostrophes dropped, words split on anything else. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** The word, its plural and its singular. */
export function forms(word: string): string[] {
  const out = new Set([word, `${word}s`, `${word}es`]);
  if (word.endsWith('ies') && word.length > 4) out.add(`${word.slice(0, -3)}y`);
  else if (word.endsWith('es') && word.length > 3) out.add(word.slice(0, -2));
  if (word.endsWith('s') && word.length > 3) out.add(word.slice(0, -1));
  if (word.endsWith('y') && word.length > 2) out.add(`${word.slice(0, -1)}ies`);
  return [...out];
}

/** Singular-ish key so "eggs" and "egg" share one look-alike list. */
function headKey(word: string): string {
  return forms(word).find((f) => f in LOOKALIKES) ?? word;
}

const hasWord = (nameTokens: Set<string>, w: string) => forms(w).some((f) => nameTokens.has(f));

/** Phrase words (can be two words, like "ice cream") checked against the token string. */
function hasPhrase(nameTokens: string[], phrase: string): boolean {
  const p = tokens(phrase);
  if (p.length === 1) return hasWord(new Set(nameTokens), p[0]);
  const joined = ` ${nameTokens.join(' ')} `;
  return joined.includes(` ${p.join(' ')} `);
}

/**
 * The query and its other names. `soft` = false gives only what the shopper typed (plus the hard synonyms),
 * which is what decides the type they asked for.
 */
export function queryVariants(query: string, soft = true): string[] {
  const q = tokens(query).join(' ');
  if (!q) return [];
  const out = new Set<string>([q]);
  const same = (key: string) => q === key || forms(q).includes(key) || forms(key).includes(q);
  for (const [key, list] of Object.entries(SYNONYMS)) {
    if (same(key)) for (const s of list) out.add(s);
    if (list.includes(q)) out.add(key);
  }
  if (soft) for (const [key, list] of Object.entries(SOFT_SYNONYMS)) if (same(key)) for (const s of list) out.add(s);
  return [...out];
}


// ---- Product types -------------------------------------------------------------------------------
// A general word like "coffee" should find the main grocery product, not a cold brew bottle. For common
// items we know the types and the words that identify them. A name gets the first type whose cue it has.
// Types marked `only` are shown when the query asks for them ("iced coffee", "oat milk"), never for the plain word.
// `rank` 1 = a side type: kept (with its label) but it never beats the main product.
export interface ProductType {
  id: string;
  /** Short text for the subtitle. */
  label: string;
  /** 0 = main product. Higher ranks never win "best deal" while a lower rank is available. */
  rank: number;
}

interface TypeDef {
  id: string;
  label: string;
  cues: string[];
  only?: boolean;
  rank?: number;
}
interface Family {
  /** Phrases of the query that make this family apply. */
  heads: string[];
  types: TypeDef[];
  /** Type of a name with no cue. */
  fallback?: TypeDef;
}

const FRESH: TypeDef = { id: 'fresh', label: 'Fresh', cues: [] };
/** A different product that shares the word ("Orange Chicken", "Apple Juice"): shown only when typed. */
const other = (id: string, label: string, ...cues: string[]): TypeDef => ({ id, label, cues, only: true });

const FAMILIES: Family[] = [
  {
    heads: ['coffee'],
    types: [
      { id: 'pods', label: 'Pods', cues: ['pods', 'k cup', 'kcup', 'single serve', 'capsules'] },
      { id: 'mushroom', label: 'Mushroom coffee', cues: ['mushroom', 'adaptogen'], only: true },
      { id: 'instant', label: 'Instant', cues: ['instant', 'crystals'], rank: 1 },
      {
        id: 'rtd',
        label: 'Ready to drink',
        cues: ['iced', 'cold brew', 'bottled', 'latte', 'frappuccino', 'macchiato', 'ready to drink', 'rtd', 'double shot', 'doubleshot', 'cappuccino'],
        only: true,
      },
      { id: 'whole', label: 'Whole bean', cues: ['whole bean', 'beans'] },
      { id: 'ground', label: 'Ground', cues: ['ground'] },
    ],
  },
  {
    heads: ['milk'],
    types: [
      { id: 'plant', label: 'Plant-based', cues: ['almond', 'oat', 'soy', 'coconut', 'cashew', 'rice', 'plant', 'nut', 'pea'], only: true },
      { id: 'flavored', label: 'Flavored', cues: ['chocolate', 'cocoa', 'strawberry', 'vanilla', 'shake', 'milkshake'], only: true },
      { id: 'canned', label: 'Canned', cues: ['condensed', 'evaporated'], only: true },
      { id: 'lactose', label: 'Lactose-free', cues: ['lactose'] },
      { id: 'half', label: 'Half gallon', cues: ['half gallon', 'half', '1 2 gallon'] },
      { id: 'gallon', label: 'Gallon', cues: ['gallon'] },
    ],
    fallback: { id: 'dairy', label: 'Dairy', cues: [] },
  },
  {
    heads: ['egg'],
    types: [
      { id: 'liquid', label: 'Egg whites', cues: ['egg white', 'liquid', 'egg beaters', 'substitute'], only: true },
      { id: 'boiled', label: 'Hard-boiled', cues: ['hard boiled', 'hardboiled', 'boiled', 'peeled'], only: true },
      { id: 'pasture', label: 'Pasture-raised', cues: ['pasture raised', 'pasture'] },
      { id: 'cagefree', label: 'Cage-free', cues: ['cage free'] },
      { id: 'organic', label: 'Organic', cues: ['organic'] },
    ],
    fallback: { id: 'shell', label: 'Shell eggs', cues: [] },
  },
  {
    heads: ['bread'],
    types: [
      { id: 'garlic', label: 'Garlic bread', cues: ['garlic', 'cheesy', 'texas toast'], only: true },
      { id: 'sweet', label: 'Sweet bread', cues: ['banana', 'pumpkin', 'zucchini', 'cinnamon', 'sweet', 'chocolate', 'cranberry'], only: true },
      { id: 'sourdough', label: 'Sourdough', cues: ['sourdough'] },
      { id: 'wheat', label: 'Whole wheat', cues: ['whole wheat', 'wheat', 'whole grain', 'multigrain', 'seeded'] },
      { id: 'white', label: 'White', cues: ['white'] },
    ],
    fallback: { id: 'loaf', label: 'Loaf', cues: [] },
  },
  {
    heads: ['chicken breast'],
    types: [
      { id: 'cooked', label: 'Cooked', cues: ['cooked', 'grilled', 'rotisserie', 'roasted'], only: true },
      { id: 'thin', label: 'Thin sliced', cues: ['thin sliced', 'thinly sliced', 'thin'] },
      { id: 'bonein', label: 'Bone-in', cues: ['bone in'] },
      { id: 'boneless', label: 'Boneless', cues: ['boneless'] },
      { id: 'frozen', label: 'Frozen', cues: ['frozen'] },
    ],
  },
  // ---- Produce and pantry words that also name other products (audit 2 Dec 2026: R2) ----
  {
    heads: ['orange'],
    types: [
      other('juice', 'Juice', 'juice', 'oj'),
      other('soda', 'Soda', 'soda', 'crush', 'sparkling', 'fanta', 'sunkist', 'pop', 'seltzer', 'drink', 'cola', 'tea'),
      other('chicken', 'Orange chicken', 'chicken', 'sauce', 'glaze', 'beef', 'pork', 'shrimp', 'bowl'),
      other('other', 'Other', 'blossom', 'rose', 'roughy', 'pepper', 'marmalade', 'extract', 'candy', 'slices', 'cream', 'cheddar', 'cranberry', 'chocolate', 'cake', 'cookie', 'muffin', 'scented', 'sherbet', 'sorbet', 'popsicle'),
      { id: 'mandarin', label: 'Mandarins', cues: ['mandarin', 'clementine', 'cuties', 'halos', 'tangerine', 'peelz', 'easy peel'] },
      { id: 'navel', label: 'Navel', cues: ['navel', 'valencia', 'cara cara', 'blood'] },
    ],
    fallback: FRESH,
  },
  {
    heads: ['apple'],
    types: [
      other('vinegar', 'Vinegar', 'vinegar'),
      other('juice', 'Juice', 'juice', 'cider', 'sparkling'),
      other('bakery', 'Pie and pastry', 'pie', 'turnover', 'strudel', 'crisp', 'fritter', 'danish', 'pastry', 'cake', 'muffin', 'bread', 'cobbler', 'tart', 'donut'),
      other('sauce', 'Sauce', 'sauce', 'butter', 'jelly', 'jam', 'compote'),
      other('other', 'Other', 'iphone', 'ipad', 'watch', 'airpods', 'macbook', 'candle', 'wallflower', 'scented', 'fragrance', 'soap', 'lotion', 'jacks', 'cinnamon', 'cereal', 'oatmeal', 'bar', 'snack', 'chips', 'candy'),
    ],
    fallback: FRESH,
  },
  {
    heads: ['potato'],
    types: [
      { id: 'sweet', label: 'Sweet potatoes', cues: ['sweet', 'yam'], rank: 1 },
      other('instant', 'Instant', 'instant', 'mashed', 'au gratin', 'scalloped'),
      other('mix', 'Boxed mix', 'mix', 'pancake', 'betty crocker', 'idahoan', 'helper', 'kit'),
      other('chips', 'Chips', 'chips', 'crisps', 'pringles', 'sticks', 'stix', 'pretzel'),
      other('frozen', 'Frozen', 'frozen', 'fries', 'tots', 'hash', 'hashbrown', 'wedges', 'patties'),
      other('prepared', 'Prepared', 'salad', 'soup', 'pierogies', 'gnocchi', 'bread', 'rolls', 'vodka'),
    ],
    fallback: FRESH,
  },
  {
    heads: ['tomato'],
    types: [
      other('canned', 'Canned', 'diced', 'paste', 'sauce', 'rotel', 'ro tel', 'clamato', 'cocktail', 'crushed', 'canned', 'stewed', 'peeled', 'puree', 'soup', 'ketchup', 'salsa', 'juice', 'sun dried', 'sundried', 'bruschetta', 'passata', 'marinara', 'bloody', 'chili', 'dressing', 'bisque', 'del monte', 'hunts', 'contadina', 'muir glen', 'red gold', 'cento', 'pomi', 'can'),
    ],
    fallback: FRESH,
  },
  {
    heads: ['lemon', 'lime'],
    types: [
      other('other', 'Other', 'drops', 'cough', 'juice', 'trigger', 'cleaner', 'bars', 'mint', 'candy', 'tea', 'pledge', 'lysol', 'sparkling', 'pepper', 'seasoning', 'extract', 'zest', 'cake', 'cookies', 'sorbet', 'dish', 'soap', 'scented', 'wipes', 'spray', 'cream', 'cheesecake', 'pie'),
    ],
    fallback: FRESH,
  },
  {
    heads: ['strawberry'],
    types: [
      other('flavored', 'Flavored', 'gansito', 'pinguinos', 'submarinos', 'choco', 'cake', 'yogurt', 'jelly', 'jam', 'preserves', 'syrup', 'ice cream', 'pastry', 'toaster', 'cereal', 'bar', 'wafer', 'flavored', 'drink', 'soda', 'lemonade', 'shake', 'smoothie', 'milk', 'banana', 'popsicle', 'gummies', 'candy', 'sauce', 'topping', 'frosting', 'snacks'),
      { id: 'frozen', label: 'Frozen', cues: ['frozen'], rank: 1 },
    ],
    fallback: FRESH,
  },
  {
    heads: ['avocado'],
    types: [other('other', 'Other', 'toast', 'pulp', 'oil', 'dip', 'guacamole', 'dressing', 'mayo', 'hummus', 'spread', 'sauce', 'salsa', 'roll', 'chips', 'mash', 'ranch', 'tostada')],
    fallback: FRESH,
  },
  {
    heads: ['salmon'],
    types: [{ id: 'smoked', label: 'Smoked', cues: ['smoked', 'lox'], rank: 1 }],
    fallback: FRESH,
  },
  {
    heads: ['onion'],
    types: [other('other', 'Other', 'rings', 'dip', 'soup', 'powder', 'crispy', 'fried', 'salt', 'ranch', 'chips', 'minced', 'dried', 'flakes', 'burger', 'dressing')],
    fallback: FRESH,
  },
  {
    heads: ['sugar'],
    types: [other('other', 'Other', 'snap', 'pea', 'cookie', 'scrub', 'free', 'cereal', 'glaze', 'wafer', 'swaps', 'body', 'onesie', 'toy')],
  },
  {
    heads: ['flour'],
    types: [other('other', 'Tortillas', 'tortilla', 'riquisimas', 'caseras', 'taco', 'gorditas', 'burrito', 'wraps', 'wrap')],
  },
  {
    heads: ['water'],
    types: [
      other('flavored', 'Flavored', 'zevia', 'energy', 'coconut', 'vitamin', 'tonic', 'flavored', 'caffeinated'),
      { id: 'sparkling', label: 'Sparkling', cues: ['sparkling', 'seltzer', 'club soda'], rank: 1 },
    ],
    fallback: { id: 'still', label: 'Bottled', cues: [] },
  },
  {
    heads: ['pizza'],
    types: [other('crust', 'Crust and dough', 'crust', 'dough', 'rolls', 'sauce', 'kit', 'seasoning', 'cutter', 'stone', 'bagel bites')],
    fallback: { id: 'pizza', label: 'Pizza', cues: [] },
  },
  {
    heads: ['rice'],
    types: [
      other('mix', 'Rice mix', 'mix', 'dinner', 'roni', 'pudding', 'taco shells', 'side', 'seasoned', 'spanish', 'jambalaya', 'gumbo', 'creole', 'krispies', 'cakes', 'crispy', 'cereal', 'chex', 'vinegar', 'noodles', 'paper'),
      { id: 'ready', label: 'Ready rice', cues: ['bowls', 'ready', 'microwave', 'cups', 'steamed', 'instant'], rank: 1 },
    ],
    fallback: { id: 'dry', label: 'Rice', cues: [] },
  },
  {
    heads: ['pasta'],
    types: [
      other('sauce', 'Sauce', 'sauce', 'marinara', 'alfredo'),
      { id: 'prepared', label: 'Prepared', cues: ['salad', 'side', 'roni', 'kit', 'bake', 'bowl', 'dinner', 'meal', 'cups'], rank: 1 },
    ],
    fallback: { id: 'pasta', label: 'Pasta', cues: [] },
  },
  {
    heads: ['corn'],
    types: [
      other('other', 'Other', 'husks', 'hoja', 'tortilla', 'chips', 'oil', 'starch', 'syrup', 'meal', 'bread', 'muffin', 'flakes', 'cereal', 'chex', 'dog', 'nuts', 'masa', 'pop', 'tamales', 'dip', 'salsa', 'relish', 'snacks'),
      { id: 'cob', label: 'On the cob', cues: ['cob', 'ears'] },
      { id: 'canned', label: 'Canned', cues: ['canned', 'creamed', 'cream', 'kernel', 'niblets'], rank: 1 },
      { id: 'frozen', label: 'Frozen', cues: ['frozen', 'steamers', 'steam'], rank: 1 },
    ],
    fallback: FRESH,
  },
  {
    heads: ['oatmeal'],
    types: [other('bars', 'Bars and cookies', 'bar', 'cookie', 'fig', 'cap n crunch', 'chewy', 'granola', 'muffin', 'bites')],
    fallback: { id: 'oatmeal', label: 'Oatmeal', cues: [] },
  },
  {
    heads: ['chip'],
    types: [
      other('baking', 'Baking chips', 'chocolate', 'baking', 'morsels', 'butterscotch', 'mint', 'toffee', 'cookie', 'dough', 'ice cream', 'fish'),
      { id: 'tortilla', label: 'Tortilla', cues: ['tortilla', 'nacho', 'corn'] },
      { id: 'potato', label: 'Potato', cues: ['potato', 'kettle', 'ruffles', 'lays', 'pringles', 'crisps'] },
      { id: 'veggie', label: 'Other chips', cues: ['banana', 'plantain', 'veggie', 'vegetable', 'apple', 'kale', 'pita', 'bagel', 'pork', 'rind', 'cassava', 'chickpea', 'lentil', 'protein', 'sweet'], rank: 1 },
    ],
    fallback: { id: 'chips', label: 'Chips', cues: [] },
  },
];

/** Words that tell a grocery query from a hardware or beauty one ("oil" is food, "motor oil" is not). */
const FOOD_WORDS = new Set(
  (
    'egg milk bread banana orange apple strawberry blueberry raspberry blackberry berry grape avocado tomato potato onion lettuce chicken breast thigh wing ' +
    'beef ground steak bacon pork chop salmon shrimp fish tilapia cod crab lobster cheese butter yogurt yoghurt cream sour cheddar mozzarella parmesan ' +
    'coffee juice water soda pop chip cereal rice pasta sauce peanut almond cashew flour sugar oil olive canola vegetable cooking coconut cookie cracker ' +
    'ice pizza frozen lemon lime broccoli carrot corn bean tuna oatmeal oats oat bagel tortilla black canned broth turkey ham sausage hotdog deli salami ' +
    'salt pepper honey jam jelly popcorn pretzel muffin cake donut candy chocolate vanilla spinach kale celery cucumber garlic mushroom cabbage pea salad ' +
    'fruit mango pineapple watermelon melon peach pear plum cherry kiwi papaya jicama plantain cilantro jalapeno romaine iceberg sparkling bottled grapefruit ' +
    'purified spring seedless organic fresh whole large white brown red green yellow sweet diced shredded sliced mixed dried instant baby lean sandwich ' +
    'soup noodle spaghetti macaroni mac hamburger burger roll bun waffle pancake syrup oatmeal granola snack bar nut seed bake mix dough ketchup mustard ' +
    'mayo mayonnaise dressing vinegar salsa dip hummus tofu lamb veal ribs roast wings drumstick thighs tender nugget patty'
  ).split(' '),
);

const isFoodWord = (w: string): boolean => forms(w).some((f) => FOOD_WORDS.has(f));

const familyFor = (variants: string[]): Family | null =>
  FAMILIES.find((f) => f.heads.some((h) => variants.some((v) => hasPhrase(tokens(v), h)))) ?? null;

/** Families can also apply because the query names a type ("iced coffee" has the cue "iced"). */
function wantedIds(fam: Family, variants: string[]): Set<string> {
  const out = new Set<string>();
  for (const t of fam.types) if (t.cues.some((c) => variants.some((v) => hasPhrase(tokens(v), c)))) out.add(t.id);
  return out;
}

function classify(fam: Family, name: string): TypeDef | null {
  const nt = tokens(name);
  return fam.types.find((t) => t.cues.some((c) => hasPhrase(nt, c))) ?? fam.fallback ?? null;
}


// ---- Titles with several products -------------------------------------------------------------------
// Ads like "Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb." list several products under one price.
// Only the part that holds the query words says what the shopper gets; the rest is another product.
const SIZE_ONLY = /^\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*(?:fl\.?\s*)?(?:oz|lbs?|ct|count|pk|pack|gal|qt|pt|l|ml|liters?|ltr|ea|each)\.?(?:\s*bags?)?$/i;
const HAS_SIZE = /\d\s*-?\s*(?:fl\.?\s*)?(?:oz|lbs?|ct|count|pk|pack|gal|qt|pt|ml|liters?|ltr|l)\b|\b(?:lb|lbs|ea|each|bunch|ct|pkg)\b\.?/i;
const ABBR = /\b(st|dr|mr|mrs|ms|jr|sr|vs|inc|co|no)\./gi;

/** Words that describe one product ("Half Cut Bone-In", "Granny Smith"): a segment made only of these is a variety, not another product. */
const VARIANT_WORDS = new Set(
  (
    'fresh frozen organic natural large small medium extra jumbo whole half cut bone bones in boneless skinless lean thin thick sliced center family pack ' +
    'value bag bulk red green yellow white gold golden black brown purple sweet seedless ripe vine hass gala fuji granny smith honeycrisp delicious pink lady ' +
    'mcintosh braeburn envy jazz cosmic crisp sugar bee ambrosia empire navel valencia cara blood russet yukon idaho roma cherry grape beefsteak mini ' +
    'or and with the of assorted varieties variety select selected washington california florida mexico peruvian local usa imported premium grade a ' +
    'wild farm raised cage free pasture raised brand bunch each skim gallon reduced fat low lowfat nonfat vitamin d lactose homogenized pasteurized quart pint half'
  ).split(' '),
);

/** The product parts of an ad title ("A or B", "A, B", "A. B"); a bare size ("16 oz.") joins the part before it. */
export function splitTitle(name: string): string[] {
  const s = name.replace(/[•·]/g, ';').replace(ABBR, (m) => m.replace('.', '\u0000'));
  const raw = s.split(/\s+or\s+|,\s+|\.\s+(?=[A-Z0-9])|;\s*|\s+[-–—]\s+/).map((x) => x.replace(/\u0000/g, '.').trim()).filter(Boolean);
  const out: string[] = [];
  let lead = ''; // a size at the very start ("12 OZ. DANISH STYLE BUTTER COOKIES") belongs to the part after it
  for (const seg of raw) {
    if (SIZE_ONLY.test(seg)) {
      if (out.length > 0) out[out.length - 1] += ` ${seg}`;
      else lead = seg;
    } else {
      out.push(lead ? `${lead} ${seg}` : seg);
      lead = '';
    }
  }
  if (lead) out.push(lead);
  return out;
}

function otherProduct(seg: string, queryWords: Set<string>): boolean {
  if (HAS_SIZE.test(seg)) {
    // "Medium 43.5 oz." after "Ground Coffee,": a size and a descriptor, not another product.
    const rest = tokens(seg).filter((w) => !/^\d+$/.test(w) && w.length > 1 && !NOISE.has(w));
    return !(rest.length > 0 && rest.every((w) => VARIANT_WORDS.has(w) || forms(w).some((f) => VARIANT_WORDS.has(f))));
  }
  // Digits and single letters ('H-E-B' -> h, e, b) say nothing about the product.
  const words = tokens(seg).filter((w) => !/^\d+$/.test(w) && w.length > 1);
  if (words.length === 0) return false;
  if (words.every((w) => VARIANT_WORDS.has(w) || forms(w).some((f) => VARIANT_WORDS.has(f)))) return false;
  if (words.length >= 2) return true;
  return words.length === 1 && isFoodWord(words[0]) && !queryWords.has(words[0]);
}

export interface TitleInfo {
  /** Several products under one price. */
  multi: boolean;
  /** The part of the title that holds the query words (the whole title when it is one product). */
  segment: string;
}

export function titleInfo(name: string, query: string): TitleInfo {
  const whole = { multi: false, segment: name };
  const segs = splitTitle(name);
  if (segs.length < 2) return whole;
  const variants = queryVariants(query);
  const holds = (seg: string) => {
    const set = new Set(tokens(seg));
    return variants.some((v) => tokens(v).every((w) => hasWord(set, w)));
  };
  const typed = new Set(variants.flatMap((v) => tokens(v)).flatMap(forms));
  let mine = segs.filter(holds);
  if (mine.length === 0) {
    // The query words are spread over a list of products ("frozen pizza" in "Michelina's ... Pizza 4.5 oz. Green Giant ... Frozen"):
    // it is a multi-product title when several parts are products of their own; the parts with any query word speak for it.
    const any = (seg: string) => tokens(seg).some((w) => typed.has(w) && !['frozen', 'fresh', 'organic'].includes(w));
    if (segs.filter((s) => otherProduct(s, typed)).length < 2) return whole;
    mine = segs.filter(any);
    return { multi: true, segment: mine.length ? mine.join(' ') : name };
  }
  if (mine.length === segs.length) return whole;
  if (!segs.filter((s) => !holds(s)).some((s) => otherProduct(s, typed))) return whole;
  return { multi: true, segment: mine.join(' ') };
}

/** The text that decides the type and the look-alike rules: the matching part of a multi-product title, else the whole name. */
const scopeOf = (name: string, query: string): string => {
  const info = titleInfo(name, query);
  return info.multi ? info.segment : name;
};


// ---- Head noun ---------------------------------------------------------------------------------
// "honey" must be what the product IS. In "Honey Smoked Ham" the product is a ham: honey only describes it.
// Rule: clean the name (sizes, units, packaging words), then the query's last word must be the last content word,
// or be followed only by tail words that do not change the product ("Chicken Breast", "Eggs Large", "Apples Fuji").
// "X of Y" -> the head is Y ("Bunches of Oats", "Jar of Honey"); "X with Y" / "X in Y" -> the head is X.

/** Sizes, units, packaging and sales text: they say nothing about what the product is. */
const NOISE = new Set(
  (
    'oz ounce ounces lb lbs pound pounds ct count pk pkg pack packs gal gallon gallons qt quart quarts pt pint pints ml l liter liters ltr fl ea each ' +
    'dozen doz pc pcs piece pieces bag bags jar jars bottle bottles box boxes can cans carton cartons tub tubs pouch pouches container containers tray trays ' +
    'case family value club size sized bulk select selected varieties variety assorted approx avg average per crv plus tax deposit dep limit when you buy ' +
    'brand pre priced new squeeze bottled jumbo x bogo bogof sale deal save off only now exp usda inspected'
  ).split(' '),
);

/**
 * Words that may follow the query word without changing what the product is: cuts and parts, forms, grades, sizes,
 * colours and other descriptors. Anything else after the query word (ham, potatoes, cereal, juice ...) means the query
 * word was only a modifier.
 */
const TAIL_WORDS = new Set(
  (
    // cuts and parts
    'breast thigh wing drumstick leg tender tenderloin cutlet fillet filet steak chop roast loin rib ribs tip tips shank butt portion spiral half ' +
    'chuck sirloin round brisket flank neck back thin center cut cuts hock rump patty patties ' +
    // forms
    'slice sliced shredded shred chunk chunks block blocks stick sticks quarter quarters halves floret florets crown crowns spear spears heart hearts head heads ' +
    'bunch bunches loaf wedge wedges whole ground grated diced chopped minced crumbled cubed cube cubes cooked uncooked pieces peeled trimmed packed pitted ' +
    // varieties and descriptors
    'fresh frozen organic natural raw large jumbo extra medium small white brown cagefree free range freerange pasture pastureraised raised bonein boneless skinless skinon ' +
    'seedless navel red green yellow gold golden russet baby mini unsalted salted sweet plain classic original pure real simply local wild caught farm ' +
    'unfiltered unrefined filtered pressed virgin light lite dark low lowfat reduced fat nonfat skim percent vitamin d lactose homogenized pasteurized uht ' +
    'mgo umf gluten kosher halal non gmo vegan fully premium choice prime angus lean thick grade aa a ab'
  ).split(' '),
);
/** Extra tail words for one head word ("Honey Bear" is a squeeze bottle of honey). */
const HEAD_TAILS: Record<string, string[]> = { honey: ['bear', 'comb'], ranch: ['dressing', 'dressings', 'dip'], cheese: ['bar', 'bars', 'loaf', 'wedge', 'wedges', 'curds'] };

/** Two words that make one different product: the second word alone is not what the shopper means ("rice cake" is not cake). */
const COMPOUNDS = new Set([
  'rice cake', 'sour cream', 'ice cream', 'cream cheese', 'peanut butter', 'hot dog', 'egg roll', 'pot pie', 'corn dog', 'cotton candy',
  'cup cake', 'creme egg', 'easter egg', 'scotch egg', 'fish stick', 'cat food', 'dog food', 'baby food', 'cocoa butter', 'shea butter',
]);
/** A word before the query word that turns it around ("Chili No Beans"). */
const NEGATORS = new Set(['no', 'non', 'without', 'free']);

const MERGE_PAIRS: [string, string, string][] = [
  ['bone', 'in', 'bonein'], ['skin', 'on', 'skinon'], ['cage', 'free', 'cagefree'], ['free', 'range', 'freerange'], ['pasture', 'raised', 'pastureraised'],
  ['non', 'gmo', 'nongmo'],
];
const CUT_WORDS = new Set(['with', 'w', 'in', 'on', 'for', 'from']);
/** "X of Y": when X is a container, an amount or a cut, the product is Y ("Bottle of Raw Honey"); otherwise the name is read whole ("Cream of Chicken Soup" is a soup). */
const OF_HOLDERS = new Set(
  (
    'bottle jar bag box can carton tub pack case bunch bunches dozen loaf loaves head heads breast breasts fillet fillets thigh thighs wing wings pound pounds ' +
    'lb lbs ounce ounces oz gallon quart pint cup cups piece pieces slice slices stick sticks container tray basket pouch'
  ).split(' '),
);
/** Brand names that hold food words. Replaced before the head noun is found (longest first). */
const BRANDS: [RegExp, string][] = [
  [/fresh\s+from\s+/g, 'fresh '],
  [/made\s+(?:with|from)\s+/g, 'with '],
  [/honey\s+bunches\s+of\s+oats/g, 'cereal'],
  [/honey\s+nut\s+cheerios/g, 'cereal'],
  [/chicken\s+of\s+the\s+sea/g, 'cotsbrand'],
  [/honey\s+maid/g, 'hmaidbrand'],
  [/land\s+o\W*\s*lakes/g, 'landolakesbrand'],
  [/eggland\W*s\s+best/g, 'egglandsbrand'],
  [/sue\s+bee/g, 'suebeebrand'],
  [/bumble\s+bee/g, 'bumblebeebrand'],
  [/blue\s+diamond/g, 'bluediamondbrand'],
  [/nature\W*s\s+own/g, 'naturesownbrand'],
  [/pepperidge\s+farm/g, 'pfarmbrand'],
  [/dr\.?\s+pepper/g, 'drpepperbrand'],
  [/banana\s+boat/g, 'bananaboatbrand'],
  [/milk\W*bone/g, 'milkbonebrand'],
  [/butter\s+ball/g, 'butterballbrand'],
];

const isSizeToken = (t: string): boolean => /^\d/.test(t) || /^[a-z]$/.test(t) && t !== 'a' && t !== 'd';

/** Content words of one product name: bone-in style pairs merged, "X of Y" -> Y, "X with Y" -> X, sizes and packaging dropped. */
function contentWords(text: string, keep: Set<string>): string[] {
  let lower = text.toLowerCase().replace(/['’]/g, '\'');
  for (const [re, to] of BRANDS) lower = lower.replace(re, to);
  let t = tokens(lower);
  const merged: string[] = [];
  for (let i = 0; i < t.length; i++) {
    const pair = MERGE_PAIRS.find(([a, b]) => t[i] === a && t[i + 1] === b);
    if (pair) { merged.push(pair[2]); i++; } else merged.push(t[i]);
  }
  t = merged;
  if (!keep.has('of')) {
    const at = t.lastIndexOf('of');
    if (at > 0 && OF_HOLDERS.has(t[at - 1]) && t.slice(at + 1).some((w) => !NOISE.has(w) && !isSizeToken(w))) t = t.slice(at + 1);
  }
  const cut = t.findIndex((w, i) => i > 0 && CUT_WORDS.has(w) && !keep.has(w));
  if (cut > 0) t = t.slice(0, cut);
  return t.filter((w) => keep.has(w) || (!NOISE.has(w) && !isSizeToken(w) && !/^\d/.test(w)));
}

/** True when `variant` (one phrase of the query) is the head noun of `text`. */
function headOfPhrase(text: string, variant: string): 'exact' | 'variant' | null {
  const q = tokens(variant);
  if (q.length === 0) return null;
  const qForms = new Set(q.flatMap(forms));
  const words = contentWords(text, new Set([...qForms, ...q]));
  const last = q[q.length - 1];
  const extra: string[] = [...(HEAD_TAILS[last] ?? HEAD_TAILS[forms(last).find((f) => f in HEAD_TAILS) ?? ''] ?? [])];
  // The words that name the types of the query's own family ("Coffee Pods", "Ground Coffee") are still the product.
  const fam = familyFor([variant]);
  if (fam) for (const t of fam.types) if (!t.only) for (const c of t.cues) extra.push(...tokens(c));
  // A query that is a type of a family ("cold brew", "k cup") may be followed by the family's own word ("Cold Brew Coffee").
  const qj = q.join(' ');
  if (q.length >= 2) for (const f of FAMILIES) if (f.types.some((t) => t.cues.some((c) => tokens(c).join(' ') === qj))) for (const h of f.heads) extra.push(...tokens(h));
  const inName = new Set(words);
  if (!q.every((w) => hasWord(inName, w))) return null;
  let found: 'exact' | 'variant' | null = null;
  words.forEach((w, i) => {
    if (!forms(last).includes(w)) return;
    const before = i > 0 ? words[i - 1] : '';
    if (q.length === 1 && before && !qForms.has(before) && (NEGATORS.has(before) || forms(before).some((b) => forms(last).some((l) => COMPOUNDS.has(`${b} ${l}`))))) return;
    const tail = words.slice(i + 1);
    if (!tail.every((x) => forms(x).some((f) => TAIL_WORDS.has(f) || extra.includes(f)) || forms(last).includes(x))) return;
    if (tail.length === 0) found = 'exact';
    else found ??= 'variant';
  });
  return found;
}

/**
 * Is the query the head noun of this product name (see the rules above)? `scope` is the name, or the matching part of a
 * multi-product title. Parts after " - " ("Large Eggs - 12ct - Good & Gather") are tried one by one.
 */
export function headTier(scope: string, query: string): 'exact' | 'variant' | null {
  const variants = queryVariants(query);
  const parts = scope.split(/\s+[-–—]\s+/).filter((p) => /[a-z]/i.test(p));
  let best: 'exact' | 'variant' | null = null;
  for (const part of parts) for (const v of variants) {
    const t = headOfPhrase(part, v);
    if (t === 'exact') return 'exact';
    if (t) best = 'variant';
  }
  return best;
}
export const isHead = (scope: string, query: string): boolean => headTier(scope, query) !== null;

/** The type of a product for this query ("Ground", "Pods", "Plant-based"), or null when we have no types for it. */
export function productType(name: string, query: string): ProductType | null {
  const scope = scopeOf(name, query);
  if (isFoodQuery(query) && !isHead(scope, query)) return OTHER_KIND;
  const fam = familyFor(queryVariants(query));
  const def = fam ? classify(fam, scope) : null;
  return def ? { id: def.id, label: def.label, rank: def.rank ?? 0 } : null;
}

/** Does the type fit what the query asks for? A plain word fits every type that is not `only`. */
function typeFits(query: string, scope: string): boolean {
  const fam = familyFor(queryVariants(query));
  if (!fam) return true;
  const def = classify(fam, scope);
  const wanted = wantedIds(fam, queryVariants(query, false));
  if (wanted.size > 0) return !!def && wanted.has(def.id);
  return !def?.only;
}

/** Words in a name that mean it is not food, for items Flipp left without a category. */
const NON_FOOD_WORDS = [
  'candle', 'wallflower', 'fragrance', 'scented', 'perfume', 'cologne', 'shoe', 'sneaker', 'shirt', 'onesie', 'toy', 'cleaner', 'spray', 'soap',
  'lotion', 'shampoo', 'conditioner', 'detergent', 'diaper', 'ornament', 'wreath', 'motor', 'battery', 'bulb', 'pillow', 'blanket', 'plush', 'roll-on',
];
/** Shops whose uncategorised items are never groceries (or are case-only wholesale). */
const NULL_CAT_BLOCK = /restaurant depot|ulta|ikea|bath & body|cabela|bass pro|five below|party city|michaels|joann|hobby lobby|home depot|lowe|menards|best buy|staples|big lots|burlington|kohl/i;

/** A missing Flipp category is accepted for a food query only (the audit found real food there: Fairlife milk, Randalls chicken breast). */
function nullCategoryOk(item: FlippItem, name: string[], food: boolean): boolean {
  return food && item.category === null && !NULL_CAT_BLOCK.test(item.merchant) && !NON_FOOD_WORDS.some((w) => hasPhrase(name, w));
}

/** What a result is for the query. exact/variant may be #1; combo_ad and derivative come after them; mismatch is dropped. */
export type Tier = 'exact' | 'variant' | 'combo_ad' | 'derivative' | 'mismatch';

/** The kind of a derivative: another product that only shares the word ("Honey Smoked Ham" for "honey"). */
export const OTHER_KIND: ProductType = { id: 'other', label: 'Other products', rank: 9 };

/**
 * The tier of an item for a query. Gates (category, alcohol, pets, every query word present) give `mismatch`.
 * Then: a look-alike or a type nobody asked for, or a query that is only a modifier (head noun rule), is a `derivative`;
 * a multi-product ad whose matching part is the product is a `combo_ad`; the rest is `exact` or `variant`.
 */
export function tierOf(item: FlippItem, query: string, food: boolean = isFoodQuery(query)): Tier {
  if (!item.name || NOT_FOOD_STORE.test(item.merchant)) return 'mismatch';
  const fixed = item.name.replace(/\b(hot|corn) dogs?\b/gi, 'hotdog');
  const name = tokens(fixed);
  if (!(item.category && FOOD_CATEGORIES.has(item.category)) && !nullCategoryOk(item, name, food)) return 'mismatch';
  const nameSet = new Set(name);
  const variants = queryVariants(query);
  const hit = variants.find((v) => tokens(v).every((w) => hasWord(nameSet, w)));
  if (!hit) return 'mismatch';
  const typed = new Set(variants.flatMap((v) => tokens(v)).flatMap(forms));
  const banned = (words: string[], list: string[]) => list.some((w) => !typed.has(w) && hasPhrase(words, w));
  if (banned(name, ALCOHOL) || banned(name, PET)) return 'mismatch';
  const info = titleInfo(fixed, query);
  const scope = info.multi ? info.segment : fixed;
  const scopeTokens = tokens(scope);
  let fits = typeFits(query, scope);
  for (const w of tokens(hit)) {
    const list = LOOKALIKES[headKey(w)];
    if (list && banned(scopeTokens, list)) fits = false;
  }
  // Non-food queries ("diapers", "batteries") have no head noun rule: their names are not food phrases.
  const head = food || (item.category && FOOD_CATEGORIES.has(item.category)) ? headTier(scope, query) : 'exact';
  if (!fits || !head) return 'derivative';
  // Only weekly-ad titles list several products; a store website name ("Large Eggs - 12ct - Good & Gather") is one.
  if ((info.multi || /\bpick\s+\d|mix\s*(?:and|&)\s*match/i.test(fixed)) && item.merchantId !== null) return 'combo_ad';
  return head;
}

/** True when `item` is a genuine food match for `query`: exact or variant. `food` = the query is known to be a food (see `batchIsFood`). */
export function isMatch(item: FlippItem, query: string, food: boolean = isFoodQuery(query)): boolean {
  const t = tierOf(item, query, food);
  return t === 'exact' || t === 'variant' || t === 'combo_ad';
}

export function matchItems(items: FlippItem[], query: string): FlippItem[] {
  return items.filter((i) => isMatch(i, query));
}

/**
 * True when the query is a food. Either it holds a known family or look-alike word (eggs, milk, coffee ...), or every
 * word of it is a grocery word ("cooking oil", "frozen pizza"): then only food-category items may match.
 */
export function isFoodQuery(query: string): boolean {
  const words = tokens(query);
  if (words.length === 0) return false;
  if (!!familyFor(queryVariants(query)) || words.some((w) => forms(w).some((f) => f in LOOKALIKES))) return true;
  return words.every(isFoodWord) || /\bhot dogs?\b/i.test(query);
}

/**
 * Food by the data: some item in the batch whose name holds the query words is in Flipp's food categories.
 * Catches queries that are not on our word lists ("hummus"). Pet queries ("dog food") stay non-food.
 */
export function batchIsFood(items: FlippItem[], query: string): boolean {
  const words = tokens(query);
  if (words.length === 0 || words.some((w) => PET.includes(w))) return false;
  return items.some((i) => {
    if (!i.category || !FOOD_CATEGORIES.has(i.category)) return false;
    const set = new Set(tokens(i.name));
    return queryVariants(query).some((v) => tokens(v).every((w) => hasWord(set, w)));
  });
}

/**
 * Search-tab match. Every word of the query (or of a synonym) must be in the product name ("durex condoms").
 * Food queries go through `isMatch` (noise filter and look-alikes) and reject every non-food category. Anything
 * else ("condoms", "batteries") may match non-food items, but never alcohol or pet items unless the query asked for them.
 */
export function matchesSearch(item: FlippItem, query: string, opts: { food?: boolean } = {}): boolean {
  const t = searchTier(item, query, opts);
  return t === 'exact' || t === 'variant' || t === 'combo_ad';
}

/** Tier for the Search tab: `tierOf`, plus the non-food fallback for queries that are not food ("condoms", "batteries"). */
export function searchTier(item: FlippItem, query: string, opts: { food?: boolean } = {}): Tier {
  const q = tokens(query);
  if (q.length === 0 || !item.name) return 'mismatch';
  if (NOT_FOOD_STORE.test(item.merchant)) return 'mismatch';
  const nameSet = new Set(tokens(item.name));
  if (!queryVariants(query).some((v) => tokens(v).every((w) => hasWord(nameSet, w)))) return 'mismatch';
  const food = isFoodQuery(query) || !!opts.food;
  const t = tierOf(item, query, food);
  if (t !== 'mismatch') return t;
  if (food || (item.category && FOOD_CATEGORIES.has(item.category))) return 'mismatch';
  const typed = new Set(q.flatMap(forms));
  const name = tokens(item.name);
  return [...ALCOHOL, ...PET].some((w) => !typed.has(w) && hasPhrase(name, w)) ? 'mismatch' : 'exact';
}

// ---- Typos ---------------------------------------------------------------------------------------
/** Edit distance with swaps of neighbours (Damerau-Levenshtein, optimal string alignment). */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** How many typos a word may have: none for 1-3 letters (so "ham" never becomes "jam"), one for 4-6, two for 7 or more. */
export const typoLimit = (word: string): number => (word.length <= 3 ? 0 : word.length <= 6 ? 1 : 2);

/**
 * Fixes a mistyped query using the words of the answer itself: a query word that no product name holds is replaced by
 * the closest word that some name does hold (within the typo limit). Returns the query unchanged when it has no typo
 * or nothing is close enough ("beet" stays "beet" unless a name says "beef"... and then only if no name says "beet").
 */
export function correctQuery(query: string, names: string[]): string {
  const q = tokens(query);
  if (q.length === 0) return query;
  const pool = new Set<string>();
  for (const n of names) for (const w of tokens(n)) if (w.length > 3) pool.add(w);
  const known = (w: string) => forms(w).some((f) => pool.has(f));
  let changed = false;
  const fixed = q.map((w) => {
    if (known(w) || w.length <= 3) return w;
    let best: string | null = null;
    let bestD = typoLimit(w) + 1;
    for (const c of pool) {
      if (Math.abs(c.length - w.length) > typoLimit(w)) continue;
      const dd = editDistance(w, c);
      if (dd < bestD) { bestD = dd; best = c; }
    }
    if (best) { changed = true; return best; }
    return w;
  });
  return changed ? fixed.join(' ') : query;
}
