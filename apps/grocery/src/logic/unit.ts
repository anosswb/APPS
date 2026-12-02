// Size and unit price from names and price texts ("18 ct", "12 count", "dozen", "10 oz", "2.2 lbs",
// "1 gal", "half gallon"). Weights and liquids are both stored in ounces (1 lb = 16, 1 gal = 128, a flyer
// rarely mixes them for one list item). If the name gives two different sizes, or a range ("8.9-12.3 oz"),
// the size is unknown (null) and the app compares by price only and says so.

export interface Size {
  /** Items in the pack (eggs in the carton). Null when not stated. */
  count: number | null;
  /** Ounces (weight or fluid). Null when not stated. */
  oz: number | null;
}

export type UnitBasis = 'ct' | 'oz' | 'lb';

export interface UnitPrice {
  /** Dollars per `per`. */
  value: number;
  /** ct = per item (per egg), oz = per ounce, lb = per pound. */
  per: UnitBasis;
}

const NUM = '(\\d+(?:\\.\\d+)?)';
const OZ_PER: Record<string, number> = {
  oz: 1, ounce: 1, ounces: 1, lb: 16, lbs: 16, pound: 16, pounds: 16,
  gal: 128, gallon: 128, gallons: 128, qt: 32, quart: 32, quarts: 32, pt: 16, pint: 16, pints: 16,
  l: 33.814, liter: 33.814, liters: 33.814, litre: 33.814, ml: 0.033814,
};
const UNITS = 'fl\\.?\\s*oz|ounces?|oz|lbs?|pounds?|gallons?|gal|quarts?|qt|pints?|pt|liters?|litres?|ml|l';

/** Distinct numbers found; a range anywhere makes it ambiguous. */
function unique(vals: number[]): number | null {
  const set = [...new Set(vals.map((v) => Math.round(v * 1000) / 1000))];
  return set.length === 1 ? set[0] : null;
}

export function parseSize(...texts: (string | null | undefined)[]): Size {
  let s = ` ${texts.filter(Boolean).join(' | ').toLowerCase().replace(/[†*®™]/g, '')} `;

  // Ranges ("8.9-12.3 oz", "12-14-oz", "5-6 ct") make the size unknown.
  const rangeRe = new RegExp(`${NUM}\\s*-\\s*${NUM}[\\s-]*(?:${UNITS}|ct|count)\\b`, 'g');
  const rangeOz = new RegExp(`${NUM}\\s*-\\s*${NUM}[\\s-]*(?:${UNITS})\\b`).test(s);
  const rangeCt = new RegExp(`${NUM}\\s*-\\s*${NUM}[\\s-]*(?:ct|count)\\b`).test(s);
  s = s.replace(rangeRe, ' ');

  const ozVals: number[] = [];
  // half gallon / 1/2 gallon
  s = s.replace(/\b(?:half[\s-]*(?:a\s*)?|1\/2\s*)(gallon|gal)\b/g, () => {
    ozVals.push(64);
    return ' ';
  });
  for (const m of s.matchAll(new RegExp(`${NUM}[\\s-]*(${UNITS})\\b`, 'g'))) {
    const u = m[2].replace(/fl\.?\s*/, '');
    const per = OZ_PER[u];
    if (per) ozVals.push(Number(m[1]) * per);
  }
  if (/\b(?:gallon|gal)\b/.test(s) && ozVals.length === 0) ozVals.push(128); // bare "gallon"

  const ctVals: number[] = [];
  for (const m of s.matchAll(/(\d+)\s*-?\s*(?:ct|count|pk|pack)\b/g)) ctVals.push(Number(m[1]));
  for (const m of s.matchAll(/(?:(\d+)\s*)?\b(?:dozen|doz)\b/g)) ctVals.push((m[1] ? Number(m[1]) : 1) * 12);

  return {
    count: rangeCt ? null : unique(ctVals),
    oz: rangeOz ? null : unique(ozVals),
  };
}

/**
 * Price of one pack divided by its size. Count wins over weight when both are known (eggs: per egg).
 * `perLb`: the price is already per pound, so the size does not matter.
 * Unknown size -> null.
 */
export function unitPrice(packPrice: number | null, size: Size, perLb = false): UnitPrice | null {
  if (packPrice === null || packPrice <= 0) return null;
  if (perLb) return { value: packPrice, per: 'lb' };
  if (size.count && size.count > 0) return { value: packPrice / size.count, per: 'ct' };
  if (size.oz && size.oz > 0) return { value: packPrice / size.oz, per: 'oz' };
  return null;
}

/** Value in a shared basis so per-lb and per-oz can be compared (oz). Counts stay counts. */
export function comparable(u: UnitPrice): { basis: 'ct' | 'oz'; value: number } {
  return u.per === 'lb' ? { basis: 'oz', value: u.value / 16 } : { basis: u.per, value: u.value };
}

/** "$0.098 / ct", "$0.31 / oz", "$1.99 / lb". The UI may swap `countWord` ("egg"). */
export function formatUnitPrice(u: UnitPrice, countWord = 'ct'): string {
  const v = u.per !== 'lb' && u.value < 0.1 ? u.value.toFixed(3) : u.value.toFixed(2);
  return `$${v} / ${u.per === 'ct' ? countWord : u.per}`;
}
