import { FRESH } from '../../store';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()) }));

const mockRc = { configure: jest.fn(), getProducts: jest.fn(), purchaseStoreProduct: jest.fn(), restorePurchases: jest.fn(), getCustomerInfo: jest.fn() };
jest.mock('react-native-purchases', () => ({ __esModule: true, default: mockRc }));

const keys = { RC_IOS_KEY: 'appl_test', PRODUCT_IDS: { monthly: 'm', yearly: 'y' }, ENTITLEMENT: 'plus' };
const info = (on: boolean) => ({ entitlements: { active: on ? { plus: {} } : {} } });
const products = [{ identifier: 'm', priceString: '$3.99' }, { identifier: 'y', priceString: '$19.99' }];

/** A fresh copy of the two modules, with the config and the phone we want. */
function load(os: 'ios' | 'android', config?: object) {
  jest.resetModules();
  if (config) jest.doMock('../../money/config', () => config);
  else jest.dontMock('../../money/config');
  require('react-native').Platform.OS = os;
  return { plus: require('../../money/plus'), shop: require('../../money/purchases.ios') };
}

beforeEach(() => jest.clearAllMocks());

test('as shipped today the switch is off and nothing is locked', () => {
  for (const os of ['ios', 'android'] as const) {
    const { plus } = load(os);
    expect(plus.PURCHASES_LIVE).toBe(false);
    expect(plus.SHOWS_PLUS).toBe(false);
    expect(plus.hasPlus(FRESH)).toBe(true);
  }
});

test('with the key and products it sells on iPhone only', () => {
  const ios = load('ios', keys).plus;
  expect(ios.PURCHASES_LIVE).toBe(true);
  expect(ios.hasPlus(FRESH)).toBe(false);
  expect(ios.hasPlus({ ...FRESH, plus: true })).toBe(true);
  const android = load('android', keys).plus;
  expect(android.PURCHASES_LIVE).toBe(false);
  expect(android.hasPlus(FRESH)).toBe(true);
});

test('one missing product ID keeps it off', () => {
  expect(load('ios', { ...keys, PRODUCT_IDS: { monthly: 'm', yearly: '' } }).plus.PURCHASES_LIVE).toBe(false);
});

test('buying: bought, cancelled, failed', async () => {
  const { shop } = load('ios', keys);
  mockRc.getProducts.mockResolvedValue(products);
  expect(await shop.loadPrices()).toEqual({ monthly: '$3.99', yearly: '$19.99' });
  mockRc.purchaseStoreProduct.mockResolvedValueOnce({ customerInfo: info(true) });
  expect(await shop.buy('yearly')).toBe('bought');
  expect(mockRc.purchaseStoreProduct).toHaveBeenLastCalledWith(products[1]);
  mockRc.purchaseStoreProduct.mockRejectedValueOnce({ userCancelled: true });
  expect(await shop.buy('monthly')).toBe('cancelled');
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockRc.purchaseStoreProduct.mockRejectedValueOnce(new Error('offline'));
  expect(await shop.buy('monthly')).toBe('failed');
  warn.mockRestore();
  expect(mockRc.configure).toHaveBeenCalledTimes(1);
});

test('restore and the daily check', async () => {
  const { shop } = load('ios', keys);
  mockRc.restorePurchases.mockResolvedValueOnce(info(false)).mockResolvedValueOnce(info(true));
  expect(await shop.restore()).toBe('none');
  expect(await shop.restore()).toBe('bought');
  mockRc.getCustomerInfo.mockResolvedValueOnce(info(true));
  expect(await shop.entitled()).toBe(true);
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockRc.getCustomerInfo.mockRejectedValueOnce(new Error('offline'));
  expect(await shop.entitled()).toBeNull();
  warn.mockRestore();
});
