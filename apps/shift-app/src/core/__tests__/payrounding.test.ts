import { payByRules, PayRule } from '../payrules';
import { Plan, WorkDay } from '../days';
import { addDays } from '../dates';
import { FRESH, FRESH_PAY, payPlan, rulesOf, Saved } from '../../store';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

/**
 * Found in a store screenshot (23 Dec 2026): the week said "+$389.63 still planned" and the pay period "+$389.98"
 * for the same days. The pay was worked out from hours already rounded to two decimals.
 */
const rules: PayRule[] = [{ id: 'day', name: 'Overtime', percent: 50, when: { type: 'dayOver', hours: 8 } }];
const o = { rate: 23.5, weekStarts: 0 };
const work = (start: number, end: number): WorkDay => ({ kind: 'work', start, end });
// Clock times that are not on a quarter hour. Week one: Dec 6–12. Week two: Dec 13–19.
const logged: Plan = {
  book: {
    '2026-12-07': work(358, 1082), '2026-12-08': work(358, 1140), '2026-12-09': work(357, 1083),
    '2026-12-14': work(358, 1082), '2026-12-15': work(356, 1081),
  },
};
const withPlan: Plan = { book: { ...logged.book, '2026-12-17': work(360, 1080), '2026-12-18': work(360, 1080) } };
const pay = (p: Plan, a: string, b: string) => payByRules(p, rules, o, a, b).gross!;
/** what is shown: whole cents */
const cents = (n: number) => Math.round(Math.round(n * 1e4) / 100);

test('the week and the pay period say the same "still planned" for the same days', () => {
  const week = pay(withPlan, '2026-12-13', '2026-12-19') - pay(logged, '2026-12-13', '2026-12-19');
  const period = pay(withPlan, '2026-12-06', '2026-12-19') - pay(logged, '2026-12-06', '2026-12-19');
  expect(cents(period)).toBe(cents(week));
});

test('week one plus week two is the two-week period', () => {
  const sum = pay(logged, '2026-12-06', '2026-12-12') + pay(logged, '2026-12-13', '2026-12-19');
  expect(Math.abs(sum - pay(logged, '2026-12-06', '2026-12-19'))).toBeLessThan(0.01);
});

test('pay comes from the real minutes, not from rounded hours', () => {
  // one day, 12 h 4 m: 8 h at $23.50 and 4 h 4 m at $35.25
  expect(cents(pay(logged, '2026-12-07', '2026-12-07'))).toBe(cents(8 * 23.5 + (244 / 60) * 35.25));
});

/** The data of the screenshot (docs/store-shots/make.cjs). */
function screenshot(): Saved {
  const book: Saved['book'] = {}, log: Saved['log'] = {};
  const pattern = 'WWWWRRWWWRRRWWWWWRRWWWWRRWWWRR' + 'WWWWRRWWWRRRWWWWWRRWWWWRRWWWRRWWWW';
  for (let i = 0; i < pattern.length; i++) {
    const k = addDays('2026-11-01', i);
    book[k] = pattern[i] === 'W' ? { kind: 'work', start: 360, end: 1080 } : { kind: 'rest' };
    if (pattern[i] === 'W' && k < '2026-12-16') log[k] = { in: 358, out: i % 5 === 2 ? 1140 : 1082 };
  }
  log['2026-12-16'] = { in: 356, out: null };
  return { ...FRESH, book, log, shift: { start: 360, end: 1080 }, pay: { ...FRESH_PAY, rate: 23.5, weekHours: 40, weekPercent: 50, dayHours: 12, dayPercent: 50, nightPercent: 10, sundayPercent: 25, holidayPercent: 100 } };
}

test('the screenshot: week and pay period show the same "still planned"', () => {
  const d = screenshot();
  const run = (planned: boolean, a: string) => payByRules(payPlan(d, '2026-12-16', planned), rulesOf(d.pay), o2, a, '2026-12-19').gross!;
  const o2 = { rate: 23.5, weekStarts: 0 };
  expect(cents(run(true, '2026-12-06') - run(false, '2026-12-06'))).toBe(cents(run(true, '2026-12-13') - run(false, '2026-12-13')));
});
