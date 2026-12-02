// 12-hour answers cache in AsyncStorage, one key per kind + ZIP + query.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CACHE_MS = 12 * 60 * 60 * 1000;
const PREFIX = 'snag.cache.';

interface Entry<T> {
  t: number;
  data: T;
}

export const cacheKey = (kind: string, zip: string, query: string): string => `${PREFIX}${kind}.${zip}.${query.trim().toLowerCase()}`;

export async function readCache<T>(key: string, now: number = Date.now()): Promise<{ data: T; at: number } | null> {
  try {
    const text = await AsyncStorage.getItem(key);
    if (!text) return null;
    const e = JSON.parse(text) as Entry<T>;
    if (typeof e.t !== 'number' || now - e.t > CACHE_MS || e.t > now + 60000) return null;
    return { data: e.data, at: e.t };
  } catch (err) {
    console.warn(`[cache] read failed: ${String(err)}`);
    return null;
  }
}

export async function writeCache<T>(key: string, data: T, now: number = Date.now()): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify({ t: now, data } satisfies Entry<T>));
  } catch (err) {
    console.warn(`[cache] write failed: ${String(err)}`);
  }
}
