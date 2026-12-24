// The big scorer. The whole phone is the court: every name stands where the player really stands, the ball sits by
// the server, and a dashed line shows who must return. Tap the half of the team that won the rally.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';
import { t } from '../i18n/en';
import { clock } from '../logic/history';
import { positions } from '../logic/positions';
import { isGamePoint, scoreCall, scoreFromRallies, switchEndsAt, Team } from '../logic/scoring';
import { leader, Session, timeLeft } from '../logic/session';
import { useNow } from '../state/useNow';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Text } from '../ui/Text';
import { useReduceMotion } from '../ui/useReduceMotion';
import { dark, fitText, font, line, motion, paintOf, radius, size, space, textCap, touch } from '../theme/tokens';

/** The scorer looks the same in dark and light mode: a night court on a black canvas. */
const color = { ...dark, ground: '#FFFFFF', ink: '#FFFFFF' };
const native = Platform.OS !== 'web';

interface Props {
  session: Session;
  court: number;
  onRally: (team: Team) => void;
  onUndo: () => void;
  onFirstServe: (team: Team) => void;
  onSwap: (team: Team) => void;
  onFinish: (winner: Team) => void;
  onClose: () => void;
  /** Say the score now. */
  onSay: () => void;
  /** Say it after every rally. */
  calling: boolean;
  setCalling: (on: boolean) => void;
}

