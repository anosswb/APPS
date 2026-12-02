// Turns a Deal into the words and numbers the screens show. Pure.
import type { Deal } from '../logic/compare';
import { formatMoney } from '../logic/price';
import { comparable, formatUnitPrice } from '../logic/unit';
import { t } from '../i18n/en';
import { displayItem } from '../state/storage';

export interface PriceText {
  main: string;
  /** Small line under it: per-pound mark, "x for", note. */
  sub: string | null;
}

/** The big number on a card: "$1.77", "2 for $5.00", or the note of a deal without a single price. */
export function priceText(d: Deal): PriceText {
  const p = d.price;
  if (p.kind === 'single' && p.price !== null) {
    const base = formatMoney(p.price);
    return { main: p.from ? `${t.item.from} ${base}` : base, sub: p.perLb ? 'per lb' : null };
  }
  if (p.kind === 'multi' && p.price !== null) return { main: `${p.qty} for ${formatMoney(p.price)}`, sub: p.perUnit !== null ? `${formatMoney(p.perUnit)} each` : null };
  // "Buy 1 Get 1 Free" is too wide for the price column: show it on two short lines.
  const bogo = p.note ? /^buy (\d+) get (\d+) free/i.exec(p.note) : null;
  if (bogo) return { main: `Buy ${bogo[1]}`, sub: `get ${bogo[2]} free` };
  return { main: p.note ?? t.common.noDeal, sub: null };
}

const COUNT_WORD: Record<string, string> = { eggs: t.item.perUnitWord.egg };

export const countWordFor = (query: string): string => COUNT_WORD[query] ?? t.item.perUnitWord.item;

export function unitText(d: Deal, query: string): string | null {
  return d.unit ? formatUnitPrice(d.unit, countWordFor(query)) : null;
}

/** Friendly unit price: "9.8¢ / egg", "31¢ / oz", "$1.99 / lb". */
export function niceUnit(d: Deal, query: string): string | null {
  if (!d.unit) return null;
  const v = d.unit.value;
  const word = d.unit.per === 'ct' ? countWordFor(query) : d.unit.per;
  // One decimal under $1 so 14.7¢ and 14.9¢ stay apart; "31.0¢" reads as "31¢".
  const money = v < 0.995 ? `${(v * 100).toFixed(1).replace(/\.0$/, '')}¢` : `$${v.toFixed(2)}`;
  return `${money} / ${word}`;
}

/** How much more this deal costs than the cheapest, in %: per unit when both have a comparable unit, else by price. */
export function percentMore(d: Deal, best: Deal): number | null {
  const a = d.unit ? comparable(d.unit) : null;
  const b = best.unit ? comparable(best.unit) : null;
  if (a && b && a.basis === b.basis && b.value > 0) return Math.round(((a.value - b.value) / b.value) * 100);
  const pa = d.price.perUnit;
  const pb = best.price.perUnit;
  if (pa !== null && pb !== null && pb > 0) return Math.round(((pa - pb) / pb) * 100);
  return null;
}

/** "18 ct" or "10 oz" from the size read off the name. */
export function sizeText(d: Deal): string | null {
  if (d.size.count) return `${d.size.count} ct`;
  if (d.size.oz) {
    const oz = Math.round(d.size.oz * 10) / 10;
    return oz >= 16 && oz % 16 === 0 ? `${oz / 16} lb` : `${oz} oz`;
  }
  return null;
}

const SHORT_COND: Record<string, string> = { 'with digital coupon': 'digital coupon', 'with card': 'store card' };
const LONG_COND: Record<string, string> = { 'with digital coupon': 'Needs the digital coupon', 'with card': 'Needs the store card' };

/** One condition as a full sentence for the offer sheet. */
export const conditionText = (c: string): string => LONG_COND[c] ?? c.charAt(0).toUpperCase() + c.slice(1);

/** The product type for a subtitle ("Ground", "Pods"), left out when the name already says it. */
export function kindText(d: Deal): string | null {
  const label = d.kind?.label;
  if (!label) return null;
  return d.item.name.toLowerCase().includes(label.toLowerCase()) ? null : label;
}

/** "Kroger · Large Eggs 18 ct · digital coupon". The item name is cut to the first words by the screen's single line. */
export function whereText(d: Deal, withStore: boolean): string {
  const parts: string[] = [];
  if (withStore) parts.push(d.item.merchant.trim());
  const kind = kindText(d);
  if (kind) parts.push(kind);
  if (d.item.name) parts.push(shortName(d.item.name));
  for (const c of d.price.conditions) parts.push(SHORT_COND[c] ?? c);
  return parts.join(' · ');
}

/** The name to show: for an ad that lists several products, only the part that matched the search. */
export const dealName = (d: Deal): string => shortName(d.multi && d.segment ? d.segment : d.item.name);

/** Short condition words for one line ("digital coupon", "store card", "when you buy 2"). */
export const shortCondition = (c: string): string => SHORT_COND[c] ?? c.replace(/^with /, '');

/** Flyer names are often shouting and long: trim and sentence-case them. */
export function shortName(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim();
  const letters = clean.replace(/[^A-Za-z]/g, '');
  const upper = letters.length > 3 && letters === letters.toUpperCase();
  const base = upper ? clean.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()) : clean;
  return base.length > 60 ? `${base.slice(0, 57).trim()}...` : base;
}

export const cmpValue = (d: Deal): number | null => (d.unit ? comparable(d.unit).value : null);

export const pillLabel = (d: Deal): string => d.ends.label.toUpperCase();

export { displayItem };

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Tue, Dec 9" for the last day of an ad, read in the phone's time zone (offset = minutes east of UTC). */
export function endDay(validTo: string | null, offsetMin: number): string | null {
  const ms = validTo ? Date.parse(validTo) : NaN;
  if (Number.isNaN(ms)) return null;
  const d = new Date(ms + offsetMin * 60000);
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "Dec 2 - Dec 8" from the ad dates, in the phone's time zone. */
export function validRange(validFrom: string | null, validTo: string | null, offsetMin: number): string | null {
  const day = (iso: string | null) => endDay(iso, offsetMin)?.replace(/^\w+, /, '') ?? null;
  const a = day(validFrom);
  const b = day(validTo);
  if (a && b) return `${a} - ${b}`;
  return b ? `until ${b}` : a ? `from ${a}` : null;
}
