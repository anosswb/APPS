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
  return true;
}

export function matchItems(items: FlippItem[], query: string): FlippItem[] {
  return items.filter((i) => isMatch(i, query));
}