export function ScorerScreen({ session, court, onRally, onUndo, onFirstServe, onSwap, onFinish, onClose, onSay, calling, setCalling }: Props) {
  const insets = useSafeAreaInsets();
  const now = useNow(1000);
  // A short phone: a smaller kitchen and score, so both teams stay on screen.
  const short = useWindowDimensions().height < SHORT;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const g = session.courts[court];
  if (!g) return null;
  const rules = session.settings.scoring;
  const sc = scoreFromRallies(g.rallies, rules, g.firstServe);
  const pos = positions(g.rallies, rules, g.firstServe);
  const name = (id: string) => session.players[id]?.name ?? '?';
  const names = (team: Team) => (team === 'A' ? g.teamA : g.teamB).map(name);
  const half = switchEndsAt(rules);
  const prev = g.rallies.length ? scoreFromRallies(g.rallies.slice(0, -1), rules, g.firstServe) : null;
  const justSwitch = prev && Math.max(prev.a, prev.b) < half && Math.max(sc.a, sc.b) === half;
  const fresh = g.rallies.length === 0;
  const left = timeLeft(g, session.settings, now);
  const over = left !== null && left <= 0 && !sc.winner;
  const ahead = leader(g, rules);
  const paint = paintOf(court);
  const kitchen = short ? KITCHEN_SHORT : KITCHEN;

  // The team on top faces down, so their right hand is on the left of the screen.
  const column = (team: Team, onRight: boolean): 0 | 1 => ((team === 'A') === onRight ? 0 : 1);
  const serverCol = column(pos.server.team, pos.server.side === 'right');
  const receiverCol = column(pos.receiver.team, pos.server.side === 'right');

  const side = (team: Team) => {
    const top = team === 'A';
    const serving = pos.server.team === team && !sc.winner;
    return (
      <Pressable
        style={({ pressed }) => [s.half, { backgroundColor: pressed && !sc.winner ? paint.kitchen : paint.paint }, sc.winner && sc.winner !== team && s.lost]}
        onPress={() => onRally(team)}
        disabled={!!sc.winner}
        accessibilityRole="button"
        accessibilityLabel={t.a11y.teamWon(names(team).join(' and '))}
      >
        <View pointerEvents="none" style={[s.kitchen, { height: kitchen, backgroundColor: paint.kitchen }, top ? { bottom: 0 } : { top: 0 }]} />
        {/* The centre line stops for the big number. */}
        <View pointerEvents="none" style={[s.centerLine, { height: 58 }, top ? { top: 0 } : { bottom: 0 }]} />
        <View pointerEvents="none" style={[s.centerLine, { height: short ? 16 : 30 }, top ? { bottom: kitchen } : { top: kitchen }]} />
        {serving ? <View pointerEvents="none" style={[s.serveBox, top ? { top: 0, bottom: kitchen } : { bottom: 0, top: kitchen }, serverCol === 0 ? { left: 0 } : { right: 0 }]} /> : null}
        <View style={[s.inside, top ? { paddingBottom: kitchen } : { paddingTop: kitchen, flexDirection: 'column-reverse' }]}>
          <View style={s.names}>
            {([0, 1] as const).map((mate) => {
              const id = (top ? g.teamA : g.teamB)[mate];
              return <Standing key={id} name={name(id)} col={column(team, pos.right[team] === mate)} width={box.w} serving={serving && pos.server.mate === mate} />;
            })}
          </View>
          <Points value={top ? sc.a : sc.b} short={short} />
          <View style={s.status}>
            {fresh && !serving ? (
              <Pressable onPress={() => onFirstServe(team)} style={s.pill} accessibilityRole="button">
                <Text style={s.pillText} maxFontSizeMultiplier={textCap.tight}>{t.scorer.servesFirst}</Text>
              </Pressable>
            ) : null}
            {fresh ? (
              <Pressable onPress={() => onSwap(team)} style={[s.pill, s.pillGhost]} accessibilityRole="button" accessibilityLabel={t.scorer.swapA11y(names(team).join(' and '))}>
                <Icon name="swap" size={16} tint={color.ink} />
                <Text style={[s.pillText, s.pillGhostText]} maxFontSizeMultiplier={textCap.tight}>{t.scorer.swap}</Text>
              </Pressable>
            ) : null}
            {isGamePoint(sc, team, rules) ? <GamePoint /> : null}
          </View>
        </View>
      </Pressable>
    );
  };

  const x = (col: 0 | 1) => box.w * (col === 0 ? 0.27 : 0.73);
  const topY = 58;
  const down = pos.server.team === 'A';
  return (
    <View style={[s.root, { backgroundColor: paint.out, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={s.bar}>
        <Text style={s.barText} numberOfLines={1} maxFontSizeMultiplier={textCap.tight}>
          {t.scorer.court(court + 1)} · {t.scorer.to(rules.target)}
        </Text>
        {over && ahead ? (
          <Pressable onPress={() => onFinish(ahead)} style={s.timeUp} accessibilityRole="button">
            <Text style={s.timeUpText} maxFontSizeMultiplier={textCap.tight}>{t.scorer.timeUp}</Text>
          </Pressable>
        ) : (
          <Text style={[s.barClock, left !== null && left < 60_000 && { color: color.ball }]} maxFontSizeMultiplier={textCap.tight}>
            {over ? t.scorer.timeTie : left !== null ? clock(left) : g.started ? clock(Math.max(0, now - g.startedAt)) : ''}
          </Text>
        )}
      </View>
      <View style={s.court} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {side('A')}
        <View style={s.band} />
        {side('B')}
        {/* Where this serve goes: from the server to the player who must return it. */}
        {box.w > 0 && !sc.winner ? (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width={box.w} height={box.h}>
              <Line x1={x(serverCol)} y1={down ? topY : box.h - topY} x2={x(receiverCol)} y2={down ? box.h - topY : topY} stroke={color.ball} strokeOpacity={0.9} strokeWidth={2.5} strokeDasharray="2 11" strokeLinecap="round" />
            </Svg>
          </View>
        ) : null}
        <View pointerEvents="box-none" style={s.callWrap}>
          <Pressable onPress={onSay} style={s.call} accessibilityRole="button" accessibilityLabel={t.scorer.say}>
            <Text style={s.callText} maxFontSizeMultiplier={textCap.tight}>{sc.winner ? `${sc.a}–${sc.b}` : scoreCall(sc, rules)}</Text>
            <Text style={s.hint} numberOfLines={1} maxFontSizeMultiplier={textCap.tight}>
              {sc.winner ? t.scorer.final : justSwitch ? t.scorer.switchEnds.toUpperCase() : fresh ? t.scorer.tapHint : t.scorer.serves(name((down ? g.teamA : g.teamB)[pos.server.mate]), pos.server.side)}
            </Text>
          </Pressable>
        </View>
      </View>
      <Rallies rallies={g.rallies} />
      <View style={s.bottom}>
        <Pressable onPress={onUndo} disabled={fresh} style={[s.bottomBtn, fresh && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={t.scorer.undo}>
          <Icon name="undo" tint={color.ground} />
          <Text style={s.bottomText} maxFontSizeMultiplier={textCap.tight}>{t.scorer.undo}</Text>
        </Pressable>
        <Pressable onPress={() => setCalling(!calling)} style={[s.voice, calling && s.voiceOn]} accessibilityRole="switch" accessibilityState={{ checked: calling }} accessibilityLabel={t.settings.callScore}>
          <Icon name="speaker" tint={calling ? color.solidText : color.ground} />
        </Pressable>
        <Pressable onPress={onClose} style={[s.bottomBtn, { justifyContent: 'flex-end' }]} accessibilityRole="button" accessibilityLabel={t.a11y.close}>
          <Text style={s.bottomText} maxFontSizeMultiplier={textCap.tight}>{t.scorer.close}</Text>
          <Icon name="close" tint={color.ground} />
        </Pressable>
      </View>
      {sc.winner ? (
        <WinSheet>
          <Text style={s.winText}>{t.scorer.wins(names(sc.winner).join(' & '), Math.max(sc.a, sc.b), Math.min(sc.a, sc.b))}</Text>
          <View style={s.row}>
            <Button label={t.scorer.undo} onPress={onUndo} style={{ flex: 1 }} />
            <Button label={t.scorer.nextGame} kind="go" onPress={() => onFinish(sc.winner!)} style={{ flex: 1.3 }} />
          </View>
        </WinSheet>
      ) : null}
    </View>
  );
}

/** A player on their spot. When partners change sides, the two names slide past each other. */
function Standing({ name, col, width, serving }: { name: string; col: 0 | 1; width: number; serving: boolean }) {
  const reduce = useReduceMotion();
  const at = useRef(new Animated.Value(col)).current;
  useEffect(() => {
    if (reduce) at.setValue(col);
    else Animated.timing(at, { toValue: col, duration: motion.slide + 60, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }).start();
  }, [col, reduce, at]);
  return (
    <Animated.View style={[s.standing, { transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [0, (width - line.court * 2) / 2] }) }] }]}>
      {serving ? <Icon name="ball" size={26} /> : null}
      <Text style={[s.name, !serving && s.nameQuiet, width > 0 && fitText(name, width / 2 - 24 - (serving ? 36 : 0), 0.58, size.name + 9)]} numberOfLines={1} maxFontSizeMultiplier={textCap.fixed}>
        {name.toUpperCase()}
      </Text>
    </Animated.View>
  );
}

/** The giant number jumps a little when it changes. */
function Points({ value, short }: { value: number; short: boolean }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(1)).current;
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    if (reduce) return;
    pop.setValue(1.22);
    Animated.spring(pop, { toValue: 1, damping: 9, stiffness: 240, useNativeDriver: native }).start();
  }, [value, reduce, pop]);
  return (
    <Animated.View style={{ transform: [{ scale: pop }] }} accessibilityLiveRegion="polite">
      <Text style={[s.points, short && s.pointsShort]} maxFontSizeMultiplier={textCap.fixed}>{value}</Text>
    </Animated.View>
  );
}

