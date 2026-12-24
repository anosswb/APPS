// The signature: a game is a painted court seen from above, in that court's own colour, with the four names standing
// where the players stand and the score painted on each side like a jersey number.
// Two moments, each once per game, never when the phone asks for reduced motion:
// 1. Four players go on court: the court swings up into place, a shine sweeps across, the names pop in one by one.
// 2. Start game: a serve flies over the net and the court gives a small bump.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { dark as color, fitText, font, motion, paintOf, size, sweep, textCap } from '../theme/tokens';
import { Text } from './Text';
import { useReduceMotion } from './useReduceMotion';

interface Props {
  /** Names on the left half, [top, bottom]. */
  left: readonly string[];
  right: readonly string[];
  /** Court number from 0: picks the paint. */
  court?: number;
  /** Painted on each half when the game is scored. */
  score?: [number, number];
  /** Where the server stands: the ball sits by that name. */
  serve?: { half: 'left' | 'right'; row: 0 | 1 };
  height?: number;
  dim?: boolean;
  /** Draw the surround too (off when the court sits in a card of its own colour). */
  framed?: boolean;
  /** The game id. A new id plays the opening once. */
  introKey?: string;
  /** Set when Start game is tapped. A new key plays the serve once. */
  startKey?: string;
}

const native = Platform.OS !== 'web';
const played = new Set<string>();
const served = new Set<string>();

