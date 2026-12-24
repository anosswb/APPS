// The end of the day, one moment per page: how long you played, who won most, the best pair, the closest game, the
// comeback. Tap to go on, tap the left edge to go back. The last page shares the day with the group.
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import type { AwardId } from '../logic/achievements';
import { duration, hoursMinutes, SessionRecord, sessionLength } from '../logic/history';
import { recap } from '../logic/recap';
import type { PostMeta } from '../state/storage';
import { ThemeProvider } from '../theme/theme';
import { dark, fitText, font, motion, paintOf, radius, size, space, textCap, touch } from '../theme/tokens';
import { Button } from '../ui/Button';
import { CourtSurface } from '../ui/CourtSurface';
import { Icon } from '../ui/Icon';
import { PostCard } from '../ui/PostCard';
import { shareCardImage } from '../ui/ShareCard';
import { Text } from '../ui/Text';
import { useReduceMotion } from '../ui/useReduceMotion';

/** Like the scorer, the recap is always the night look: it is a show, and it matches the shared picture. */
const c = dark;
const native = Platform.OS !== 'web';

interface Page {
  kicker: string;
  /** Big lines: names in the condensed face, numbers in the wide one. */
  names?: string[];
  number?: string;
  sub: string;
  art?: React.ReactNode;
}

interface Props {
  record: SessionRecord;
  meta: PostMeta | undefined;
  awards: AwardId[];
  onClose: () => void;
}

export function RecapScreen({ record, meta, awards, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // The last page shows the picture that will be sent, as large as the screen allows.
  const k = Math.max(0.36, Math.min(0.8, (height - insets.top - insets.bottom - 350) / 640));
  const [at, setAt] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const both = (n: readonly string[]) => n.join(' & ');

  const pages = useMemo<Page[]>(() => {
    const r = recap(record);
    const list: Page[] = [
      { kicker: t.recap.day, number: hoursMinutes(sessionLength(record)), sub: t.recap.playedSub(record.games.length, record.players.length), art: <Skyline record={record} /> },
    ];
    if (r.top) list.push({ kicker: t.recap.top, names: [r.top.name], sub: t.recap.topSub(r.top.wins, r.top.games), art: <Balls count={r.top.wins} /> });
    if (r.pair) list.push({ kicker: t.recap.pair, names: r.pair.names, sub: t.recap.pairSub(r.pair.wins), art: <Match left={r.pair.names} right={[]} court={2} /> });
    if (r.comeback) list.push({ kicker: t.recap.comeback, number: `${r.comeback.score[0]}–${r.comeback.score[1]}`, sub: t.recap.comebackSub(r.comeback.maxDeficit, both(r.comeback.winners)), art: <Match left={r.comeback.winners} right={r.comeback.losers} court={list.length} /> });
    if (r.closest && r.closest !== r.comeback) list.push({ kicker: t.recap.closest, number: `${r.closest.score[0]}–${r.closest.score[1]}`, sub: t.recap.beat(both(r.closest.winners), both(r.closest.losers)), art: <Match left={r.closest.winners} right={r.closest.losers} court={list.length} /> });
    if (r.social && r.social.name !== r.top?.name) list.push({ kicker: t.recap.social, names: [r.social.name], sub: t.recap.socialSub(r.social.partners), art: <Balls count={r.social.partners} /> });
    else if (r.iron && r.iron.name !== r.top?.name) list.push({ kicker: t.recap.iron, names: [r.iron.name], sub: t.recap.ironSub(r.iron.games), art: <Balls count={r.iron.games} /> });
    return list;
  }, [record]);
  const last = at >= pages.length;

  useEffect(() => {
    if (!sharing) return;
    const id = setTimeout(() => {
      shareCardImage(card)
        .then(() => setNote(null))
        .catch((e) => {
          console.warn(`[share] ${String(e)}`);
          setNote(Platform.OS === 'web' ? t.history.shareWeb : t.history.shareFailed);
        })
        .finally(() => setSharing(false));
    }, 250);
    return () => clearTimeout(id);
  }, [sharing]);

  const p = pages[Math.min(at, pages.length - 1)];
  return (
    <ThemeProvider palette={dark}>
      <View style={[s.root, { backgroundColor: paintOf(at).paint, paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.m }]}>
        <View style={s.progress}>
          {[...pages, null].map((_, i) => (
            <View key={i} style={[s.bar, i <= at && s.barOn]} />
          ))}
        </View>
        <View style={s.top}>
          <Text style={s.brand} maxFontSizeMultiplier={textCap.tight}>{t.appName.toUpperCase()}</Text>
          <Pressable onPress={onClose} style={s.close} accessibilityRole="button" accessibilityLabel={t.recap.close}>
            <Icon name="close" tint={c.text} />
          </Pressable>
        </View>

        {!last ? (
          <View style={{ flex: 1 }}>
            <Rise key={at} style={s.page}>
              <Text style={s.kicker} maxFontSizeMultiplier={textCap.tight}>{p.kicker}</Text>
              {p.names?.map((n) => (
                // The jersey face is about half an em wide per letter.
                <Text key={n} style={[s.names, fitText(n, width - space.xl * 2, 0.55, 150)]} numberOfLines={1} maxFontSizeMultiplier={textCap.fixed}>{n.toUpperCase()}</Text>
              ))}
              {p.number ? <Text style={[s.number, fitText(p.number, width - space.xl * 2, /[a-z]/.test(p.number) ? 0.6 : 0.47, 190)]} numberOfLines={1} maxFontSizeMultiplier={textCap.fixed}>{p.number}</Text> : null}
              <Text style={s.sub} maxFontSizeMultiplier={textCap.title}>{p.sub}</Text>
              <View style={s.art}>{p.art}</View>
            </Rise>
            <View style={s.taps}>
              <Pressable style={{ width: '32%' }} onPress={() => setAt(Math.max(0, at - 1))} accessibilityLabel={t.sheet.back} accessibilityRole="button" />
              <Pressable style={{ flex: 1 }} onPress={() => setAt(at + 1)} accessibilityLabel={t.recap.next} accessibilityRole="button" />
            </View>
          </View>
        ) : (
          <Rise key="end" style={s.page}>
            <Text style={s.endTitle} numberOfLines={1} maxFontSizeMultiplier={textCap.fixed}>{t.recap.end}</Text>
            <Text style={s.sub} maxFontSizeMultiplier={textCap.fixed}>{t.recap.endSub}</Text>
            <View style={[s.preview, { width: 360 * k, height: 640 * k }]} pointerEvents="none">
              <View style={{ width: 360, height: 640, transformOrigin: 'top left', transform: [{ scale: k }] }}>
                <PostCard record={record} meta={meta} awards={awards} forShare />
              </View>
            </View>
            <View style={{ flex: 1 }} />
            {note ? <Text style={[s.sub, { textAlign: 'center' }]}>{note}</Text> : null}
            <Button label={t.recap.share} kind="go" onPress={() => { setNote(t.history.sharing); setSharing(true); }} />
            <Button label={t.recap.done} kind="paint" onPress={onClose} style={{ marginTop: space.s }} />
          </Rise>
        )}
        {sharing ? (
          <View style={s.offscreen} pointerEvents="none">
            <View ref={card} collapsable={false}>
              <PostCard record={record} meta={meta} awards={awards} forShare />
            </View>
          </View>
        ) : null}
      </View>
    </ThemeProvider>
  );
}

function Rise({ children, style }: { children: React.ReactNode; style: object }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (!reduce) Animated.timing(v, { toValue: 1, duration: motion.courtIn, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [reduce, v]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }] }]}>{children}</Animated.View>;
}

