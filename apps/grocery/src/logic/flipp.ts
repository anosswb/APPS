// Flipp data: types and parsing of the raw JSON. Pure, no network (the fetchers live in src/data/).
// The raw answers have nulls everywhere (a name can even be null), so parsing never throws:
// bad rows are dropped, missing fields get safe values.

export interface FlippItem {
  id: number | null;
  /** Store name as Flipp writes it (may have a trailing space: "Costco "). Use storeKey() to compare. */
  merchant: string;
  merchantId: number | null;
  /** '' when Flipp sent null. */
  name: string;
  currentPrice: number | null;
  originalPrice: number | null;
  prePriceText: string | null;
  postPriceText: string | null;
  saleStory: string | null;
  /** ISO strings as sent (UTC, e.g. 2026-12-09T04:59:59+00:00 = end of Dec 8 in US Eastern). */
  validFrom: string | null;
  validTo: string | null;
  imageUrl: string | null;
  /** Store logo as Flipp sends it (`merchant_logo`); missing for Walmart and for old cached items. */
  logo?: string | null;
  /** Flipp's `_L2`: "Food Items", "Beverages" or null (null = not a food category). */
  category: string | null;
}

export interface Flyer {
  id: number;
  merchant: string;
  merchantId: number;
  categories: string[];
  validFrom: string | null;
  validTo: string | null;
  postalCode: string | null;
  /** Store logo (`merchant_logo`). */
  logo?: string | null;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** One store = one name, whatever the banner id ("Kroger" has two ids, "Costco " has a space). */
export function storeKey(merchant: string): string {
  return merchant.trim().toLowerCase();
}

export function parseItem(raw: unknown): FlippItem | null {
  if (!isObj(raw)) return null;
  const merchant = str(raw.merchant_name);
  if (!merchant) return null;
  return {
    id: num(raw.flyer_item_id) ?? num(raw.id),
    merchant,
    merchantId: num(raw.merchant_id),
    name: str(raw.name) ?? '',
    currentPrice: num(raw.current_price),
    originalPrice: num(raw.original_price),
    prePriceText: str(raw.pre_price_text),
    postPriceText: str(raw.post_price_text),
    saleStory: str(raw.sale_story),
    validFrom: str(raw.valid_from),
    validTo: str(raw.valid_to),
    imageUrl: str(raw.clean_image_url),
    logo: str(raw.merchant_logo),
    category: str(raw._L2),
  };
}

/** Accepts the search answer ({items: [...]}) or a bare array. */
export function parseItems(raw: unknown): FlippItem[] {
  const list = Array.isArray(raw) ? raw : isObj(raw) && Array.isArray(raw.items) ? raw.items : [];
  const out: FlippItem[] = [];
  for (const r of list) {
    const it = parseItem(r);
    if (it) out.push(it);
  }
  return out;
}

/** Accepts the flyers answer (a bare array, or {flyers: [...]}). */
export function parseFlyers(raw: unknown): Flyer[] {
  const list = Array.isArray(raw) ? raw : isObj(raw) && Array.isArray(raw.flyers) ? raw.flyers : [];
  const out: Flyer[] = [];
  for (const r of list) {
    if (!isObj(r)) continue;
    const id = num(r.id);
    const merchant = str(r.merchant);
    const merchantId = num(r.merchant_id);
    if (id === null || !merchant || merchantId === null) continue;
    out.push({
      id,
      merchant,
      merchantId,
      categories: Array.isArray(r.categories) ? r.categories.filter((c): c is string => typeof c === 'string') : [],
      validFrom: str(r.valid_from),
      validTo: str(r.valid_to),
      postalCode: str(r.postal_code),
      logo: str(r.merchant_logo),
    });
  }
  return out;
}

export const isGroceryFlyer = (f: Flyer): boolean => f.categories.includes('Groceries');

export interface Store {
  /** storeKey of the name. */
  key: string;
  /** Name for display (trimmed). */
  name: string;
  merchantIds: number[];
  /** Latest end among its flyers (ISO), for "ad ends" on the Stores tab. */
  validTo: string | null;
}

/** Grocery stores that have a weekly ad near the ZIP: one entry per store name, sorted by name. */
export function groceryStores(flyers: Flyer[]): Store[] {
  const map = new Map<string, Store>();
  for (const f of flyers) {
    if (!isGroceryFlyer(f)) continue;
    const key = storeKey(f.merchant);
    const s = map.get(key) ?? { key, name: f.merchant.trim(), merchantIds: [], validTo: null };
    if (!s.merchantIds.includes(f.merchantId)) s.merchantIds.push(f.merchantId);
    if (f.validTo && (!s.validTo || Date.parse(f.validTo) > Date.parse(s.validTo))) s.validTo = f.validTo;
    map.set(key, s);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Setup lists real grocery stores first, then other stores, then dollar stores, pharmacies and wholesale-only stores.
const GROCERY_FIRST = [
  'kroger', 'aldi', 'target', 'meijer', 'publix', 'walmart', 'costco', 'h-e-b', 'safeway', 'albertsons',
  'giant eagle', 'food lion', 'whole foods market', 'wegmans', 'stop & shop', 'harris teeter', 'sprouts farmers market',
  "trader joe's", 'hy-vee', 'shoprite', 'giant', 'fred meyer', 'ralphs', 'vons', 'jewel-osco', 'winco foods', "sam's club", "smith's", 'king soopers',
];
const NOT_GROCERY = /dollar|walgreens|cvs|rite aid|restaurant depot|menards|big lots|five below|office|staples|best buy|home depot|lowe/i;

/** 0 = a main grocery store (in the list's order), 1 = other, 2 = dollar store, pharmacy or restaurant supply. */
export function storeTier(name: string): number {
  const k = storeKey(name);
  if (GROCERY_FIRST.includes(k)) return 0;
  return NOT_GROCERY.test(k) ? 2 : 1;
}

export function sortStoresForSetup<T extends { name: string }>(stores: T[]): T[] {
  const pos = (n: string) => {
    const i = GROCERY_FIRST.indexOf(storeKey(n));
    return i < 0 ? Infinity : i;
  };
  return [...stores].sort((a, b) => storeTier(a.name) - storeTier(b.name) || pos(a.name) - pos(b.name) || a.name.localeCompare(b.name));
}

/**
 * Flipp's search is literal: "oranges" finds 2 ads, "orange" finds 15 (mandarins, Cuties). So the app asks for both
 * forms and merges. This is the other form of the query, or null when the word has no plural worth asking for.
 */
const MASS = new Set([
  'beef', 'milk', 'rice', 'water', 'juice', 'sugar', 'flour', 'butter', 'bread', 'cheese', 'pork', 'cereal', 'coffee', 'oil', 'lettuce', 'pasta', 'corn',
  'salmon', 'tuna', 'chicken', 'yogurt', 'cream', 'soda', 'ham', 'bacon', 'shrimp', 'oatmeal', 'broccoli', 'ketchup', 'mayo', 'celery', 'fruit',
]);

export function altForm(query: string): string | null {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const last = words[words.length - 1];
  if (!/^[a-z]+$/.test(last) || MASS.has(last) || last.length < 3) return null;
  let alt: string;
  if (/ies$/.test(last) && last.length > 4) alt = `${last.slice(0, -3)}y`;
  else if (/(oes|ches|shes|sses|xes)$/.test(last)) alt = last.slice(0, -2);
  else if (/s$/.test(last) && !/(ss|us)$/.test(last)) alt = last.slice(0, -1);
  else if (/[^aeiou]y$/.test(last)) alt = `${last.slice(0, -1)}ies`;
  else if (/(tomato|potato)$/.test(last)) alt = `${last}es`;
  else if (/(s|x|z|ch|sh)$/.test(last)) alt = `${last}es`;
  else alt = `${last}s`;
  return [...words.slice(0, -1), alt].join(' ');
}

/** Two answers for the same shelf, one list: `a` first, then what only `b` has (same id = same ad item). */
export function mergeItems(a: FlippItem[], b: FlippItem[]): FlippItem[] {
  const ids = new Set(a.map((i) => i.id).filter((id): id is number => id !== null));
  return [...a, ...b.filter((i) => i.id === null || !ids.has(i.id))];
}
