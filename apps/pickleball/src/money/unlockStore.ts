// One non-consumable product, bought once. The store is passed in, so the tests can use a fake one.
import type { BuyResult, Purchases } from './purchaseTypes';

interface Owned {
  productId: string;
  purchaseState?: string;
}

interface Listening {
  remove(): void;
}

/** The part of expo-iap this app uses. */
export interface StoreApi {
  initConnection(): Promise<unknown>;
  fetchProducts(request: { skus: string[]; type: 'in-app' }): Promise<unknown>;
  getAvailablePurchases(): Promise<Owned[]>;
  requestPurchase(args: { request: { apple: { sku: string } }; type: 'in-app' }): Promise<unknown>;
  finishTransaction(args: { purchase: never; isConsumable: boolean }): Promise<unknown>;
  restorePurchases(): Promise<unknown>;
  purchaseUpdatedListener(listener: (purchase: never) => void): Listening;
  purchaseErrorListener(listener: (error: { code?: string; message?: string }) => void): Listening;
}

export function makeUnlock(store: StoreApi, productId: string, on: boolean): Purchases {
  let ready = false;
  let shownPrice: string | null = null;
  let starting: Promise<void> | null = null;

  const owns = async () => (await store.getAvailablePurchases()).some((p) => p.productId === productId && p.purchaseState !== 'pending');

  const connect = async () => {
    try {
      await store.initConnection();
      const products = (await store.fetchProducts({ skus: [productId], type: 'in-app' })) as { id: string; displayPrice?: string }[] | null;
      const product = products?.find((p) => p.id === productId);
      if (!product) throw new Error(`product ${productId} is not in the store`);
      // Ask what is owned before anything can be locked: a buyer must never see a lock, even for a moment.
      await owns();
      shownPrice = product.displayPrice ?? null;
      ready = true;
    } catch (e) {
      console.warn(`[store] not available, nothing is locked: ${String(e)}`);
      starting = null; // try again next time
    }
  };

  return {
    start: () => {
      if (!on) return Promise.resolve();
      starting ??= connect();
      return starting;
    },
    available: () => ready,
    owns,
    price: async () => shownPrice,
    buy: async () => {
      if (!ready) return 'failed';
      let updated: Listening | undefined;
      let failed: Listening | undefined;
      try {
        return await new Promise<BuyResult>((resolve) => {
          const fail = (e: { code?: string; message?: string }) => {
            if (e.code === 'user-cancelled') return resolve('cancelled');
            if (e.code === 'deferred-payment' || e.code === 'pending') return resolve('pending');
            console.warn(`[store] purchase failed: ${e.code ?? ''} ${e.message ?? String(e)}`);
            resolve('failed');
          };
          updated = store.purchaseUpdatedListener((purchase) => {
            const p = purchase as Owned;
            if (p.productId !== productId) return;
            if (p.purchaseState === 'pending') return resolve('pending');
            // Paid. Finishing only tells Apple we delivered it; a failure there is retried by Apple.
            store.finishTransaction({ purchase, isConsumable: false }).catch((e) => console.warn(`[store] could not finish: ${String(e)}`));
            resolve('bought');
          });
          failed = store.purchaseErrorListener(fail);
          store.requestPurchase({ request: { apple: { sku: productId } }, type: 'in-app' }).catch(fail);
        });
      } finally {
        updated?.remove();
        failed?.remove();
      }
    },
    restore: async () => {
      try {
        await store.restorePurchases();
        return await owns();
      } catch (e) {
        console.warn(`[store] restore failed: ${String(e)}`);
        return false;
      }
    },
  };
}