/** Every game of the day as a bar, as tall as it was long. The longest one is ball yellow. */
function Skyline({ record }: { record: SessionRecord }) {
  const len = record.games.slice(-24).map(duration);
  const max = Math.max(1, ...len);
  return (
    <View style={s.skyline}>
      {len.map((ms, i) => (
        <View key={i} style={[s.tower, { height: `${Math.max(8, (ms / max) * 100)}%` }, ms === max && { backgroundColor: c.ball }]} />
      ))}
    </View>
  );
}

function Balls({ count }: { count: number }) {
  return (
    <View style={s.balls}>
      {Array.from({ length: Math.min(count, 15) }, (_, i) => (
        <Icon key={i} name="ball" size={count > 8 ? 38 : 50} />
      ))}
    </View>
  );
}

function Match({ left, right, court }: { left: readonly string[]; right: readonly string[]; court: number }) {
  return <CourtSurface left={left} right={right} court={court} framed={false} height={170} />;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg, overflow: 'hidden' },
  progress: { flexDirection: 'row', gap: 5, paddingHorizontal: space.l },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.30)' },
  barOn: { backgroundColor: c.text },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: space.xl, paddingRight: space.s, zIndex: 2 },
  brand: { fontFamily: font.heading, fontSize: 20, letterSpacing: 1, color: c.text },
  close: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  page: { flex: 1, paddingHorizontal: space.xl, paddingTop: space.xl },
  kicker: { fontFamily: font.heading, fontSize: 26, color: c.ball, marginBottom: space.s },
  names: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, color: c.text },
  number: { fontFamily: font.display, color: c.text },
  sub: { fontFamily: font.bodyBold, fontSize: 20, lineHeight: 28, color: c.line, marginTop: space.s },
  art: { flex: 1, justifyContent: 'flex-end', paddingBottom: space.xl },
  taps: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row' },
  skyline: { height: 220, flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  tower: { flex: 1, maxWidth: 34, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: 'rgba(255,255,255,0.40)' },
  balls: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  endTitle: { fontFamily: font.display, fontSize: 40, lineHeight: 44, color: c.text },
  preview: { alignSelf: 'center', marginTop: space.l, borderRadius: radius.glass, overflow: 'hidden', borderWidth: 3, borderColor: c.line },
  offscreen: { position: 'absolute', left: -2000, top: 0, width: 360 },
});
