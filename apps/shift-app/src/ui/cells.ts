/** What the calendar cells need to know about a day, for the week strip, the month and the share picture. */
import { addDays, weekday } from '../core/dates';
import { dayOn, Plan } from '../core/days';
import { paydayFrom, Saved } from '../store';
import { CellInfo } from './DayCell';

/** `edge` = the band stops at the start and end of each week row (month grid). */
export function cellOf(d: Saved, plan: Plan, key: string, edge: boolean): CellInfo {
  const rest = (k: string) => dayOn(plan, k)?.kind === 'rest';
  const pay = paydayFrom(d.pay, key);
  return {
    day: dayOn(plan, key), tag: d.tags[key], note: !!d.notes[key], payday: pay?.inDays === 0,
    before: rest(addDays(key, -1)) && !(edge && (weekday(key) === 0 || key.endsWith('-01'))),
    after: rest(addDays(key, 1)) && !(edge && (weekday(key) === 6 || addDays(key, 1).endsWith('-01'))),
  };
}
