// The stores the background reader knows: search page URL, what to wait for, and the extractor.
// Rule from Anass (2 Dec 2026): the phone loads the public search page a visitor would open, reads names and prices once
// per search, and caches them. No server, no key, no login, no hidden API.
import { isBotPage } from '../cacheRules';
import { storeKey } from '../flipp';
import { extract as aldi } from './aldi';
import { extract as cvs } from './cvs';
import { extract as kroger } from './kroger';
import { buildSnippet } from './snippet';
import { extract as target } from './target';
import type { PageProduct, PageStoreId } from './types';
import { extract as walgreens } from './walgreens';
import { extract as walmart } from './walmart';

export type { PageProduct, PageStoreId } from './types';

export interface PageStore {
  id: PageStoreId;
  name: string;
  /** Lower-case names a saved store may have (Flipp spells some differently). */
  aliases: string[];
  /** Always searched, even when the user did not pick the store. */
  always: boolean;
  url: (query: string) => string;
  /** JS expression, true when products are on the page. */
  waitExpr: string;
  extract: (html: string) => PageProduct[];
}

const q = encodeURIComponent;

export const PAGE_STORES: PageStore[] = [
  {
    id: 'walmart', name: 'Walmart', aliases: ['walmart'], always: true,
    url: (s) => `https://www.walmart.com/search?q=${q(s)}`,
    waitExpr: `!!document.getElementById('__NEXT_DATA__')`,
    extract: walmart,
  },
  {
    id: 'target', name: 'Target', aliases: ['target'], always: true,
    url: (s) => `https://www.target.com/s?searchTerm=${q(s)}`,
    waitExpr: `!!document.querySelector('[data-test="@web/Price/PriceAndPromoMinimal"]')`,
    extract: target,
  },
  {
    id: 'kroger', name: 'Kroger', aliases: ['kroger'], always: false,
    url: (s) => `https://www.kroger.com/search?query=${q(s)}`,
    waitExpr: `document.documentElement.innerHTML.indexOf('"storePrices"')>-1`,
    extract: kroger,
  },
  {
    id: 'aldi', name: 'ALDI', aliases: ['aldi'], always: false,
    url: (s) => `https://www.aldi.us/store/aldi/s?k=${q(s)}`,
    waitExpr: `!!document.querySelector('[data-testid^="item_list_item_"]')`,
    extract: aldi,
  },
  {
    id: 'cvs', name: 'CVS', aliases: ['cvs', 'cvs pharmacy'], always: false,
    url: (s) => `https://www.cvs.com/search?searchTerm=${q(s)}`,
    waitExpr: `!!document.querySelector('.productTile-bottomSection')`,
    extract: cvs,
  },
  {
    id: 'walgreens', name: 'Walgreens', aliases: ['walgreens'], always: false,
    url: (s) => `https://www.walgreens.com/search/results.jsp?Ntt=${q(s)}`,
    waitExpr: `!!document.querySelector('a[href*="/store/c/"][href*="ID=prod"]')`,
    extract: walgreens,
  },
];

export const pageStore = (id: PageStoreId): PageStore => PAGE_STORES.find((s) => s.id === id) as PageStore;
export const snippetFor = (s: PageStore): string => buildSnippet(s.waitExpr);

/** Which stores the Search tab reads, and the store name each result carries (the user's own spelling when picked). */
export function readerPlan(saved: { name: string }[]): { id: PageStoreId; merchant: string }[] {
  const out: { id: PageStoreId; merchant: string }[] = [];
  for (const s of PAGE_STORES) {
    const mine = saved.find((x) => s.aliases.includes(storeKey(x.name)));
    if (mine) out.push({ id: s.id, merchant: mine.name.trim() });
    else if (s.always) out.push({ id: s.id, merchant: s.name });
  }
  return out;
}

const TITLE_BLOCK = /<title[^>]*>[^<]*(access denied|robot or human|pardon our interruption|just a moment|attention required|are you a human)/i;
const NO_RESULTS = /no results (?:found )?for|0 results|did not match any|couldn.t find any|nothing matched/i;

export type PageOutcome = { status: 'ok'; products: PageProduct[] } | { status: 'blocked' | 'error'; reason: string };

/** The page HTML (and the final URL) -> products, or why not. Empty = blocked, unless the page says "no results". */
export function classifyPage(store: PageStore, html: string, url: string | null): PageOutcome {
  if (isBotPage(url, html) || TITLE_BLOCK.test(html) || (html.length < 20000 && /access denied|verify you are human|unusual traffic|captcha/i.test(html))) {
    return { status: 'blocked', reason: 'robot check page' };
  }
  let products: PageProduct[] = [];
  try {
    products = store.extract(html).slice(0, 20);
  } catch (e) {
    return { status: 'error', reason: `could not read the page (${String(e)})` };
  }
  if (products.length > 0) return { status: 'ok', products };
  if (NO_RESULTS.test(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' '))) return { status: 'ok', products: [] };
  return { status: 'blocked', reason: 'no products on the page' };
}
