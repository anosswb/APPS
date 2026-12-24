/**
 * Pay: the shift now, one big number for the week, the pay period or the month, what an extra shift is worth, a goal,
 * every day, and the pay stub check. Estimates before taxes, never a promise.
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { addDays, dayNumber, monthWeeks, weekday } from '../core/dates';
import { clock } from '../core/dayline';
import { dayOn } from '../core/days';
import { payByRules, RulePay } from '../core/payrules';
import { goalOf, openShifts } from '../earn';
import { tick } from '../feel';
import { t } from '../i18n/en';
import { AdSlot } from '../money/AdSlot';
import { hasPlus, PLUS_PREVIEW, PURCHASES_LIVE } from '../money/plus';
import { GoalSheet } from '../sheets/GoalSheet';
import { NumbersSheet } from '../sheets/NumbersSheet';
import { paydayFrom, payPlan, periodAround, planOf, rulesOf, Saved, withoutExtras } from '../store';
import { font, fontLimit, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Field, Glass, GlassButton, GlassPill, Link, Row, Segment } from '../ui/Bits';
import { dollars, money, r1 } from '../ui/money';
import { Bar, Rise } from '../ui/Motion';
import { Change, ShiftCard } from '../ui/ShiftCard';
import { Text } from '../ui/Text';

type Span = 'week' | 'period' | 'month';
const over = (r: RulePay) => r.lines.filter((l) => l.percent > 0).reduce((s, l) => s + l.hours, 0);

export function Pay({ data, today, now, top, onChange, onDay, onPlus }: { data: Saved; today: string; now: Date; top: number; onChange: Change; onDay: (key: string) => void; onPlus: () => void }) {
  const c = useTheme();
  const plus = hasPlus(data);
  const paid = plus ? data : withoutExtras(data);
  const p = paid.pay;
  const [span, setSpan] = useState<Span>('week');
  const [off, setOff] = useState(0);
  const [stubOff, setStubOff] = useState(-1);
  const [sheet, setSheet] = useState<'numbers' | 'goal' | null>(null);
  const rules = rulesOf(p), o = { rate: p.rate, weekStarts: 0 };
  const logged = payPlan(paid, today, false), withPlan = payPlan(paid, today, true);
  const plan = planOf(data);
  const run = (plan: typeof logged, a: string, b: string) => payByRules(plan, rules, o, a, b);
  const mon = (key: string) => `${t.monthsShort[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8))}`;

  let from: string, to: string, name: string;
  if (span === 'week') { from = addDays(today, -weekday(today) + off * 7); to = addDays(from, 6); name = off === 0 ? t.pay.week : t.pay.weekOf(mon(from), mon(to)).toUpperCase(); }
  else if (span === 'period') { const cur = periodAround(p, today), x = periodAround(p, addDays(cur.start, off * p.periodWeeks * 7)); from = x.start; to = x.end; name = off === 0 ? t.pay.periodNow : t.pay.weekOf(mon(from), mon(to)).toUpperCase(); }
  else { const n = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1 + off; const ks = monthWeeks(Math.floor(n / 12), (n % 12) + 1).flat().filter((k): k is string => !!k); from = ks[0]; to = ks[ks.length - 1]; name = t.months[n % 12].toUpperCase(); }
  const sum = run(logged, from, to), all = run(withPlan, from, to);
  const still = sum.gross !== null && all.gross !== null ? all.gross - sum.gross : 0;
  const days = Array.from({ length: dayNumber(to) - dayNumber(from) + 1 }, (_, i) => addDays(from, i));
  const each = days.map((k) => run(logged, k, k)), coming = days.map((k, i) => Math.max(0, run(withPlan, k, k).hours - each[i].hours));
  const tallest = Math.max(12, ...each.map((r, i) => r.hours + coming[i]));
  const payday = paydayFrom(p, today);
  const open = plus ? openShifts(paid, today).slice(0, 8) : [];
  const goal = plus ? goalOf(paid, today) : null;
  // Only days with something on them: a shift to look at, or a work day still to log.
  const list = days.filter((k) => k <= today && (data.log[k] || data.tags[k] || dayOn(plan, k)?.kind === 'work')).reverse();

  // The pay-stub check: the last finished period by default, arrows to move.
  const cur = periodAround(p, today);
  const per = periodAround(p, addDays(cur.start, stubOff * p.periodWeeks * 7));
  const perRun = run(logged, per.start, per.end);
  const stub = data.stubs[per.start];
  const setStub = (patch: Partial<{ hours: number; gross: number }>) => onChange({ ...data, stubs: { ...data.stubs, [per.start]: { hours: stub?.hours ?? 0, gross: stub?.gross ?? 0, ...patch } } });
  let verdict = t.pay.typeStub, good = false;
  if (stub && (stub.hours > 0 || stub.gross > 0)) {
    const dh = r1(perRun.hours - stub.hours);
    // compared in whole cents, the way both amounts are written
    const dm = (Math.round((perRun.gross ?? 0) * 100) - Math.round(stub.gross * 100)) / 100;
    const ms = p.rate > 0 && stub.gross > 0 && Math.abs(dm) >= 0.01 ? ` (${money(dm)})` : '';
    if (Math.abs(dh) < 0.05 && (stub.gross === 0 || Math.abs(dm) < 0.01)) { verdict = t.pay.match; good = true; }
    else if (dh >= 0.05) verdict = t.pay.more(t.pay.hours(dh), ms);
    else if (dh <= -0.05) verdict = t.pay.less(t.pay.hours(-dh), ms);
    else verdict = t.pay.moneyOnly(money(dm));
  }

  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.l, paddingBottom: size.navSpace, gap: space.m }}>
      <View style={[st.pad, st.head]}>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.title, { color: c.text }]} accessibilityRole="header">{t.pay.title}</Text>
        <GlassButton icon="edit" label={t.pay.mine} onPress={() => setSheet('numbers')} s={size.step} />
      </View>

      {p.rate <= 0 && (
        <View style={st.pad}><Glass style={{ gap: space.s }}><Text style={[st.body, { color: c.text }]}>{t.pay.mineEmpty}</Text><GlassPill icon="pay" label={t.pay.noRate.replace(' below', '')} onPress={() => setSheet('numbers')} /></Glass></View>
      )}

      {(p.rate > 0 || Object.keys(data.log).length > 0) && <View style={st.pad}>
        <Glass style={{ gap: space.s }}>
          <Segment options={(['week', 'period', 'month'] as Span[]).map((x) => [x, t.pay.tabs[x]] as [Span, string])} value={span} onChange={(v) => { setSpan(v); setOff(0); }} />
          <View style={st.nav}>
            <GlassButton icon="left" label={t.pay.prevPeriod} onPress={() => setOff(off - 1)} s={size.glassIcon} />
            <Caps>{name}</Caps>
            <GlassButton icon="right" label={t.pay.nextPeriod} onPress={() => setOff(Math.min(0, off + 1))} s={size.glassIcon} />
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text maxFontSizeMultiplier={fontLimit.display} style={[st.big, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{sum.gross !== null ? money(sum.gross) : t.pay.hours(r1(sum.hours))}</Text>
            <Text style={[st.small, { color: c.textSoft }]}>{sum.gross !== null ? `${t.pay.hours(r1(sum.hours))} · ${t.pay.earned}` : t.pay.noRate}</Text>
            {still > 0.005 && <Text style={[st.small, { color: c.green, fontFamily: font.textBold }]}>{t.pay.planned(`+${money(still)}`)}</Text>}
          </View>
          <View style={[st.chart, { borderBottomColor: c.line }]} accessible accessibilityLabel={days.map((k, i) => (each[i].hours > 0 ? `${t.daysShort[weekday(k)]} ${Number(k.slice(8))}: ${t.pay.hours(r1(each[i].hours))}` : '')).filter(Boolean).join(', ')}>
            {days.map((k, i) => {
              const h = (n: number) => (n / tallest) * size.chart * 1.2, x = over(each[i]), w = { width: '100%' as const, maxWidth: size.chartBar };
              return (
                <View key={k} style={st.col}>
                  {coming[i] > 0 && <View style={[w, { height: h(coming[i]), borderRadius: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.muted, opacity: 0.6 }]} />}
                  {x > 0 && <View style={[w, { height: h(x), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: c.green }]} />}
                  {each[i].hours - x > 0 && <View style={[w, { height: h(each[i].hours - x), borderTopLeftRadius: x > 0 ? 0 : 4, borderTopRightRadius: x > 0 ? 0 : 4, backgroundColor: c.blue }]} />}
                </View>
              );
            })}
          </View>
          {days.length <= 14 && <View style={{ flexDirection: 'row' }}>{days.map((k) => <Text key={k} maxFontSizeMultiplier={1} style={[st.letter, { color: k === today ? c.text : c.muted }]}>{t.daysLetter[weekday(k)]}</Text>)}</View>}
          <View style={st.legend}>
            <View style={[st.key, { backgroundColor: c.blue }]} /><Text style={[st.small, { color: c.textSoft }]}>{t.pay.normal}</Text>
            <View style={[st.key, { backgroundColor: c.green }]} /><Text style={[st.small, { color: c.textSoft }]}>{t.pay.over}</Text>
            <View style={[st.key, { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.muted }]} /><Text style={[st.small, { color: c.textSoft }]}>{t.pay.plannedKey}</Text>
          </View>
          {payday
            ? <Row icon="calendar" tint={c.green} label={t.notes.paydayTitle} sub={`${t.daysShort[weekday(payday.day)]}, ${mon(payday.day)} · ${t.pay.paydayFor(t.pay.weekOf(mon(payday.start), mon(payday.end)))}`} right={payday.inDays === 0 ? t.today.title : payday.inDays === 1 ? t.today.inDays(1) : t.today.days(payday.inDays)} onPress={() => setSheet('numbers')} />
            : <Link label={t.pay.addPayday} onPress={() => setSheet('numbers')} />}
        </Glass>
      </View>}

      <View style={st.pad}><ShiftCard data={data} today={today} now={now} onChange={onChange} onDay={onDay} /></View>

      {plus && p.rate > 0 && open.length > 0 && (
        <Rise>
          <View style={{ gap: space.s }}>
            <View style={[st.pad, { gap: 2 }]}><View style={{ paddingHorizontal: space.s }}><Caps>{t.extra.caps}</Caps><Text style={[st.small, { color: c.textSoft }]}>{t.extra.sub}</Text></View></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.m }}>
              {open.map((x) => (
                <Pressable key={x.key} onPress={() => { tick(); onDay(x.key); }} accessibilityRole="button" accessibilityLabel={`${t.days[weekday(x.key)]} ${mon(x.key)}, +${dollars(x.money)}`} style={({ pressed }) => [st.offer, { backgroundColor: c.card, borderColor: c.cardLine, opacity: pressed ? 0.7 : 1 }]}>
                  <Text style={[st.small, { color: c.textSoft }]}>{`${t.daysShort[weekday(x.key)]} ${Number(x.key.slice(8))}`}</Text>
                  <Text maxFontSizeMultiplier={fontLimit.display} style={[st.offerBig, { color: c.green }]}>{`+${dollars(x.money)}`}</Text>
                  <Text style={[st.small, { color: c.muted }]}>{t.extra.week(t.pay.hours(r1(x.weekHours)))}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Rise>
      )}

      {plus && p.rate > 0 && (
        <View style={st.pad}>
          {data.goal && goal ? (
            <Glass style={{ gap: space.s }}>
              <View style={st.nav}><Caps>{t.goal.caps}</Caps><GlassButton icon="edit" label={t.goal.title} onPress={() => setSheet('goal')} s={size.glassIcon} /></View>
              <Text maxFontSizeMultiplier={fontLimit.display} style={[st.goal, { color: c.text }]}>{data.goal.name}</Text>
              <Bar part={goal.part} color={c.green} track={c.track} height={size.bar + 4} />
              <View style={st.nav}><Text style={[st.small, { color: c.textSoft }]}>{t.goal.of(dollars(goal.saved), dollars(data.goal.amount))}</Text><Text style={[st.small, { color: c.green, fontFamily: font.textBold }]}>{goal.left <= 0 ? t.goal.reached : goal.shifts !== null ? t.goal.shifts(goal.shifts) : ''}</Text></View>
              {goal.by && <Text style={[st.small, { color: c.textSoft }]}>{goal.by === today ? t.goal.byToday : t.goal.by(`${t.daysShort[weekday(goal.by)]}, ${mon(goal.by)}`)}</Text>}
            </Glass>
          ) : <Glass style={{ paddingVertical: space.xs }}><Row first icon="target" tint={c.green} label={t.goal.start} sub={t.goal.startSub} onPress={() => setSheet('goal')} /></Glass>}
        </View>
      )}

      {list.length > 0 && (
        <View style={st.pad}>
          <Glass style={{ paddingVertical: space.m }}>
            <Caps>{t.pay.log}</Caps>
            {list.map((k, i) => {
              const l = data.log[k], r = each[days.indexOf(k)], x = r1(over(r));
              const tags = [l?.holiday || data.tags[k] === 'holiday' ? t.pay.holiday : data.tags[k] ? t.day.tags[data.tags[k]] : '', x > 0 ? t.pay.overtime(x) : ''].filter(Boolean).join(' · ');
              return (
                <Pressable key={k} onPress={() => onDay(k)} accessibilityRole="button" style={({ pressed }) => [st.day, { borderTopColor: c.line, borderTopWidth: i ? 1 : 0, opacity: pressed ? 0.6 : 1 }]}>
                  <Text style={[st.dayName, { color: k === today ? c.text : c.textSoft }]}>{`${t.daysShort[weekday(k)]} ${Number(k.slice(8))}`}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[st.times, { color: l ? c.text : c.muted }]}>{l ? (l.out === null ? t.pay.inSince(clock(l.in).text) : t.pay.doneToday(clock(l.in).text, clock(l.out).text)) : dayOn(plan, k)?.kind === 'work' ? t.pay.notLogged : '—'}</Text>
                    {tags !== '' && <Text style={[st.small, { color: c.green }]}>{tags}</Text>}
                  </View>
                  {r.hours > 0 && <View style={{ alignItems: 'flex-end' }}><Text style={[st.dayMoney, { color: c.text }]}>{r.gross !== null ? money(r.gross) : t.pay.hours(r1(r.hours))}</Text>{r.gross !== null && <Text style={[st.small, { color: c.muted }]}>{t.pay.hours(r1(r.hours))}</Text>}</View>}
                </Pressable>
              );
            })}
          </Glass>
        </View>
      )}

      {plus ? (
        <View style={st.pad}>
          <Glass style={{ gap: space.s }}>
            <View style={st.nav}>
              <GlassButton icon="left" label={t.pay.prevPeriod} onPress={() => setStubOff(stubOff - 1)} s={size.glassIcon} />
              <View style={{ alignItems: 'center' }}><Caps>{t.pay.stub}</Caps><Text style={[st.body, { color: c.text }]}>{t.pay.weekOf(mon(per.start), mon(per.end))}</Text></View>
              <GlassButton icon="right" label={t.pay.nextPeriod} onPress={() => setStubOff(Math.min(0, stubOff + 1))} s={size.glassIcon} />
            </View>
            <View style={[st.nav, { marginTop: space.s }]}><Text style={[st.small, { color: c.textSoft }]}>{t.pay.yourLog}</Text><Text style={[st.dayMoney, { color: c.text }]}>{`${t.pay.hours(r1(perRun.hours))}${perRun.gross !== null ? `  ·  ${money(perRun.gross)}` : ''}`}</Text></View>
            <View>
              <Field label={t.pay.stubHours} value={stub?.hours ?? 0} onChange={(v) => setStub({ hours: v })} suffix="h" max={400} />
              <Field label={t.pay.stubGross} value={stub?.gross ?? 0} onChange={(v) => setStub({ gross: v })} prefix="$" max={99999} />
            </View>
            <Text style={[st.body, { color: good ? c.green : c.text }]}>{verdict}</Text>
          </Glass>
        </View>
      ) : (
        <View style={st.pad}>
          <Glass style={{ gap: space.s }}>
            <Caps color={c.green}>{t.plus.locked}</Caps>
            <Text style={[st.body, { color: c.text }]}>{t.plus.lockedSub}</Text>
            <GlassPill icon="receipt" label={t.plus.see} onPress={onPlus} />
          </Glass>
        </View>
      )}

      <View style={st.pad}>
        <Glass style={{ paddingVertical: space.xs }}><Row first icon="edit" label={t.pay.mine.charAt(0) + t.pay.mine.slice(1).toLowerCase()} sub={p.rate > 0 ? t.pay.mineSub(money(p.rate)) : t.pay.mineEmpty} onPress={() => setSheet('numbers')} /></Glass>
        <Text style={[st.small, { color: c.muted, padding: space.s }]}>{t.pay.note}</Text>
        {PURCHASES_LIVE && data.plus && <Text style={[st.small, { color: c.green, paddingHorizontal: space.s }]}>{t.plus.have}</Text>}
        {PLUS_PREVIEW && <Link label={t.plus.see} onPress={onPlus} />}
        <AdSlot />
      </View>
      {sheet === 'numbers' && <NumbersSheet data={data} today={today} onChange={onChange} onClose={() => setSheet(null)} onPlus={() => { setSheet(null); onPlus(); }} />}
      {sheet === 'goal' && <GoalSheet data={data} today={today} onChange={onChange} onClose={() => setSheet(null)} />}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: space.m },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: font.display, fontSize: type.hero.size - 8, lineHeight: type.hero.line - 6, letterSpacing: type.hero.tracking, paddingHorizontal: space.s },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  big: { fontFamily: font.display, fontSize: type.giant.size - 8, lineHeight: type.giant.line, letterSpacing: type.giant.tracking, fontVariant: ['tabular-nums'] },
  small: { fontFamily: font.text, fontSize: type.small.size + 1, lineHeight: type.body.line - 2 },
  body: { fontFamily: font.textBold, fontSize: type.body.size, lineHeight: type.body.line },
  chart: { height: size.chart * 1.2 + 6, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, marginTop: space.s },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 1.5, paddingHorizontal: 1.5 },
  letter: { flex: 1, textAlign: 'center', fontFamily: font.textBold, fontSize: type.small.size },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  key: { width: 9, height: 9, borderRadius: 2.5, marginStart: space.s },
  offer: { minWidth: 112, borderRadius: radius.inner, borderWidth: 1, padding: space.m, gap: 2 },
  offerBig: { fontFamily: font.display, fontSize: type.title.size, lineHeight: type.title.line, letterSpacing: type.title.tracking },
  goal: { fontFamily: font.display, fontSize: type.big.size + 2, lineHeight: type.title.line },
  day: { flexDirection: 'row', alignItems: 'center', minHeight: size.tap + 10, gap: space.s },
  dayName: { minWidth: 56, flexShrink: 0, fontFamily: font.textHeavy, fontSize: type.label.size },
  times: { fontFamily: font.text, fontSize: type.label.size + 1 },
  dayMoney: { fontFamily: font.textHeavy, fontSize: type.body.size },
});
