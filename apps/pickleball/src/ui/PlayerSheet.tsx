// One player, one card: why they are where they are, how long until they play, their day so far, and everything the
// host can do for them. Opened by tapping a name anywhere.
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { t } from '../i18n/en';
import { checkIn, checkOut, fillCourts, MAX_NAME, moveUp, removePlayer, renamePlayer, Session, skipTurn, toFront } from '../logic/session';
import { whySitting } from '../logic/why';
import { minutesSince } from '../state/useNow';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, textCap, touch } from '../theme/tokens';
import { Label } from './Bits';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { Sheet } from './Sheet';
import { Text, TextInput } from './Text';
import { whyText } from './whyText';

interface Props {
  session: Session;
  /** The player, or null when the card is closed. */
  id: string | null;
  wait?: number;
  now: number;
  act: (change: (s: Session, now: number) => Session) => void;
  onClose: () => void;
}

export function PlayerSheet({ session, id, wait, now, act, onClose }: Props) {
  const s = useS();
  const c = useTheme();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState('');
  useEffect(() => setRenaming(false), [id]);
  const p = id ? session.players[id] : undefined;
  if (!id || !p) return null;

  const why = whySitting(session, id);
  const court = session.courts.findIndex((g) => g && [...g.teamA, ...g.teamB].includes(id)) + 1;
  const line = why ? whyText(why, now) : p.status === 'playing' ? (p.leaving ? t.player.leaving(court) : t.player.onCourt(court)) : t.player.resting;
  const partners = new Map<string, number>();
  for (const r of session.results) {
    for (const [x, y] of [r.winners, r.losers]) {
      const mate = x === id ? y : y === id ? x : null;
      const n = mate ? session.players[mate]?.name : undefined;
      if (n) partners.set(n, (partners.get(n) ?? 0) + 1);
    }
  }
  const place = session.queue.indexOf(id);
  const run = (change: (s2: Session, at: number) => Session) => {
    act(change);
    onClose();
  };

  return (
    <Sheet visible onClose={onClose}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          {renaming ? (
            <TextInput value={draft} onChangeText={setDraft} autoFocus maxLength={MAX_NAME} autoCapitalize="words" autoCorrect={false} returnKeyType="done" style={s.input} accessibilityLabel={t.player.rename} onSubmitEditing={() => { act((s2) => renamePlayer(s2, id, draft)); setRenaming(false); }} />
          ) : (
            <Pressable onPress={() => { setDraft(p.name); setRenaming(true); }} accessibilityRole="button" accessibilityLabel={`${t.player.rename}: ${p.name}`}>
              <Text style={s.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={textCap.tight}>{p.name.toUpperCase()}</Text>
            </Pressable>
          )}
          <Text style={s.why}>{line}</Text>
        </View>
        {place >= 0 ? (
          <View style={s.wait}>
            <Text style={s.waitNum} maxFontSizeMultiplier={textCap.tight}>{wait === undefined ? `#${place + 1}` : `~${wait}`}</Text>
            <Text style={s.waitUnit} maxFontSizeMultiplier={textCap.tight}>{wait === undefined ? t.player.inLine : t.player.min}</Text>
          </View>
        ) : null}
      </View>

      <View style={s.stats}>
        <Fact value={String(p.games)} label={t.history.games} />
        <Fact value={`${p.wins}–${p.games - p.wins}`} label={t.player.record} />
        <Fact value={p.status === 'waiting' ? `${minutesSince(p.waitingSince, now)}m` : court ? `${court}` : '–'} label={p.status === 'waiting' ? t.player.waited : t.player.court} />
      </View>

      {partners.size ? (
        <>
          <Label style={s.label}>{t.player.partners}</Label>
          <Text style={s.partners}>{[...partners].sort((a, b) => b[1] - a[1]).map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', ')}</Text>
        </>
      ) : null}

      <View style={s.actions}>
        {p.status === 'waiting' ? (
          <>
            {place > 0 ? <Action icon="up" label={t.players.up} onPress={() => act((s2) => moveUp(s2, id))} /> : null}
            {place > 1 ? <Action icon="people" label={t.player.front} onPress={() => run((s2) => toFront(s2, id))} /> : null}
            {place < session.queue.length - 1 ? <Action icon="timer" label={t.player.skip} help={t.player.skipHelp} onPress={() => run((s2) => skipTurn(s2, id))} /> : null}
            <Action icon="minus" label={t.players.sitOut} help={t.player.sitOutHelp} onPress={() => run((s2) => checkOut(s2, id))} />
          </>
        ) : null}
        {p.status === 'playing' ? (
          p.leaving ? <Action icon="check" label={t.player.stays} onPress={() => run((s2, at) => checkIn(s2, id, at))} /> : <Action icon="minus" label={t.players.leave} onPress={() => run((s2) => checkOut(s2, id))} />
        ) : null}
        {p.status === 'resting' ? <Button label={t.players.backIn} kind="go" onPress={() => run((s2, at) => fillCourts(checkIn(s2, id, at), at))} /> : null}
        {p.status !== 'playing' ? <Action icon="trash" label={t.player.remove} tint={c.stop} onPress={() => run((s2) => removePlayer(s2, id))} /> : null}
      </View>
    </Sheet>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  const s = useS();
  return (
    <View style={s.fact}>
      <Text style={s.factValue} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={textCap.tight}>{value}</Text>
      <Label>{label}</Label>
    </View>
  );
}

function Action({ icon, label, help, tint, onPress }: { icon: IconName; label: string; help?: string; tint?: string; onPress: () => void }) {
  const s = useS();
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={22} tint={tint ?? c.text} />
      <View style={{ flex: 1 }}>
        <Text style={[s.actionText, tint ? { color: tint } : null]}>{label}</Text>
        {help ? <Text style={s.actionHelp}>{help}</Text> : null}
      </View>
    </Pressable>
  );
}

const useS = themed((c) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  name: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 46, lineHeight: 52, color: c.text },
  input: { minHeight: touch.min, borderRadius: radius.chip, borderWidth: 1.5, borderColor: c.controlEdge, paddingHorizontal: space.m, fontFamily: font.bodyBold, fontSize: 22, color: c.text },
  why: { fontFamily: font.bodyBold, fontSize: size.body, color: c.textSoft },
  wait: { minWidth: 84, alignItems: 'center', paddingVertical: space.m, paddingHorizontal: space.m, borderRadius: radius.glass, backgroundColor: c.solid },
  waitNum: { fontFamily: font.figure, fontSize: 43, lineHeight: 50, color: c.solidText },
  waitUnit: { fontFamily: font.bodyBold, fontSize: size.small, color: c.solidMute },
  stats: { flexDirection: 'row', gap: space.s, marginTop: space.s },
  fact: { flex: 1, borderRadius: radius.chip, borderWidth: 1, borderColor: c.edge, paddingHorizontal: space.m, paddingVertical: space.m, gap: 4 },
  factValue: { fontFamily: font.figure, fontSize: 34, lineHeight: 40, color: c.text },
  label: { marginTop: space.s },
  partners: { fontFamily: font.body, fontSize: size.body, lineHeight: 22, color: c.text },
  actions: { marginTop: space.s },
  action: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: touch.min + 2, borderTopWidth: 1, borderColor: c.hair, paddingVertical: space.s },
  actionText: { fontFamily: font.bodyBold, fontSize: size.body + 1, color: c.text },
  actionHelp: { fontFamily: font.body, fontSize: size.small, color: c.mute },
}));
