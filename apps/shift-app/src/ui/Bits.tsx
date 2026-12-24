/** Shared pieces: flat panels with a thin edge, solid main buttons, one kind of switch. */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { clock } from '../core/dayline';
import { t } from '../i18n/en';
import { font, radius, size, space, type, fontLimit, motion } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Icon, IconName } from './Icon';
import { tick } from '../feel';
import { Text, TextInput } from './Text';

export function Glass({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[st.glass, { backgroundColor: c.card, borderColor: c.cardLine }, style]}>{children}</View>;
}

export function Caps({ children, color }: { children: string; color?: string }) {
  const c = useTheme();
  return <Text style={[st.caps, { color: color ?? c.muted }]}>{children}</Text>;
}

/** A round glass switch or button. `on` lights it green. */
export function GlassButton({ icon, label, on, onPress, s = size.glassBtn }: { icon: IconName; label: string; on?: boolean; onPress: () => void; s?: number }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} hitSlop={4}
      style={({ pressed }) => [st.round, { width: s, height: s, borderRadius: s / 2, backgroundColor: on ? c.glass.on : c.glass.fill, borderColor: on ? c.glass.onEdge : c.glass.edge, transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      <Icon name={icon} color={on ? c.onColor : c.text} s={s * 0.44} />
    </Pressable>
  );
}

/** The main button of a panel. Green starts something, blue ends or opens it, plain is the second choice, solid is the one action of a page. */
export function GlassPill({ icon, label, right, onPress, tone = 'green', solid }: { icon: IconName; label: string; right?: string; onPress: () => void; tone?: 'green' | 'blue' | 'plain'; solid?: boolean }) {
  const c = useTheme();
  const fill = solid ? c.primary : tone === 'green' ? c.fillGreen : tone === 'blue' ? c.fillBlue : c.glass.fill;
  const ink = solid ? c.onPrimary : tone === 'plain' ? c.text : c.onColor;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={right ? `${label} ${right}` : label}
      style={({ pressed }) => [st.pill, { backgroundColor: fill, borderColor: tone === 'plain' && !solid ? c.glass.edge : fill, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {!solid && <Icon name={icon} color={ink} />}
      <Text style={[st.pillText, { color: ink }]}>{label}</Text>
      {right && <Text style={[st.pillRight, { color: ink, opacity: 0.82 }]}>{right}</Text>}
    </Pressable>
  );
}

/** A choice among several. Lit when chosen. `mark` shows the sign the day will get on the calendar. */
export function Chip({ label, on, onPress, mark }: { label: string; on?: boolean; onPress: () => void; mark?: React.ReactNode }) {
  const c = useTheme();
  return (
    <Pressable onPress={() => { tick(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected: !!on }} accessibilityLabel={label}
      style={({ pressed }) => [st.chip, { backgroundColor: on ? c.blueWash : c.glass.fill, borderColor: on ? c.blue : c.glass.edge, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
      {mark}
      <Text style={[st.chipText, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

/** A line that opens something: icon, words, arrow. */
export function Row({ icon, label, sub, right, onPress, first, tint }: { icon: IconName; label: string; sub?: string; right?: string; onPress: () => void; first?: boolean; tint?: string }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[label, right, sub].filter(Boolean).join(', ')} style={({ pressed }) => [st.row, st.rowGap, { borderTopColor: c.line, borderTopWidth: first ? 0 : 1, opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} color={tint ?? c.textSoft} />
      <View style={{ flex: 1 }}>
        <Text style={[st.label, { color: c.text, fontFamily: font.textBold }]}>{label}</Text>
        {sub !== undefined && <Text style={[st.sub, { color: c.muted }]}>{sub}</Text>}
      </View>
      {right !== undefined && <Text style={[st.pillRight, { color: tint ?? c.text }]}>{right}</Text>}
      <Icon name="right" color={c.muted} s={size.icon - 5} />
    </Pressable>
  );
}

/** Two or three choices in one glass track. */
export function Segment<T extends string | number>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  const c = useTheme();
  return (
    <View style={[st.seg, { backgroundColor: c.glass.fill, borderColor: c.glass.edge }]}>
      {options.map(([v, label]) => (
        <Pressable key={String(v)} onPress={() => { tick(); onChange(v); }} accessibilityRole="button" accessibilityState={{ selected: value === v }} style={[st.segBtn, value === v && { backgroundColor: c.raised }]}>
          <Text style={[st.segText, { color: value === v ? c.text : c.muted }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A line with a switch. The whole line can be tapped. */
export function Toggle({ label, sub, icon, on, onChange }: { label: string; sub?: string; icon: IconName; on: boolean; onChange: (on: boolean) => void }) {
  const c = useTheme();
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: on ? 1 : 0, duration: motion.quick, useNativeDriver: false }).start(); }, [on, v]);
  return (
    <Pressable onPress={() => { tick(); onChange(!on); }} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} style={[st.row, st.rowGap, { borderTopColor: c.line }]}>
      <Icon name={icon} color={on ? c.green : c.muted} />
      <View style={{ flex: 1 }}>
        <Text style={[st.label, { color: c.text, fontFamily: font.textBold }]}>{label}</Text>
        {sub && <Text style={[st.sub, { color: c.muted }]}>{sub}</Text>}
      </View>
      <Animated.View style={[st.switch, { backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [c.trackSolid, c.fillGreen] }) }]}>
        <Animated.View style={[st.knob, { backgroundColor: c.onColor, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }]} />
      </Animated.View>
    </Pressable>
  );
}

/** A number the worker types with the keyboard. */
export function Field({ label, value, onChange, prefix, suffix, decimals = true, max = 9999 }: { label: string; value: number; onChange: (n: number) => void; prefix?: string; suffix?: string; decimals?: boolean; max?: number }) {
  const c = useTheme();
  const [text, setText] = useState(value ? `${value}` : '');
  useEffect(() => { if ((parseFloat(text) || 0) !== value) setText(value ? `${value}` : ''); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[st.row, { borderTopColor: c.line }]}>
      <Text style={[st.label, { color: c.textSoft, flex: 1 }]}>{label}</Text>
      <View style={[st.box, { backgroundColor: c.glass.fill, borderColor: c.glass.edge }]}>
        {prefix && <Text style={[st.affix, { color: c.muted }]}>{prefix}</Text>}
        <TextInput value={text} placeholder="0" placeholderTextColor={c.muted} accessibilityLabel={label} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} maxLength={7} selectTextOnFocus
          onChangeText={(v) => { const clean = v.replace(',', '.').replace(decimals ? /[^0-9.]/g : /[^0-9]/g, ''); setText(clean); const n = parseFloat(clean); onChange(Number.isFinite(n) ? Math.min(max, n) : 0); }}
          style={[st.input, { color: c.text }]} />
        {suffix && <Text style={[st.affix, { color: c.muted }]}>{suffix}</Text>}
      </View>
    </View>
  );
}

const digitsOf = (m: number) => { const k = clock(m); const h = k.hour % 12 === 0 ? 12 : k.hour % 12; return `${h}${`${k.minute}`.padStart(2, '0')}`; };
const show = (d: string) => (d.length <= 2 ? d : `${d.slice(0, d.length - 2)}:${d.slice(-2)}`);
/** "630" → 6:30, "1215" → 12:15, "7" → 7:00. null when it is not a real time. */
export function parseTime(digits: string, pm: boolean): number | null {
  if (!digits) return null;
  const h = digits.length <= 2 ? +digits : +digits.slice(0, digits.length - 2);
  const m = digits.length <= 2 ? 0 : +digits.slice(-2);
  if (h < 1 || h > 12 || m > 59) return null;
  return ((h % 12) + (pm ? 12 : 0)) * 60 + m;
}

/** A clock time the worker types (for the day they forgot to clock in), with AM and PM. */
export function TimeField({ label, value, onChange }: { label: string; value: number; onChange: (m: number) => void }) {
  const c = useTheme();
  const [digits, setDigits] = useState(digitsOf(value));
  const pm = value >= 720;
  useEffect(() => { if (parseTime(digits, pm) !== value) setDigits(digitsOf(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const ampm = (p: boolean) => (
    <Pressable onPress={() => { const m = parseTime(digits, p); if (m !== null) onChange(m); }} accessibilityRole="button" accessibilityState={{ selected: pm === p }}
      style={[st.ampm, pm === p && { backgroundColor: c.fillBlue }]}><Text maxFontSizeMultiplier={fontLimit.tight} style={[st.ampmText, { color: pm === p ? c.onColor : c.textSoft }]}>{p ? 'PM' : 'AM'}</Text></Pressable>
  );
  return (
    <View style={[st.row, { borderTopColor: c.line }]}>
      <Text style={[st.label, { color: c.textSoft, flex: 1 }]}>{label}</Text>
      <View style={[st.box, { backgroundColor: c.glass.fill, borderColor: c.glass.edge, width: 90 }]}>
        <TextInput value={show(digits)} accessibilityLabel={label} keyboardType="number-pad" maxLength={5} selectTextOnFocus
          onChangeText={(v) => { const d = v.replace(/[^0-9]/g, '').slice(0, 4); setDigits(d); const m = parseTime(d, pm); if (m !== null) onChange(m); }}
          style={[st.input, { color: c.text, textAlign: 'center' }]} />
      </View>
      <View style={[st.ampmTrack, { backgroundColor: c.glass.fill, borderColor: c.glass.edge }]}>{ampm(false)}{ampm(true)}</View>
    </View>
  );
}

export function Link({ label, onPress, muted }: { label: string; onPress: () => void; muted?: boolean }) {
  const c = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" style={st.link}><Text style={[st.linkText, { color: muted ? c.muted : c.blue }]}>{label}</Text></Pressable>;
}

export const fmt = { time: (m: number) => clock(m).text, words: t };

const st = StyleSheet.create({
  glass: { borderRadius: radius.card, borderWidth: 1, padding: space.l },
  caps: { fontFamily: font.textHeavy, fontSize: type.caps.size, letterSpacing: type.caps.tracking },
  round: { borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pill: { minHeight: size.button, paddingVertical: space.s, borderRadius: radius.inner + 2, borderWidth: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center', columnGap: space.s, paddingHorizontal: space.m },
  switch: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12 },
  pillText: { flexShrink: 1, fontFamily: font.textHeavy, fontSize: type.body.size + 1 },
  pillRight: { fontFamily: font.textBold, fontSize: type.body.size },
  chip: { minHeight: size.chip, borderRadius: radius.pill, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.m, paddingVertical: space.xs },
  chipText: { fontFamily: font.textBold, fontSize: type.label.size + 1 },
  rowGap: { gap: space.m, paddingVertical: space.s },
  seg: { flexDirection: 'row', borderRadius: radius.inner, borderWidth: 1, padding: 4 },
  segBtn: { flex: 1, minHeight: size.step, paddingVertical: 4, borderRadius: radius.inner - 4, alignItems: 'center', justifyContent: 'center' },
  segText: { textAlign: 'center', fontFamily: font.textBold, fontSize: type.label.size },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: size.tap + 12, borderTopWidth: 1, gap: space.s },
  label: { fontFamily: font.text, fontSize: type.body.size - 1, lineHeight: type.body.line },
  sub: { fontFamily: font.text, fontSize: type.small.size, lineHeight: type.small.line, marginTop: 2 },
  box: { width: 116, minHeight: size.step + 2, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, gap: 4 },
  affix: { fontFamily: font.textBold, fontSize: type.body.size },
  input: { flex: 1, minWidth: 0, width: '100%', fontFamily: font.textHeavy, fontSize: type.body.size + 1, textAlign: 'right', paddingVertical: 0 },
  ampmTrack: { flexDirection: 'row', borderRadius: radius.pill, borderWidth: 1, padding: 3 },
  ampm: { width: 42, height: size.step - 6, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  ampmText: { fontFamily: font.textHeavy, fontSize: type.small.size },
  link: { minHeight: size.step, justifyContent: 'center' },
  linkText: { fontFamily: font.textBold, fontSize: type.label.size + 1 },
});
