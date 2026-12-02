// Kroger search page (seen 2 Dec 2026). The product data is in `window.__INITIAL_STATE__ = JSON.parse('...')`:
// objects { item: { description, customerFacingSize, shareLink, images[], upc }, price: { storePrices: { regular, promo } } }.
// Prices came with a default store (sourceLocationId in the data), so a visitor with no chosen store still sees prices
// (seen on one server visit; a phone may be asked to pick a store: unknown). Price strings look like "USD 2.19".
import { cleanProducts, decodeEntities, isObj, jsonLdProducts, jsonParseState, parsePrice } from './common';
import type { PageProduct } from './types';

const ORIGIN = 'https://www.kroger.com';

function pick(images: unknown): string | null {
  if (!Array.isArray(images)) return null;
  const front = images.filter((i): i is Record<string, unknown> => isObj(i) && i.perspective === 'front' && typeof i.url === 'string');
  for (const want of ['large', 'medium', 'xlarge', 'small']) {
    const f = front.find((i) => i.size === want);
    if (f) return f.url as string;
  }
  return front.length ? (front[0].url as string) : null;
}

export function extract(html: string): PageProduct[] {
  const state = jsonParseState(html, '__INITIAL_STATE__');
  const out: PageProduct[] = [];
  const seen = new Set<string>();
  const walk = (v: unknown, depth: number) => {
    if (depth > 14 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) return void v.forEach((x) => walk(x, depth + 1));
    const o = v as Record<string, unknown>;
    const item = o.item;
    const sp = isObj(o.price) && isObj(o.price.storePrices) ? o.price.storePrices : null;
    if (isObj(item) && sp && typeof item.description === 'string') {
      const regular = parsePrice(isObj(sp.regular) ? sp.regular.price : null);
      const promo = parsePrice(isObj(sp.promo) ? sp.promo.price : null);
      const price = promo ?? regular;
      const upc = String(item.upc ?? '');
      const url = typeof item.shareLink === 'string' ? item.shareLink : upc ? `${ORIGIN}/search?query=${upc}` : '';
      if (price !== null && url && !seen.has(url)) {
        seen.add(url);
        out.push({
          store: 'kroger',
          name: decodeEntities(item.description.trim()),
          price,
          wasPrice: promo !== null && regular !== null && regular > promo ? regular : null,
          size: typeof item.customerFacingSize === 'string' ? item.customerFacingSize : null,
          url,
          image: pick(item.images),
        });
      }
      return;
    }
    for (const k of Object.keys(o)) walk(o[k], depth + 1);
  };
  walk(state, 0);
  if (out.length > 0) return cleanProducts(out);
  return cleanProducts(jsonLdProducts(html, 'kroger', ORIGIN));
}
