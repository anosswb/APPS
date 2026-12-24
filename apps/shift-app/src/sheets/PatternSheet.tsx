/** A repeating pattern: choose a ready one or build it, say where you are today, see the next four weeks, use it. */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { addDays, weekday } from '../core/dates';
import { DEFAULT_TIMES } from '../core/days';
import { Preset, PRESETS } from '../core/presets';
import { anchorFor, patternDay, ShiftCode } from '../core/rotation';
import { done, tick } from '../feel';
import { t } from '../i18n/en';
import { mainCode, planOf, Saved } from '../store';
import { font, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Chip, GlassPill, Link, TimeField } from '../ui/Bits';
import { cellOf } from '../ui/cells';
import { DayCell, Mark, Sign } from '../ui/DayCell';
import { Sheet } from '../ui/Sheet';
import { Change } from '../ui/ShiftCard';
import { Text } from '../ui/Text';

const sign = (x: ShiftCode): Sign => (x === 'O' ? 'rest' : x === 'N' ? 'night' : 'work');

/** The pattern as a row of blocks: tall = work, tall and dark = night, low = rest. Readable without a word. */
function Strip({ cycle }: { cycle: ShiftCode[] }) {
  const c = useTheme();
  return (
    <View style={st.strip}>
      {cycle.map((x, i) => <View key={i} style={{ flex: 1, maxWidth: 16, height: x === 'O' ? 5 : 18, borderRadius: 2.5, backgroundColor: x === 'O' ? c.green : x === 'N' ? c.night : c.blue }} />)}
    </View>
  );
}

