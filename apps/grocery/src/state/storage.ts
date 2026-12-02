// Saving on the phone. One key, versioned. Old or damaged saves are repaired by `migrate`, never dropped.
// Nothing here leaves the phone: the list, the ZIP and the stores are the user's own.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LookChoice } from '../theme/theme';

export const KEY = 'snag.saved';
export const SCHEMA = 1;
export const MAX_STORES = 5;
export const MAX_ITEMS = 40;
export const MAX_NAME = 40;

export interface SavedStore {
  /** Trimmed, lower case name: how stores are matched. */
  key: string;
  /** Name to show. */
  name: string;
}

export interface Saved {
  v: number;
  zip: string | null;
  stores: SavedStore[];
  /** Item names as typed (trimmed, lower case). */
  items: string[];
  look: LookChoice;
  guideSeen: boolean;
}

export const emptySaved = (): Saved => ({ v: SCHEMA, zip: null, stores: [], items: [], look: 'auto', guideSeen: false });

export const validZip = (zip: string): boolean => /^\d{5}$/.test(zip);

export const storeKeyOf = (name: string): string => name.trim().toLowerCase();

export function makeStore(name: string): SavedStore {
  return { key: storeKeyOf(name), name: name.trim().replace(/\s+/g, ' ') };
}

/** "  Chicken   BREAST " -> "chicken breast". Empty string when nothing is left. */
export function normalizeItem(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, MAX_NAME).trim();
}

/** "chicken breast" -> "Chicken breast". */
export const displayItem = (q: string): string => (q ? q.charAt(0).toUpperCase() + q.slice(1) : q);

export function addItem(items: string[], raw: string): string[] {
  const q = normalizeItem(raw);
  if (!q || items.includes(q) || items.length >= MAX_ITEMS) return items;
  return [...items, q];
}

export const removeItem = (items: string[], q: string): string[] => items.filter((i) => i !== q);

/** Pick or drop a store. Returns the same array when the pick would pass the maximum. */
export function toggleStore(stores: SavedStore[], store: SavedStore): SavedStore[] {
  if (stores.some((s) => s.key === store.key)) return stores.filter((s) => s.key !== store.key);
  if (stores.length >= MAX_STORES) return stores;
  return [...stores, store];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Turns whatever was saved (any version, maybe damaged) into a valid `Saved`.
 *  - v0 (before SCHEMA): stores were plain names, the ZIP was `postal`.
 *  - v1: current.
 * Duplicates are removed, stores are cut to the maximum, a bad ZIP becomes null.
 */
export function migrate(raw: unknown): Saved {
  const d = isObj(raw) ? raw : {};
  const base = emptySaved();
  const zipRaw = typeof d.zip === 'string' ? d.zip : typeof d.postal === 'string' ? d.postal : '';
  const zip = validZip(zipRaw.trim()) ? zipRaw.trim() : null;

  const stores: SavedStore[] = [];
  const list = Array.isArray(d.stores) ? d.stores : [];
  for (const s of list) {
    const name = typeof s === 'string' ? s : isObj(s) && typeof s.name === 'string' ? s.name : '';
    const st = makeStore(name);
    if (st.key && !stores.some((x) => x.key === st.key) && stores.length < MAX_STORES) stores.push(st);
  }

  let items: string[] = [];
  if (Array.isArray(d.items)) for (const i of d.items) if (typeof i === 'string') items = addItem(items, i);

  const look: LookChoice = d.look === 'dark' || d.look === 'light' || d.look === 'auto' ? d.look : base.look;
  return { v: SCHEMA, zip, stores, items, look, guideSeen: d.guideSeen === true };
}

export interface Loaded {
  saved: Saved;
  /** Set when the save could not be read (the app starts fresh and says so in the log). */
  problem?: string;
}

/** Text from storage -> Saved. A save from a newer app version is read as far as it can be and kept at its own version. */
export function parseSaved(text: string | null): Loaded {
  if (!text) return { saved: emptySaved() };
  try {
    return { saved: migrate(JSON.parse(text)) };
  } catch (e) {
    return { saved: emptySaved(), problem: `damaged save: ${String(e)}` };
  }
}

export async function loadSaved(): Promise<Loaded> {
  try {
    return parseSaved(await AsyncStorage.getItem(KEY));
  } catch (e) {
    console.warn(`[storage] read failed: ${String(e)}`);
    return { saved: emptySaved(), problem: String(e) };
  }
}

export async function writeSaved(s: Saved): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    console.warn(`[storage] write failed: ${String(e)}`);
  }
}

