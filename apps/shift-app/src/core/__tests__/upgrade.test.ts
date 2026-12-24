jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()) }));
import { goalOf, liveOf, openShifts, worthOf } from '../../earn';
import { FRESH, FRESH_PAY, migrate, payPlan, planOf, markDays, Saved, timesFor } from '../../store';
import { addDays } from '../dates';
import { dayOn, isNight, paidHours } from '../days';
import { shiftsIcs, timesheetCsv } from '../files';
import { presetById } from '../presets';
import { anchorFor } from '../rotation';
import { statsOf } from '../stats';

const T = '2026-12-16'; // a Wednesday
const base: Saved = { ...FRESH, shift: { start: 360, end: 1080 }, pay: { ...FRESH_PAY, rate: 20, dayPercent: 0, weekHours: 40, weekPercent: 50 } };
const work = { kind: 'work' as const, start: 0, end: 0 };
const kinds = (d: Saved, from: string, n: number) => Array.from({ length: n }, (_, i) => { const x = dayOn(planOf(d), addDays(from, i)); return !x ? '?' : x.kind === 'rest' ? 'R' : isNight(x) ? 'N' : 'D'; }).join('');

describe('patterns', () => {
  const cycle = presetById('4on4off-rotating')!.cycle;
  const d: Saved = { ...base, pattern: { id: '4on4off-rotating', cycle, anchor: anchorFor(T, 0), from: T } };
  test('fills from its first day, never the days before', () => {
    expect(kinds(d, addDays(T, -2), 2)).toBe('??');
    expect(kinds(d, T, 16)).toBe('DDDDRRRRNNNNRRRR');
  });
  test('the day shift follows My numbers, the night shift follows My shifts', () => {
    const x = { ...d, shift: { start: 420, end: 1140 }, types: [{ id: 'N', name: 'Night', start: 1140, end: 420 }] };
    expect(dayOn(planOf(x), T)).toMatchObject({ start: 420, end: 1140 });
    expect(dayOn(planOf(x), addDays(T, 8))).toMatchObject({ start: 1140, end: 420, type: 'N' });
  });
  test('a day marked by hand wins, clearing it goes back to the pattern, other days do not move', () => {
    const one = markDays(d, [T], 'rest');
    expect(kinds(one, T, 5)).toBe('RDDDR');
    expect(kinds(markDays(one, [T], 'clear'), T, 5)).toBe('DDDDR');
    expect(kinds(markDays(d, [addDays(T, 4)], 'usual'), T, 6)).toBe('DDDDDR');
  });
  test('ten years on, the pattern has not moved', () => expect(kinds(d, addDays(T, 16 * 230), 16)).toBe('DDDDRRRRNNNNRRRR'));
  test('a broken pattern in a file is dropped, a good one is kept', () => {
    expect(migrate({ v: 1, pattern: { cycle: ['Z'], anchor: T, from: T } }).pattern).toBeNull();
    expect(migrate(JSON.parse(JSON.stringify(d))).pattern).toEqual(d.pattern);
  });
});

test('a chosen pattern starts from the times the worker already gave', () => {
  const c = (id: string) => presetById(id)!;
  const seven = { ...base, shift: { start: 420, end: 1140 } };
  expect(timesFor(seven, c('4on4off-days').cycle, 12)).toEqual({ D: { start: 420, end: 1140 } });
  expect(timesFor(seven, c('4x10').cycle, 10)).toEqual({ D: { start: 420, end: 1020 } });
  expect(timesFor(seven, c('swing-3-week').cycle, 8)).toEqual({ D: { start: 420, end: 900 }, S: { start: 840, end: 1320 }, N: { start: 1320, end: 360 } });
  expect(timesFor(seven, c('4on4off-nights').cycle, 12)).toEqual({ N: { start: 1080, end: 360 } });
  expect(timesFor({ ...base, shift: { start: 1140, end: 420 } }, c('4on4off-nights').cycle, 12)).toEqual({ N: { start: 1140, end: 420 } });
  expect(timesFor(seven, c('24-48').cycle, 24)).toEqual({ X: { start: 420, end: 420 } });
});

test('marking many days at once, with another shift too', () => {
  const d = { ...base, types: [{ id: 'x1', name: 'Night', start: 1080, end: 360 }], tags: { [T]: 'sick' as const } };
  const a = markDays(markDays(d, [T, addDays(T, 1)], 'x1'), [addDays(T, 2)], 'rest');
  expect(kinds(a, T, 4)).toBe('NNR?');
  expect(a.tags).toEqual({}); // a worked day is not a sick day
  expect(kinds(markDays(a, [T], 'clear'), T, 2)).toBe('?N');
});

test('one day can have its own times, and they stay when the usual shift changes', () => {
  const d = { ...base, book: { [T]: { kind: 'work' as const, start: 600, end: 900, own: true } }, shift: { start: 0, end: 480 } };
  expect(dayOn(planOf(d), T)).toMatchObject({ start: 600, end: 900 });
});

describe('unpaid lunch', () => {
  const d = (out: number, noLunch?: boolean): Saved => ({ ...base, pay: { ...base.pay, lunch: 30 }, log: { [T]: { in: 360, out, noLunch } } });
  const hours = (s: Saved) => paidHours(payPlan(s, T, false).book[T]);
  test('off long shifts, not off short ones, and not when lunch was worked', () => {
    expect(hours(d(1080))).toBe(11.5);
    expect(hours(d(360 + 300))).toBe(5);
    expect(hours(d(1080, true))).toBe(12);
  });
});

