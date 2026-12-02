// Run-time store logo registry. Flyers and items teach it (Flipp `merchant_logo`); any tile can look a store up by name.
import { useSyncExternalStore } from 'react';
import { FlippItem, Flyer, storeKey } from '../logic/flipp';
import { buildLogos, LogoMap } from '../logic/logos';

let map: LogoMap = {};
const listeners = new Set<() => void>();

/** Add what these flyers and items know. Existing logos are kept. */
export function learnLogos(flyers: Flyer[], items: FlippItem[]): void {
  const next = buildLogos(flyers, items, map);
  if (Object.keys(next).length === Object.keys(map).length) return;
  map = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The logo URL of a store, or null (then the monogram shows). */
export function useLogo(name: string): string | null {
  const m = useSyncExternalStore(subscribe, () => map);
  return m[storeKey(name)] ?? null;
}