/** Walmart check result for Settings: kept apart from the list so a reset of one never touches the other. */
export type WalmartState = 'ok' | 'blocked' | 'error' | null;
const WALMART_KEY = 'snag.walmart';

export async function loadWalmartState(): Promise<WalmartState> {
  try {
    const v = await AsyncStorage.getItem(WALMART_KEY);
    return v === 'ok' || v === 'blocked' || v === 'error' ? v : null;
  } catch (e) {
    console.warn(`[storage] walmart read failed: ${String(e)}`);
    return null;
  }
}

/** The status and the time we saw it ("blocked, 2 h ago"). */
export async function saveWalmartState(s: Exclude<WalmartState, null>, at: number = Date.now()): Promise<void> {
  try {
    await AsyncStorage.setItem(WALMART_KEY, s);
    await AsyncStorage.setItem(`${WALMART_KEY}.at`, String(at));
  } catch (e) {
    console.warn(`[storage] walmart write failed: ${String(e)}`);
  }
}

export async function loadWalmartAt(): Promise<number | null> {
  try {
    const n = Number(await AsyncStorage.getItem(`${WALMART_KEY}.at`));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch (e) {
    console.warn(`[storage] walmart time read failed: ${String(e)}`);
    return null;
  }
}

/** Recent searches for the Search tab: newest first, no duplicates, at most `MAX_RECENTS`. Kept apart from the list. */
export const MAX_RECENTS = 8;
const RECENTS_KEY = 'snag.recents';

export function addRecent(list: string[], raw: string): string[] {
  const q = normalizeItem(raw);
  if (!q) return list;
  return [q, ...list.filter((x) => x !== q)].slice(0, MAX_RECENTS);
}

export async function loadRecents(): Promise<string[]> {
  try {
    const v: unknown = JSON.parse((await AsyncStorage.getItem(RECENTS_KEY)) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENTS) : [];
  } catch (e) {
    console.warn(`[storage] recents read failed: ${String(e)}`);
    return [];
  }
}

export async function saveRecents(list: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn(`[storage] recents write failed: ${String(e)}`);
  }
}

/** Store check (Settings): the last test result per store, kept on the phone so Anass can read it later. */
export interface StoreCheckRow {
  status: 'ok' | 'blocked' | 'error';
  /** Products read (0 when not ok). */
  count: number;
  cheapest: number | null;
  /** Why not ok, in plain words. */
  reason: string | null;
  at: number;
}
export type StoreCheckMap = Record<string, StoreCheckRow>;
const CHECK_KEY = 'snag.storecheck';

export function parseStoreCheck(text: string | null): StoreCheckMap {
  if (!text) return {};
  try {
    const raw = JSON.parse(text) as Record<string, Partial<StoreCheckRow>>;
    const out: StoreCheckMap = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v && (v.status === 'ok' || v.status === 'blocked' || v.status === 'error') && typeof v.at === 'number') {
        out[k] = { status: v.status, count: typeof v.count === 'number' ? v.count : 0, cheapest: typeof v.cheapest === 'number' ? v.cheapest : null, reason: typeof v.reason === 'string' ? v.reason : null, at: v.at };
      }
    }
    return out;
  } catch (e) {
    console.warn(`[storage] store check unreadable: ${String(e)}`);
    return {};
  }
}

export async function loadStoreCheck(): Promise<StoreCheckMap> {
  try {
    return parseStoreCheck(await AsyncStorage.getItem(CHECK_KEY));
  } catch (e) {
    console.warn(`[storage] store check read failed: ${String(e)}`);
    return {};
  }
}

export async function saveStoreCheck(map: StoreCheckMap): Promise<void> {
  try {
    await AsyncStorage.setItem(CHECK_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn(`[storage] store check write failed: ${String(e)}`);
  }
}
