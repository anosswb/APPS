import { comparable, defaultSize, formatUnitPrice, parseSize, unitPrice } from './unit';

describe('parseSize', () => {
  it('counts', () => {
    expect(parseSize('18 ct Kroger Eggs')).toEqual({ count: 18, oz: null });
    expect(parseSize('Large Eggs, 12 count')).toEqual({ count: 12, oz: null });
    expect(parseSize('Large Eggs 12-ct')).toEqual({ count: 12, oz: null });
    expect(parseSize('Brown Eggs, dozen')).toEqual({ count: 12, oz: null });
    expect(parseSize('2 dozen eggs')).toEqual({ count: 24, oz: null });
    expect(parseSize('Coffee Brew Pods', '100 ct.')).toEqual({ count: 100, oz: null });
  });
  it('weights and liquids become ounces', () => {
    expect(parseSize('Clover Valley® White Bread 20 oz.')).toEqual({ count: null, oz: 20 });
    expect(parseSize('Folgers Classic Roast Ground Coffee, Medium, 43.5 oz')).toEqual({ count: null, oz: 43.5 });
    expect(parseSize('Lavazza Whole Bean Coffee, 2.2 lbs').oz).toBeCloseTo(35.2);
    expect(parseSize('Land O Lakes Butter 1 lb').oz).toBe(16);
    expect(parseSize('Whole Milk 1 gal')).toEqual({ count: null, oz: 128 });
    expect(parseSize('Milk, gallon').oz).toBe(128);
    expect(parseSize('Good & Gather 48-oz. cold brew coffee.').oz).toBe(48);
  });
  it('half gallon', () => {
    expect(parseSize('Fairlife Milk Half Gallon').oz).toBe(64);
    expect(parseSize('Milk 1/2 gal').oz).toBe(64);
  });
  it('both count and weight', () => {
    expect(parseSize('Sahale Snacks Pecans Glazed Mix, Banana Rum, 1.5 oz, 15-count')).toEqual({ count: 15, oz: 1.5 });
  });
  it('unknown, ranges and two sizes are null', () => {
    expect(parseSize('Bunny Bread')).toEqual({ count: null, oz: null });
    expect(parseSize('General Mills® Cereal 8.9-12.3 oz.')).toEqual({ count: null, oz: null });
    expect(parseSize('Chex Cereal 12-14-oz and Any 1 M&M\'s 7.4-10.05-oz').oz).toBeNull();
    expect(parseSize('Post 11-16 oz or Grape-Nuts cereal 20.5 oz.').oz).toBeNull();
    expect(parseSize('Nescafé Clásico Coffee 7 oz. or Gold Espresso 3.5 oz.').oz).toBeNull();
    expect(parseSize('Fiber One Bars 5-6 ct').count).toBeNull();
    expect(parseSize('')).toEqual({ count: null, oz: null });
  });
});

describe('unitPrice', () => {
  it('per egg', () => {
    const u = unitPrice(1.77, { count: 18, oz: null })!;
    expect(u.per).toBe('ct');
    expect(u.value).toBeCloseTo(0.0983, 3);
    expect(formatUnitPrice(u, 'egg')).toBe('$0.098 / egg');
  });
  it('per oz and per lb', () => {
    expect(unitPrice(1.5, { count: null, oz: 20 })).toEqual({ value: 0.075, per: 'oz' });
    expect(unitPrice(1.99, { count: null, oz: null }, true)).toEqual({ value: 1.99, per: 'lb' });
    expect(formatUnitPrice({ value: 1.99, per: 'lb' })).toBe('$1.99 / lb');
    expect(formatUnitPrice({ value: 0.31, per: 'oz' })).toBe('$0.31 / oz');
  });
  it('unknown size or no price -> null', () => {
    expect(unitPrice(2, { count: null, oz: null })).toBeNull();
    expect(unitPrice(null, { count: 12, oz: null })).toBeNull();
  });
  it('lb and oz are comparable', () => {
    expect(comparable({ value: 1.6, per: 'lb' })).toEqual({ basis: 'oz', value: 0.1 });
    expect(comparable({ value: 0.2, per: 'ct' })).toEqual({ basis: 'ct', value: 0.2 });
  });
});

// ---- Search audit (2 Dec 2026): R5 size parse ----
describe('R5 size parse', () => {
  it('viscosity grades are not sizes', () => {
    expect(parseSize('Castrol High Mileage Motor Oil 5W-20, 5W-30, 10W-30 or 10W-40 qt.')).toEqual({ count: null, oz: 32 });
    expect(unitPrice(1.95, parseSize('Castrol Motor Oil 5W-20, 10W-40 qt.'))?.value).toBeCloseTo(0.061, 3);
  });
  it('two products with sizes in different bases: unknown', () => {
    expect(parseSize('Tide Laundry Detergent 73-84 oz. or PODS 25, 42 ct.')).toEqual({ count: null, oz: null });
    expect(parseSize('Pods 25, 42 ct.')).toEqual({ count: null, oz: null });
    expect(parseSize('Navel Oranges 8 lb. bag or Mandarins 3 lb. bag')).toEqual({ count: null, oz: null });
  });
  it('plain sizes stay', () => {
    expect(parseSize('Russet Potatoes 5 lb. bag')).toEqual({ count: null, oz: 80 });
    expect(unitPrice(2.99, parseSize('Russet Potatoes 5 lb. bag'))?.value).toBeCloseTo(0.037, 3);
    expect(parseSize('Large Eggs 2 dozen').count).toBe(24);
    expect(parseSize('40-Pack Kroger Purified Water').count).toBe(40);
  });
  it('default pack of the plain word, for estimates only', () => {
    expect(defaultSize('eggs')).toEqual({ count: 12, oz: null });
    expect(defaultSize('milk')).toEqual({ count: null, oz: 128 });
    expect(defaultSize('cream cheese')).toEqual({ count: null, oz: 8 });
    expect(defaultSize('peanut butter')).toBeNull();
    expect(defaultSize('oil')).toBeNull();
  });
});
