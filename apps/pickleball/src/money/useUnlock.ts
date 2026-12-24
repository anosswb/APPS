// What the screens need to know about the unlock. While it is switched off this is always
// { canSell: false }, so every rule in rules.ts answers "not locked".
import { useCallback, useEffect, useState } from 'react';
import { purchases } from './purchases';
import type { BuyResult } from './purchaseTypes';

export interface Unlock {
  canSell: boolean;
  owned: boolean;
  price: string | null;
  buy: () => Promise<BuyResult>;
  restore: () => Promise<boolean>;
}

export function useUnlock(): Unlock {
  const [state, setState] = useState<{ canSell: boolean; owned: boolean; price: string | null }>({ canSell: false, owned: false, price: null });

  useEffect(() => {
    let alive = true;
    (async () => {
      await purchases.start();
      if (!purchases.available()) return;
      const [owned, price] = await Promise.all([purchases.owns(), purchases.price()]);
      if (alive) setState({ canSell: true, owned, price });
    })().catch((e) => console.warn(`[store] ${String(e)}`));
    return () => {
      alive = false;
    };
  }, []);

  const buy = useCallback(async () => {
    const result = await purchases.buy();
    if (result === 'bought') setState((s) => ({ ...s, owned: true }));
    return result;
  }, []);

  const restore = useCallback(async () => {
    const owned = await purchases.restore();
    if (owned) setState((s) => ({ ...s, owned: true }));
    return owned;
  }, []);

  return { ...state, buy, restore };
}
