/**
 * The iPhone unlock, as the rest of the app sees it. This file is used on Android and the web, where nothing
 * is ever sold or locked. iPhone loads purchases.ios.ts in its place (the real store, switched off in
 * config.ts until the Apple account and the product exist).
 */
import type { Purchases } from './purchaseTypes';

export type { BuyResult, Purchases } from './purchaseTypes';

export const purchases: Purchases = {
  start: async () => {},
  available: () => false,
  owns: async () => false,
  price: async () => null,
  buy: async () => 'failed',
  restore: async () => false,
};