/** The story of the game: one mark per rally, up for the team on top, down for the team below. */
function Rallies({ rallies }: { rallies: Team[] }) {
  const shown = rallies.slice(-34);
  return (
    <View style={s.rallies} accessible={false}>
      <View style={s.ralliesMid} />
      {shown.map((r, i) => (
        <View key={rallies.length - shown.length + i} style={[s.tick, r === 'A' ? s.tickUp : s.tickDown, i === shown.length - 1 && { backgroundColor: color.ball }]} />
      ))}
    </View>
  );
}

/** "GAME POINT": pops in, then keeps breathing until the point is played. */
function GamePoint() {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return;
    const run = Animated.sequence([
      Animated.spring(v, { toValue: 1, damping: 8, stiffness: 220, useNativeDriver: native }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1.08, duration: motion.hotPulse, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
          Animated.timing(v, { toValue: 1, duration: motion.hotPulse, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
        ]),
      ),
    ]);
    run.start();
    return () => run.stop();
  }, [reduce, v]);
  return <Animated.Text maxFontSizeMultiplier={textCap.tight} style={[s.gp, { transform: [{ scale: v }] }]}>{t.scorer.gamePoint.toUpperCase()}</Animated.Text>;
}

/** The result sheet springs up from the bottom when the winning point is scored. */
function WinSheet({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const y = useRef(new Animated.Value(reduce ? 0 : 260)).current;
  useEffect(() => {
    if (reduce) return;
    Animated.spring(y, { toValue: 0, damping: 15, stiffness: 150, useNativeDriver: native }).start();
  }, [reduce, y]);
  return <Animated.View style={[s.winBox, { transform: [{ translateY: y }] }]}>{children}</Animated.View>;
}

const KITCHEN = 62;
const KITCHEN_SHORT = 44;
const SHORT = 700;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: space.l },
  barText: { flexShrink: 1, fontFamily: font.heading, fontSize: 28, color: color.line, textTransform: 'uppercase' },
  barClock: { fontFamily: font.num, fontSize: size.body + 1, color: color.text, fontVariant: ['tabular-nums'] },
  timeUp: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.l, borderRadius: radius.pill, backgroundColor: color.ball },
  timeUpText: { fontFamily: font.bodyBold, fontSize: size.small + 1, color: color.ballInk },
  court: { flex: 1, marginHorizontal: space.s },
  half: { flex: 1, overflow: 'hidden', borderWidth: line.court, borderColor: color.paint },
  lost: { opacity: 0.45 },
  kitchen: { position: 'absolute', left: 0, right: 0, borderColor: color.paint, borderTopWidth: 2, borderBottomWidth: 2 },
  centerLine: { position: 'absolute', left: '50%', width: 2, marginLeft: -1, backgroundColor: color.line },
  serveBox: { position: 'absolute', width: '50%', backgroundColor: 'rgba(255,255,255,0.13)' },
  inside: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  names: { alignSelf: 'stretch', height: 54 },
  standing: { position: 'absolute', left: 0, top: 0, width: '50%', height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space.s },
  name: { flexShrink: 1, fontFamily: font.name, textTransform: 'uppercase', fontSize: size.name + 7, color: color.line, letterSpacing: 0.6 },
  nameQuiet: { color: color.onPaint },
  points: { fontFamily: font.display, fontSize: size.scoreGiant, lineHeight: size.scoreGiant * 1.02, color: color.paint, includeFontPadding: false, paddingHorizontal: space.s },
  pointsShort: { fontSize: size.scoreShort, lineHeight: size.scoreShort * 1.02 },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, minHeight: 46 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.solid, paddingHorizontal: space.m + 2, minHeight: 40, borderRadius: radius.pill },
  pillText: { fontFamily: font.bodyBold, fontSize: size.small, color: color.solidText },
  pillGhost: { backgroundColor: 'rgba(0,0,0,0.30)', borderWidth: 1.5, borderColor: color.line },
  pillGhostText: { color: color.ink },
  gp: { fontFamily: font.label, fontSize: size.body + 6, letterSpacing: 0.6, borderRadius: radius.box, color: color.ballInk, backgroundColor: color.ball, paddingHorizontal: space.s, paddingVertical: 2, overflow: 'hidden' },
  // The net: black with white tape, and the score call sits on it.
  band: { height: 10, backgroundColor: color.net, borderTopWidth: 2, borderBottomWidth: 2, borderColor: color.paint, marginHorizontal: -space.s },
  callWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  call: { minWidth: 190, maxWidth: '86%', alignItems: 'center', paddingHorizontal: space.xl, paddingVertical: 6, borderRadius: radius.glass, backgroundColor: color.net, borderWidth: 2, borderColor: color.paint },
  callText: { fontFamily: font.num, fontSize: size.call, color: color.paint, letterSpacing: 1.5, lineHeight: size.call + 4 },
  hint: { fontFamily: font.bodyBold, fontSize: size.small, color: color.textSoft },
  rallies: { height: 34, marginHorizontal: space.l, marginTop: space.s, flexDirection: 'row', alignItems: 'center', gap: 4, overflow: 'hidden' },
  ralliesMid: { position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: 'rgba(255,255,255,0.35)' },
  tick: { width: 6, height: 13, borderRadius: 3, backgroundColor: color.ink },
  tickUp: { marginBottom: 16 },
  tickDown: { marginTop: 16, opacity: 0.55 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.s },
  bottomBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: touch.big, paddingHorizontal: space.m },
  bottomText: { fontFamily: font.bodyBold, fontSize: size.body + 1, color: color.ground },
  voice: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: color.line },
  voiceOn: { backgroundColor: color.solid, borderColor: color.solid },
  winBox: {  position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.sheet, padding: space.l, paddingTop: space.l + 3, paddingBottom: space.xxl, gap: space.m, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, overflow: 'hidden' },
  winText: { fontFamily: font.heading, fontSize: 26, lineHeight: 34, color: color.ink },
  row: { flexDirection: 'row', gap: space.s },
});
