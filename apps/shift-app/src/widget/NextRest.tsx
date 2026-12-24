/** The home-screen widget (Android): when you rest, the shift, and the next seven days. Drawn from the same saved data as the app. */
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { addDays, todayKey, weekday } from '../core/dates';
import { clock } from '../core/dayline';
import { dayOn, isNight, nextRest, shiftMinutes } from '../core/days';
import { clockKey } from '../core/now';
import { t } from '../i18n/en';
import { planOf, Saved } from '../store';
import { onSky, themes } from '../theme/tokens';

const c = themes.dark;
type Hex = `#${string}`;
const hex = (v: string) => v as Hex;

export function NextRest({ data, now }: { data: Saved; now: Date }) {
  const plan = planOf(data);
  const today = todayKey(now);
  const day = dayOn(plan, today);
  const rest = nextRest(plan, today);
  const big = day?.kind === 'rest' ? t.today.restToday : rest ? (rest.inDays === 1 ? t.today.tomorrowBig.join(' ') : `${t.today.restIn} ${t.today.days(rest.inDays)}`) : t.today.noRest;
  const log = data.log[clockKey(data.log, today)];
  const line = log && log.out === null ? t.widget.clockedIn(clock(log.in).text)
    : day?.kind === 'work' ? `${clock(day.start).text} – ${clock(day.start + shiftMinutes(day)).text}`
    : day?.kind === 'rest' ? '' : t.widget.notMarked;
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ height: 'match_parent', width: 'match_parent', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 26, backgroundGradient: { from: hex(c.sky.night[2]), to: hex(c.bg), orientation: 'TOP_BOTTOM' }, justifyContent: 'space-between' }}>
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        <TextWidget text={big} maxLines={1} truncate="END" style={{ fontSize: 26, color: hex(onSky.text), fontWeight: '700' }} />
        {line !== '' && <TextWidget text={line} maxLines={1} style={{ fontSize: 13, color: hex(onSky.rest), fontWeight: '600' }} />}
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const key = addDays(today, i), d = dayOn(plan, key);
          const color = !d ? c.trackSolid : d.kind === 'rest' ? c.green : isNight(d) ? c.night : c.blue;
          return (
            <FlexWidget key={key} style={{ flexDirection: 'column', alignItems: 'center', width: 30 }}>
              <TextWidget text={t.daysLetter[weekday(key)]} style={{ fontSize: 11, color: hex(i === 0 ? onSky.text : c.textSoft), fontWeight: i === 0 ? '700' : '500' }} />
              <TextWidget text={`${Number(key.slice(8))}`} style={{ fontSize: 14, color: hex(onSky.text), fontWeight: '600' }} />
              <FlexWidget style={{ width: d?.kind === 'rest' ? 20 : 8, height: 6, borderRadius: 3, backgroundColor: hex(color), marginTop: 2 }} />
            </FlexWidget>
          );
        })}
      </FlexWidget>
    </FlexWidget>
  );
}
