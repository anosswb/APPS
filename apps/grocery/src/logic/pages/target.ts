// Target search page (seen 2 Dec 2026, rendered DOM, no store chosen: prices show). Product cards in the DOM:
//   [images] ... <div data-test="@web/Price/PriceAndPromoMinimal"><span>$1.79</span><span data-test="unit-price">..</span></div>
//   <div data-test="productCardVariantMiniTitle"><a href="https://www.target.com/p/...">Name</a></div>
// A sale shows the regular price in data-test="strikethroughFormattedRegPrice". A "$1.19 - $4.39" range (several
// variants) is skipped: its low end would be a fake "cheapest". No JSON-LD products on this page.
import { absUrl, cleanProducts, decodeEntities, jsonLdProducts, parsePrice, sizeFromName, stripTags } from './common';
import type { PageProduct } from './types';

const ORIGIN = 'https://www.target.com';
const TITLE = /data-test="productCardVariantMiniTitle"[^>]*>\s*<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;

export function extract(html: string): PageProduct[] {
  const ld = jsonLdProducts(html, 'target', ORIGIN);
  if (ld.length > 0) return cleanProducts(ld);
  const out: PageProduct[] = [];
  let prevEnd = 0;
  for (const t of html.matchAll(TITLE)) {
    const region = html.slice(prevEnd, t.index);
    prevEnd = (t.index ?? 0) + t[0].length;
    const at = region.lastIndexOf('data-test="@web/Price/PriceAndPromoMinimal"');
    if (at < 0) continue;
    const priceHtml = region.slice(at);
    const text = stripTags(priceHtml.replace(/<span[^>]*data-test="unit-price"[\s\S]*?<\/span>/, ''));
    if (/\$[\d,.]+\s*-\s*\$/.test(text)) continue; // price range
    const price = parsePrice(text.match(/\$[\d,.]+/)?.[0]);
    if (price === null) continue;
    const reg = priceHtml.match(/data-test="strikethroughFormattedRegPrice"[^>]*>([\s\S]*?)<\/span>/);
    const was = reg ? parsePrice(stripTags(reg[1])) : null;
    const img = region.slice(0, at).match(/<img[^>]*\ssrc="(https?:[^"]+)"/);
    const name = stripTags(t[2]);
    out.push({
      store: 'target',
      name,
      price,
      wasPrice: was !== null && was > price ? was : null,
      size: sizeFromName(name),
      url: absUrl(t[1].replace(/#.*$/, ''), ORIGIN),
      image: img ? decodeEntities(img[1]) : null,
    });
  }
  return cleanProducts(out);
}
