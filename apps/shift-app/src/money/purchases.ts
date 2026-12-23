/** Android and the web preview sell nothing. The iPhone version of this file is purchases.ios.ts. */
export type PlanId = 'monthly' | 'yearly';
export type BuyResult = 'bought' | 'cancelled' | 'failed';
export type RestoreResult = 'bought' | 'none' | 'failed';

/** The store's own price texts, or null when they cannot be read. */
export async function loadPrices(): Promise<Record<PlanId, string> | null> {
  return null;
}
export async function buy(_plan: PlanId): Promise<BuyResult> {
  return 'failed';
}
export async function restore(): Promise<RestoreResult> {
  return 'failed';
}
/** Is Plus paid for right now? null when the store cannot say (keep what the phone had). */
export async function entitled(): Promise<boolean | null> {
  return null;
}
