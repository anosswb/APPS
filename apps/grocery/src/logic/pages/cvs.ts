// CVS search page (seen 2 Dec 2026, rendered DOM). Each tile, in this order:
//   <img class="PLP-tile-image" src=...>  ...  <div aria-label="Price $6.99.">$6.99</div>  ...
//   <a class="tileTitleLink" href="https://www.cvs.com/shop/<slug>-prodid-<id>"><h2>Name, 3 CT</h2></a>
// A tile with no "Price" label (choose-options tiles) is skipped. Prices show with no store chosen (page said "Pickup as
// soon as ..." for a default store). The page is client-rendered: wait for ".productTile-bottomSection".
import { absUrl, cleanProducts, decodeEntities, jsonLdProducts, parsePrice, sizeFromName, stripTags } from './common';
import type { PageProduct } from './types';

const ORIGIN = 'https://www.cvs.com';
const TITLE = /<a[^>]*class="tileTitleLink"[^>]*href="([^"]*)"[^>]*>\s*<h2[^>]*>([\s\S]*?)<\/h2>/g;

export function extract(html: string): PageProduct[] {
  const out: PageProduct[] = [];
  let prevEnd = 0;
  for (const t of html.matchAll(TITLE)) {
    const region = html.slice(prevEnd, t.index);
    prevEnd = (t.index ?? 0) + t[0].length;
    const p = region.match(/aria-label="Price\s*\$([\d,.]+)/i);
    const price = p ? parsePrice(p[1]) : null;
    if (price === null) continue;
    const w = region.match(/aria-label="(?:Regular|Original|Was)[^"$]*\$([\d,.]+)/i);
    const was = w ? parsePrice(w[1]) : null;
    const img = region.match(/class="PLP-tile-image"[^>]*?\ssrc="(https?:[^"]+)"/);
    const name = stripTags(t[2]);
    out.push({
      store: 'cvs',
      name,
      price,
      wasPrice: was !== null && was > price ? was : null,
      size: sizeFromName(name),
      url: absUrl(t[1], ORIGIN),
      image: img ? decodeEntities(img[1]) : null,
    });
  }
  if (out.length > 0) return cleanProducts(out);
  return cleanProducts(jsonLdProducts(html, 'cvs', ORIGIN));
}
