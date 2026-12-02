import { extract as aldi } from './aldi';
import { extract as cvs } from './cvs';
import { classifyPage, pageStore, PAGE_STORES, readerPlan } from './index';
import { extract as kroger } from './kroger';
import { extract as target } from './target';
import { extract as walgreens } from './walgreens';
import { extract as walmart } from './walmart';
import { jsUnescape, jsonLdProducts, parsePrice, sizeFromName } from './common';

/* eslint-disable @typescript-eslint/no-require-imports */
declare const __dirname: string;
const fs = require('fs') as { readFileSync: (p: string, enc: string) => string; writeFileSync: (p: string, d: string) => void };
const path = require('path') as { join: (...p: string[]) => string };
// Samples: real search pages saved 2 Dec 2026 (rendered DOM), trimmed to a few products.
const sample = (n: string) => fs.readFileSync(path.join(__dirname, '../fixtures/pages', n), 'utf8');

describe('common', () => {
  it('parses prices', () => {
    expect(parsePrice('$1.79')).toBe(1.79);
    expect(parsePrice('USD 2.19')).toBe(2.19);
    expect(parsePrice('$1,299.00')).toBe(1299);
    expect(parsePrice('free')).toBeNull();
    expect(parsePrice(0)).toBeNull();
  });
  it('finds sizes in names', () => {
    expect(sizeFromName('Large Eggs - 12ct/ 1dz')).toBe('12ct');
    expect(sizeFromName('Greek Yogurt 32oz')).toBe('32oz');
    expect(sizeFromName('Fresh Banana - each')).toBeNull();
  });
  it('decodes JS string escapes', () => {
    expect(jsUnescape("Kroger\\u00AE it\\'s \\\\ \\x41")).toBe("Kroger\u00AE it's \\ A");
  });
  it('reads JSON-LD products, skips price ranges', () => {
    const html = `<script type="application/ld+json">${JSON.stringify({ '@type': 'ItemList', itemListElement: [
      { '@type': 'ListItem', item: { '@type': 'Product', name: 'Eggs 12 ct', url: '/p/1', offers: { '@type': 'Offer', price: '2.50' }, image: 'https://x/i.jpg' } },
      { '@type': 'ListItem', item: { '@type': 'Product', name: 'Range', url: '/p/2', offers: { '@type': 'AggregateOffer', lowPrice: '1' } } },
    ] })}</script><script type="application/ld+json">{broken</script>`;
    expect(jsonLdProducts(html, 'target', 'https://www.target.com')).toEqual([
      { store: 'target', name: 'Eggs 12 ct', price: 2.5, size: '12 ct', url: 'https://www.target.com/p/1', image: 'https://x/i.jpg' },
    ]);
  });
});

describe('Target sample', () => {
  const rows = target(sample('target.html'));
  it('reads name, price, size, url, image; skips price ranges', () => {
    expect(rows.length).toBeGreaterThanOrEqual(4);
    const e = rows.find((r) => r.name.startsWith('Grade A Large Eggs - 12ct'));
    expect(e).toMatchObject({ store: 'target', price: 1.79, size: '12ct' });
    expect(e?.url).toBe('https://www.target.com/p/grade-a-large-eggs-12ct-good-38-gather-8482-packaging-may-vary/-/A-14713534');
    expect(e?.image).toMatch(/^https:\/\/target\.scene7\.com\//);
    expect(rows.every((r) => r.price > 0 && !r.name.includes('&amp;'))).toBe(true);
  });
  it('is an ok page', () => {
    expect(classifyPage(pageStore('target'), sample('target.html'), 'https://www.target.com/s?searchTerm=eggs').status).toBe('ok');
  });
});

describe('Kroger sample', () => {
  const rows = kroger(sample('kroger.html'));
  it('reads the embedded state: price, promo, size, url, image', () => {
    expect(rows).toHaveLength(10);
    expect(rows[0]).toMatchObject({ store: 'kroger', name: 'Kroger\u00AE Grade A Jumbo White Eggs', price: 2.19, size: '12 ct', wasPrice: null });
    expect(rows[0].url).toBe('https://www.kroger.com/p/kroger-grade-a-jumbo-white-eggs/0001111060905');
    expect(rows[0].image).toMatch(/images\/large\/front\/0001111060905$/);
  });
  it('a promo is the price and the regular price is wasPrice', () => {
    const promo = rows.find((r) => r.wasPrice !== null);
    expect(promo).toBeDefined();
    expect((promo?.wasPrice ?? 0) > (promo?.price ?? 9)).toBe(true);
  });
});

describe('ALDI sample', () => {
  const rows = aldi(sample('aldi.html'));
  it('reads cards: name, price, size, url, image', () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    const g = rows.find((r) => r.name.includes('Granola'));
    expect(g).toMatchObject({ store: 'aldi', price: 3.19, size: '11 oz' });
    expect(g?.url).toBe('https://www.aldi.us/store/aldi/products/18648672-millville-oats-n-honey-protein-crunchy-granola-11-oz');
    expect(g?.image).toMatch(/^https:\/\/www\.instacart\.com\//);
  });
});

describe('CVS sample', () => {
  const rows = cvs(sample('cvs.html'));
  it('reads tiles: name, price, size, url, image', () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows[0]).toMatchObject({ store: 'cvs', name: 'Trojan, Original Spermicidal Condoms, 3 CT', price: 6.99, size: '3 CT' });
    expect(rows[0].url).toBe('https://www.cvs.com/shop/trojan-original-spermicidal-condoms-3-ct-prodid-919891');
    expect(rows[0].image).toMatch(/productimages/);
  });
});

