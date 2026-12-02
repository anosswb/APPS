// Web only (screenshots and checks): the browser cannot call Flipp, so the real samples from 1 Dec 2026 stand in.
import type { FlippItem, Flyer } from '../logic/flipp';
import { matchesSearch } from '../logic/match';
import type { WalmartProduct } from '../logic/walmart';
import { fixtureFlyers, fixtureItems } from '../logic/testdata';
import type { PageProduct, PageStoreId } from '../logic/pages/types';

export const webFlyers = (): Flyer[] => fixtureFlyers();
export const webItems = (query: string): FlippItem[] => fixtureItems(query.trim().toLowerCase());

/** Search tab on web: the same samples, kept by the Search matching rules. */
export const webSearchItems = (query: string): FlippItem[] => webItems(query).filter((i) => matchesSearch(i, query));

/**
 * DEMO ONLY (web screenshots). NOT real Walmart prices: the two products and prices of the hand-made HTML sample in
 * src/logic/walmart.test.ts, used so the Search screenshot shows a Walmart row. Never used on a phone.
 */
export const demoWalmartProducts = (query: string): WalmartProduct[] =>
  query.trim().toLowerCase() === 'eggs'
    ? [
        // Real walmart.com search results seen on 2 Dec 2026 (store Sacramento 95829, via Firecrawl). Web demo only.
        { name: 'Great Value Cage-Free Large White Eggs, 12 Count', price: 1.67, url: 'https://www.walmart.com/ip/421705528', image: null },
        { name: "Eggland's Best Cage Free Large White Eggs, 12 Count", price: 4.46, url: 'https://www.walmart.com/ip/273959677', image: null },
        { name: "Nellie's Free-Range Large Brown Eggs, 12 Count", price: 5.12, url: 'https://www.walmart.com/ip/192596868', image: null },
      ]
    : [];

/* eslint-disable @typescript-eslint/no-require-imports */
const DEMO_PAGES = require('../logic/fixtures/pages/demo.json') as Partial<Record<PageStoreId, PageProduct[]>>;

/** DEMO ONLY (web): what the saved real store pages (2 Dec 2026) give for "eggs", kept by the Search matching rules. */
export const demoPageProducts = (store: PageStoreId, query: string): PageProduct[] =>
  query.trim().toLowerCase() === 'eggs' ? (DEMO_PAGES[store] ?? []) : [];
