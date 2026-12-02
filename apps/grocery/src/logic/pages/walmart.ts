// Walmart through the same reader: the page data is the `__NEXT_DATA__` JSON (logic/walmart.ts walks it).
import { parseWalmartHtml } from '../walmart';
import { cleanProducts, sizeFromName } from './common';
import type { PageProduct } from './types';

export function extract(html: string): PageProduct[] {
  return cleanProducts(parseWalmartHtml(html).map((p) => ({ store: 'walmart' as const, name: p.name, price: p.price, size: sizeFromName(p.name), url: p.url, image: p.image })));
}
