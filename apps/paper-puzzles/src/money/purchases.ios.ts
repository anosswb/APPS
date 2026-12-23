/**
 * iPhone purchases through RevenueCat (StoreKit underneath). Same interface as `purchases.ts`; Metro loads
 * this file on iPhone only, and the library is left out of the Android app (package.json).
 *
 * SWITCHED OFF until a build sets EXPO_PUBLIC_RC_IOS_KEY (the public "appl_..." key). Without the key nothing
 * is started and `available()` is false, so nothing is ever locked. Never tried against a real store yet:
 * do the sandbox test in docs/money.md before shipping it.
 */
import Purchases, { PRODUCT_CATEGORY, PurchasesStoreProduct } from 'react-native-purchases';

import { BOTTLE_PACKS } from '../config/money';
import type { BuyResult, Purchases as Shop } from './purchases';

const KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '';
/** Names to use in App Store Connect and RevenueCat (docs/money.md). */
const FULL_EDITION = 'full_edition';
const ENTITLEMENT = 'full';

let configured = false;
const products = new Map<string, PurchasesStoreProduct>();
const wanted = [FULL_EDITION, ...BOTTLE_PACKS.map((pack) => pack.id)];

const hasFullEdition = (info: { entitlements: { active: Record<string, unknown> } }) => !!info.entitlements.active[ENTITLEMENT];

async function purchase(id: string, delivered: (info: Parameters<typeof hasFullEdition>[0]) => boolean): Promise<BuyResult> {
  const product = products.get(id);
  if (!product) return 'failed';
  try {
    const { customerInfo } = await Purchases.purchaseStoreProduct(product);
    return delivered(customerInfo) ? 'bought' : 'failed';
  } catch (error) {
    if ((error as { userCancelled?: boolean | null }).userCancelled) return 'cancelled';
    console.warn('Purchase failed', error);
    return 'failed';
  }
}

export const purchases: Shop = {
  /** Only when the store really offers every product: a lock must never have no way through it. */
  available: () => wanted.every((id) => products.has(id)),

  /** Safe to call again: a start without a network is tried again the next time the app comes forward. */
  async init() {
    if (!KEY.startsWith('appl_') || purchases.available()) return;
    if (!configured) {
      Purchases.configure({ apiKey: KEY });
      configured = true;
    }
    for (const product of await Purchases.getProducts(wanted, PRODUCT_CATEGORY.NON_SUBSCRIPTION)) products.set(product.identifier, product);
  },

  // Throws when the store cannot be reached, as the interface asks.
  ownsFullEdition: async () => hasFullEdition(await Purchases.getCustomerInfo()),
  price: async () => products.get(FULL_EDITION)?.priceString ?? null,
  buy: () => purchase(FULL_EDITION, hasFullEdition),
  async restore() {
    if (!configured) return false;
    return hasFullEdition(await Purchases.restorePurchases());
  },
  bottlePrice: async (id) => products.get(id)?.priceString ?? null,
  // A consumable: the store has charged once the call returns.
  buyBottles: (id) => purchase(id, () => true),
};