describe('Walgreens (never seen with products)', () => {
  it('the saved page has none: no products, so the page counts as blocked', () => {
    const html = sample('walgreens-empty.html');
    expect(walgreens(html)).toEqual([]);
    expect(classifyPage(pageStore('walgreens'), html, null)).toEqual({ status: 'blocked', reason: 'no products on the page' });
  });
  it('reads a productList in the page data (guessed shape)', () => {
    const html = `<script>window.S={"searchResult":{"productList":[{"productInfo":{"productName":"Trojan Condoms 12 ct","productURL":"/store/c/trojan/ID=prod1-product","imageUrl":"//pics/x.jpg"},"priceInfo":{"regularPrice":"$9.99","salePrice":"$7.99"}}]}}</script>`;
    expect(walgreens(html)).toEqual([
      { store: 'walgreens', name: 'Trojan Condoms 12 ct', price: 7.99, wasPrice: 9.99, size: '12 ct', url: 'https://www.walgreens.com/store/c/trojan/ID=prod1-product', image: 'https://pics/x.jpg' },
    ]);
  });
  it('reads a product link followed by a price', () => {
    const html = `<a href="/store/c/trojan-condoms/ID=prod2-product"><span>Trojan Condoms 3 ct</span></a><div>$5.49</div>`;
    expect(walgreens(html)).toMatchObject([{ name: 'Trojan Condoms 3 ct', price: 5.49 }]);
  });
});

describe('Walmart through the reader', () => {
  it('wraps the __NEXT_DATA__ parser', () => {
    const data = { a: { name: 'Great Value Eggs 18 Count', canonicalUrl: '/ip/x/1', priceInfo: { currentPrice: { price: 3.48 } } } };
    const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`;
    expect(walmart(html)).toEqual([{ store: 'walmart', name: 'Great Value Eggs 18 Count', price: 3.48, size: '18 Count', url: 'https://www.walmart.com/ip/x/1', image: null }]);
  });
});

describe('classifyPage', () => {
  const t = pageStore('target');
  it('robot pages are blocked', () => {
    expect(classifyPage(t, '<html><title>Robot or human?</title></html>', null).status).toBe('blocked');
    expect(classifyPage(t, '<html><title>Access Denied</title></html>', null).status).toBe('blocked');
    expect(classifyPage(t, '<html></html>', 'https://www.walmart.com/blocked?url=x').status).toBe('blocked');
  });
  it('empty page is blocked, a real "no results" page is ok and empty', () => {
    expect(classifyPage(t, '<html><body>' + 'x'.repeat(30000) + '</body></html>', null).status).toBe('blocked');
    expect(classifyPage(t, '<html><body><h1>No results for "zzzz"</h1>' + 'x'.repeat(30000) + '</body></html>', null)).toEqual({ status: 'ok', products: [] });
  });
  it('a page that merely mentions captcha in its scripts is not blocked', () => {
    const html = sample('target.html') + '<style>.captcha-modal{}</style>';
    expect(classifyPage(t, html, null).status).toBe('ok');
  });
  it('an extractor that throws is an error, not a crash', () => {
    const bad = { ...t, extract: () => { throw new Error('boom'); } };
    expect(classifyPage(bad, '<html></html>', null).status).toBe('error');
  });
});

describe('readerPlan', () => {
  it('Walmart and Target always; others when the user picked them (with their own spelling)', () => {
    expect(readerPlan([{ name: 'Publix' }])).toEqual([{ id: 'walmart', merchant: 'Walmart' }, { id: 'target', merchant: 'Target' }]);
    expect(readerPlan([{ name: 'Kroger' }, { name: 'ALDI' }, { name: 'CVS Pharmacy ' }])).toEqual([
      { id: 'walmart', merchant: 'Walmart' }, { id: 'target', merchant: 'Target' }, { id: 'kroger', merchant: 'Kroger' }, { id: 'aldi', merchant: 'ALDI' }, { id: 'cvs', merchant: 'CVS Pharmacy' },
    ]);
  });
  it('every store builds a URL with the query encoded', () => {
    expect(PAGE_STORES.map((s) => s.url('chicken breast'))).toEqual([
      'https://www.walmart.com/search?q=chicken%20breast',
      'https://www.target.com/s?searchTerm=chicken%20breast',
      'https://www.kroger.com/search?query=chicken%20breast',
      'https://www.aldi.us/store/aldi/s?k=chicken%20breast',
      'https://www.cvs.com/search?searchTerm=chicken%20breast',
      'https://www.walgreens.com/search/results.jsp?Ntt=chicken%20breast',
    ]);
  });
});

describe('web demo data', () => {
  // src/logic/fixtures/pages/demo.json = what the samples give for "eggs" (web demo only; a phone never reads it).
  // Regenerate: UPDATE_DEMO=1 npx jest src/logic/pages
  const live = { target: target(sample('target.html')), kroger: kroger(sample('kroger.html')), aldi: aldi(sample('aldi.html')) };
  const file = path.join(__dirname, '../fixtures/pages/demo.json');
  if (process.env.UPDATE_DEMO) fs.writeFileSync(file, JSON.stringify(live, null, 1));
  it('matches the saved samples', () => {
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual(JSON.parse(JSON.stringify(live)));
  });
});
