// Keeps only real matches for a shopping-list item. Flipp returns noise ("Deer Park water" for bread,
// "Kahlua" for coffee, marshmallows for milk). An item is kept when ALL of these hold:
//  1. every word of the query (or of a synonym) is in the name as a whole word, singular or plural;
//  2. Flipp's food category is set ("Food Items" or "Beverages"; null = not food);
//  3. it is not alcohol, pet food or a pet store, and not a known look-alike for that word
//     (milk: shakes, chocolate, plant milks ...). A look-alike word is allowed again if the user typed it
//     ("almond milk", "peanut butter").
import type { FlippItem } from './flipp';

const FOOD_CATEGORIES = new Set(['Food Items', 'Beverages']);

/** A few synonyms. Each entry is another full query that counts as the same thing. */
const SYNONYMS: Record<string, string[]> = {
  yogurt: ['yoghurt'],
  soda: ['pop', 'cola'],
  'ground beef': ['hamburger'],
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
  ],
  butter: ['peanut', 'almond', 'cashew', 'sunflower', 'cocoa', 'shea', 'cookie', 'croissant', 'popcorn', 'bean', 'cracker', 'cake', 'cup'],
  egg: ['quiche', 'noodle', 'roll', 'salad', 'sandwich', 'nog', 'replacer', 'substitute'],
  cereal: ['bar', 'treat'],
  bread: ['pudding', 'crumb', 'crumbs'],
  coffee: ['creamer', 'cake', 'filter', 'maker', 'mug', 'ice cream', 'yogurt'],
  breast: ['stuffed', 'breaded', 'strip', 'nugget', 'tender', 'patty', 'canned', 'popcorn', 'cordon'],
  banana: ['chip', 'bread', 'pudding', 'leaf', 'leave'],
  cheese: ['cake', 'cracker', 'puff', 'sauce', 'dip'],
  juice: ['box', 'pouch'],
  chicken: ['stuffed', 'breaded', 'nugget', 'soup', 'broth', 'noodle', 'flavor'],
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

export function queryVariants(query: string): string[] {
  const q = tokens(query).join(' ');
  if (!q) return [];
  const out = new Set<string>([q]);
  for (const [key, list] of Object.entries(SYNONYMS)) {
    if (q === key || forms(q).includes(key) || forms(key).includes(q)) for (const s of list) out.add(s);
    if (list.includes(q)) out.add(key);
  }
  return [...out];
}


// ---- Product types -------------------------------------------------------------------------------
// A general word like "coffee" should find the main grocery product, not a cold brew bottle. For common
// items we know the types and the words that identify them. A name gets the first type whose cue it has.
// Types marked `only` are shown when the query asks for them ("iced coffee", "oat milk"), never for the plain word.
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
      { id: 'sweet', label: 'Sweet bread', cues: ['banana', 'pumpkin', 'zucchini', 'cinnamon', 'sweet'], only: true },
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
];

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

/** The type of a product for this query ("Ground", "Pods", "Plant-based"), or null when we have no types for it. */
export function productType(name: string, query: string): ProductType | null {
  const fam = familyFor(queryVariants(query));
  const def = fam ? classify(fam, name) : null;
  return def ? { id: def.id, label: def.label, rank: def.rank ?? 0 } : null;
}

/** Does the type fit what the query asks for? A plain word fits every type that is not `only`. */
function typeFits(variants: string[], name: string): boolean {
  const fam = familyFor(variants);
  if (!fam) return true;
  const def = classify(fam, name);
  const wanted = wantedIds(fam, variants);
  if (wanted.size > 0) return !!def && wanted.has(def.id);
  return !def?.only;
}

/** True when `item` is a genuine food match for `query`. */
export function isMatch(item: FlippItem, query: string): boolean {
  if (!item.name || !item.category || !FOOD_CATEGORIES.has(item.category)) return false;
  if (NOT_FOOD_STORE.test(item.merchant)) return false;

  const name = tokens(item.name.replace(/\b(hot|corn) dogs?\b/gi, 'hotdog'));
  const nameSet = new Set(name);
  const variants = queryVariants(query);
  const hit = variants.find((v) => tokens(v).every((w) => hasWord(nameSet, w)));
  if (!hit) return false;

  const typed = new Set(variants.flatMap((v) => tokens(v)).flatMap(forms));
  const banned = (list: string[]) => list.some((w) => !typed.has(w) && hasPhrase(name, w));
  if (banned(ALCOHOL) || banned(PET)) return false;
  for (const w of tokens(hit)) {
    const list = LOOKALIKES[headKey(w)];
    if (list && banned(list)) return false;
  }
  return typeFits(variants, item.name);
}

export function matchItems(items: FlippItem[], query: string): FlippItem[] {
  return items.filter((i) => isMatch(i, query));
}

/** True when the query is a food we know (eggs, milk, coffee ...): then only food-category items may match. */
export function isFoodQuery(query: string): boolean {
  const words = tokens(query);
  return !!familyFor(queryVariants(query)) || words.some((w) => forms(w).some((f) => f in LOOKALIKES));
}

/**
 * Search-tab match. Every word of the query (or its plural / singular) must be in the product name ("durex condoms").
 * Food queries go through `isMatch` (noise filter and look-alikes). Anything else ("condoms", "batteries") may
 * match non-food items, but never alcohol or pet items unless the query asked for them.
 */
export function matchesSearch(item: FlippItem, query: string): boolean {
  const q = tokens(query);
  if (q.length === 0 || !item.name) return false;
  if (NOT_FOOD_STORE.test(item.merchant)) return false;
  const nameSet = new Set(tokens(item.name));
  if (!q.every((w) => hasWord(nameSet, w))) return false;
  if (isMatch(item, query)) return true;
  if (isFoodQuery(query) || (item.category && FOOD_CATEGORIES.has(item.category))) return false;
  const typed = new Set(q.flatMap(forms));
  const name = tokens(item.name);
  return ![...ALCOHOL, ...PET].some((w) => !typed.has(w) && hasPhrase(name, w));
}
