/** The month as one picture for the family: work, nights and days off. Never any pay on it. */
import React, { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { monthWeeks } from '../core/dates';
import { dayOn } from '../core/days';
import { statsOf } from '../core/stats';
import { t } from '../i18n/en';
import { canShare, sharePicture } from '../share';
import { planOf, Saved } from '../store';
import { font, onSky, radius, size, space, themes, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { GlassPill } from '../ui/Bits';
import { cellOf } from '../ui/cells';
import { signOf } from '../ui/DayCell';
import { Sheet } from '../ui/Sheet';
import { Text } from '../ui/Text';

const W = 1080, H = 1350, X = 70, CW = (W - 2 * X) / 7, TOP = 400, RH = 132;

export function ShareSheet({ data, y, m, onClose }: { data: Saved; y: number; m: number; onClose: () => void }) {
  const c = useTheme();
  const dark = themes.dark; // the picture always has the night look, it reads best in a chat
  const ref = useRef<Svg>(null);
  const [note, setNote] = useState('');
  const win = useWindowDimensions();
  const w = Math.min(win.width, size.maxContent) - 2 * space.l, k = Math.min(w, (win.height * 0.5 * W) / H);
  const plan = planOf(data);
  const weeks = monthWeeks(y, m);
  const keys = weeks.flat().filter((x): x is string => !!x);
  const stats = statsOf(plan, keys[0], keys[keys.length - 1]);
  const send = () => {
    if (!canShare) return setNote(t.share.noWeb);
    if (!ref.current) return setNote(t.share.failed);
    ref.current.toDataURL((png: string) => {
      sharePicture(`${t.months[m - 1]}-${y}`.toLowerCase(), png.replace(/\s/g, '')).catch((e) => { console.warn('Could not share', e); setNote(t.share.failed); });
    }, { width: W, height: H });
  };
  const legend: [string, 'work' | 'night' | 'rest'][] = [[t.legend.work, 'work'], ...(stats.nights > 0 ? ([[t.legend.night, 'night']] as [string, 'night'][]) : []), [t.legend.rest, 'rest']];
  const mark = (s: string | null, cx: number, cy: number) => (s === 'rest' ? <Rect x={cx - 20} y={cy - 5} width={40} height={10} rx={5} fill={dark.green} /> : s === 'night' ? <G transform={`translate(${cx - 14} ${cy - 14}) scale(2.8)`}><Path d="M6.4 0.6A4.5 4.5 0 1 0 9.4 6.600A3.800 3.800 0 0 1 6.400 0.600Z" fill={dark.night} /></G> : s === 'work' ? <Circle cx={cx} cy={cy} r={9} fill={dark.blue} /> : null);
  return (
    <Sheet title={t.share.title} sub={t.share.sub} onClose={onClose} foot={<GlassPill solid icon="share" label={t.share.btn} onPress={send} />}>
      <View style={[st.frame, { width: k, height: (k * H) / W }]}>
        <Svg ref={ref} width={k} height={(k * H) / W} viewBox={`0 0 ${W} ${H}`}>
          <Defs><LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">{[0, 0.35, 1].map((o, i) => <Stop key={o} offset={o} stopColor={[dark.sky.night[2], dark.sky.night[1], dark.bg][i]} />)}</LinearGradient></Defs>
          <Rect width={W} height={H} fill="url(#bg)" />
          <SvgText x={X + 10} y={170} fontFamily={font.display} fontSize={104} fill={onSky.text}>{t.months[m - 1]}</SvgText>
          <SvgText x={X + 10} y={240} fontFamily={font.textBold} fontSize={44} fill={onSky.rest}>{`${t.share.off(stats.rest)}`}</SvgText>
          <SvgText x={W - X - 10} y={170} textAnchor="end" fontFamily={font.text} fontSize={44} fill={onSky.soft}>{`${y}`}</SvgText>
          {t.daysLetter.map((l, i) => <SvgText key={i} x={X + CW * (i + 0.5)} y={TOP - 30} textAnchor="middle" fontFamily={font.textBold} fontSize={32} fill={dark.muted}>{l}</SvgText>)}
          {weeks.map((week, r) => week.map((key, i) => {
            if (!key) return null;
            const info = cellOf(data, plan, key, true), s = signOf(dayOn(plan, key)), cx = X + CW * (i + 0.5), cy = TOP + RH * r;
            // One band for the whole run, drawn at its first day.
            let run = 0;
            if (s === 'rest' && !info.before) { run = 1; while (i + run < 7 && week[i + run] && signOf(dayOn(plan, week[i + run]!)) === 'rest') run++; }
            return (
              <G key={key}>
                {run > 0 && <Rect x={X + CW * i + 8} y={cy} width={CW * run - 16} height={RH - 12} rx={34} fill={dark.green} fillOpacity={0.22} />}
                <SvgText x={cx} y={cy + 62} textAnchor="middle" fontFamily={font.textBold} fontSize={46} fill={s ? onSky.text : dark.muted}>{`${Number(key.slice(8))}`}</SvgText>
                {info.tag ? <SvgText x={cx} y={cy + 104} textAnchor="middle" fontFamily={font.textHeavy} fontSize={32} fill={onSky.rest}>{t.day.tagLetter[info.tag]}</SvgText> : mark(s, cx, cy + 92)}
              </G>
            );
          }))}
          {legend.map(([label, s], i) => <G key={s}>{mark(s, X + 30 + i * 220, H - 90)}<SvgText x={X + 64 + i * 220} y={H - 77} fontFamily={font.text} fontSize={36} fill={onSky.soft}>{label}</SvgText></G>)}
        </Svg>
      </View>
      {note !== '' && <Text style={[st.note, { color: c.textSoft }]}>{note}</Text>}
    </Sheet>
  );
}

const st = StyleSheet.create({
  frame: { alignSelf: 'center', borderRadius: radius.inner, overflow: 'hidden' },
  note: { fontFamily: font.text, fontSize: type.body.size, textAlign: 'center' },
});
