/**
 * One day in a week strip or a month. A shape under the number says what it is, not only a colour:
 * dot = work, crescent = night, bar = rest, letter = vacation, sick or holiday, nothing = not known.
 * A run of rest days sits on one soft green band, so time off is seen as a stretch, not as single days.
 */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Day, isNight } from '../core/days';
import { t } from '../i18n/en';
import { Tag } from '../store';
import { font, fontLimit, radius, size, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

export type Sign = 'work' | 'night' | 'rest' | null;
export const signOf = (day: Day | null): Sign => (!day ? null : day.kind === 'rest' ? 'rest' : isNight(day) ? 'night' : 'work');

export function Mark({ sign, tag }: { sign: Sign; tag?: Tag }) {
  const c = useTheme();
  if (tag) return <Text maxFontSizeMultiplier={1} style={[st.tag, { color: c.green }]}>{t.day.tagLetter[tag]}</Text>;
  if (sign === 'night') return <Svg width={10} height={10} viewBox="0 0 10 10"><Path d="M6.4 0.6A4.5 4.5 0 1 0 9.4 6.600A3.800 3.800 0 0 1 6.400 0.600Z" fill={c.night} /></Svg>;
  return <View style={[st.dot, sign === 'rest' && st.rest, { backgroundColor: sign === 'work' ? c.blue : sign === 'rest' ? c.green : 'transparent' }]} />;
}

export interface CellInfo { day: Day | null; tag?: Tag; note?: boolean; payday?: boolean; before?: boolean; after?: boolean }

export function DayCell({ info, top, num, isToday, height, onPress, onHold, label }: { info: CellInfo; top?: string; num: number; isToday: boolean; height: number; onPress?: () => void; onHold?: () => void; label: string }) {
  const c = useTheme();
  const { day, tag, note, payday, before, after } = info;
  const sign = signOf(day);
  const kind = tag ? t.day.tags[tag] : t.kind[sign ?? 'unknown'];
  const body = (
    <>
      {sign === 'rest' && <View style={[st.band, { backgroundColor: c.greenWash }, before ? null : st.bandStart, after ? null : st.bandEnd]} />}
      {isToday && <View style={[st.today, { borderColor: c.text }]} />}
      {top !== undefined && <Text maxFontSizeMultiplier={fontLimit.tight} style={[st.top, { color: c.muted }]}>{top}</Text>}
      <Text maxFontSizeMultiplier={fontLimit.tight} style={[st.num, { color: day || isToday ? c.text : c.muted }]}>{num}</Text>
      <View style={st.mark}><Mark sign={sign} tag={tag} /></View>
      {payday && <Text maxFontSizeMultiplier={1} style={[st.corner, st.payday, { color: c.green }]}>$</Text>}
      {note && <View style={[st.corner, st.note, { backgroundColor: c.text }]} />}
    </>
  );
  const say = [label, kind, payday ? t.notes.paydayTitle : '', note ? t.day.note.toLowerCase() : ''].filter(Boolean).join(', ');
  if (!onPress) return <View style={[st.cell, { height }]} accessible accessibilityLabel={say}>{body}</View>;
  return (
    <Pressable onPress={onPress} onLongPress={onHold} delayLongPress={320} accessibilityRole="button" accessibilityLabel={say}
      accessibilityActions={onHold ? [{ name: 'longpress', label: t.day.note }] : undefined} onAccessibilityAction={onHold}
      style={({ pressed }) => [st.cell, { height, transform: [{ scale: pressed ? 0.92 : 1 }] }]}>{body}</Pressable>
  );
}

const st = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  band: { position: 'absolute', left: 0, right: 0, top: 3, bottom: 3 },
  bandStart: { left: 2, borderTopLeftRadius: radius.inner, borderBottomLeftRadius: radius.inner },
  bandEnd: { right: 2, borderTopRightRadius: radius.inner, borderBottomRightRadius: radius.inner },
  today: { position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderRadius: radius.inner - 2, borderWidth: 1.5 },
  top: { fontFamily: font.textBold, fontSize: type.small.size },
  num: { fontFamily: font.textBold, fontSize: type.body.size + 2 },
  mark: { height: 10, alignItems: 'center', justifyContent: 'center' },
  dot: { width: size.dot, height: size.dot, borderRadius: size.dot / 2 },
  rest: { width: size.dot * 2.6 },
  tag: { fontFamily: font.textHeavy, fontSize: type.caps.size, lineHeight: 11 },
  corner: { position: 'absolute' },
  payday: { top: 6, right: 7, fontFamily: font.textHeavy, fontSize: type.caps.size },
  note: { top: 10, left: 9, width: 4, height: 4, borderRadius: 2 },
});
