/** Counts over a stretch of days, for the year view and the share picture. Pure. */
import { addDays, weekday } from './dates';
import { dayOn, isNight, Plan } from './days';

export interface Stats {
  work: number;
  nights: number;
  rest: number;
  open: number;
  /** the most work days in a row that touch this stretch */
  longestRun: number;
  /** weekends with both Saturday and Sunday off (the Saturday must be inside) */
  weekendsOff: number;
  weekends: number;
}

export function statsOf(plan: Plan, start: string, end: string): Stats {
  const s: Stats = { work: 0, nights: 0, rest: 0, open: 0, longestRun: 0, weekendsOff: 0, weekends: 0 };
  let run = 0;
  for (let i = 1; i < 60 && dayOn(plan, addDays(start, -i))?.kind === 'work'; i++) run++;
  for (let key = start; key <= end; key = addDays(key, 1)) {
    const d = dayOn(plan, key);
    if (d?.kind === 'work') { s.work++; run++; if (isNight(d)) s.nights++; s.longestRun = Math.max(s.longestRun, run); }
    else { run = 0; if (d) s.rest++; else s.open++; }
    if (weekday(key) === 6) {
      s.weekends++;
      if (d?.kind === 'rest' && dayOn(plan, addDays(key, 1))?.kind === 'rest') s.weekendsOff++;
    }
  }
  return s;
}
