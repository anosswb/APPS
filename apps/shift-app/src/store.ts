/** What the app saves on the phone. One key, with a version number so later builds can upgrade old data. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DayBook, dayOn, DEFAULT_TIMES, isNight, Plan, ShiftTimes, WorkDay } from './core/days';
import { addDays, dayNumber } from './core/dates';
import { nextPayday, periodOf } from './core/pay';
import { DEFAULT_HABITS, Habits } from './core/dayline';
import { PayRule } from './core/payrules';
import { ShiftCode } from './core/rotation';

export const SCHEMA = 1;
const KEY = 'shift-app/data';

export interface Saved {
  v: number;
  book: DayBook;
  habits: Habits;
  /** the usual shift, used when a day is marked as work. Minutes after midnight. */
  shift: { start: number; end: number };
  /** the worker's other shifts (a night shift, a short Saturday). The usual one is `shift`. */
  types: ShiftType[];
  /** a repeating pattern that fills the days nobody marked by hand */
  pattern: Pattern | null;
  /** a few words on a day */
  notes: Record<string, string>;
  /** vacation, sick or a paid holiday, by day */
  tags: Record<string, Tag>;
  /** what the worker is saving for */
  goal: Goal | null;
  /** what really happened: clock-in and clock-out per day, minutes after midnight. out null = still at work */
  log: Record<string, LogDay>;
  /** what the pay stubs said, by the first day of the pay period */
  stubs: Record<string, { hours: number; gross: number }>;
  /** the notes; all off until the worker turns them on */
  remind: { lunch: boolean; twoLeft: boolean; evening: boolean; payday: boolean };
  /** the offer on Today was answered */
  remindAsked: boolean;
  /** the welcome page, the quiz and the last page were seen */
  welcomed: boolean;
  /** the answers to the first-open questions */
  profile: { job: string; hours: number; notice: string; pain: string };
  /** Plus is unlocked (test unlock only until purchases are live) */
  plus: boolean;
  /** 'auto' follows the phone */
  look: 'auto' | 'light' | 'dark';
  /** the worker's own pay numbers. A percentage of 0 means the rule is off. */
  pay: PayNumbers;
}

export interface ShiftType { id: string; name: string; start: number; end: number }
export type Tag = 'vacation' | 'sick' | 'holiday';
export interface Pattern {
  /** the ready pattern it came from, or 'own' */
  id: string;
  cycle: ShiftCode[];
  /** the date of the first day of the cycle */
  anchor: string;
  /** it fills days from here on */
  from: string;
}
export interface Goal {
  name: string;
  amount: number;
  /** percent of the pay that goes to it */
  share: number;
  /** pay counts from this day */
  from: string;
}

export interface LogDay {
  in: number;
  out: number | null;
  /** paid as a holiday, with the holiday percentage */
  holiday?: boolean;
  /** no lunch is taken off this day */
  noLunch?: boolean;
}

export interface PayNumbers {
  rate: number;
  weekHours: number;
  weekPercent: number;
  dayHours: number;
  dayPercent: number;
  sundayPercent: number;
  saturdayPercent: number;
  nightPercent: number;
  /** the night window, minutes after midnight */
  nightFrom: number;
  nightTo: number;
  holidayPercent: number;
  /** pay period length in weeks, and the first Sunday of one period (to line up two-week periods) */
  periodWeeks: 1 | 2;
  periodStart: string;
  /** payday comes this many days after the period ends; 0 = not told yet */
  paydayAfter: number;
  /** unpaid lunch in minutes, taken off shifts of 6 hours or more */
  lunch: number;
}

export const FRESH_PAY: PayNumbers = {
  rate: 0, weekHours: 40, weekPercent: 0, dayHours: 8, dayPercent: 50, sundayPercent: 0,
  saturdayPercent: 0, nightPercent: 0, nightFrom: 22 * 60, nightTo: 6 * 60, holidayPercent: 0, periodWeeks: 1, periodStart: '2026-01-04', paydayAfter: 0, lunch: 0,
};

/** The worker's numbers as rules for src/core/payrules. Names are shown on the Pay tab. */
export function rulesOf(p: PayNumbers): PayRule[] {
  return [
    { id: 'week', name: `Over ${p.weekHours} h a week`, percent: p.weekPercent, when: { type: 'weekOver', hours: p.weekHours } },
    { id: 'day', name: 'Overtime', percent: p.dayPercent, when: { type: 'dayOver', hours: p.dayHours } },
    { id: 'sun', name: 'Sunday', percent: p.sundayPercent, when: { type: 'weekday', day: 0 } },
    { id: 'sat', name: 'Saturday', percent: p.saturdayPercent, when: { type: 'weekday', day: 6 } },
    { id: 'night', name: 'Night', percent: p.nightPercent, when: { type: 'clock', from: p.nightFrom, to: p.nightTo } },
    { id: 'holiday', name: 'Holiday', percent: p.holidayPercent, when: { type: 'mark', mark: 'holiday' } },
  ];
}

