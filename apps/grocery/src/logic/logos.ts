// Store logos. Flipp sends `merchant_logo` on flyers and on items (images.wishabi.net). We keep the URL only and load
// the picture at run time; nothing is bundled. A store with no logo shows its letter monogram.
import { FlippItem, Flyer, storeKey } from './flipp';

export type LogoMap = Record<string, string>;

/** Flipp logo URLs come as http; phones block plain http, and the host also serves https. */
export const secureUrl = (url: string): string => url.replace(/^http:\/\//i, 'https://');

/** Flipp has several logos per store; the "large" and "storefront" ones are the square-ish brand mark. */
const rank = (url: string): number => (/\/large$|storefront_logo$/i.test(url) ? 0 : 1);

function put(map: LogoMap, merchant: string, logo: string | null | undefined, prefer: boolean): void {
  if (!logo) return;
  const k = storeKey(merchant);
  const url = secureUrl(logo);
  const cur = map[k];
  if (!cur || (prefer && rank(url) < rank(cur))) map[k] = url;
}

/** Flyers first (one per store, the best-ranked one), then any item of a store that has none yet. */
export function buildLogos(flyers: Flyer[], items: FlippItem[], base: LogoMap = {}): LogoMap {
  const map: LogoMap = { ...base };
  for (const f of flyers) put(map, f.merchant, f.logo, true);
  for (const i of items) put(map, i.merchant, i.logo, false);
  return map;
}