export function CourtSurface({ left, right, court = 0, score, serve, height = 122, dim = false, framed = true, introKey, startKey }: Props) {
  const reduce = useReduceMotion();
  const paint = paintOf(court);
  const fresh = !!introKey && !played.has(introKey);
  const land = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const ball = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const shine = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const names = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const bump = useRef(new Animated.Value(!!startKey && !served.has(startKey) ? 0 : 1)).current;
  const [w, setW] = useState(0);

  useEffect(() => {
    if (!introKey || played.has(introKey)) return;
    played.add(introKey);
    if (reduce) {
      [land, ball, shine, names].forEach((v) => v.setValue(1));
      return;
    }
    [land, shine, names].forEach((v) => v.setValue(0));
    Animated.sequence([
      Animated.timing(land, { toValue: 1, duration: motion.courtIn, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.parallel([
        Animated.timing(shine, { toValue: 1, duration: motion.sweep, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
        Animated.timing(names, { toValue: 1, duration: motion.namesIn, easing: Easing.linear, useNativeDriver: native }),
      ]),
    ]).start();
  }, [introKey, reduce, land, ball, shine, names]);

  // The serve: when Start game is tapped.
  useEffect(() => {
    if (!startKey || served.has(startKey)) return;
    served.add(startKey);
    if (reduce) {
      [ball, bump].forEach((v) => v.setValue(1));
      return;
    }
    [ball, bump].forEach((v) => v.setValue(0));
    Animated.parallel([
      Animated.timing(ball, { toValue: 1, duration: motion.ballFlight, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      Animated.sequence([Animated.delay(motion.ballFlight * 0.85), Animated.spring(bump, { toValue: 1, damping: 7, stiffness: 260, useNativeDriver: native })]),
    ]).start();
  }, [startKey, reduce, ball, bump]);

  const courtStyle = {
    opacity: land.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }),
    transform: [
      { perspective: 650 },
      { rotateX: land.interpolate({ inputRange: [0, 1], outputRange: ['58deg', '0deg'] }) },
      { scale: Animated.multiply(land.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }), bump.interpolate({ inputRange: [0, 1], outputRange: [1.035, 1] })) },
    ],
  };
  /** Name k of 4 pops in its own slice of the names timeline: up, a little bigger, then settles. */
  const nameStyle = (k: number) => {
    const a = k * 0.18;
    const p = names.interpolate({ inputRange: [0, a, a + 0.46, 1], outputRange: [0, 0, 1, 1], extrapolate: 'clamp' });
    return {
      opacity: p.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { scale: p.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.6, 1.12, 1] }) }],
    };
  };
  const ballX = ball.interpolate({ inputRange: [0, 1], outputRange: [w * 0.12, w * 0.84] });
  const ballStyle = {
    opacity: ball.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateX: ballX },
      { translateY: ball.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -46, 0] }) },
      { scale: ball.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.5, 1] }) },
    ],
  };
  const shadowStyle = {
    opacity: ball.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 0.35, 0.35, 0] }),
    transform: [{ translateX: ballX }, { scaleX: ball.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.55, 1] }) }],
  };
  const shineStyle = {
    opacity: shine.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }),
    transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-120, w + 40] }) }, { rotate: '18deg' }],
  };
  /** Room for a name on one half: the court without its two kitchens, the net and the lines. */
  const room = (w - (framed ? 24 : 0) - 58) / 2 - 14;
  const half = (which: 'left' | 'right') => {
    const list = which === 'left' ? left : right;
    const first = which === 'left' ? 0 : 2;
    return (
      <View style={s.half}>
        {/* One word alone on a half: no line through it. */}
        {list.length === 1 ? null : <View style={s.center} />}
        {score ? (
          <View style={s.scoreBox} pointerEvents="none">
            <Text style={[s.score, { backgroundColor: paint.paint }]} maxFontSizeMultiplier={textCap.fixed}>{score[which === 'left' ? 0 : 1]}</Text>
          </View>
        ) : null}
        <View style={s.names}>
          {list.map((n, i) => (
            <Animated.View key={`${n}-${i}`} style={[s.spot, score && (i === 0 ? s.spotTop : s.spotBottom), nameStyle(first + i)]}>
              {serve?.half === which && serve.row === i ? <View style={[s.serveBall, i === 0 ? { marginTop: 8 } : { marginBottom: 8 }]} /> : null}
              <Text maxFontSizeMultiplier={textCap.fixed} style={[s.name, w > 0 && fitText(n, room - (serve?.half === which && serve.row === i ? 20 : 0), 0.56, size.name + 2)]} numberOfLines={1}>
                {n.toUpperCase()}
              </Text>
            </Animated.View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={[framed && [s.frame, { backgroundColor: paint.out }], dim && s.dim]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={[s.court, { height, backgroundColor: paint.paint }, courtStyle]}>
        {half('left')}
        <View style={[s.kitchen, s.kitchenL, { backgroundColor: paint.kitchen }]} />
        <View style={s.netWrap}>
          <View style={s.net} />
        </View>
        <View style={[s.kitchen, s.kitchenR, { backgroundColor: paint.kitchen }]} />
        {half('right')}
        {w > 0 && introKey ? (
          <View pointerEvents="none" style={s.clip}>
            <Animated.View style={[s.shine, { height: height + 60 }, shineStyle]}>
              <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 10 10">
                <Defs>
                  <LinearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor={color.paint} stopOpacity={0} />
                    <Stop offset="0.5" stopColor={color.paint} stopOpacity={sweep} />
                    <Stop offset="1" stopColor={color.paint} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="10" height="10" fill="url(#sweep)" />
              </Svg>
            </Animated.View>
          </View>
        ) : null}
      </Animated.View>
      {w > 0 && startKey ? (
        <>
          <Animated.View pointerEvents="none" style={[s.ballShadow, { top: height / 2 + 14 }, shadowStyle]} />
          <Animated.View pointerEvents="none" style={[s.ball, { top: height / 2 }, ballStyle]} />
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { padding: 12, borderRadius: 16 },
  dim: { opacity: 0.55 },
  court: { flexDirection: 'row', alignItems: 'stretch', borderWidth: 2.5, borderColor: color.line },
  half: { flex: 1 },
  names: { flex: 1, paddingHorizontal: 4 },
  center: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: -1, height: 2, backgroundColor: color.line },
  scoreBox: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  score: { fontFamily: font.display, fontSize: 74, lineHeight: 74, color: color.line, paddingHorizontal: 10, includeFontPadding: false },
  spot: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  spotTop: { alignItems: 'flex-start', paddingTop: 4 },
  spotBottom: { alignItems: 'flex-end', paddingBottom: 4 },
  serveBall: { width: 14, height: 14, borderRadius: 7, backgroundColor: color.ball },
  name: { flexShrink: 1, fontFamily: font.name, textTransform: 'uppercase', fontSize: size.name, lineHeight: size.name + 4, color: color.line, letterSpacing: 0.6 },
  kitchen: { width: 24 },
  kitchenL: { borderLeftWidth: 2, borderColor: color.line },
  kitchenR: { borderRightWidth: 2, borderColor: color.line },
  netWrap: { width: 5, marginVertical: -9 },
  net: { flex: 1, width: 5, borderRadius: 3, backgroundColor: color.net },
  clip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  shine: { position: 'absolute', top: -30, left: 0, width: 90 },
  ball: { position: 'absolute', left: 0, width: 18, height: 18, marginLeft: -9, borderRadius: 9, backgroundColor: color.ball, borderWidth: 1.5, borderColor: color.ballInk },
  ballShadow: { position: 'absolute', left: 0, width: 18, height: 6, marginLeft: -9, borderRadius: 4, backgroundColor: color.net },
});
