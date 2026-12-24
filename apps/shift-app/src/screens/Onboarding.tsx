/** First open, after the welcome page: four one-tap questions, the usual start time, then a short "here is your setup". */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { clock } from '../core/dayline';
import { t } from '../i18n/en';
import { Saved } from '../store';
import { font, onSky, radius, size, skyStops, space, type, fontLimit } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Glass, Field, GlassPill, Link, TimeField } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { money } from '../ui/money';
import { Text } from '../ui/Text';

type Answers = Saved['profile'];

function Sky({ top }: { top: number }) {
  const c = useTheme();
  const s = c.sky.dawn;
  return <LinearGradient colors={[s[0], s[1], s[2], c.dark ? 'rgba(10,15,21,0)' : 'rgba(226,232,240,0)']} locations={[...skyStops]} style={[st.sky, { height: size.sky + top }]} />;
}

export function Quiz({ data, top, bottom, onDone }: { data: Saved; top: number; bottom: number; onDone: (next: Saved) => void }) {
  const c = useTheme();
  const qs = t.quiz.questions;
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(data.profile);
  const [start, setStart] = useState(data.shift.start);
  const [rate, setRate] = useState(data.pay.rate);
  const total = qs.length + 2;
  const finish = () => {
    const hours = a.hours > 0 ? a.hours : 12;
    onDone({ ...data, pay: { ...data.pay, rate }, profile: a, shift: { start, end: (start + hours * 60) % 1440 } });
  };
  const q = qs[step];
  return (
    <View style={{ flex: 1 }}>
      <Sky top={top} />
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.xl, paddingHorizontal: space.m, paddingBottom: space.l, gap: space.m }}>
        <View style={st.bar}>{Array.from({ length: total }, (_, i) => <View key={i} style={[st.seg, { backgroundColor: i <= step ? onSky.text : onSky.arc }]} />)}</View>
        <Text style={st.count}>{t.quiz.step(step + 1, total)}</Text>
        <Text maxFontSizeMultiplier={fontLimit.display} style={st.q}>{q ? q.q : step === qs.length ? t.quiz.start : t.quiz.rate}</Text>
        <View style={{ gap: space.s }}>
          {q ? q.options.map(([id, label]) => {
            const val = q.id === 'hours' ? Number(id) : id;
            const on = a[q.id as keyof Answers] === val && (q.id !== 'hours' || a.hours !== 12 || id === '12');
            return (
              <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: on }}
                onPress={() => { setA({ ...a, [q.id]: val }); setStep(step + 1); }}
                style={({ pressed }) => [st.opt, { backgroundColor: on ? c.glass.on : c.glass.fill, borderColor: on ? c.glass.onEdge : c.glass.edge, opacity: pressed ? 0.8 : 1 }]}>
                <Text style={[st.optText, { color: on ? c.onColor : c.text }]}>{label}</Text>
                <Icon name="right" color={on ? c.onColor : c.muted} s={size.icon - 4} />
              </Pressable>
            );
          }) : step === qs.length ? (
            <>
              <Glass style={{ paddingVertical: space.s }}><TimeField label={t.quiz.startLabel} value={start} onChange={setStart} /></Glass>
              <GlassPill solid icon="right" label={t.quiz.next} onPress={() => setStep(step + 1)} />
            </>
          ) : (
            <>
              <Glass style={{ paddingVertical: space.s }}><Field label={t.quiz.rateLabel} value={rate} onChange={setRate} prefix="$" max={1000} /></Glass>
              <Text style={[st.body, { color: onSky.soft }]}>{t.quiz.rateSub}</Text>
              <GlassPill solid icon="right" label={rate > 0 ? t.quiz.next : t.quiz.skip} onPress={finish} />
            </>
          )}
        </View>
      </ScrollView>
      {step > 0 && <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.l, paddingBottom: Math.max(bottom, space.m) }}><Link label={t.quiz.back} muted onPress={() => setStep(step - 1)} /></View>}
    </View>
  );
}

export function Result({ data, top, bottom, onNext }: { data: Saved; top: number; bottom: number; onNext: () => void }) {
  const c = useTheme();
  const p = data.profile;
  const len = (data.shift.end > data.shift.start ? 0 : 1440) + data.shift.end - data.shift.start;
  const worth = (data.pay.rate * len) / 60;
  const first = data.pattern ? t.result.patternOn : t.result.lines[(p.notice || 'late') as keyof typeof t.result.lines];
  const helps = t.result.helpsBy[(p.pain || 'rest') as keyof typeof t.result.helpsBy];
  return (
    <View style={{ flex: 1 }}>
      <Sky top={top} />
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.xl, paddingHorizontal: space.m, paddingBottom: space.l, gap: space.m }}>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.q, { paddingHorizontal: space.s }]}>{t.result.title}</Text>
        <Glass style={{ gap: space.m }}>
          <Text style={[st.body, { color: c.text }]}>{first}</Text>
          {worth > 0 && <Text style={[st.body, { color: c.text, fontFamily: font.textHeavy }]}>{t.result.worth(money(worth))}</Text>}
          <Text style={[st.body, { color: c.textSoft }]}>{t.result.shift(clock(data.shift.start).text, clock(data.shift.end).text)}</Text>
        </Glass>
        <Glass style={{ gap: space.m }}>
          <Caps>{t.result.helps}</Caps>
          {helps.map((h) => (
            <View key={h} style={st.help}>
              <View style={[st.tick, { backgroundColor: c.glass.on }]}><Icon name="check" color="#FFFFFF" s={14} /></View>
              <Text style={[st.body, { color: c.text, flex: 1 }]}>{h}</Text>
            </View>
          ))}
        </Glass>
      </ScrollView>
      <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.m, paddingBottom: Math.max(bottom, space.m), paddingTop: space.s }}>
        <GlassPill solid icon="right" label={t.result.next} onPress={onNext} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  sky: { position: 'absolute', left: 0, right: 0, top: 0 },
  bar: { flexDirection: 'row', gap: 6, paddingHorizontal: space.s },
  seg: { flex: 1, height: 4, borderRadius: 2 },
  count: { fontFamily: font.textBold, fontSize: type.small.size, color: onSky.soft, paddingHorizontal: space.s },
  q: { fontFamily: font.display, fontSize: type.title.size + 2, lineHeight: type.title.line + 4, letterSpacing: type.title.tracking, color: onSky.text, paddingHorizontal: space.s, marginBottom: space.s },
  opt: { minHeight: size.tap + 10, borderRadius: radius.inner, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, gap: space.s },
  optText: { flex: 1, fontFamily: font.textBold, fontSize: type.body.size + 1 },
  body: { fontFamily: font.text, fontSize: type.body.size, lineHeight: type.body.line + 2 },
  help: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  tick: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
