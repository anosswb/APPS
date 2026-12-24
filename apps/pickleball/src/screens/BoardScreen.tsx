// The board: prop the phone on the fence or hold it up. Upright for the hand, sideways for the fence: who goes next
// in letters that can be read from the bench, how long until then, and the live score of every court.
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { clock } from '../logic/history';
import { scoreFromRallies } from '../logic/scoring';
import { Game, Session, timeLeft } from '../logic/session';
import { waits } from '../logic/wait';
import { useNow } from '../state/useNow';
import { themed, useTheme } from '../theme/theme';
import { fitText, font, paintOf, radius, size, space, textCap, touch } from '../theme/tokens';
import { Icon } from '../ui/Icon';
import { Text } from '../ui/Text';

export function BoardScreen({ session, onClose }: { session: Session; onClose: () => void }) {
  const s = useS();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const now = useNow(1000);
  const [wide, setWide] = useState(false);
  const wait = waits(session, now);
  const name = (id: string) => (session.players[id]?.name ?? '?').toUpperCase();
  const next = session.queue.slice(0, 4);
  const later = session.queue.slice(4);
  const first = next.length ? wait[next[0]] : undefined;
  const score = (g: Game) => {
    if (!g.rallies.length) return null;
    const sc = scoreFromRallies(g.rallies, session.settings.scoring, g.firstServe);
    return [sc.a, sc.b];
  };
  const time = (g: Game) => {
    const left = timeLeft(g, session.settings, now);
    return left === null ? (g.started ? clock(Math.max(0, now - g.startedAt)) : t.courts.ready) : left <= 0 ? t.courts.time : clock(left);
  };

  const courts = session.courts.map((g, i) => {
    const sc = g ? score(g) : null;
    return (
      <View key={`c${i}`} style={s.court}>
        <View style={[s.courtBox, { backgroundColor: paintOf(i).paint }]}>
          <Text style={s.courtNum} maxFontSizeMultiplier={textCap.fixed}>{i + 1}</Text>
        </View>
        {g ? (
          <View style={{ flex: 1 }}>
            {[g.teamA, g.teamB].map((team, k) => (
              <View key={k} style={s.teamRow}>
                <Text style={[s.team, sc && sc[k] < sc[1 - k] && s.behind]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={textCap.tight}>{team.map(name).join(' & ')}</Text>
                <Text style={[s.teamScore, sc && sc[k] < sc[1 - k] && s.behind]} maxFontSizeMultiplier={textCap.tight}>{sc ? sc[k] : ''}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[s.team, s.behind, { flex: 1 }]}>{t.courts.open.toUpperCase()}</Text>
        )}
        {g ? <Text style={s.time} maxFontSizeMultiplier={textCap.tight}>{time(g)}</Text> : null}
      </View>
    );
  });

  const buttons = (
    <View style={s.buttons}>
      <Pressable onPress={() => setWide(true)} style={[s.btn, { flex: 1.6 }]} accessibilityRole="button">
        <Icon name="rotate" tint={c.text} />
        <Text style={s.btnText} maxFontSizeMultiplier={textCap.title}>{t.board.sideways}</Text>
      </Pressable>
      <Pressable onPress={onClose} style={s.btn} accessibilityRole="button" accessibilityLabel={t.board.close}>
        <Text style={s.btnText} maxFontSizeMultiplier={textCap.title}>{t.board.close}</Text>
        <Icon name="close" tint={c.text} />
      </Pressable>
    </View>
  );

  if (wide) {
    // The app stays upright; the board itself is drawn turned a quarter.
    const W = height;
    const H = width;
    // Four names share the panel: as big as the height allows.
    const big = Math.min(92, (H - 104) / 4 / 1.06);
    return (
      <View style={s.root}>
        <View style={{ position: 'absolute', width: W, height: H, left: (width - W) / 2, top: (height - H) / 2, transform: [{ rotate: '90deg' }], flexDirection: 'row', padding: space.m, paddingLeft: insets.top + space.m, paddingRight: insets.bottom + space.m, gap: space.m }}>
          <View style={[s.panel, { flex: 1.15 }]}>
            <View style={s.panelHead}>
              <Text style={s.panelLabel} maxFontSizeMultiplier={textCap.fixed}>{t.board.next}</Text>
              {first !== undefined ? <Text style={s.panelWait} maxFontSizeMultiplier={textCap.fixed}>{t.courts.mins(first)}</Text> : null}
            </View>
            {next.length === 0 ? <Text style={s.none}>{t.board.nobody}</Text> : null}
            {next.map((id) => (
              <Text key={id} style={[s.huge, fitText(name(id), (W - space.m * 3 - insets.top - insets.bottom) * 0.535 - space.l * 2, 0.54, big)]} numberOfLines={1} maxFontSizeMultiplier={textCap.fixed}>{name(id)}</Text>
            ))}
            {/* The two buttons live in the panel's free corner, so all courts fit beside it. */}
            <View style={s.corner}>
              <Pressable onPress={() => setWide(false)} style={s.cornerBtn} accessibilityRole="button" accessibilityLabel={t.board.upright}>
                <Icon name="rotate" tint={c.solidText} />
              </Pressable>
              <Pressable onPress={onClose} style={s.cornerBtn} accessibilityRole="button" accessibilityLabel={t.board.close}>
                <Icon name="close" tint={c.solidText} />
              </Pressable>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ paddingBottom: space.s }}>
              {courts}
              {later.length ? <Text style={s.laterLine} maxFontSizeMultiplier={textCap.fixed}>{later.map((id, k) => `${k + 5} ${name(id)}`).join('   ')}</Text> : null}
            </ScrollView>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom + space.s }]}>
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }}>
        <View style={s.panel}>
          <View style={s.panelHead}>
            <Text style={s.panelLabel} maxFontSizeMultiplier={textCap.tight}>{t.board.next}</Text>
            {first !== undefined ? <Text style={s.panelWait} maxFontSizeMultiplier={textCap.tight}>{t.courts.mins(first)}</Text> : null}
          </View>
          {next.length === 0 ? <Text style={s.none}>{t.board.nobody}</Text> : null}
          {next.map((id) => (
            <Text key={id} style={[s.huge, fitText(name(id), width - space.l * 4, 0.54, 72)]} maxFontSizeMultiplier={textCap.fixed} numberOfLines={1}>{name(id)}</Text>
          ))}
        </View>
        {later.length ? (
          <View>
            <Text style={s.label} maxFontSizeMultiplier={textCap.title}>{t.board.after}</Text>
            {later.map((id, k) => (
              <View key={id} style={s.laterRow}>
                <Text style={s.laterPos} maxFontSizeMultiplier={textCap.tight}>{k + 5}</Text>
                <Text style={s.later} numberOfLines={1} maxFontSizeMultiplier={textCap.tight}>{name(id)}</Text>
                <Text style={s.laterWait} maxFontSizeMultiplier={textCap.tight}>{wait[id] === undefined ? '' : t.courts.mins(wait[id])}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View>
          <Text style={s.label} maxFontSizeMultiplier={textCap.title}>{t.board.playing}</Text>
          {courts}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: space.l }}>{buttons}</View>
    </View>
  );
}

const useS = themed((c) => ({
  root: { flex: 1, backgroundColor: c.bg, overflow: 'hidden' },
  panel: { backgroundColor: c.solid, borderRadius: radius.xl, padding: space.l, justifyContent: 'center' },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.xs },
  panelLabel: { fontFamily: font.heading, fontSize: 23, color: c.solidMute },
  panelWait: { fontFamily: font.num, fontSize: 22, color: c.solidText },
  huge: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 64, lineHeight: 69, color: c.solidText },
  none: { fontFamily: font.bodyBold, fontSize: size.body + 4, color: c.solidText },
  label: { fontFamily: font.heading, fontSize: 23, letterSpacing: 0.5, color: c.textSoft, marginBottom: space.xs },
  laterRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 48, borderBottomWidth: 1, borderColor: c.hair },
  laterPos: { width: 26, fontFamily: font.figure, fontSize: 26, color: c.mute },
  later: { flex: 1, fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 30, color: c.text },
  laterWait: { fontFamily: font.num, fontSize: 18, color: c.textSoft },
  laterLine: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 24, lineHeight: 30, color: c.textSoft, marginTop: space.s },
  court: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 74, paddingVertical: space.s, borderBottomWidth: 1, borderColor: c.hair },
  courtBox: { width: 50, alignSelf: 'stretch', minHeight: 56, borderRadius: radius.chip, alignItems: 'center', justifyContent: 'center' },
  courtNum: { fontFamily: font.display, fontSize: 38, lineHeight: 42, color: c.line },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  team: { flex: 1, fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 25, lineHeight: 30, color: c.text },
  teamScore: { minWidth: 30, textAlign: 'right', fontFamily: font.figure, fontSize: 31, color: c.text },
  behind: { color: c.mute },
  time: { minWidth: 58, textAlign: 'right', fontFamily: font.num, fontSize: 16, color: c.textSoft },
  corner: { position: 'absolute', right: space.m, bottom: space.m, flexDirection: 'row', gap: space.s },
  cornerBtn: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, borderWidth: 1.5, borderColor: c.solidMute, backgroundColor: c.solid, alignItems: 'center', justifyContent: 'center' },
  buttons: { flexDirection: 'row', gap: space.s },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, minHeight: touch.min, borderRadius: radius.pill, backgroundColor: c.control, borderWidth: 1.5, borderColor: c.controlEdge, paddingHorizontal: space.m },
  btnText: { fontFamily: font.bodyBold, fontSize: size.body, color: c.text },
}));