/** Without Plus the extras are kept but not counted, so nothing typed is lost when Plus is turned on. */
export const withoutExtras = (d: Saved): Saved => ({ ...d, pay: { ...d.pay, nightPercent: 0, saturdayPercent: 0, sundayPercent: 0, holidayPercent: 0 } });

export const FRESH: Saved = { v: SCHEMA, book: {}, habits: DEFAULT_HABITS, shift: { start: 6 * 60, end: 18 * 60 }, look: 'auto', pay: FRESH_PAY, types: [], pattern: null, notes: {}, tags: {}, goal: null, log: {}, stubs: {}, remind: { lunch: false, twoLeft: false, evening: false, payday: false }, remindAsked: false, welcomed: false, profile: { job: '', hours: 12, notice: '', pain: '' }, plus: false };

const CODES = ['D', 'N', 'S', 'X', 'O'];
const map = <T,>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {});
function patternOf(p: Partial<Pattern> | null | undefined): Pattern | null {
  if (!p || !Array.isArray(p.cycle) || p.cycle.length === 0 || !p.cycle.every((x) => CODES.includes(x)) || !p.anchor || !p.from) return null;
  return { id: p.id ?? 'own', cycle: p.cycle, anchor: p.anchor, from: p.from };
}

/** Turns anything read from the phone into today's shape. Unknown or broken data starts fresh instead of crashing. */
export function migrate(raw: unknown): Saved {
  if (!raw || typeof raw !== 'object') return FRESH;
  const r = raw as Partial<Saved>;
  if (r.v !== SCHEMA) return FRESH; // no older versions exist yet
  return {
    v: SCHEMA,
    book: r.book && typeof r.book === 'object' ? r.book : {},
    habits: { ...DEFAULT_HABITS, ...(r.habits ?? {}) },
    shift: { ...FRESH.shift, ...(r.shift ?? {}) },
    look: r.look === 'light' || r.look === 'dark' ? r.look : 'auto',
    pay: r.pay ? { ...FRESH_PAY, ...r.pay } : FRESH_PAY,
    types: Array.isArray(r.types) ? r.types.filter((x) => x && x.id && Number.isFinite(x.start) && Number.isFinite(x.end)) : [],
    pattern: patternOf(r.pattern),
    notes: map<string>(r.notes),
    tags: map<Tag>(r.tags),
    goal: r.goal && r.goal.amount > 0 && r.goal.from ? { name: r.goal.name ?? '', amount: r.goal.amount, share: r.goal.share > 0 ? r.goal.share : 100, from: r.goal.from } : null,
    log: r.log && typeof r.log === 'object' ? r.log : {},
    stubs: r.stubs && typeof r.stubs === 'object' ? r.stubs : {},
    remind: { lunch: r.remind?.lunch === true, twoLeft: r.remind?.twoLeft === true, evening: r.remind?.evening === true, payday: r.remind?.payday === true },
    remindAsked: r.remindAsked === true,
    profile: { ...FRESH.profile, ...(r.profile ?? {}) },
    plus: r.plus === true,
    welcomed: r.welcomed === true || (!!r.book && Object.keys(r.book).length > 0),
  };
}

export async function load(): Promise<Saved> {
  try {
    const text = await AsyncStorage.getItem(KEY);
    return text ? migrate(JSON.parse(text)) : FRESH;
  } catch (e) {
    console.warn('Could not read saved data, starting fresh', e);
    return FRESH;
  }
}

export function save(data: Saved): void {
  AsyncStorage.setItem(KEY, JSON.stringify(data)).catch((e) => console.warn('Could not save', e));
}

/** The shift codes of a pattern, the one that uses the usual shift first. */
export function mainCode(cycle: ShiftCode[]): ShiftCode {
  return (['D', 'X', 'N', 'S'] as ShiftCode[]).find((c) => cycle.includes(c)) ?? 'D';
}

type Times = Partial<Record<ShiftCode, { start: number; end: number }>>;
/** The times to start from when a pattern is chosen: the worker's own shifts where they fit, else the usual ones for that length. */
export function timesFor(d: Saved, cycle: ShiftCode[], hours: number): Times {
  const main = mainCode(cycle), out: Times = {};
  const night = isNight({ kind: 'work', ...d.shift });
  for (const c of new Set(cycle)) {
    if (c === 'O') continue;
    const own = d.types.find((x) => x.id === c);
    const len = Math.round(hours * 60);
    const fits = c === main && c !== 'X' && night === (c === 'N');
    const start = fits ? d.shift.start : c === 'N' ? (hours <= 8 ? 22 * 60 : 18 * 60) : DEFAULT_TIMES[c]!.start;
    out[c] = own && c !== main ? { start: own.start, end: own.end } : { start, end: (start + len) % 1440 };
  }
  return out;
}

/** The clock times behind a pattern: its main shift is the usual shift, the others come from "My shifts". */
function timesOf(d: Saved): ShiftTimes {
  const out: ShiftTimes = {};
  if (!d.pattern) return out;
  const main = mainCode(d.pattern.cycle);
  for (const c of new Set(d.pattern.cycle)) {
    if (c === 'O') continue;
    const own = d.types.find((x) => x.id === c);
    out[c] = c === main ? { ...d.shift } : own ? { start: own.start, end: own.end, type: c } : { ...DEFAULT_TIMES[c]!, type: c };
  }
  return out;
}

