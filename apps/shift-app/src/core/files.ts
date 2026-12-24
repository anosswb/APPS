/**
 * Two plain files a worker can send anywhere: a timesheet (CSV, opens in Excel and Google Sheets) and a calendar
 * file (ICS, opens in most calendar apps). Text only, no phone code, so it is tested. Clock times are written
 * without a time zone on purpose: 6:00 AM stays 6:00 AM.
 */
import { addDays, weekday } from './dates';
import { isNight, Plan, dayOn, shiftMinutes } from './days';
import { clock } from './dayline';

export interface SheetRow { key: string; in: number; out: number; lunch: number; hours: number; pay: number | null; note: string }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Quotes a cell when needed. A cell that starts like a formula gets a leading ' so a spreadsheet never runs it. */
const cell = (v: string) => { const s = /^[=+\-@\t]/.test(v) ? `'${v}` : v; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function timesheetCsv(rows: SheetRow[]): string {
  const head = ['Date', 'Day', 'Clock in', 'Clock out', 'Unpaid lunch (min)', 'Hours', 'Estimated pay before taxes', 'Note'];
  const total = rows.reduce((s, r) => ({ h: s.h + r.hours, p: s.p + (r.pay ?? 0) }), { h: 0, p: 0 });
  const lines = rows.map((r) => [r.key, DAYS[weekday(r.key)], clock(r.in).text, clock(r.out).text, `${r.lunch}`, r.hours.toFixed(2), r.pay === null ? '' : r.pay.toFixed(2), r.note].map(cell).join(','));
  return [head.join(','), ...lines, ['Total', '', '', '', '', total.h.toFixed(2), rows.some((r) => r.pay !== null) ? total.p.toFixed(2) : '', ''].join(',')].join('\r\n') + '\r\n';
}

const two = (n: number) => `${n}`.padStart(2, '0');
const stamp = (key: string, minutes: number) => { const c = clock(minutes); return `${addDays(key, c.dayOffset).replace(/-/g, '')}T${two(c.hour)}${two(c.minute)}00`; };
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

export function shiftsIcs(plan: Plan, from: string, days: number, names: { day: string; night: string }, notes: Record<string, string>, made: Date): string {
  const at = made.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shift app//EN', 'CALSCALE:GREGORIAN'];
  for (let i = 0; i < days; i++) {
    const key = addDays(from, i);
    const d = dayOn(plan, key);
    if (d?.kind !== 'work') continue;
    out.push('BEGIN:VEVENT', `UID:${key}@shift-app`, `DTSTAMP:${at}`, `DTSTART:${stamp(key, d.start)}`, `DTEND:${stamp(key, d.start + shiftMinutes(d))}`, `SUMMARY:${text(isNight(d) ? names.night : names.day)}`);
    if (notes[key]) out.push(`DESCRIPTION:${text(notes[key])}`);
    out.push('END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n') + '\r\n';
}
