// ALDI search page (seen 2 Dec 2026). aldi.us/results?q= is a 404; the real public search is aldi.us/store/aldi/s?k=
// (an Instacart storefront, rendered by script). Product cards: <li data-testid="item_list_item_..."> with
// <a href=".../store/aldi/products/<id>-<slug>">, "Current price: $3.19" (screen-reader text), <h3>name</h3>, size text.
// The page chose a default ALDI store by itself, so prices show without a store pick (seen from one server visit).
import { absUrl, cleanProducts, decodeEntities, jsonLdProducts, parsePrice, sizeFromName, stripTags } from './common';
import type { PageProduct } from './types';

const ORIGIN = 'https://www.aldi.us';

export function extract(html: string): PageProduct[] {
  const out: PageProduct[] = [];
  const parts = html.split(/<li[^>]*data-testid="item_list_item_/).slice(1);
  for (const chunk of parts) {
    const href = chunk.match(/href="([^"]*\/products\/[^"]*)"/);
    const h3 = chunk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
    const cur = chunk.match(/Current price:\s*\$([\d,.]+)/i);
    if (!href || !h3 || !cur) continue;
    const price = parsePrice(cur[1]);
    if (price === null) continue;
    const orig = chunk.match(/Original price:\s*\$([\d,.]+)/i);
    const was = orig ? parsePrice(orig[1]) : null;
    const name = stripTags(h3[1]);
    const sizeDiv = chunk.slice((h3.index ?? 0) + h3[0].length).match(/^\s*<div[^>]*>\s*<div[^>]*>\s*<div[^>]*>([^<]{1,40})<\/div>/);
    const img = chunk.match(/data-testid="item-card-image"[^>]*?\ssrc="(https?:[^"]+)"/);
    out.push({
      store: 'aldi',
      name,
      price,
      wasPrice: was !== null && was > price ? was : null,
      size: sizeDiv ? decodeEntities(sizeDiv[1]).trim() : sizeFromName(name),
      url: absUrl(href[1].replace(/\?.*$/, ''), ORIGIN),
      image: img ? decodeEntities(img[1]) : null,
    });
  }
  if (out.length > 0) return cleanProducts(out);
  return cleanProducts(jsonLdProducts(html, 'aldi', ORIGIN));
}