export function PatternSheet({ data, today, onChange, onClose }: { data: Saved; today: string; onChange: Change; onClose: () => void }) {
  const c = useTheme();
  const [cycle, setCycle] = useState<ShiftCode[] | null>(data.pattern?.cycle ?? null);
  const [id, setId] = useState(data.pattern?.id ?? '');
  const [building, setBuilding] = useState(false);
  const [at, setAt] = useState(data.pattern ? patternDay(data.pattern, today) : 0);
  const main = cycle ? mainCode(cycle) : 'D';
  const codes = cycle ? ([...new Set(cycle)].filter((x) => x !== 'O') as Exclude<ShiftCode, 'O'>[]) : [];
  const [times, setTimes] = useState<Partial<Record<ShiftCode, { start: number; end: number }>>>(() => Object.fromEntries(data.types.map((x) => [x.id, { start: x.start, end: x.end }])));
  const timeOf = (x: ShiftCode) => times[x] ?? (x === main && data.pattern ? data.shift : DEFAULT_TIMES[x] ?? data.shift);

  const pick = (p: Preset) => {
    tick(); setCycle(p.cycle); setId(p.id); setAt(0); setBuilding(false);
    // Eight and ten hour patterns start at the usual time and end when their hours are done.
    const m = mainCode(p.cycle);
    if (p.hours < 12) setTimes({ ...times, [m]: { start: data.shift.start, end: (data.shift.start + p.hours * 60) % 1440 } });
  };
  const next = useMemo<Saved | null>(() => {
    if (!cycle || cycle.length === 0) return null;
    const others = codes.filter((x) => x !== main).map((x) => ({ id: x, name: data.types.find((y) => y.id === x)?.name ?? t.pattern.names[x], ...timeOf(x) }));
    return { ...data, shift: { ...timeOf(main) }, types: [...data.types.filter((x) => !others.some((o) => o.id === x.id)), ...others], pattern: { id, cycle, anchor: anchorFor(today, at % cycle.length), from: data.pattern && data.pattern.from < today ? data.pattern.from : today } };
  }, [cycle, id, at, times, data, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = (x: string) => PRESETS.find((p) => p.id === x)?.name ?? t.pattern.ownName;
  const plan = next ? planOf(next) : null;
  const first = addDays(today, -weekday(today));

  return (
    <Sheet onClose={onClose} title={t.pattern.title} sub={t.pattern.sub}
      foot={next && cycle!.includes('O') ? <GlassPill solid icon="check" label={t.pattern.use} onPress={() => { done(); onChange(next, t.pattern.used); onClose(); }} /> : undefined}>
      {!cycle && !building && (
        <>
          <Pressable onPress={() => { setBuilding(true); setCycle([]); setId('own'); }} accessibilityRole="button" style={[st.item, { borderColor: c.blue, backgroundColor: c.blueWash }]}>
            <Text style={[st.name, { color: c.text }]}>{t.pattern.own}</Text>
            <Text style={[st.about, { color: c.textSoft }]}>{t.pattern.ownSub}</Text>
          </Pressable>
          {PRESETS.map((p) => (
            <Pressable key={p.id} onPress={() => pick(p)} accessibilityRole="button" accessibilityLabel={`${p.name}. ${p.about}`} style={({ pressed }) => [st.item, { borderColor: c.cardLine, backgroundColor: c.card, opacity: pressed ? 0.7 : 1 }]}>
              <Text style={[st.name, { color: c.text }]}>{p.name}</Text>
              <Strip cycle={p.cycle} />
              <Text style={[st.about, { color: c.textSoft }]}>{p.about}</Text>
            </Pressable>
          ))}
        </>
      )}

      {cycle && (
        <>
          <View style={st.line}>
            <Text style={[st.name, { color: c.text }]}>{name(id)}</Text>
            <Link label={t.pattern.other} onPress={() => { setCycle(null); setBuilding(false); }} />
          </View>
          {building && (
            <>
              <Text style={[st.about, { color: c.textSoft }]}>{t.pattern.ownSub}</Text>
              <View style={st.chips}>
                {(['D', 'N', 'S', 'O'] as const).map((x) => <Chip key={x} label={t.pattern.add[x]} mark={<Mark sign={sign(x)} />} onPress={() => cycle.length < 56 && setCycle([...cycle, x])} />)}
              </View>
              {cycle.length > 0 && <Link label={t.pattern.back} muted onPress={() => setCycle(cycle.slice(0, -1))} />}
            </>
          )}
          {cycle.length > 0 && (
            <View style={{ gap: space.xs }}>
              <Caps>{t.pattern.where}</Caps>
              <Text style={[st.about, { color: c.textSoft }]}>{t.pattern.whereSub}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: space.xs }}>
                {cycle.map((x, i) => (
                  <Pressable key={i} onPress={() => { tick(); setAt(i); }} accessibilityRole="radio" accessibilityState={{ selected: at === i }} accessibilityLabel={`${i + 1}, ${t.pattern.names[x]}`}
                    style={[st.step, { backgroundColor: at === i ? c.blueWash : c.glass.fill, borderColor: at === i ? c.blue : c.glass.edge }]}>
                    <Text maxFontSizeMultiplier={1} style={[st.stepNum, { color: at === i ? c.text : c.muted }]}>{i + 1}</Text>
                    <View style={{ height: 10, justifyContent: 'center' }}><Mark sign={sign(x)} /></View>
                    <Text maxFontSizeMultiplier={1} style={[st.stepName, { color: c.textSoft }]}>{t.pattern.names[x]}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          {next && plan && (
            <View style={{ gap: space.xs }}>
              <Caps>{t.pattern.preview}</Caps>
              <View style={st.week}>{t.daysLetter.map((l, i) => <Text key={i} maxFontSizeMultiplier={1} style={[st.letter, { color: c.muted }]}>{l}</Text>)}</View>
              {[0, 1, 2, 3].map((w) => (
                <View key={w} style={st.week}>
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => { const key = addDays(first, w * 7 + i); return <DayCell key={key} info={{ ...cellOf(next, plan, key, true), payday: false, note: false }} num={Number(key.slice(8))} isToday={key === today} height={size.tap - 4} label={`${t.days[weekday(key)]} ${Number(key.slice(8))}`} />; })}
                </View>
              ))}
            </View>
          )}
          {cycle.length > 0 && codes.length > 0 && (
            <View>
              <Caps>{t.pattern.times}</Caps>
              {codes.map((x) => (
                <View key={x}>
                  <TimeField label={t.pattern.startsAt[x]} value={timeOf(x).start} onChange={(v) => setTimes({ ...times, [x]: { ...timeOf(x), start: v } })} />
                  <TimeField label={t.pattern.endsAt[x]} value={timeOf(x).end} onChange={(v) => setTimes({ ...times, [x]: { ...timeOf(x), end: v } })} />
                </View>
              ))}
            </View>
          )}
          {data.pattern && <Link label={t.pattern.remove} muted onPress={() => { onChange({ ...data, pattern: null }, t.pattern.removed); onClose(); }} />}
        </>
      )}
    </Sheet>
  );
}

const st = StyleSheet.create({
  item: { borderRadius: radius.inner, borderWidth: 1, padding: space.m, gap: space.s },
  name: { fontFamily: font.textHeavy, fontSize: type.body.size + 1, flexShrink: 1 },
  about: { fontFamily: font.text, fontSize: type.label.size, lineHeight: type.body.line - 2 },
  strip: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 18 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  step: { width: 58, height: 72, borderRadius: radius.inner - 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4 },
  stepNum: { fontFamily: font.textHeavy, fontSize: type.body.size },
  stepName: { fontFamily: font.text, fontSize: type.caps.size },
  week: { flexDirection: 'row' },
  letter: { flex: 1, textAlign: 'center', fontFamily: font.textBold, fontSize: type.caps.size },
});
