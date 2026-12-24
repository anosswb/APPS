// Everyone here today: the line with the wait in minutes, who is on court, who sits out. Tap a name for their card.
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { t } from '../i18n/en';
import type { Group } from '../logic/groups';
import { checkIn, fillCourts, Player, Session } from '../logic/session';
import { waits } from '../logic/wait';
import { whySitting } from '../logic/why';
import { useNow } from '../state/useNow';
import { themed } from '../theme/theme';
import { font, radius, size, space, TAB_SPACE, textCap, touch } from '../theme/tokens';
import { Heading } from '../ui/Bits';
import { Glass } from '../ui/Glass';
import { Groups } from '../ui/Groups';
import { Header } from '../ui/Header';
import { PlayerSheet } from '../ui/PlayerSheet';
import { Text } from '../ui/Text';
import { whyText } from '../ui/whyText';

interface Props {
  session: Session;
  act: (change: (s: Session, now: number) => Session) => void;
  groups: Group[];
  setGroups: (change: (g: Group[]) => Group[]) => void;
}

export function PlayersScreen({ session, act, groups, setGroups }: Props) {
  const s = useS();
  const now = useNow(15000);
  const [open, setOpen] = useState<string | null>(null);
  const wait = waits(session, now);
  const why = (id: string) => {
    const w = whySitting(session, id);
    return w ? whyText(w, now) : '';
  };
  const saved = <Groups session={session} act={act} groups={groups} setGroups={setGroups} />;
  const all = Object.values(session.players);
  const waiting = session.queue.map((id) => session.players[id]).filter(Boolean);
  const playing = all.filter((p) => p.status === 'playing');
  const resting = all.filter((p) => p.status === 'resting').sort((a, b) => a.name.localeCompare(b.name));
  const courtOf = (id: string) => session.courts.findIndex((g) => g && [...g.teamA, ...g.teamB].includes(id)) + 1;

  return (
    <View style={{ flex: 1 }}>
      <Header title={t.players.title} sub={all.length ? `${t.players.sub(all.length)} · ${t.players.tapHint}` : t.players.sub(0)} />
      <ScrollView contentContainerStyle={s.scroll}>
        {all.length === 0 ? <Text style={s.empty}>{t.players.empty}</Text> : null}
        {all.length === 0 && groups.length ? saved : null}
        {waiting.length ? (
          <>
            <Heading title={t.players.waiting} />
            <Glass style={s.group}>
              {waiting.map((p, i) => (
                <Row key={p.id} p={p} first={i === 0} pos={i + 1} line={why(p.id)} onPress={() => setOpen(p.id)}>
                  {wait[p.id] !== undefined ? <Text style={[s.wait, i < 4 && s.waitNext]} maxFontSizeMultiplier={textCap.title}>{t.courts.mins(wait[p.id])}</Text> : null}
                </Row>
              ))}
            </Glass>
          </>
        ) : null}

        {playing.length ? (
          <>
            <Heading title={t.players.playing} />
            <Glass style={s.group}>
              {playing.map((p, i) => (
                <Row key={p.id} p={p} first={i === 0} line={`${t.players.onCourt(courtOf(p.id))} · ${t.players.games(p.games, p.wins)}`} onPress={() => setOpen(p.id)}>
                  {p.leaving ? <Text style={s.wait} maxFontSizeMultiplier={textCap.title}>{t.players.leaving}</Text> : null}
                </Row>
              ))}
            </Glass>
          </>
        ) : null}

        {all.length ? <Heading title={t.players.resting} /> : null}
        {all.length && resting.length === 0 ? <Text style={s.help}>{t.players.emptyResting}</Text> : null}
        {resting.length ? (
          <Glass style={s.group}>
            {resting.map((p, i) => (
              <Row key={p.id} p={p} first={i === 0} line={t.players.games(p.games, p.wins)} faded onPress={() => setOpen(p.id)}>
                <Pressable onPress={() => act((s2, at) => fillCourts(checkIn(s2, p.id, at), at))} accessibilityRole="button" accessibilityLabel={`${t.players.backIn}: ${p.name}`} style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]}>
                  <Text style={s.backText} maxFontSizeMultiplier={textCap.title}>{t.players.backIn}</Text>
                </Pressable>
              </Row>
            ))}
          </Glass>
        ) : null}
        {all.length ? saved : null}
      </ScrollView>
      <PlayerSheet session={session} id={open} wait={open ? wait[open] : undefined} now={now} act={act} onClose={() => setOpen(null)} />
    </View>
  );
}

function Row({ p, pos, line, children, faded, first, onPress }: { p: Player; pos?: number; line: string; children?: React.ReactNode; faded?: boolean; first: boolean; onPress: () => void }) {
  const s = useS();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t.player.open(p.name)} style={({ pressed }) => [s.row, !first && s.rowBorder, pressed && { opacity: 0.6 }]}>
      {pos ? <Text style={s.pos} maxFontSizeMultiplier={textCap.tight}>{pos}</Text> : null}
      <View style={s.info}>
        <Text style={[s.name, faded && s.faded]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={textCap.title}>{p.name.toUpperCase()}</Text>
        <Text style={s.line}>{line}</Text>
      </View>
      {children}
    </Pressable>
  );
}

const useS = themed((c) => ({
  scroll: { paddingHorizontal: space.l, paddingBottom: TAB_SPACE + space.xl },
  empty: { fontFamily: font.body, fontSize: size.body, color: c.textSoft, marginTop: space.l },
  help: { fontFamily: font.body, fontSize: size.body, lineHeight: 22, color: c.mute, marginLeft: 4 },
  group: { paddingHorizontal: space.l },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m, minHeight: 70, paddingVertical: space.s },
  rowBorder: { borderTopWidth: 1, borderColor: c.hair },
  pos: { width: 26, fontFamily: font.figure, fontSize: 28, color: c.mute },
  info: { flexGrow: 1, flexShrink: 1, flexBasis: 130 },
  name: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: size.name, color: c.text },
  faded: { color: c.mute },
  line: { fontFamily: font.body, fontSize: size.small, color: c.textSoft },
  wait: { fontFamily: font.num, fontSize: size.body, color: c.textSoft },
  waitNext: { color: c.text },
  back: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space.l, borderRadius: radius.pill, backgroundColor: c.accent },
  backText: { fontFamily: font.bodyBold, fontSize: size.small + 1, color: c.accentText },
}));
