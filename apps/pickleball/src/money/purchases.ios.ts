// iPhone: the one-time unlock "Dinkline Full" through Apple's own store (expo-iap, MIT). No server, no other
// company sees the purchase. Switched on in config.ts.
import * as store from 'expo-iap';
import { UNLOCK_ON, UNLOCK_PRODUCT_ID } from './config';
import { makeUnlock, StoreApi } from './unlockStore';

export type { BuyResult, Purchases } from './purchaseTypes';

// The library's types are wider than the small part we use (unlockStore.ts), so they are narrowed here once.
export const purchases = makeUnlock(store as unknown as StoreApi, UNLOCK_PRODUCT_ID, UNLOCK_ON);
