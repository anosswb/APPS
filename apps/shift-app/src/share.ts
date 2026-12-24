/** Sends a timesheet, a calendar file or a picture through the phone's own share screen. Nothing goes to us. */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { addDays } from './core/dates';
import { SheetRow, shiftsIcs, timesheetCsv } from './core/files';
import { paidHours } from './core/days';
import { grossOf } from './earn';
import { t } from './i18n/en';
import { payPlan, planOf, Saved } from './store';

export const canShare = Platform.OS !== 'web';

async function send(name: string, mimeType: string, content: string, base64 = false): Promise<void> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(content, base64 ? { encoding: 'base64' } : undefined);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/** One row for each finished day. A day's pay is what it added to its week, so the rows add up to the total. */
export function sheetRows(d: Saved, start: string, end: string): SheetRow[] {
  const plan = payPlan(d, start, false);
  const rows: SheetRow[] = [];
  for (let key = start; key <= end; key = addDays(key, 1)) {
    const l = d.log[key], day = plan.book[key];
    if (!l || l.out === null || day?.kind !== 'work') continue;
    rows.push({ key, in: l.in, out: l.out, lunch: day.breakMin ?? 0, hours: paidHours(day), pay: d.pay.rate > 0 ? grossOf(d, plan, key, key) : null, note: d.notes[key] ?? '' });
  }
  return rows;
}

export const shareTimesheet = (d: Saved, start: string, end: string) => send(`timesheet-${start}-to-${end}.csv`, 'text/csv', timesheetCsv(sheetRows(d, start, end)));
export const shareCalendar = (d: Saved, today: string) => send(`my-shifts-from-${today}.ics`, 'text/calendar', shiftsIcs(planOf(d), today, 90, { day: t.files.shift, night: t.files.night }, d.notes, new Date()));
export const sharePicture = (name: string, png: string) => send(`${name}.png`, 'image/png', png, true);
