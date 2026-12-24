/** The shift, now: clock in, watch the money count up, clock out. The same card on Today and on Pay. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, weekday } from '../core/dates';
import { clock, dayLine } from '../core/dayline';
import { dayOn, nextWorkDay } from '../core/days';
import { clockKey, nowOf } from '../core/now';
import { grossOf, liveOf } from '../earn';
import { done as buzzDone, thud } from '../feel';
import { t } from '../i18n/en';
import { hasPlus } from '../money/plus';
import { LogDay, markDays, payPlan, planOf, Saved, withoutExtras } from '../store';
import { font, fontLimit, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Glass, GlassPill, Link, TimeField } from './Bits';
import { money, r1 } from './money';
import { Bar, useStill } from './Motion';
import { Text } from './Text';

export type Change = (next: Saved, say?: string) => void;
const wrap = (m: number) => ((Math.round(m) % 1440) + 1440) % 1440;

/** Counts by the quarter second, so the cents move. Alone in its own piece, so the rest of the page does not redraw. */
function Counter({ data, clockOut }: { data: Saved; clockOut: number }) {
  const c = useTheme();
  const [now, setNow] = useState(() => new Date());
  const still = useStill(); // with reduced motion it steps every five seconds, it does not run
  useEffect(() => { const id = setInterval(() => setNow(new Date()), still ? 5000 : 250); return () => clearInterval(id); }, [still]);
  const l = liveOf(data, now);
  if (!l) return null;
  const worked = Math.floor(l.worked);
  const start = data.log[l.key].in;
  const total = clockOut - start;
  const more = l.perHour !== null && l.perHour > data.pay.rate + 0.005;
  return (
    <View style={{ gap: space.s }}>
      {l.earned !== null ? (
        <View>
          <Text maxFontSizeMultiplier={fontLimit.display} style={[st.big, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit accessibilityLiveRegion="none">{money(l.earned)}</Text>
          <View style={st.line}>
            <Text style={[st.small, { color: c.textSoft }]}>{t.shift.earned}</Text>
            {more && <Text style={[st.small, { color: c.green, fontFamily: font.textBold }]}>{t.shift.perHour(money(l.perHour!))}</Text>}
          </View>
        </View>
      ) : (
        <View>
          <Text maxFontSizeMultiplier={fontLimit.display} style={[st.big, { color: c.text }]}>{t.dur(worked)}</Text>
          <Text style={[st.small, { color: c.textSoft }]}>{t.shift.addRate}</Text>
        </View>
      )}
      {total > 0 && (
        <>
          <Bar part={l.worked / total} color={c.blue} track={c.track} height={size.bar + 2} />
          <View style={st.line}>
            <Text style={[st.small, { color: c.textSoft }]}>{t.shift.inFor(worked)}</Text>
            <Text style={[st.small, { color: worked > total ? c.green : c.textSoft }]}>{worked > total ? t.shift.over(worked - total) : t.shift.left(total - worked)}</Text>
          </View>
        </>
      )}
    </View>
  );
}

export function ShiftCard({ data, today, now, onChange, onDay }: { data: Saved; today: string; now: Date; onChange: Change; onDay: (key: string) => void }) {
  const c = useTheme();
  const [typing, setTyping] = useState<number | null>(null);
  const paid = hasPlus(data) ? data : withoutExtras(data);
  const plan = planOf(data);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const key = clockKey(data.log, today);
  const log = data.log[key];
  const n = nowOf(plan, today, minutes);
  const work = nextWorkDay(plan, today);
  const setLog = (k: string, v: LogDay, say: string) => onChange({ ...data, log: { ...data.log, [k]: v } }, say);
  // A night shift that began yesterday belongs to yesterday, also when the clock-in is typed after midnight.
  const shiftKey = n.kind === 'during' && n.clockOut > 1440 && minutes < n.day.start ? addDays(today, -1) : today;
  const free = !data.log[shiftKey];
  const clockIn = (at: number, k = today) => { thud(); setTyping(null); setLog(k, { in: at, out: null }, t.shift.clockedIn(clock(at).text)); };
  const editor = typing !== null && (
    <View>
      <TimeField label={t.shift.startedAt} value={typing} onChange={setTyping} />
      <View style={st.line}><Link label={t.pay.cancel} muted onPress={() => setTyping(null)} /><Link label={t.pay.save} onPress={() => clockIn(typing, typing <= minutes ? today : shiftKey)} /></View>
    </View>
  );

  if (log && log.out === null) {
    const d = dayOn(plan, key);
    // On a day that was not planned as work, the bar runs for the length of the usual shift.
    let end = d?.kind === 'work' ? d.end : log.in + ((data.shift.end - data.shift.start + 1440) % 1440 || 1440);
    if (end <= log.in) end += 1440;
    return (
      <Glass style={st.card}>
        <View style={st.line}>
          <View style={st.live}><View style={[st.dot, { backgroundColor: c.green }]} /><Caps color={c.green}>{t.shift.onClock}</Caps></View>
          <Link label={clock(log.in).text} muted onPress={() => onDay(key)} />
        </View>
        <Counter data={paid} clockOut={end} />
        <GlassPill icon="logout" tone="blue" label={t.shift.outBtn} right={clock(minutes).text} onPress={() => { buzzDone(); setLog(key, { ...log, out: minutes }, t.shift.clockedOut); }} />
      </Glass>
    );
  }

  if (log && log.out !== null && n.kind !== 'before') {
    const p = payPlan(paid, today, false);
    const hours = p.book[key]?.kind === 'work' ? (() => { const v = p.book[key]; return v.kind === 'work' ? ((v.end > v.start ? v.end - v.start : v.end - v.start + 1440) - (v.breakMin ?? 0)) / 60 : 0; })() : 0;
    return (
      <Glass style={st.card}>
        <View style={st.line}><Caps color={c.green}>{t.shift.doneCaps}</Caps><Link label={`${clock(log.in).text} – ${clock(log.out).text}`} muted onPress={() => onDay(key)} /></View>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.big, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{data.pay.rate > 0 ? money(grossOf(paid, p, key, key)) : t.pay.hours(r1(hours))}</Text>
        <Text style={[st.small, { color: c.textSoft }]}>{data.pay.rate > 0 ? `${t.pay.hours(r1(hours))} · ${t.pay.earned}` : t.shift.addRate}</Text>
        {work?.inDays === 1 && <Text style={[st.body, { color: c.text }]}>{t.shift.sleepBy(clock(dayLine(work.day, data.habits).sleepBy).text)}</Text>}
        {dayOn(plan, addDays(today, 1))?.kind === 'rest' && <Text style={[st.body, { color: c.green }]}>{t.shift.restNext}</Text>}
      </Glass>
    );
  }

  if (n.kind === 'rest') {
    return (
      <Glass style={st.card}>
        <Caps color={c.green}>{t.shift.restCaps}</Caps>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.mid, { color: c.text }]}>{work ? t.shift.back(work.inDays === 1 ? 'tomorrow' : t.days[weekday(work.key)], clock(work.day.start).text) : t.shift.backOpen}</Text>
        {editor || <Link label={t.shift.called} muted onPress={() => clockIn(minutes)} />}
      </Glass>
    );
  }

  if (n.kind === 'unknown') {
    return (
      <Glass style={st.card}>
        <Caps>{t.shift.openCaps}</Caps>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.mid, { color: c.text }]}>{t.shift.open}</Text>
        <View style={st.two}>
          <View style={{ flex: 1 }}><GlassPill icon="check" tone="blue" label={t.shift.yes} onPress={() => { thud(); onChange(markDays(data, [today], 'usual'), t.kind.work); }} /></View>
          <View style={{ flex: 1 }}><GlassPill icon="moon" label={t.shift.no} onPress={() => { thud(); onChange(markDays(data, [today], 'rest'), t.kind.rest); }} /></View>
        </View>
      </Glass>
    );
  }

  if (n.kind === 'done') {
    return (
      <Glass style={st.card}>
        <Caps>{t.shift.next}</Caps>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.mid, { color: c.text }]}>{t.shift.didYou}</Text>
        <GlassPill icon="check" label={t.shift.logIt} right={`${clock(n.day.start).text} – ${clock(n.day.end).text}`} onPress={() => { buzzDone(); setLog(today, { in: n.day.start, out: n.day.end }, t.shift.logged); }} />
        <Link label={t.shift.other} muted onPress={() => onDay(today)} />
      </Glass>
    );
  }

  // A work day, not clocked in: before the start or in the middle of it.
  const started = n.kind !== 'before';
  return (
    <Glass style={st.card}>
      <View style={st.line}><Caps>{t.shift.next}</Caps><Text style={[st.small, { color: c.textSoft }]}>{n.kind === 'before' ? t.shift.starts(n.startsIn) : ''}</Text></View>
      <Text maxFontSizeMultiplier={fontLimit.display} style={[st.mid, { color: c.text }]}>{started ? t.shift.late(clock(n.day.start).text) : `${clock(n.day.start).text} – ${clock(n.day.end).text}`}</Text>
      {editor || (free && (
        <>
          {started && <GlassPill icon="login" label={t.shift.useTime(clock(n.day.start).text)} onPress={() => clockIn(n.day.start, shiftKey)} />}
          {shiftKey === today && <GlassPill icon="login" tone={started ? 'plain' : 'green'} label={t.shift.inBtn} right={clock(minutes).text} onPress={() => clockIn(minutes)} />}
          <Link label={t.shift.earlier} muted onPress={() => setTyping(wrap(started ? n.day.start : minutes))} />
        </>
      ))}
    </Glass>
  );
}

const st = StyleSheet.create({
  card: { gap: space.s },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.s },
  live: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dot: { width: size.dot + 2, height: size.dot + 2, borderRadius: size.dot },
  big: { fontFamily: font.display, fontSize: type.hero.size, lineHeight: type.hero.line, letterSpacing: type.hero.tracking, fontVariant: ['tabular-nums'] },
  mid: { fontFamily: font.display, fontSize: type.big.size + 3, lineHeight: type.title.line, letterSpacing: type.big.tracking, marginBottom: space.xs },
  small: { fontFamily: font.text, fontSize: type.small.size + 1, lineHeight: type.label.line },
  body: { fontFamily: font.textBold, fontSize: type.body.size - 1, lineHeight: type.body.line },
  two: { flexDirection: 'row', gap: space.s },
});
