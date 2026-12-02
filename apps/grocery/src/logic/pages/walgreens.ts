// Walgreens search page: NOT VERIFIED. The saved page (2 Dec 2026, also after waiting 8 s) had the site header and an empty
// `searchResult.productList: []`: no products were in the HTML we got, so we have never seen a real product row.
// This extractor is therefore a guess in three layers (JSON-LD, any embedded `productList`, product links with a price)
// and the Store check screen on a phone tells us whether it works. An empty answer is "blocked", which is safe.
import { absUrl, cleanProducts, decodeEntities, isObj, jsonLdProducts, parsePrice, sizeFromName, stripTags } from './common';
import type { PageProduct } from './types';

const ORIGIN = 'https://www.walgreens.com';

/** The text of the first JSON array that follows `"productList":`, found by bracket matching. */
function productListArrays(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/"productList"\s*:\s*\[/g)) {
    const start = (m.index ?? 0) + m[0].length - 1;
    let depth = 0;
    let inStr = false;
    for (let i = start; i < html.length && i < start + 2_000_000; i++) {
      const ch = html[i];
      if (inStr) {
        if (ch === '\\') i++;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') inStr = true;
      else if (ch === '[') depth++;
      else if (ch === ']' && --depth === 0) {
        try {
          out.push(JSON.parse(html.slice(start, i + 1)));
        } catch {
          /* not JSON: skip */
        }
        break;
      }
    }
  }
  return out;
}

const first = (o: Record<string, unknown>, keys: string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null);

function fromRow(row: unknown): PageProduct | null {
  if (!isObj(row)) return null;
  const info = isObj(row.productInfo) ? row.productInfo : row;
  const priceInfo = isObj(row.priceInfo) ? row.priceInfo : row;
  const name = first(info, ['productName', 'name', 'title']);
  const url = first(info, ['productURL', 'productUrl', 'url']);
  const sale = parsePrice(first(priceInfo, ['salePrice', 'priceSale']));
  const reg = parsePrice(first(priceInfo, ['regularPrice', 'price', 'priceRegular']));
  const price = sale ?? reg;
  if (typeof name !== 'string' || typeof url !== 'string' || price === null) return null;
  const img = first(info, ['imageUrl', 'imageURL', 'image']);
  return {
    store: 'walgreens',
    name: decodeEntities(name.trim()),
    price,
    wasPrice: sale !== null && reg !== null && reg > sale ? reg : null,
    size: sizeFromName(name),
    url: absUrl(url, ORIGIN),
    image: typeof img === 'string' ? absUrl(img, 'https:') : null,
  };
}

export function extract(html: string): PageProduct[] {
  const ld = jsonLdProducts(html, 'walgreens', ORIGIN);
  if (ld.length > 0) return cleanProducts(ld);
  const rows: PageProduct[] = [];
  for (const arr of productListArrays(html)) {
    if (Array.isArray(arr)) for (const r of arr) {
      const p = fromRow(r);
      if (p) rows.push(p);
    }
  }
  if (rows.length > 0) return cleanProducts(rows);
  // Last layer: a product link (/store/c/<name>/ID=prod123-product) followed by a price in the next few hundred characters.
  const dom: PageProduct[] = [];
  for (const m of html.matchAll(/<a[^>]*href="((?:https:\/\/www\.walgreens\.com)?\/store\/c\/[^"]*ID=prod[^"]*)"[^>]*>([\s\S]{0,400}?)<\/a>/g)) {
    const name = stripTags(m[2]);
    const after = stripTags(html.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 600));
    const price = parsePrice(after.match(/\$\s?\d[\d,]*\.\d\d/)?.[0]);
    if (name.length > 3 && price !== null) dom.push({ store: 'walgreens', name, price, size: sizeFromName(name), url: absUrl(m[1], ORIGIN), image: null });
  }
  return cleanProducts(dom);
}
