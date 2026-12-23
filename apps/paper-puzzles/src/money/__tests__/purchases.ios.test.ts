const mockSdk = {
  configure: jest.fn(),
  getProducts: jest.fn(),
  getCustomerInfo: jest.fn(),
  purchaseStoreProduct: jest.fn(),
  restorePurchases: jest.fn(),
};
jest.mock('react-native-purchases', () => ({ __esModule: true, default: mockSdk, PRODUCT_CATEGORY: { NON_SUBSCRIPTION: 'NON_SUBSCRIPTION' } }));

const ALL = ['full_edition', 'ink_bottles_10', 'ink_bottles_30'].map((identifier) => ({ identifier, priceString: `price of ${identifier}` }));
const owned = { entitlements: { active: { full: {} } } };
const notOwned = { entitlements: { active: {} } };

function load(key?: string): typeof import('../purchases.ios').purchases {
  jest.resetModules();
  jest.clearAllMocks();
  if (key) process.env.EXPO_PUBLIC_RC_IOS_KEY = key;
  else delete process.env.EXPO_PUBLIC_RC_IOS_KEY;
  return require('../purchases.ios').purchases;
}

test('without a key the store is never started and nothing can be sold or locked', async () => {
  const shop = load();
  await shop.init();
  expect(mockSdk.configure).not.toHaveBeenCalled();
  expect(shop.available()).toBe(false);
  expect(await shop.buy()).toBe('failed');
  expect(await shop.restore()).toBe(false);
});

test('selling needs every product; a failed start is tried again', async () => {
  const shop = load('appl_test');
  mockSdk.getProducts.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(ALL.slice(0, 1)).mockResolvedValueOnce(ALL);
  await expect(shop.init()).rejects.toThrow('offline');
  await shop.init();
  expect(shop.available()).toBe(false);
  await shop.init();
  expect(shop.available()).toBe(true);
  expect(mockSdk.configure).toHaveBeenCalledTimes(1);
  expect(await shop.price()).toBe('price of full_edition');
});

test('bought, cancelled and failed are told apart', async () => {
  const shop = load('appl_test');
  mockSdk.getProducts.mockResolvedValue(ALL);
  await shop.init();
  mockSdk.purchaseStoreProduct.mockResolvedValueOnce({ customerInfo: owned });
  expect(await shop.buy()).toBe('bought');
  mockSdk.purchaseStoreProduct.mockResolvedValueOnce({ customerInfo: notOwned });
  expect(await shop.buy()).toBe('failed');
  mockSdk.purchaseStoreProduct.mockRejectedValueOnce({ userCancelled: true });
  expect(await shop.buyBottles('ink_bottles_10')).toBe('cancelled');
  mockSdk.purchaseStoreProduct.mockResolvedValueOnce({ customerInfo: notOwned });
  expect(await shop.buyBottles('ink_bottles_30')).toBe('bought');
});

test('an unreachable store throws instead of taking the unlock away', async () => {
  const shop = load('appl_test');
  mockSdk.getCustomerInfo.mockRejectedValueOnce(new Error('offline'));
  await expect(shop.ownsFullEdition()).rejects.toThrow('offline');
});