describe('the live counter', () => {
  const at = (h: number, m = 0, s = 0) => new Date(2026, 11, 16, h, m, s);
  const d: Saved = { ...base, log: { [T]: { in: 360, out: null } } };
  test('counts by the second', () => {
    expect(liveOf(d, at(7))!.earned).toBeCloseTo(20, 6);
    expect(liveOf(d, at(7, 0, 18))!.earned).toBeCloseTo(20.1, 6);
    expect(liveOf(d, at(7))!.perHour).toBeCloseTo(20, 6);
  });
  test('knows when this hour is overtime', () => {
    const log = { ...d.log, '2026-12-13': { in: 360, out: 1080 }, '2026-12-14': { in: 360, out: 1080 }, '2026-12-15': { in: 360, out: 1080 } };
    const l = liveOf({ ...d, log }, at(11))!; // 36 h before today: 4 h normal, then 1.5x
    expect(l.earned).toBeCloseTo(4 * 20 + 30, 6);
    expect(l.perHour).toBeCloseTo(30, 6);
  });
  test('a night shift goes on after midnight', () => {
    const n = { ...base, log: { [addDays(T, -1)]: { in: 1080, out: null } } };
    expect(liveOf(n, at(2))!.earned).toBeCloseTo(160, 6);
  });
  test('stops for lunch and never goes down', () => {
    const l = { ...d, pay: { ...d.pay, lunch: 30 } };
    let last = 0;
    for (let m = 360; m < 1080; m += 7) { const e = liveOf(l, at(Math.floor(m / 60), m % 60))!.earned!; expect(e).toBeGreaterThanOrEqual(last - 1e-9); last = e; }
    expect(liveOf(l, at(18))!.earned).toBeCloseTo(11.5 * 20, 6);
  });
  test('nothing without a clock-in, and a forgotten clock-out does not count for days', () => {
    expect(liveOf(base, at(9))).toBeNull();
    expect(liveOf({ ...base, log: { [addDays(T, -1)]: { in: 60, out: null } } }, at(9))).toBeNull();
  });
});

describe('an extra shift', () => {
  const book = Object.fromEntries(['2026-12-14', '2026-12-15', '2026-12-16'].map((k) => [k, work]));
  const d: Saved = { ...base, book };
  test('is worth more once the week is over 40 hours', () => {
    expect(worthOf(d, '2026-12-14', '2026-12-18')).toEqual({ money: 4 * 20 + 8 * 30, hours: 12, weekHours: 48 });
  });
  test('is not offered on a work day, in the past, or without a rate', () => {
    expect(worthOf(d, '2026-12-14', '2026-12-15')).toBeNull();
    expect(worthOf(d, '2026-12-14', '2026-12-13')).toBeNull();
    expect(worthOf({ ...d, pay: FRESH_PAY }, '2026-12-14', '2026-12-18')).toBeNull();
  });
  test('the list has only free days', () => expect(openShifts(d, '2026-12-14', 5).map((x) => x.key)).toEqual(['2026-12-17', '2026-12-18']));
});

test('a goal: saved so far, shifts left and the day it is reached', () => {
  const d: Saved = { ...base, goal: { name: 'Tires', amount: 600, share: 50, from: '2026-12-14' }, log: { '2026-12-14': { in: 360, out: 1080 } }, book: { [T]: work, [addDays(T, 1)]: work, [addDays(T, 2)]: work, [addDays(T, 3)]: work } };
  const g = goalOf(d, T)!;
  expect(g.saved).toBeCloseTo(120, 6);
  expect(g.shifts).toBe(4);
  expect(g.by).toBe('2026-12-19'); // 5 shifts with overtime reach $1,200 on Saturday
  expect(goalOf(base, T)).toBeNull();
});

test('counts: nights, longest run, weekends off', () => {
  const d: Saved = { ...base, pattern: { id: '5x8', cycle: presetById('5x8')!.cycle, anchor: '2026-11-30', from: '2026-11-30' } };
  expect(statsOf(planOf(d), '2026-12-01', '2026-12-31')).toMatchObject({ work: 23, rest: 8, open: 0, nights: 0, longestRun: 5, weekends: 4, weekendsOff: 4 });
  expect(isNight({ kind: 'work', start: 1080, end: 360 })).toBe(true);
  expect(isNight({ kind: 'work', start: 420, end: 420 })).toBe(false);
  expect(isNight({ kind: 'work', start: 14 * 60, end: 22 * 60 })).toBe(false);
});

test('the timesheet adds up and cannot run a formula', () => {
  const csv = timesheetCsv([{ key: T, in: 360, out: 1080, lunch: 30, hours: 11.5, pay: 230, note: '=HYPERLINK("x")' }, { key: addDays(T, 1), in: 1080, out: 360, lunch: 0, hours: 12, pay: 240, note: 'Line 4, late' }]);
  const l = csv.split('\r\n');
  expect(l[1]).toBe(`${T},Wed,6:00 AM,6:00 PM,30,11.50,230.00,"'=HYPERLINK(""x"")"`);
  expect(l[2]).toContain('"Line 4, late"');
  expect(l[3]).toBe('Total,,,,,23.50,470.00,');
});

test('the calendar file: a night shift ends the next day', () => {
  const d: Saved = { ...base, shift: { start: 1080, end: 360 }, book: { '2026-12-31': work } };
  const ics = shiftsIcs(planOf(d), '2026-12-30', 5, { day: 'Work', night: 'Work (night)' }, { '2026-12-31': 'Dock 4; gate B' }, new Date('2026-12-16T00:00:00Z'));
  expect(ics).toContain('DTSTART:20261231T180000\r\nDTEND:20270101T060000\r\nSUMMARY:Work (night)\r\nDESCRIPTION:Dock 4\\; gate B');
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
});
