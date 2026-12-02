// Reads what the shopper pays from Flipp's loose price fields.
//  - current_price null + "Buy 1 Get 1" text  -> kind 'bogo' (no price)
//  - pre_price_text "2/" or "2 FOR" (also "SALE 4 for", "Sale! 2/") -> current_price is for that many items
//  - post_price_text "lb" / "Per Lb." -> price per pound
//  - "with digital coupon" / "with card" (also store cards like myWalgreens) -> a condition to show
//  - "SAVE" / "INSTANTLY SAVE" before the number: the number is the saving, not the price -> kind 'off'
//  - "cs only", "case only", "Online Price": not a shelf price -> kind 'none'
//  - "4 lbs for" $5 -> per pound; "2 POR" / "2x" -> multi-buy
//  - "when you buy 4", "Member Price" -> conditions
import type { FlippItem } from './flipp';

export type Condition = 'with digital coupon' | 'with card' | 'member price' | `when you buy ${number}`;
export type PriceKind = 'single' | 'multi' | 'bogo' | 'off' | 'none';

export interface ParsedPrice {
  kind: PriceKind;
  /** What you pay for `qty` items. Null for bogo / off / none. */
  price: number | null;
  /** Items the price covers (1 unless a multi-buy like "2/"). */
  qty: number;
  /** price / qty: the price of one item (or one pound when perLb). Null when price is null. */
  perUnit: number | null;
  perLb: boolean;
  /** "Starting at" prices: the lowest of a range. */
  from: boolean;
  original: number | null;
  conditions: Condition[];
  /** Readable text for deals without a single price ("Buy 1 Get 1 Free", "$4 off", "20% off"), else null. */
  note: string | null;
}

type PriceFields = Pick<FlippItem, 'currentPrice' | 'originalPrice' | 'prePriceText' | 'postPriceText' | 'saleStory'>;

const clean = (s: string | null | undefined): string => (s ?? '').replace(/[*†]/g, '').replace(/\s+/g, ' ').trim();

/** "or $2.99 each with myWalgreens" is a second offer, not a condition on the shown price. */
const withoutAlternative = (s: string) => s.replace(/\bor\s+\$[\d.]+.*$/i, '');

