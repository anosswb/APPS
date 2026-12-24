/** My day: the 24 hours around a shift as one ring, what comes next, and the numbers behind it. */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { addDays, weekday } from '../core/dates';
import { clock, dayLine, Habits } from '../core/dayline';
import { dayOn, nextWorkDay, shiftMinutes, WorkDay } from '../core/days';
import { t } from '../i18n/en';
import { planOf, Saved } from '../store';
import { font, fontLimit, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Chip, Field, Glass, TimeField } from '../ui/Bits';
import { Icon, IconName } from '../ui/Icon';
import { Rise } from '../ui/Motion';
import { Change } from '../ui/ShiftCard';
import { Text } from '../ui/Text';

const R = size.ringR + 6;
const BOX = 2 * R + size.ring + 34;
const wrap = (m: number) => ((m % 1440) + 1440) % 1440;
const spot = (m: number, r: number) => { const a = (m / 1440) * 2 * Math.PI; return [BOX / 2 + r * Math.sin(a), BOX / 2 - r * Math.cos(a)]; };
function arc(from: number, to: number): string {
  let span = to - from;
  while (span <= 0) span += 1440;
  if (span >= 1440) span = 1439.9;
  const [x1, y1] = spot(from, R), [x2, y2] = spot(from + span, R);
  return `M${x1} ${y1}A${R} ${R} 0 ${span > 720 ? 1 : 0} 1 ${x2} ${y2}`;
}
const short = (m: number) => clock(m).text.replace(':00', '');