/** A marked work day with its real times: typed for that day, or its shift's, or the usual shift's. */
function resolve(d: Saved, day: WorkDay): WorkDay {
  if (day.own) return day;
  const type = day.type ? d.types.find((x) => x.id === day.type) : undefined;
  return { ...day, start: (type ?? d.shift).start, end: (type ?? d.shift).end };
}

/**
 * The calendar as the screens read it. A marked work day follows its shift in "My shifts", so changing a shift
 * changes every day at once (Anass, 15 Nov: "My day still constant even if I change the hours").
 * Days nobody marked come from the pattern, when there is one.
 */
export function planOf(d: Saved): Plan {
  const book: DayBook = {};
  for (const [key, v] of Object.entries(d.book)) book[key] = v.kind === 'work' ? resolve(d, v) : v;
  if (!d.pattern) return { book };
  return { book, rotation: { cycle: d.pattern.cycle, anchor: d.pattern.anchor }, times: timesOf(d), from: d.pattern.from };
}

/** What a day can be marked as: the usual shift, another shift by its id, rest, or no mark (not known, or the pattern). */
export type Brush = 'usual' | 'rest' | 'clear' | (string & {});

export function markDays(d: Saved, keys: string[], brush: Brush): Saved {
  const book = { ...d.book }, tags = { ...d.tags };
  for (const key of keys) {
    if (brush !== 'rest' && (tags[key] === 'vacation' || tags[key] === 'sick')) delete tags[key];
    if (brush === 'clear') delete book[key];
    else if (brush === 'rest') book[key] = { kind: 'rest' };
    else {
      const type = d.types.find((x) => x.id === brush);
      book[key] = type ? { kind: 'work', start: type.start, end: type.end, type: type.id } : { kind: 'work', start: d.shift.start, end: d.shift.end };
    }
  }
  return { ...d, book, tags };
}

/** The brush a day has now, to light the right choice. */
export function brushOf(d: Saved, key: string): Brush {
  const v = dayOn(planOf(d), key);
  return !v ? 'clear' : v.kind === 'rest' ? 'rest' : v.type ?? 'usual';
}

const LUNCH_FROM = 6 * 60;
/** Unpaid lunch for a finished shift. */
export function lunchOf(p: PayNumbers, minutes: number, noLunch?: boolean): number {
  return noLunch || p.lunch <= 0 || minutes < LUNCH_FROM ? 0 : p.lunch;
}
const span = (a: number, b: number) => (b > a ? b - a : b - a + 1440);

const AHEAD = 62;
/**
 * The calendar as pay reads it. A day with a clock-in and a clock-out is paid on those real times.
 * With planned = false only logged days count (what is earned). With planned = true, work days from `today` on
 * that have no log yet are added, and a shift still going counts to its planned end.
 */
export function payPlan(d: Saved, today: string, planned: boolean, ahead = AHEAD): Plan {
  const book: DayBook = {};
  const marks = (key: string, holiday?: boolean) => (holiday || d.tags[key] === 'holiday' ? ['holiday'] : undefined);
  const plan = planOf(d);
  if (planned) {
    for (let i = 0; i <= ahead; i++) {
      const key = addDays(today, i);
      const v = dayOn(plan, key);
      if (v?.kind === 'work') book[key] = { ...v, breakMin: lunchOf(d.pay, span(v.start, v.end)), marks: marks(key) };
    }
  }
  for (const [key, l] of Object.entries(d.log)) {
    if (l.out !== null) book[key] = { kind: 'work', start: l.in, end: l.out, breakMin: lunchOf(d.pay, span(l.in, l.out), l.noLunch), marks: marks(key, l.holiday) };
    else {
      const v = planned ? dayOn(plan, key) : null;
      if (v?.kind === 'work' && v.end !== l.in) book[key] = { kind: 'work', start: l.in, end: v.end, breakMin: lunchOf(d.pay, span(l.in, v.end), l.noLunch), marks: marks(key, l.holiday) };
      else delete book[key];
    }
  }
  return { book };
}

const setupOf = (p: PayNumbers) => ({ length: (p.periodWeeks * 7) as 7 | 14, anchor: p.periodStart, paydayAfter: p.paydayAfter, weekStarts: 0, rate: p.rate });

/** The pay period that holds `key`: its first and last day. Periods start on a Sunday. */
export function periodAround(p: PayNumbers, key: string): { start: string; end: string } {
  const { start, end } = periodOf(setupOf(p), key);
  return { start, end };
}

/** The next payday on or after `key`, with the period it pays. Null until the worker says when payday is. */
export function paydayFrom(p: PayNumbers, key: string): { day: string; inDays: number; start: string; end: string } | null {
  if (p.paydayAfter <= 0) return null;
  const day = nextPayday(setupOf(p), key);
  return { day, inDays: dayNumber(day) - dayNumber(key), ...periodAround(p, addDays(day, -p.paydayAfter)) };
}