export function conditionsOf(item: Pick<FlippItem, 'prePriceText' | 'postPriceText' | 'saleStory'>): Condition[] {
  const text = [item.prePriceText, item.postPriceText, item.saleStory].map((t) => withoutAlternative(clean(t))).join(' | ');
  const out: Condition[] = [];
  if (/digital coupon/i.test(text)) out.push('with digital coupon');
  if (/\bwith (a )?card\b|\band card\b|mywalgreens/i.test(text)) out.push('with card');
  if (/member('?s)? price/i.test(text)) out.push('member price');
  // "ea WHEN YOU BUY 4 OR MORE PARTICIPATING ITEMS", "Must buy 2", "Pick 4 ... to save"
  const buy = text.match(/when you buy (\d+)|must buy (\d+)|pick (\d+)\b/i);
  if (buy) out.push(`when you buy ${Number(buy[1] ?? buy[2] ?? buy[3])}`);
  return out;
}

const BUY_GET = /\bbuy\s*\d+\s*,?\s*get\s*\d+/i;
const MULTI = /\b(\d+)\s*(?:\/|for\b|por\b)/i;
/** "4 lbs for" $5, "2 LBS" $1: the price covers that many pounds. */
const LB_MULTI = /^(?:sale!?\s*)?(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/i;
/** "2x" with "pzs." after the price: two pieces. */
const TIMES = /^(\d+)\s*x$/i;
/** Wholesale lines and online-only prices are not what a shopper pays in the weekly ad. */
const NOT_SHELF = /\bcs\b|\/\s*cs\b|\bcase\b/i;
const SAVE_ONLY = /^(?:instantly\s+)?save(?:\s+up\s+to)?$/i;
const OFF = /(\$\s*[\d.]+|[\d.]+\s*%|[\d.]+)\s*off\b/i;

function bogoNote(text: string): string {
  // "BUY 1, GET 1 of equal or lesser value FREE with card" -> "Buy 1 Get 1 Free"
  const m = text.match(/buy\s*(\d+)\s*,?\s*get\s*(\d+)(.*)/i);
  if (!m) return 'Buy 1 Get 1 Free';
  const rest = m[3];
  const half = /50%\s*off/i.test(rest);
  const free = /free/i.test(rest);
  return `Buy ${m[1]} Get ${m[2]}${half ? ' 50% off' : free ? ' Free' : ''}`;
}

export function parsePrice(item: PriceFields): ParsedPrice {
  const pre = clean(item.prePriceText);
  const post = clean(item.postPriceText);
  const story = clean(item.saleStory);
  const conditions = conditionsOf(item);
  const perLb = /(^|[\s/])(lb|lbs)\b|per lb|per pound/i.test(withoutAlternative(post));
  const from = /starting at/i.test(pre);
  const base = { perLb, from, original: item.originalPrice, conditions };

  if (item.currentPrice !== null && item.currentPrice > 0) {
    const cur = item.currentPrice;
    const round = (n: number) => Math.round(n * 10000) / 10000;
    // Not a shelf price: wholesale case lines, "Online Price" (Costco), or nothing readable.
    if (NOT_SHELF.test(withoutAlternative(post)) || /case only/i.test(story) || /online price/i.test(pre)) {
      return { ...base, kind: 'none', price: null, qty: 1, perUnit: null, note: null };
    }
    // "SAVE" / "INSTANTLY SAVE" $1.95: the number is the saving.
    if (SAVE_ONLY.test(pre)) {
      return { ...base, kind: 'off', price: null, qty: 1, perUnit: null, note: `${formatMoney(cur).replace(/\.00$/, '')} off` };
    }
    const lbs = pre.match(LB_MULTI);
    if (lbs && Number(lbs[1]) > 0) {
      const per = round(cur / Number(lbs[1]));
      return { ...base, perLb: true, kind: 'single', price: per, qty: 1, perUnit: per, note: null };
    }
    const m = pre.match(MULTI);
    const times = pre.match(TIMES);
    const qty = m && Number(m[1]) > 1 ? Number(m[1]) : times && Number(times[1]) > 1 ? Number(times[1]) : 1;
    // BOGO text next to a price: keep the price and say what else the ad offers (never halve it silently).
    const at = `${pre} | ${story}`.search(BUY_GET);
    return {
      ...base,
      kind: qty > 1 ? 'multi' : 'single',
      price: cur,
      qty,
      perUnit: round(cur / qty),
      note: at >= 0 ? bogoNote(`${pre} | ${story}`.slice(at)) : null,
    };
  }

  const both = `${pre} | ${story}`;
  const at = both.search(BUY_GET);
  if (at >= 0) return { ...base, kind: 'bogo', price: null, qty: 1, perUnit: null, note: bogoNote(both.slice(at)) };
  const off = both.match(OFF);
  if (off) {
    const v = off[1].replace(/\s/g, '');
    const label = v.includes('%') || v.startsWith('$') ? v : `$${v}`;
    return { ...base, kind: 'off', price: null, qty: 1, perUnit: null, note: `${label} off` };
  }
  return { ...base, kind: 'none', price: null, qty: 1, perUnit: null, note: null };
}

/** "$2.50" (always two decimals). */
export const formatMoney = (n: number): string => `$${n.toFixed(2)}`;

export interface EndsInfo {
  /** "ends today", "ends Tue", "ends Dec 15", or "ended". Empty when the date is unknown. */
  label: string;
  /** Lime pill: the last day is today. */
  today: boolean;
  ended: boolean;
  /** Whole days from today to the last day (0 = today). Null when unknown. */
  daysLeft: number | null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86400000;

/** Calendar day number of an instant in a time zone (offset = minutes east of UTC; US Eastern winter = -300). */
function dayNumber(ms: number, offsetMin: number): number {
  return Math.floor((ms + offsetMin * 60000) / DAY);
}

/** The phone's own offset for that moment, in minutes east of UTC. */
export const deviceOffset = (at: Date): number => -at.getTimezoneOffset();

/**
 * Flipp sends `valid_to` in UTC at the end of the last US day (2026-12-09T04:59:59+00:00 is 11:59 pm on Dec 8
 * in Eastern time), so the day is read in the phone's time zone. Pass `offsetMin` to make it explicit in tests.
 * Up to 6 days ahead it says the weekday; later it says the date.
 */
export function endsInfo(validTo: string | null, now: Date, offsetMin: number = deviceOffset(now)): EndsInfo {
  const end = validTo ? Date.parse(validTo) : NaN;
  if (Number.isNaN(end)) return { label: '', today: false, ended: false, daysLeft: null };
  if (end < now.getTime()) return { label: 'ended', today: false, ended: true, daysLeft: -1 };
  const left = dayNumber(end, offsetMin) - dayNumber(now.getTime(), offsetMin);
  if (left <= 0) return { label: 'ends today', today: true, ended: false, daysLeft: 0 };
  const d = new Date(end + offsetMin * 60000); // read with the UTC getters = local calendar
  const label = left <= 6 ? `ends ${WEEKDAYS[d.getUTCDay()]}` : `ends ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return { label, today: false, ended: false, daysLeft: left };
}

export const endsLabel = (validTo: string | null, now: Date, offsetMin?: number): string => endsInfo(validTo, now, offsetMin).label;

/** The ad has not started yet. */
export function notStarted(validFrom: string | null, now: Date): boolean {
  const s = validFrom ? Date.parse(validFrom) : NaN;
  return !Number.isNaN(s) && s > now.getTime();
}
