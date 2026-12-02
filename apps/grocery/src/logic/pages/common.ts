// Helpers shared by the store extractors. All pure and defensive: a bad page gives [] and never throws.
import type { PageProduct, PageStoreId } from './types';

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', reg: '®', trade: '™' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const code = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return NAMED[g.toLowerCase()] ?? m;
  });
}

export const stripTags = (s: string): string => decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/** First money amount in a text: "$1.79", "USD 2.19", "1,299.00". Null for nothing or zero. */
export function parsePrice(s: unknown): number | null {
  if (typeof s === 'number') return Number.isFinite(s) && s > 0 ? s : null;
  if (typeof s !== 'string') return null;
  const m = s.match(/(\d[\d,]*(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function absUrl(href: string, origin: string): string {
  const h = decodeEntities(href).trim();
  if (/^https?:\/\//i.test(h)) return h;
  if (h.startsWith('//')) return `https:${h}`;
  return `${origin}${h.startsWith('/') ? '' : '/'}${h}`;
}

/** "12ct", "1 dozen", "32oz", "2lb", "18 count" found in a product name. */
export function sizeFromName(name: string): string | null {
  const m = name.match(/\b\d+(?:\.\d+)?\s*(?:ct|count|dz|dozen|oz|fl\.?\s*oz|lbs?|gal|qt|pt|pk|pack|l|ml)\b\.?/i);
  return m ? m[0].trim() : null;
}

/** Decode a JavaScript string literal body (what sits inside JSON.parse('...')). */
export function jsUnescape(s: string): string {
  const ctl: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' };
  return s.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[\s\S])/g, (_m, g: string) =>
    g.length > 1 ? String.fromCharCode(parseInt(g.slice(1), 16)) : (ctl[g] ?? g),
  );
}

/** `window.NAME = JSON.parse('...')` -> the parsed object, or null. */
export function jsonParseState(html: string, name: string): unknown | null {
  const re = new RegExp(`${name}\\s*=\\s*JSON\\.parse\\('((?:[^'\\\\]|\\\\[\\s\\S])*)'\\)`);
  const m = html.match(re);
  if (!m) return null;
  try {
    return JSON.parse(jsUnescape(m[1]));
  } catch {
    return null;
  }
}

export const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Every `<script type="application/ld+json">` block, parsed (bad ones skipped). */
export function jsonLdBlocks(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      /* a broken block is skipped on purpose: the page may have several */
    }
  }
  return out;
}

/** Products from JSON-LD: Product, or ItemList of Product / ListItem. Offers with a price range are skipped. */
export function jsonLdProducts(html: string, store: PageStoreId, origin: string): PageProduct[] {
  const out: PageProduct[] = [];
  const seen = new Set<string>();
  const visit = (v: unknown, depth: number) => {
    if (depth > 8 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) return void v.forEach((x) => visit(x, depth + 1));
    const o = v as Record<string, unknown>;
    const type = o['@type'];
    const isProduct = type === 'Product' || (Array.isArray(type) && type.includes('Product'));
    if (isProduct && typeof o.name === 'string') {
      const offers = Array.isArray(o.offers) ? o.offers[0] : o.offers;
      const price = isObj(offers) && offers['@type'] !== 'AggregateOffer' ? parsePrice(offers.price) : null;
      const url = typeof o.url === 'string' ? absUrl(o.url, origin) : isObj(offers) && typeof offers.url === 'string' ? absUrl(offers.url, origin) : null;
      if (price !== null && url && !seen.has(url)) {
        seen.add(url);
        const img = Array.isArray(o.image) ? o.image[0] : o.image;
        out.push({ store, name: decodeEntities(o.name.trim()), price, size: sizeFromName(o.name), url, image: typeof img === 'string' ? img : null });
      }
      return;
    }
    for (const k of Object.keys(o)) visit(o[k], depth + 1);
  };
  jsonLdBlocks(html).forEach((b) => visit(b, 0));
  return out;
}

/** Keep the first product per URL, drop silly prices. */
export function cleanProducts(list: PageProduct[]): PageProduct[] {
  const seen = new Set<string>();
  return list.filter((p) => {
    if (!p.name || !(p.price > 0 && p.price < 10000) || seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });
}
