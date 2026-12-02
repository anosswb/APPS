import { fixtureItems, EASTERN, NOW, NOW_DEC1 } from './testdata';
import { endsInfo, endsLabel, formatMoney, notStarted, parsePrice } from './price';

const find = (q: string, merchant: string, part: string) => {
  const it = fixtureItems(q).find((i) => i.merchant === merchant && i.name.includes(part));
  if (!it) throw new Error(`no ${merchant} ${part}`);
  return parsePrice(it);
};

describe('parsePrice on real items', () => {
  it('single price', () => {
    expect(find('bread', 'Meijer', 'Aunt Millie')).toMatchObject({ kind: 'single', price: 2.49, qty: 1, perUnit: 2.49, perLb: false, conditions: [], note: null });
  });
  it('"2/" is a multi-buy: per-unit price', () => {
    expect(find('butter', 'Ruler Foods', 'Kroger Butter Sticks')).toMatchObject({ kind: 'multi', price: 5, qty: 2, perUnit: 2.5 });
    expect(find('coffee', 'Walgreens', 'Death Wish')).toMatchObject({ qty: 2, perUnit: 2.5, conditions: [] }); // "or $2.99 each with myWalgreens" is a second offer
  });
  it('"2 FOR", "SALE 4 for" and "sale 2/"', () => {
    expect(find('coffee', 'Publix', 'Starbucks Iced Coffee')).toMatchObject({ kind: 'multi', qty: 2, perUnit: 6 });
    expect(find('cereal', 'Dollar General', 'General Mills® Cereal 8.9')).toMatchObject({ qty: 4, perUnit: 2 });
    expect(find('butter', 'Publix', 'Cabot')).toMatchObject({ kind: 'single', price: 10 }); // "SAVE UP TO $2.18 ON 2" is not a multi-buy
    expect(find('bread', 'Meijer', 'Garlic Cheese')).toMatchObject({ qty: 2, perUnit: 3 });
  });
  it('per lb', () => {
    expect(find('chicken breast', 'ALDI', 'Family Pack')).toMatchObject({ perLb: true, perUnit: 1.99 });
    expect(find('chicken breast', 'Publix', 'Boneless Skinless')).toMatchObject({ perLb: true });
    expect(find('chicken breast', 'Meijer', 'Fresh from Meijer Family')).toMatchObject({ perLb: false });
  });
  it('BOGO has no price', () => {
    expect(find('eggs', 'Publix', 'Vital Farms')).toMatchObject({ kind: 'bogo', price: null, perUnit: null, note: 'Buy 1 Get 1 Free' });
    expect(find('bread', 'Kroger', 'Oroweat')).toMatchObject({ kind: 'bogo', conditions: ['with card'] });
    expect(find('bread', 'Fresh Thyme Market', 'Canyon')).toMatchObject({ kind: 'bogo', note: 'Buy 1 Get 1 50% off' });
    expect(find('cereal', 'Kroger', 'Kellogg').note).toBe('Buy 2 Get 3 Free');
  });
  it('"$ off" and "% off" without a price', () => {
    expect(find('coffee', 'Walgreens', 'BLK')).toMatchObject({ kind: 'off', note: '$4 off' });
    expect(find('bread', 'Meijer', 'Ace, Goldminer')).toMatchObject({ kind: 'off', note: '20% off' });
    expect(find('cereal', 'Publix', 'Chex Cereal 12-14')).toMatchObject({ kind: 'off', note: '$2.00 off', conditions: ['with digital coupon'] });
  });
  it('nothing readable', () => {
    expect(find('cereal', 'Target', 'granola').kind).toBe('none');
  });
  it('conditions', () => {
    expect(find('eggs', 'Kroger', '18 ct').conditions).toEqual(['with digital coupon']);
    expect(find('cereal', 'CVS Pharmacy', 'Select Kellogg').conditions).toEqual(['with card']);
    expect(find('coffee', 'Walgreens', 'Gevalia').conditions).toEqual(['with card']);
    expect(find('cereal', 'Kroger', 'Post Large Size').conditions).toEqual(['with digital coupon', 'with card']);
  });
  it('both card and coupon', () => {
    const it = fixtureItems('cereal').find((i) => i.postPriceText === '/EA with Card and Digital Coupon')!;
    expect(parsePrice(it).conditions).toEqual(['with digital coupon', 'with card']);
  });
  it('original price', () => {
    expect(find('coffee', 'Kroger', 'Starbucks Coffee')).toMatchObject({ price: 7.99, original: 9.99 });
    expect(find('bread', 'Publix', 'Challah').original).toBeNull();
  });
  it('"starting at"', () => {
    expect(parsePrice({ currentPrice: 2.5, originalPrice: null, prePriceText: 'Starting at', postPriceText: null, saleStory: null }).from).toBe(true);
  });
  it('formatMoney', () => {
    expect(formatMoney(2.5)).toBe('$2.50');
  });
});

describe('ends label (Flipp valid_to is UTC at the end of the US day)', () => {
  const dec9 = '2026-12-09T04:59:59+00:00'; // Tue Dec 8, 11:59 pm Eastern
  it('ends Tue', () => {
    expect(endsLabel(dec9, NOW, EASTERN)).toBe('ends Tue');
    expect(endsInfo(dec9, NOW, EASTERN)).toMatchObject({ today: false, ended: false, daysLeft: 6 });
  });
  it('ends today (Dec 2 04:59:59Z is the end of Dec 1 Eastern)', () => {
    expect(endsInfo('2026-12-02T04:59:59+00:00', NOW_DEC1, EASTERN)).toMatchObject({ label: 'ends today', today: true });
    expect(endsInfo('2026-12-03T04:59:59+00:00', NOW, EASTERN).label).toBe('ends today');
  });
  it('ended', () => {
    expect(endsInfo('2026-12-02T04:59:59+00:00', NOW, EASTERN)).toMatchObject({ label: 'ended', ended: true });
  });
  it('tomorrow, a week or more away, unknown', () => {
    expect(endsLabel('2026-12-04T04:59:59+00:00', NOW, EASTERN)).toBe('ends Thu');
    expect(endsLabel('2026-12-31T04:59:59+00:00', NOW, EASTERN)).toBe('ends Dec 30');
    expect(endsLabel('2027-01-01T04:59:59+00:00', NOW, EASTERN)).toBe('ends Dec 31');
    expect(endsLabel(null, NOW, EASTERN)).toBe('');
  });
  it('uses the device time zone when none is given', () => {
    expect(typeof endsLabel(dec9, NOW)).toBe('string');
  });
  it('not started', () => {
    expect(notStarted('2026-12-02T05:00:00+00:00', NOW_DEC1)).toBe(true);
    expect(notStarted('2026-12-02T05:00:00+00:00', NOW)).toBe(false);
  });
});
