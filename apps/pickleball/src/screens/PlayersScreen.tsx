import { Pressable, ScrollView, View } from 'react-native';
import { t } from '../i18n/en';
import type { Group } from '../logic/groups';
import { whySitting } from '../logic/why';
import { useNow } from '../state/useNow';
import { Groups } from '../ui/Groups';
import { Text } from '../ui/Text';
import { whyText } from '../ui/whyText';
import { checkIn, checkOut, moveUp, Player, removePlayer, Session } from '../logic/session';
import { Heading, Label } from '../ui/Bits';
import { Glass } from '../ui/Glass';
import { Header } from '../ui/Header';
import { Icon } from '../ui/Icon';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, TAB_SPACE, textCap } from '../theme/tokens';

interface Props {
  session: Session;
  act: (change: (s: Session, now: number) => Session) => void;
  groups: Group[];
  setGroups: (change: (g: Group[]) => Group[]) => void;
}

export function PlayersScreen({ session, act, groups, setGroups }: Props) {
  const s = useS();
  const now = useNow(30000);
  const why = (id: string) => {
    const w = whySitting(session, id);
    return w ? whyText(w, now) : undefined;
  };
  const saved = <Groups session={session} act={act} groups={groups} setGroups={setGroups} />;
  const all = Object.values(session.players);
  const waiting = session.queue.map((id) => session.players[id]).filter(Boolean);
  const playing = all.filter((p) => p.status === 'playing');
  const resting = all.filter((p) => p.status === 'resting').sort((a, b) => a.name.localeCompare(b.name));
  const courtOf = (id: string) => session.courts.findIndex((g) => g && [...g.teamA, ...g.teamB].includes(id)) + 1;

  return (
    <View style={{ flex: 1 }}>
      <Header title={t.players.title} sub={t.players.sub(all.length)} />
      <ScrollView contentContainerStyle={s.scroll}>
        {all.length === 0 ? <Text style={s.empty}>{t.players.empty}</Text> : null}
        {all.length === 0 && groups.length ? saved : null}
        {waiting.length ? <Heading title={t.players.waiting} /> : null}
        {waiting.length ? (
          <Glass style={s.group}>
            {waiting.map((p, i) => (
              <Row key={p.id} p={p} first={i === 0} meta={`${t.players.inLine(i + 1)} · ${t.players.games(p.games, p.wins)}`} why={why(p.id)}>
                {i > 0 ? (
                  <Pressable onPress={() => act((s2) => moveUp(s2, p.id))} style={s.upBtn} accessibilityRole="button" accessibilityLabel={`${t.players.up}: ${p.name}`}>
                    <Icon name="up" size={18} />
                  </Pressable>
                ) : null}
                <Small label={t.players.sitOut} onPress={() => act((s2) => checkOut(s2, p.id))} />
              </Row>
            ))}
          </Glass>
        ) : null}

        {playing.length ? <Heading title={t.players.playing} /> : null}
        {playing.length ? (
          <Glass style={s.group}>
            {playing.map((p, i) => (
              <Row key={p.id} p={p} first={i === 0} meta={`${t.players.onCourt(courtOf(p.id))} · ${t.players.games(p.games, p.wins)}`}>
                {p.leaving ? <Small label={t.players.stay} onPress={() => act((s2, now) => checkIn(s2, p.id, now))} /> : <Small label={t.players.leave} onPress={() => act((s2) => checkOut(s2, p.id))} />}
              </Row>
            ))}
          </Glass>
        ) : null}

        <Heading title={t.players.resting} />
        {resting.length === 0 ? <Text style={s.help}>{t.players.emptyResting}</Text> : null}
        {resting.length ? (
          <Glass style={s.group}>
            {resting.map((p, i) => (
              <Row key={p.id} p={p} first={i === 0} meta={t.players.games(p.games, p.wins)} faded>
                <Small label={t.players.remove} onPress={() => act((s2) => removePlayer(s2, p.id))} quiet />
                <Small label={t.players.backIn} onPress={() => act((s2, now) => checkIn(s2, p.id, now))} strong />
              </Row>
            ))}
          </Glass>
        ) : null}
        {all.length ? saved : null}
      </ScrollView>
    </View>
  );
}

function Row({ p, meta, why, children, faded, first }: { p: Player; meta: string; why?: string; children: React.ReactNode; faded?: boolean; first: boolean }) {
  const s = useS();
  return (
    <View style={[s.row, !first && s.rowBorder]}>
      {/* The buttons drop under the name when there is no room beside it (narrow phone, large font). */}
      <View style={s.top}>
        <View style={s.info}>
          <Text style={[s.name, faded && s.faded]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={textCap.title}>{p.name.toUpperCase()}</Text>
          <Text style={s.meta}>{meta}</Text>
        </View>
        <View style={s.actions}>{children}</View>
      </View>
      {why ? <Text style={s.why}>{why}</Text> : null}
    </View>
  );
}

function Small({ label, onPress, strong, quiet }: { label: string; onPress: () => void; strong?: boolean; quiet?: boolean }) {
  const s = useS();
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.small, strong && s.smallStrong, quiet && s.smallQuiet, pressed && { opacity: 0.7 }]}>
      <Text maxFontSizeMultiplier={textCap.title} style={[s.smallText, strong && { color: c.accentText }, quiet && { color: c.stop }]}>{label}</Text>
    </Pressable>
  );
}

const useS = themed((c) => ({
  scroll: { paddingHorizontal: space.l, paddingBottom: TAB_SPACE + space.xl },
  label: { marginTop: space.l, marginBottom: space.s, marginLeft: 4 },
  empty: { fontFamily: font.body, fontSize: size.body, color: c.textSoft, marginTop: space.l },
  help: { fontFamily: font.body, fontSize: size.body, lineHeight: 22, color: c.mute, marginLeft: 4 },
  group: { paddingHorizontal: space.l },
  row: { justifyContent: 'center', minHeight: 66, paddingVertical: space.s },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  info: { flexGrow: 1, flexShrink: 1, flexBasis: 140 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginLeft: 'auto' },
  rowBorder: { borderTopWidth: 1, borderColor: c.hair },
  name: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 3, fontSize: size.name, color: c.text },
  faded: { color: c.mute },
  meta: { fontFamily: font.body, fontSize: 13, color: c.mute },
  why: { fontFamily: font.bodyBold, fontSize: size.small, color: c.textSoft, marginTop: 2 },
  upBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.controlEdge },
  small: { minHeight: 44, paddingHorizontal: space.m + 2, borderRadius: radius.pill, borderWidth: 1.5, borderColor: c.controlEdge, justifyContent: 'center' },
  smallStrong: { backgroundColor: c.accent, borderColor: c.accent },
  smallQuiet: { borderColor: 'transparent' },
  smallText: { fontFamily: font.bodyBold, fontSize: size.small, color: c.text },
}));
