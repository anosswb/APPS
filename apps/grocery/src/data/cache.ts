// Answer cache in AsyncStorage, one key per kind + ZIP + query. Entries are kept up to a week so that a failed refresh
// can still show the last good answer (logic/cacheRules.ts decides what is fresh, what is stale and what to write).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CacheEntry, isUsable } from '../logic/cacheRules';

const PREFIX = 'snag.cache.';

export const cacheKey = (kind: string, zip: string, query: string): string => `${PREFIX}${kind}.${zip}.${query.trim().toLowerCase()}`;

export async function readCache<T>(key: string, now: number = Date.now()): Promise<CacheEntry<T> | null> {
  try {
    const text = await AsyncStorage.getItem(key);
    if (!text) return null;
    const e = JSON.parse(text) as { t?: unknown; data: T };
    if (typeof e.t !== 'number' || !isUsable(e.t, now)) return null;
    return { at: e.t, data: e.data };
  } catch (err) {
    console.warn(`[cache] read failed: ${String(err)}`);
    return null;
  }
}

export async function writeCache<T>(key: string, data: T, now: number = Date.now()): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify({ t: now, data }));
  } catch (err) {
    console.warn(`[cache] write failed: ${String(err)}`);
  }
}
