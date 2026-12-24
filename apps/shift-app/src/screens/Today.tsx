/** Today: the sky over the plant says when you rest. Under it, the shift now, the week, and what is coming up. */
import * as IntentLauncher from 'expo-intent-launcher';
import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { addDays, weekday } from '../core/dates';
import { clock, dayLine } from '../core/dayline';
import { Day, dayOn, nextRest, nextWorkDay, workedInRow } from '../core/days';
import { goalOf } from '../earn';
import { t } from '../i18n/en';
import { hasPlus } from '../money/plus';
import { ask } from '../notify';
import { paydayFrom, planOf, Saved } from '../store';
import { font, fontLimit, onSky, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Glass, GlassPill, Link, Row } from '../ui/Bits';
import { cellOf } from '../ui/cells';
import { DayCell } from '../ui/DayCell';
import { dollars } from '../ui/money';
import { Rise } from '../ui/Motion';
import { Scene } from '../ui/Scene';
import { Change, ShiftCard } from '../ui/ShiftCard';
import { SkyButton } from '../ui/SkyButton';
import { Text } from '../ui/Text';

export function Today({ data, today, now, top, onChange, onDay, onSettings, onTab }: { data: Saved; today: string; now: Date; top: number; onChange: Change; onDay: (key: string) => void; onSettings: () => void; onTab: (tab: 'calendar' | 'pay') => void }) {
  const c = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const plan = planOf(data);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const day = dayOn(plan, today);
  const rest = nextRest(plan, today);
  const row = workedInRow(plan, today);
  const work = nextWorkDay(plan, today);
  const line = day?.kind === 'work' ? dayLine(day, data.habits) : null;
  const date = (key: string) => `${t.daysShort[weekday(key)]}, ${t.monthsShort[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8))}`;

  let one: string, two: string, sub: string;
  // Called in on a rest day: once clocked in, today is work, and the sky counts to the next rest.
  const calledIn = day?.kind === 'rest' && data.log[today]?.out === null;
  if (day?.kind === 'rest' && !calledIn) {
    let n = 1, after = 0;
    while (n < 60 && dayOn(plan, addDays(today, -n))?.kind === 'rest') n++;
    while (after < 60 && dayOn(plan, addDays(today, after + 1))?.kind === 'rest') after++;
    one = t.today.restDay; two = t.today.restOf(n, n + after);
    sub = work ? t.today.backOn(work.inDays === 1 ? 'tomorrow' : t.days[weekday(work.key)]) : '';
  } else if (rest) {
    [one, two] = rest.inDays === 1 ? t.today.tomorrowBig : [t.today.restIn, t.today.days(rest.inDays)];
    sub = [date(rest.key), row > 0 ? t.today.inARow(row) : ''].filter(Boolean).join('  ·  ');
  } else {
    [one, two] = t.today.noRestBig;
    sub = row > 0 ? t.today.inARow(row) : t.today.noRestSub;
  }

  // The alarm is for today while it is still before wake-up time, otherwise for the next work day.
  const alarmToday = !!line && line.wake >= 0 && minutes < line.wake;
  const alarmDay: Day | null = alarmToday ? day : work?.day ?? null;
  const wake = alarmDay?.kind === 'work' ? clock(dayLine(alarmDay, data.habits).wake) : null;
  const alarmName = alarmToday ? t.today.title : work ? t.daysShort[weekday(work.key)] : '';
  const setAlarm = async () => {
    if (!wake) return;
    const help = () => Alert.alert(t.today.alarmHelpTitle(wake.text), t.today.alarmHelp, [{ text: t.today.ok }]);
    if (Platform.OS !== 'android') return help();
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', { extra: { 'android.intent.extra.alarm.HOUR': wake.hour, 'android.intent.extra.alarm.MINUTES': wake.minute, 'android.intent.extra.alarm.MESSAGE': t.today.alarmLabel } });
    } catch (e) {
      console.warn('Could not open the clock', e);
      help();
    }
  };

  const payday = paydayFrom(data.pay, today);
  const goal = hasPlus(data) ? goalOf(data, today) : null;
  const sceneH = Math.max(size.sceneMin, Math.min(size.scene, Math.round(height * 0.46))) + (fontScale > 1.15 ? size.tap + space.m : 0) + top;
  const known = Object.keys(data.book).length > 0 || data.pattern !== null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: size.navSpace }}>
        <View style={{ height: sceneH }}>
          <Scene width={width} height={sceneH} minutes={minutes} />
          <View style={[st.hero, { paddingTop: top + space.m }]}>
            <View style={st.head}>
              <Text style={st.date}>{date(today)}</Text>
              <View style={{ flexDirection: 'row', gap: space.xs }}>
                <SkyButton icon={c.dark ? 'sun' : 'moon'} label={c.dark ? t.today.toLight : t.today.toDark} onPress={() => onChange({ ...data, look: c.dark ? 'light' : 'dark' })} />
                <SkyButton icon="gear" label={t.today.settings} onPress={onSettings} />
              </View>
            </View>
            <Rise>
              <View accessible accessibilityRole="header" accessibilityLabel={`${one} ${two}. ${sub}`}>
                <Text maxFontSizeMultiplier={fontLimit.display} style={st.giant} numberOfLines={1} adjustsFontSizeToFit>{one}</Text>
                <Text maxFontSizeMultiplier={fontLimit.display} style={[st.giant, { color: onSky.rest }]} numberOfLines={1} adjustsFontSizeToFit>{two}</Text>
                <Text style={st.sub}>{sub}</Text>
                {rest && !rest.sure && (day?.kind !== 'rest' || calledIn) && <Text style={st.sub}>{t.today.maybeSooner}</Text>}
              </View>
            </Rise>
          </View>
        </View>

        <View style={st.page}>
          <Rise delay={60}><ShiftCard data={data} today={today} now={now} onChange={onChange} onDay={onDay} /></Rise>

          <Rise delay={120}>
            <Glass style={{ gap: space.xs, paddingHorizontal: space.s, paddingVertical: space.m }}>
              <View style={st.weekHead}><Caps>{t.today.thisWeek.toUpperCase()}</Caps><Link label={known ? t.tabs.calendar : t.pattern.title} onPress={() => onTab('calendar')} /></View>
              <View style={{ flexDirection: 'row' }}>
                {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const key = addDays(today, i), wd = weekday(key), info = cellOf(data, plan, key, false);
                  return <DayCell key={key} info={{ ...info, before: info.before && i > 0, after: info.after && i < 6 }} top={t.daysLetter[wd]} num={Number(key.slice(8))} isToday={i === 0} height={size.dayPill} onPress={() => onDay(key)} label={`${t.days[wd]} ${Number(key.slice(8))}`} />;
                })}
              </View>
              {data.notes[today] && <Text style={[st.note, { color: c.textSoft }]}>{data.notes[today]}</Text>}
            </Glass>
          </Rise>

          {wake && <Rise delay={180}><GlassPill icon="alarm" tone="blue" label={t.today.setAlarm} right={`${alarmName} ${wake.text}`} onPress={setAlarm} /></Rise>}

          {(payday || (goal && data.goal)) && (
            <Rise delay={240}>
              <Glass style={{ paddingVertical: space.s }}>
                {payday && <Row first icon="pay" label={t.notes.paydayTitle} sub={date(payday.day)} right={payday.inDays === 0 ? t.today.title : payday.inDays === 1 ? t.today.inDays(1) : t.today.days(payday.inDays)} onPress={() => onTab('pay')} />}
                {goal && data.goal && <Row first={!payday} icon="target" tint={c.green} label={data.goal.name} sub={goal.left <= 0 ? t.goal.reached : goal.shifts !== null ? t.goal.shifts(goal.shifts) : ''} right={`${dollars(goal.saved)}`} onPress={() => onTab('pay')} />}
              </Glass>
            </Rise>
          )}

          {!data.remindAsked && Object.values(data.book).some((d) => d.kind === 'work') && (
            <Glass style={{ gap: space.s }}>
              <Text style={[st.offer, { color: c.text }]}>{t.notes.offer}</Text>
              <GlassPill icon="bell" label={t.notes.turnOn} onPress={async () => { const ok = await ask(); onChange({ ...data, remindAsked: true, remind: ok ? { ...data.remind, lunch: true, twoLeft: true } : data.remind }); }} />
              <Link label={t.notes.noThanks} muted onPress={() => onChange({ ...data, remindAsked: true })} />
            </Glass>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.l, gap: space.s, position: 'absolute', top: 0 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: size.step },
  date: { fontFamily: font.textBold, fontSize: type.body.size + 1, color: onSky.soft },
  giant: { fontFamily: font.display, fontSize: type.giant.size, lineHeight: type.giant.line + 2, letterSpacing: type.giant.tracking, color: onSky.text },
  sub: { fontFamily: font.textBold, fontSize: type.body.size, lineHeight: type.body.line, color: onSky.text, marginTop: space.xs },
  page: { width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.m, paddingTop: space.s, gap: space.m },
  weekHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.s },
  note: { fontFamily: font.text, fontSize: type.body.size - 1, lineHeight: type.body.line, paddingHorizontal: space.s },
  offer: { fontFamily: font.textBold, fontSize: type.body.size, lineHeight: type.body.line },
});
