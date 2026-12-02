import { FlippItem, Flyer, parseFlyers, parseItems } from './flipp';
import { buildLogos, secureUrl } from './logos';
import { fixtureFlyers, fixtureResults } from './testdata';

const flyer = (merchant: string, logo: string | null): Flyer => ({ id: 1, merchant, merchantId: 1, categories: [], validFrom: null, validTo: null, postalCode: null, logo });

describe('logos', () => {
  it('parses merchant_logo on flyers and items', () => {
    expect(parseFlyers([{ id: 1, merchant: 'ALDI', merchant_id: 2353, merchant_logo: 'http://images.wishabi.net/a/large' }])[0].logo).toBe('http://images.wishabi.net/a/large');
    expect(parseItems([{ merchant_name: 'ALDI', merchant_logo: 'http://x/y' }])[0].logo).toBe('http://x/y');
    expect(parseItems([{ merchant_name: 'ALDI' }])[0].logo).toBeNull();
  });
  it('uses https', () => {
    expect(secureUrl('http://images.wishabi.net/merchants/1/2/large')).toBe('https://images.wishabi.net/merchants/1/2/large');
    expect(secureUrl('https://a/b')).toBe('https://a/b');
  });
  it('keys by trimmed lower-case store name and prefers the large logo', () => {
    const map = buildLogos([flyer('Costco ', 'http://i/1/x.jpg'), flyer('Costco', 'http://i/1/2/large')], []);
    expect(map).toEqual({ costco: 'https://i/1/2/large' });
  });
  it('takes a logo from an item when the flyer has none', () => {
    const items = [{ merchant: 'Meijer', logo: 'http://i/m.png' }] as FlippItem[];
    expect(buildLogos([flyer('Meijer', null)], items)).toEqual({ meijer: 'https://i/m.png' });
  });
  it('the real fixtures give logos for the main stores; Walmart has none', () => {
    const map = buildLogos(fixtureFlyers(), Object.values(fixtureResults()).flat());
    for (const k of ['aldi', 'target', 'meijer', 'publix']) expect(map[k]).toMatch(/^https:\/\/images\.wishabi\.net\//);
    expect(map.walmart).toBeUndefined();
  });
});