export function MyDay({ data, today, now, top, onChange }: { data: Saved; today: string; now: Date; top: number; onChange: Change }) {
  const c = useTheme();
  const plan = planOf(data);
  const minutes = now.getHours() * 60 + now.getMinutes();
  // The next three work days, today first when it is one.
  const days: string[] = [];
  if (dayOn(plan, today)?.kind === 'work') days.push(today);
  for (let k = today; days.length < 3;) { const n = nextWorkDay(plan, k); if (!n) break; days.push(n.key); k = n.key; }
  const [chosen, setChosen] = useState<string | null>(null);
  const key = chosen && days.includes(chosen) ? chosen : days[0] ?? null;
  const found = key ? dayOn(plan, key) : null;
  // With no work day marked, the ring still shows the usual shift, so the numbers below always change something.
  const day: WorkDay = found?.kind === 'work' ? found : { kind: 'work', start: data.shift.start, end: data.shift.end };
  const line = dayLine(day, data.habits);
  const habit = (k: keyof Habits, v: number) => onChange({ ...data, habits: { ...data.habits, [k]: Math.max(0, v) } });
  const shift = (k: 'start' | 'end', v: number) => onChange({ ...data, shift: { ...data.shift, [k]: wrap(v) } });

  // Minutes from midnight of the shift's day to now, to find the step that comes next.
  const away = key ? (key === today ? 0 : key === addDays(today, 1) ? 1 : 9) : 9;
  const at = minutes - away * 1440;
  const steps: [number, IconName, string][] = [
    [line.sleepBy, 'moon', t.myDay.rows.sleepBy], [line.wake, 'alarm', t.myDay.rows.wake], [line.leave, 'home', t.myDay.rows.leave], [line.clockIn, 'login', t.myDay.rows.clockIn],
    [line.eat, 'utensils', t.myDay.rows.eat], [line.clockOut, 'logout', t.myDay.rows.clockOut], [line.home, 'home', t.myDay.rows.home],
  ];
  const next = away < 9 ? steps.findIndex(([m]) => m > at) : -1;
  const [sx, sy] = spot(minutes, R);

  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.l, paddingHorizontal: space.m, paddingBottom: size.navSpace, gap: space.m }}>
      <Text maxFontSizeMultiplier={fontLimit.display} style={[st.title, { color: c.text }]} accessibilityRole="header">{t.myDay.title}</Text>
      {days.length > 0 && (
        <View style={st.days}>{days.map((k) => <Chip key={k} label={k === today ? t.today.title : `${t.daysShort[weekday(k)]} ${Number(k.slice(8))}`} on={k === key} onPress={() => setChosen(k)} />)}</View>
      )}

      <Rise key={key ?? 'usual'}>
        <Glass style={{ gap: space.s }}>
          <View style={{ width: BOX, height: BOX, alignSelf: 'center' }} accessible accessibilityLabel={steps.map(([m, , label]) => `${label} ${clock(m).text}`).join(', ')}>
            <Svg width={BOX} height={BOX}>
              {Array.from({ length: 24 }, (_, i) => { const big = i % 6 === 0, [a, b] = spot(i * 60, R + size.ring / 2 + 6), [x, y] = spot(i * 60, R + size.ring / 2 + (big ? 13 : 9)); return <Path key={i} d={`M${a} ${b}L${x} ${y}`} stroke={big ? c.textSoft : c.muted} strokeWidth={big ? 2 : 1} strokeLinecap="round" />; })}
              <Circle cx={BOX / 2} cy={BOX / 2} r={R} stroke={c.track} strokeWidth={size.ring} fill="none" />
              <Path d={arc(line.sleepBy, line.wake)} stroke={c.sleep} strokeWidth={size.ring} strokeLinecap="round" fill="none" />
              <Path d={arc(line.leave, line.home)} stroke={c.blue} strokeOpacity={0.3} strokeWidth={size.ring} strokeLinecap="round" fill="none" />
              <Path d={arc(line.clockIn, line.clockOut)} stroke={c.blue} strokeWidth={size.ring} strokeLinecap="round" fill="none" />
              {(() => { const [x, y] = spot(line.eat, R); return <Circle cx={x} cy={y} r={4} fill={c.onColor} />; })()}
              <Circle cx={sx} cy={sy} r={size.sun} fill={c.text} stroke={c.bg} strokeWidth={3} />
            </Svg>
            <View style={st.mid}>
              <Caps>{t.myDay.shift}</Caps>
              <Text maxFontSizeMultiplier={1} style={[st.midBig, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{`${short(line.clockIn)} – ${short(line.clockOut)}`}</Text>
              <Text maxFontSizeMultiplier={fontLimit.tight} style={[st.midSmall, { color: c.muted }]}>{t.myDay.hours(Math.round(shiftMinutes(day) / 6) / 10)}</Text>
            </View>
          </View>
          {steps.map(([m, icon, label], i) => {
            const past = next >= 0 ? i < next : false, on = i === next;
            return (
              <View key={label} style={[st.row, { backgroundColor: on ? c.blueWash : undefined, opacity: past ? 0.45 : 1 }]}>
                <Icon name={icon} color={on ? c.blue : c.muted} s={size.icon - 3} />
                <Text style={[st.time, { color: c.text }]}>{clock(m).text}</Text>
                <Text style={[st.what, { color: on ? c.text : c.textSoft, fontFamily: on ? font.textBold : font.text }]}>{label}</Text>
                {on && <Text style={[st.in, { color: c.blue }]}>{t.shift.starts(m - at)}</Text>}
              </View>
            );
          })}
        </Glass>
      </Rise>

      <Glass style={{ paddingVertical: space.m }}>
        <View style={{ marginBottom: space.s }}><Caps>{t.myDay.numbers}</Caps></View>
        <TimeField label={t.myDay.start} value={data.shift.start} onChange={(v) => shift('start', v)} />
        <TimeField label={t.myDay.end} value={data.shift.end} onChange={(v) => shift('end', v)} />
        <Field label={t.myDay.getReady} value={data.habits.getReady} onChange={(v) => habit('getReady', v)} suffix="min" decimals={false} max={300} />
        <Field label={t.myDay.commute} value={data.habits.commute} onChange={(v) => habit('commute', v)} suffix="min" decimals={false} max={300} />
        <Field label={t.myDay.sleep} value={data.habits.sleep} onChange={(v) => habit('sleep', v)} suffix="h" max={14} />
      </Glass>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: type.hero.size - 8, lineHeight: type.hero.line - 6, letterSpacing: type.hero.tracking, paddingHorizontal: space.s },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  mid: { position: 'absolute', left: size.ring + 34, right: size.ring + 34, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: space.xs },
  midSmall: { fontFamily: font.text, fontSize: type.label.size },
  midBig: { fontFamily: font.display, fontSize: type.big.size + 3, letterSpacing: type.big.tracking },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: size.tap - 4, borderRadius: radius.inner - 4, paddingHorizontal: space.s, gap: space.s, marginHorizontal: -space.s },
  time: { minWidth: 82, fontFamily: font.textHeavy, fontSize: type.body.size },
  what: { flex: 1, fontSize: type.body.size - 1, lineHeight: type.body.line },
  in: { fontFamily: font.textBold, fontSize: type.label.size },
});
