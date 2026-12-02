import { extractNextData, parseWalmartHtml, walmartStatus } from './walmart';

// Hand-made sample in the shape Walmart's search page uses (experimental: the real shape may differ).
const data = {
  props: { pageProps: { initialData: { searchResult: { itemStacks: [{ items: [
    { __typename: 'Product', name: 'Great Value Large White Eggs, 18 Count', canonicalUrl: '/ip/Great-Value-Eggs/123', priceInfo: { currentPrice: { price: 3.48 }, linePrice: '$3.48' }, imageInfo: { thumbnailUrl: 'https://i5.walmartimages.com/a.jpeg' } },
    { name: 'Eggland\'s Best Eggs 12 ct', canonicalUrl: 'https://www.walmart.com/ip/Eggland/456', priceInfo: { linePrice: '$4.98' }, image: 'https://i5.walmartimages.com/b.jpeg' },
    { name: 'Great Value Large White Eggs, 18 Count', canonicalUrl: '/ip/Great-Value-Eggs/123', priceInfo: { currentPrice: { price: 3.48 } } },
    { name: 'Sponsored banner without a price', canonicalUrl: '/ip/x/1' },
    { __typename: 'AdPlaceholder' },
  ] }] } } } },
};
const html = `<html><head></head><body><div>hi</div><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script></body></html>`;

describe('Walmart __NEXT_DATA__ (experimental)', () => {
  it('reads the JSON block', () => {
    expect(extractNextData(html)).toEqual(data);
    expect(extractNextData('<html></html>')).toBeNull();
    expect(extractNextData('<script id="__NEXT_DATA__">{broken</script>')).toBeNull();
  });
  it('extracts name, price, url, image; skips rows without price; no duplicates', () => {
    expect(parseWalmartHtml(html)).toEqual([
      { name: 'Great Value Large White Eggs, 18 Count', price: 3.48, url: 'https://www.walmart.com/ip/Great-Value-Eggs/123', image: 'https://i5.walmartimages.com/a.jpeg' },
      { name: 'Eggland\'s Best Eggs 12 ct', price: 4.98, url: 'https://www.walmart.com/ip/Eggland/456', image: 'https://i5.walmartimages.com/b.jpeg' },
    ]);
  });
  it('status: working, or blocked on a robot check / no data', () => {
    expect(walmartStatus(html)).toBe('working');
    expect(walmartStatus('<html><title>Robot or human?</title><div id="px-captcha"></div></html>')).toBe('blocked');
    expect(walmartStatus('')).toBe('blocked');
  });
  it('skips sponsored items and marketplace sellers, keeps Walmart and unknown sellers', () => {
    const d = { items: [
      { name: 'Great Value Pure Clover Honey, 12 oz', canonicalUrl: '/ip/a/1', priceInfo: { currentPrice: { price: 3.12 } }, sellerName: 'Walmart.com' },
      { name: 'Sue Bee Clover Honey, 12 oz', canonicalUrl: '/ip/b/2', priceInfo: { currentPrice: { price: 4.48 } } },
      { name: 'Raw Honey, 12 oz', canonicalUrl: '/ip/c/3', priceInfo: { currentPrice: { price: 2.1 } }, isSponsoredFlag: true },
      { name: 'Manuka Honey 8 oz', canonicalUrl: '/ip/d/4', priceInfo: { currentPrice: { price: 18 } }, sellerName: 'Best Deals LLC' },
      { name: 'Local Honey 16 oz', canonicalUrl: '/ip/e/5', priceInfo: { currentPrice: { price: 6 } }, sponsoredProduct: { spQs: 'x' } },
    ] };
    const page = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(d)}</script>`;
    expect(parseWalmartHtml(page).map((p) => p.name)).toEqual(['Great Value Pure Clover Honey, 12 oz', 'Sue Bee Clover Honey, 12 oz']);
  });
});
