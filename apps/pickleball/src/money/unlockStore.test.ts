import { makeUnlock, StoreApi } from './unlockStore';

const ID = 'full';

function fakeStore(over: Partial<StoreApi> = {}, owned: { productId: string; purchaseState?: string }[] = []) {
  let updated: (p: never) => void = () => {};
  let failed: (e: { code?: string }) => void = () => {};
  const remove = jest.fn();
  const store: StoreApi = {
    initConnection: jest.fn(async () => true),
    fetchProducts: jest.fn(async () => [{ id: ID, displayPrice: '$4.99' }]),
    getAvailablePurchases: jest.fn(async () => owned),
    requestPurchase: jest.fn(async () => null),
    finishTransaction: jest.fn(async () => null),
    restorePurchases: jest.fn(async () => null),
    purchaseUpdatedListener: (l) => ((updated = l), { remove }),
    purchaseErrorListener: (l) => ((failed = l), { remove }),
    ...over,
  };
  return { store, remove, pay: (p: object) => updated(p as never), fail: (code: string) => failed({ code }) };
}

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

/** Lets buy() register its listeners before the fake store answers. */
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('the iPhone unlock', () => {
  it('switched off: never touches the store, so nothing can be locked', async () => {
    const f = fakeStore();
    const u = makeUnlock(f.store, ID, false);
    await u.start();
    expect(u.available()).toBe(false);
    expect(f.store.initConnection).not.toHaveBeenCalled();
    expect(await u.buy()).toBe('failed');
  });
  it('switched on: available only once the product and what is owned are known', async () => {
    const f = fakeStore();
    const u = makeUnlock(f.store, ID, true);
    expect(u.available()).toBe(false);
    await u.start();
    expect(u.available()).toBe(true);
    expect(await u.price()).toBe('$4.99');
    expect(await u.owns()).toBe(false);
  });
  it('stays unavailable when the store cannot be reached or has no product, and tries again', async () => {
    const fetch = jest.fn().mockResolvedValueOnce([]).mockResolvedValue([{ id: ID }]);
    const u = makeUnlock(fakeStore({ fetchProducts: fetch }).store, ID, true);
    await u.start();
    expect(u.available()).toBe(false);
    await u.start();
    expect(u.available()).toBe(true);
  });
  it('knows an earlier purchase, but not one still waiting for approval', async () => {
    expect(await makeUnlock(fakeStore({}, [{ productId: ID }]).store, ID, true).owns()).toBe(true);
    expect(await makeUnlock(fakeStore({}, [{ productId: ID, purchaseState: 'pending' }]).store, ID, true).owns()).toBe(false);
  });
  it('a paid purchase is finished and reported as bought', async () => {
    const f = fakeStore();
    const u = makeUnlock(f.store, ID, true);
    await u.start();
    const result = u.buy();
    await tick();
    f.pay({ productId: ID, purchaseState: 'purchased' });
    expect(await result).toBe('bought');
    expect(f.store.finishTransaction).toHaveBeenCalledWith({ purchase: expect.anything(), isConsumable: false });
    expect(f.remove).toHaveBeenCalledTimes(2);
  });
  it('tells cancelled, waiting and failed apart', async () => {
    const f = fakeStore();
    const u = makeUnlock(f.store, ID, true);
    await u.start();
    for (const [code, want] of [['user-cancelled', 'cancelled'], ['deferred-payment', 'pending'], ['network-error', 'failed']]) {
      const result = u.buy();
      await tick();
      f.fail(code);
      expect(await result).toBe(want);
    }
  });
  it('restore says whether the unlock is owned', async () => {
    expect(await makeUnlock(fakeStore({}, [{ productId: ID }]).store, ID, true).restore()).toBe(true);
    const broken = fakeStore({ restorePurchases: jest.fn(async () => Promise.reject(new Error('no'))) });
    expect(await makeUnlock(broken.store, ID, true).restore()).toBe(false);
  });
});
