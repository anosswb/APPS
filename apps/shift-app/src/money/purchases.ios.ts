/**
 * iPhone purchases through RevenueCat (Apple takes the payment). Only called while PURCHASES_LIVE is true.
 * Same functions as purchases.ts.
 */
import Purchases, { CustomerInfo, PurchasesStoreProduct } from 'react-native-purchases';
import { ENTITLEMENT, PRODUCT_IDS, RC_IOS_KEY } from './config';
import type { BuyResult, PlanId, RestoreResult } from './purchases';

export type { BuyResult, PlanId, RestoreResult };

let ready = false;
function start() {
  if (ready) return;
  Purchases.configure({ apiKey: RC_IOS_KEY });
  ready = true;
}

const has = (info: CustomerInfo) => info.entitlements.active[ENTITLEMENT] !== undefined;

async function products(): Promise<Record<PlanId, PurchasesStoreProduct> | null> {
  start();
  const list = await Purchases.getProducts([PRODUCT_IDS.monthly, PRODUCT_IDS.yearly]);
  const monthly = list.find((p) => p.identifier === PRODUCT_IDS.monthly);
  const yearly = list.find((p) => p.identifier === PRODUCT_IDS.yearly);
  return monthly && yearly ? { monthly, yearly } : null;
}

export async function loadPrices(): Promise<Record<PlanId, string> | null> {
  try {
    const p = await products();
    return p ? { monthly: p.monthly.priceString, yearly: p.yearly.priceString } : null;
  } catch (e) {
    console.warn('Could not read the prices', e);
    return null;
  }
}

export async function buy(plan: PlanId): Promise<BuyResult> {
  try {
    const p = await products();
    if (!p) return 'failed';
    const { customerInfo } = await Purchases.purchaseStoreProduct(p[plan]);
    return has(customerInfo) ? 'bought' : 'failed';
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return 'cancelled';
    console.warn('Purchase failed', e);
    return 'failed';
  }
}

export async function restore(): Promise<RestoreResult> {
  try {
    start();
    return has(await Purchases.restorePurchases()) ? 'bought' : 'none';
  } catch (e) {
    console.warn('Restore failed', e);
    return 'failed';
  }
}

export async function entitled(): Promise<boolean | null> {
  try {
    start();
    return has(await Purchases.getCustomerInfo());
  } catch (e) {
    console.warn('Could not check Plus', e);
    return null;
  }
}
