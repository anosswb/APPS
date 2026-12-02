// EXPERIMENTAL. Walmart search page -> products, read from the `__NEXT_DATA__` JSON in the HTML.
// Servers are blocked by Walmart and phones are not tested yet, so everything here is defensive: if the page
// has no data or is a robot check, we return [] / 'blocked' and the app simply shows no Walmart (nothing breaks).
// The JSON shape is not documented and changes; we walk the whole tree for product-like objects
// ({name, price, canonicalUrl/url, image}) instead of trusting one path.

export interface WalmartProduct {
  name: string;
  price: number;
  url: string;
  image: string | null;
}

export type WalmartStatus = 'working' | 'blocked';

const ORIGIN = 'https://www.walmart.com';

export function extractNextData(html: string): unknown | null {
  const m = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function priceOf(o: Record<string, unknown>): number | null {
  const info = o.priceInfo;
  if (isObj(info)) {
    const cur = info.currentPrice;
    if (isObj(cur) && typeof cur.price === 'number') return cur.price;
    if (typeof info.linePrice === 'string') {
      const n = Number(info.linePrice.replace(/[^0-9.]/g, ''));
      if (n > 0) return n;
    }
  }
  if (typeof o.price === 'number') return o.price;
  return null;
}

function imageOf(o: Record<string, unknown>): string | null {
  if (typeof o.image === 'string') return o.image;
  if (isObj(o.imageInfo) && typeof o.imageInfo.thumbnailUrl === 'string') return o.imageInfo.thumbnailUrl;
  return null;
}

function isSponsored(o: Record<string, unknown>): boolean {
  return o.isSponsoredFlag === true || o.isSponsored === true || (isObj(o.sponsoredProduct) && Object.keys(o.sponsoredProduct).length > 0);
}

function isThirdParty(o: Record<string, unknown>): boolean {
  const seller = typeof o.sellerName === 'string' ? o.sellerName : null;
  return seller !== null && seller.trim() !== '' && !/^walmart(\.com)?$/i.test(seller.trim());
}

export function parseWalmartData(data: unknown): WalmartProduct[] {
  const out: WalmartProduct[] = [];
  const seen = new Set<string>();
  const walk = (v: unknown, depth: number) => {
    if (depth > 30 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      for (const x of v) walk(x, depth + 1);
      return;
    }
    const o = v as Record<string, unknown>;
    // Ads and marketplace sellers are not the store's shelf price (a third-party seller lists a $2 box for $18).
    // Only skip when Walmart's own data says so; a missing field keeps the item.
    if (isSponsored(o) || isThirdParty(o)) return;
    const link = typeof o.canonicalUrl === 'string' ? o.canonicalUrl : typeof o.productPageUrl === 'string' ? o.productPageUrl : null;
    const price = priceOf(o);
    if (typeof o.name === 'string' && o.name.trim() && link && price !== null) {
      const url = link.startsWith('http') ? link : `${ORIGIN}${link}`;
      if (!seen.has(url)) {
        seen.add(url);
        out.push({ name: o.name.trim(), price, url, image: imageOf(o) });
      }
      return;
    }
    for (const k of Object.keys(o)) walk(o[k], depth + 1);
  };
  walk(data, 0);
  return out;
}

export function parseWalmartHtml(html: string): WalmartProduct[] {
  const data = extractNextData(html);
  return data ? parseWalmartData(data) : [];
}

/** Settings status line: robot check or no data = blocked. */
export function walmartStatus(html: string): WalmartStatus {
  if (/px-captcha|robot or human|are you a human/i.test(html)) return 'blocked';
  return parseWalmartHtml(html).length > 0 ? 'working' : 'blocked';
}
