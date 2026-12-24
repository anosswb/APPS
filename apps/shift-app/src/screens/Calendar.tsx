/** Calendar: a month you can paint with a finger, or the whole year at once. Tap a day to open it. */
import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { monthWeeks, weekday } from '../core/dates';
import { dayOn } from '../core/days';
import { PRESETS } from '../core/presets';
import { statsOf } from '../core/stats';
import { tick } from '../feel';
import { t } from '../i18n/en';
import { AdSlot } from '../money/AdSlot';
import { ShareSheet } from '../sheets/ShareSheet';
import { Brush, markDays, planOf, Saved } from '../store';
import { font, fontLimit, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Chip, Glass, GlassButton, GlassPill, Link, Segment } from '../ui/Bits';
import { cellOf } from '../ui/cells';
import { DayCell, Mark, signOf } from '../ui/DayCell';
import { Icon, IconName } from '../ui/Icon';
import { Rise } from '../ui/Motion';
import { Change } from '../ui/ShiftCard';
import { Text } from '../ui/Text';

const ROW = size.tap + 8;

export function Calendar({ data, today, top, onChange, onDay, onPattern }: { data: Saved; today: string; top: number; onChange: Change; onDay: (key: string) => void; onPattern: () => void }) {
  const c = useTheme();
  const [ym, setYm] = useState({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) });
  const [view, setView] = useState<'month' | 'year'>('month');
  const [brush, setBrush] = useState<Brush | null>(null);
  const [sharing, setSharing] = useState(false);
  const [draft, setDraft] = useState<Saved | null>(null);
  const shown = draft ?? data;
  const plan = planOf(shown);
  const move = (by: number) => { tick(); setYm(({ y, m }) => { if (view === 'year') return { y: y + by, m }; const n = y * 12 + (m - 1) + by; return { y: Math.floor(n / 12), m: (n % 12) + 1 }; }); };
  const weeks = monthWeeks(ym.y, ym.m);
  const keys = weeks.flat().filter((k): k is string => !!k);
  const stats = statsOf(plan, keys[0], keys[keys.length - 1]);
  const empty = Object.keys(data.book).length === 0 && !data.pattern;

  // Painting: the finger's place on the grid gives the day. All days of one stroke are saved, and undone, together.
  const live = useRef({ data, weeks, brush, onChange, w: 1, x: 0, y: 0, hit: [] as string[] });
  Object.assign(live.current, { data, weeks, brush, onChange });
  const pan = useMemo(() => {
    const at = (px: number, py: number) => {
      const s = live.current;
      const key = s.weeks[Math.floor((py - s.y) / ROW)]?.[Math.floor(((px - s.x) / s.w) * 7)];
      if (!key || !s.brush || s.hit.includes(key)) return;
      tick();
      s.hit.push(key);
      setDraft(markDays(s.data, s.hit, s.brush));
    };
    const end = () => {
      const s = live.current;
      if (s.hit.length > 0 && s.brush) s.onChange(markDays(s.data, s.hit, s.brush), t.paint.saved);
      s.hit = [];
      setDraft(null);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { const n = e.nativeEvent; live.current.hit = []; live.current.x = n.pageX - n.locationX; live.current.y = n.pageY - n.locationY; at(n.pageX, n.pageY); },
      onPanResponderMove: (e) => at(e.nativeEvent.pageX, e.nativeEvent.pageY),
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  const tool = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable key={label} onPress={() => { tick(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.tool, { backgroundColor: c.card, borderColor: c.cardLine, opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} color={c.blue} />
      <Text maxFontSizeMultiplier={fontLimit.tight} style={[st.toolText, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
  const fact = (n: string, label: string) => (
    <View key={label} style={st.fact}><Text maxFontSizeMultiplier={fontLimit.display} style={[st.factNum, { color: c.text }]}>{n}</Text><Text style={[st.factText, { color: c.textSoft }]}>{label}</Text></View>
  );

  const year = view === 'year' ? statsOf(plan, `${ym.y}-01-01`, `${ym.y}-12-31`) : null;
  const tagged = (tag: string) => Object.entries(data.tags).filter(([k, v]) => v === tag && k.startsWith(`${ym.y}`)).length;

  return (
    <ScrollView style={{ flex: 1 }} scrollEnabled={!draft} contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.l, paddingHorizontal: space.m, paddingBottom: size.navSpace, gap: space.m }}>
      <View style={st.head}>
        <View style={{ flex: 1 }}>
          <Text maxFontSizeMultiplier={fontLimit.display} style={[st.title, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{view === 'year' ? `${ym.y}` : t.months[ym.m - 1]}</Text>
          {view === 'month' && <Text style={[st.year, { color: c.muted }]}>{ym.y}</Text>}
        </View>
        <GlassButton icon="left" label={t.cal.prev} onPress={() => move(-1)} s={size.step} />
        <GlassButton icon="right" label={t.cal.next} onPress={() => move(1)} s={size.step} />
      </View>
      <Segment options={[['month', t.year.month], ['year', t.year.year]]} value={view} onChange={(v) => { setView(v); setBrush(null); }} />

      {view === 'month' ? (
        <>
          <Rise key={`${ym.y}-${ym.m}`}>
            <Glass style={{ paddingHorizontal: space.s, paddingVertical: space.m, borderColor: brush ? c.blue : c.cardLine }}>
              <View style={st.week}>{t.daysLetter.map((l, i) => <Text key={i} maxFontSizeMultiplier={fontLimit.tight} style={[st.letter, { color: c.muted }]}>{l}</Text>)}</View>
              <View>
                {weeks.map((w, i) => (
                  <View style={st.week} key={i}>
                    {w.map((key, j) => key
                      ? <DayCell key={key} info={cellOf(shown, plan, key, true)} num={Number(key.slice(8))} isToday={key === today} height={ROW} onPress={() => (brush ? onChange(markDays(data, [key], brush)) : onDay(key))} label={`${t.days[weekday(key)]} ${Number(key.slice(8))}`} />
                      : <View key={j} style={{ flex: 1 }} />)}
                  </View>
                ))}
                {brush && <View {...pan.panHandlers} onLayout={(e) => { live.current.w = e.nativeEvent.layout.width; }} style={StyleSheet.absoluteFill} testID="paint" />}
              </View>
            </Glass>
          </Rise>

          {brush ? (
            <Glass style={{ gap: space.s, paddingVertical: space.m }}>
              <Text style={[st.factText, { color: c.textSoft }]}>{t.paint.title}</Text>
              <View style={st.chips}>
                <Chip label={t.day.usual} on={brush === 'usual'} mark={<Mark sign={signOf({ kind: 'work', ...data.shift })} />} onPress={() => setBrush('usual')} />
                {data.types.map((x) => <Chip key={x.id} label={x.name} on={brush === x.id} mark={<Mark sign={signOf({ kind: 'work', start: x.start, end: x.end })} />} onPress={() => setBrush(x.id)} />)}
                <Chip label={t.day.rest} on={brush === 'rest'} mark={<Mark sign="rest" />} onPress={() => setBrush('rest')} />
                <Chip label={data.pattern ? t.day.pattern : t.day.clear} on={brush === 'clear'} onPress={() => setBrush('clear')} />
              </View>
              <GlassPill solid icon="check" label={t.paint.done} onPress={() => setBrush(null)} />
            </Glass>
          ) : (
            <>
              {empty && <Text style={[st.empty, { color: c.text }]}>{t.paint.empty}</Text>}
              <View style={st.tools}>
                {tool('brush', t.paint.open, () => setBrush('usual'))}
                {tool('repeat', data.pattern ? PRESETS.find((x) => x.id === data.pattern!.id)?.name ?? t.pattern.ownName : t.pattern.open, onPattern)}
                {tool('share', t.share.open, () => setSharing(true))}
              </View>
              {!empty && <Glass style={st.facts}>{fact(`${stats.work}`, t.year.work)}{fact(`${stats.rest}`, t.year.rest)}{fact(t.year.of(stats.weekendsOff, stats.weekends), t.year.weekends)}</Glass>}
            </>
          )}
        </>
      ) : (
        <Rise key={ym.y}>
          <View style={{ gap: space.m }}>
            <Glass style={st.months}>
              {t.monthsShort.map((name, i) => (
                <Pressable key={name} onPress={() => { tick(); setYm({ y: ym.y, m: i + 1 }); setView('month'); }} accessibilityRole="button" accessibilityLabel={t.months[i]} style={({ pressed }) => [st.mini, { opacity: pressed ? 0.6 : 1 }]}>
                  <Text maxFontSizeMultiplier={fontLimit.tight} style={[st.miniName, { color: today.startsWith(`${ym.y}-${`${i + 1}`.padStart(2, '0')}`) ? c.blue : c.text }]}>{name}</Text>
                  <Svg width="100%" height={size.mini * 6} viewBox={`0 0 ${size.mini * 7} ${size.mini * 6}`}>
                    {monthWeeks(ym.y, i + 1).map((w, r) => w.map((key, j) => {
                      if (!key) return null;
                      const s = signOf(dayOn(plan, key));
                      return <Rect key={key} x={j * size.mini + 1.5} y={r * size.mini + 1.5} width={size.mini - 3} height={size.mini - 3} rx={3} fill={s === 'rest' ? c.green : s === 'night' ? c.night : s ? c.blue : c.track} opacity={s === 'work' ? 0.9 : 1} stroke={key === today ? c.text : undefined} strokeWidth={1.5} />;
                    }))}
                  </Svg>
                </Pressable>
              ))}
            </Glass>
            <View style={st.legend}>{([['work', c.blue], ['night', c.night], ['rest', c.green]] as const).map(([k, col]) => <View key={k} style={st.legendItem}><View style={[st.swatch, { backgroundColor: col }]} /><Caps>{t.legend[k].toUpperCase()}</Caps></View>)}</View>
            {year && (
              <Glass style={st.facts}>
                {fact(`${year.work}`, t.year.work)}{fact(`${year.nights}`, t.year.nights)}{fact(`${year.rest}`, t.year.rest)}
                {fact(`${year.longestRun}`, t.year.run)}{fact(`${year.weekendsOff}`, t.year.weekends)}{fact(`${tagged('vacation')}`, t.year.vacation)}
              </Glass>
            )}
          </View>
        </Rise>
      )}
      {!brush && <AdSlot />}
      {sharing && <ShareSheet data={data} y={ym.y} m={ym.m} onClose={() => setSharing(false)} />}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.s },
  title: { fontFamily: font.display, fontSize: type.hero.size - 8, lineHeight: type.hero.line - 6, letterSpacing: type.hero.tracking },
  year: { fontFamily: font.text, fontSize: type.body.size + 1 },
  week: { flexDirection: 'row' },
  letter: { flex: 1, textAlign: 'center', fontFamily: font.textBold, fontSize: type.small.size, marginBottom: space.xs },
  tools: { flexDirection: 'row', gap: space.s },
  tool: { flex: 1, minHeight: size.dayPill, borderRadius: radius.inner, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.s },
  toolText: { fontFamily: font.textBold, fontSize: type.label.size, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  empty: { fontFamily: font.textBold, fontSize: type.body.size, lineHeight: type.body.line, textAlign: 'center', paddingHorizontal: space.m },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.m, paddingVertical: space.m },
  fact: { width: '33.3%', alignItems: 'center' },
  factNum: { fontFamily: font.display, fontSize: type.big.size + 3, lineHeight: type.title.line },
  factText: { fontFamily: font.text, fontSize: type.small.size + 1, lineHeight: type.body.line - 2, textAlign: 'center' },
  months: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.s, paddingVertical: space.m, rowGap: space.m },
  mini: { width: '33.3%', paddingHorizontal: space.xs + 2, gap: space.xs },
  miniName: { fontFamily: font.textHeavy, fontSize: type.label.size },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: space.l },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 10, height: 10, borderRadius: 3 },
});
