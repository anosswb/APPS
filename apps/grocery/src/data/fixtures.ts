// Web only (screenshots and checks): the browser cannot call Flipp, so the real samples from 1 Dec 2026 stand in.
import type { FlippItem, Flyer } from '../logic/flipp';
import { matchesSearch } from '../logic/match';
import type { WalmartProduct } from '../logic/walmart';
import { fixtureFlyers, fixtureItems } from '../logic/testdata';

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
        { name: 'Demo: Large White Eggs, 18 Count', price: 3.48, url: 'https://www.walmart.com/ip/demo/1', image: null },
        { name: "Demo: Brown Eggs, 12 ct", price: 4.98, url: 'https://www.walmart.com/ip/demo/2', image: null },
      ]
    : [];
