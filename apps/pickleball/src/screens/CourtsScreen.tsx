import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { t } from '../i18n/en';
import { clock, SessionRecord } from '../logic/history';
import { isGamePoint, scoreCall, scoreFromRallies, Team } from '../logic/scoring';
import { missingFrom, addNames } from '../logic/groups';
import { parseNames, suggest } from '../logic/names';
import { waits } from '../logic/wait';
import { AddList } from '../ui/AddList';
import { courtView } from '../ui/courtView';
import { PlayerSheet } from '../ui/PlayerSheet';
import { addPlayer, beginGame, canOpenCourt, GAME_MINUTES, leader, timeLeft, canRemoveCourt, cancelGame, checkIn, clearCourts, clearLine, newSession, counts, fillCourts, findByName, finishGame, MAX_COURTS, RotationRule, Session, updateSettings } from '../logic/session';
import { Sheet } from '../ui/Sheet';
import { Text, TextInput } from '../ui/Text';
import { useKeyboardUp } from '../ui/useKeyboardUp';
import { useGate } from '../ui/UnlockGate';
import { useNow } from '../state/useNow';
import { Button } from '../ui/Button';
import { Chip, Heading, Label, Segments } from '../ui/Bits';
import { CourtSurface } from '../ui/CourtSurface';
import { Glass } from '../ui/Glass';
import { Header } from '../ui/Header';
import { Icon } from '../ui/Icon';
import { LineTag } from '../ui/LineTag';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, TAB_SPACE, paintOf, textCap, touch } from '../theme/tokens';

interface Props {
  session: Session;
  act: (change: (s: Session, now: number) => Session) => void;
  undo: () => void;
  canUndo: boolean;
  /** Saves the session to History and replaces it (used by Clear both). */
  closeSession: (next: (s: Session, now: number) => Session) => void;
  openScorer: (court: number) => void;
  openBoard: () => void;
  openGuide: () => void;
  openPlayers: () => void;
  /** How many saved groups there are. */
  groups: number;
  /** Past sessions, to offer the regulars while typing. */
  past: SessionRecord[];
  /** Opened from the guide's Start button: go straight to adding names. */
  startAdding?: boolean;
  buzz: (kind: 'tap' | 'done') => void;
}

export function CourtsScreen({ session, act, undo, canUndo, closeSession, openScorer, openBoard, openGuide, openPlayers, groups, past, startAdding, buzz }: Props) {
  const s = useS();
  const c = useTheme();
  const now = useNow(1000);
  const [adding, setAdding] = useState(!!startAdding);
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [ending, setEnding] = useState<number | null>(null);
  const [courtSheet, setCourtSheet] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);
  const [sure, setSure] = useState(false);
  const name = (id: string) => session.players[id]?.name ?? '?';
  const n = counts(session);
  const nobody = Object.keys(session.players).length === 0;
  const keyboardUp = useKeyboardUp();
  const gate = useGate();
  const moreLocked = gate.courts(session.courts.length + 1);
  const [player, setPlayer] = useState<string | null>(null);
  const [listing, setListing] = useState(false);
  const wait = waits(session, now);
  const offered = adding ? suggest(session, past, draft) : [];
  /** With three courts or more the cards get shorter, so more of them fit on the screen. */
  const compact = session.courts.length > 2;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const addMany = (names: string[]) => {
    const fresh = missingFrom(session, names);
    act((s2, at) => fillCourts(addNames(s2, names, at), at));
    setToast(t.addList.added(fresh.length));
    buzz('done');
  };

  const addOne = (text: string) => {
    setDraft('');
    const known = findByName(session, text);
    const next = fillCourts(addPlayer(session, text, now), now);
    if (next === session) {
      if (known) setToast(t.courts.already(known.name));
      return;
    }
    act((s2, at) => fillCourts(addPlayer(s2, text, at), at));
    const p = findByName(next, text);
    if (!p) return;
    const pos = next.queue.indexOf(p.id) + 1;
    setToast(pos === 0 ? t.courts.nextUpNow(p.name) : known ? t.courts.back(p.name, pos) : t.courts.added(p.name, pos));
    buzz('tap');
  };

  const submit = () => {
    const names = parseNames(draft);
    if (names.length > 1) {
      setDraft('');
      addMany(names);
    } else addOne(draft);
  };

  const startGame = (court: number) => {
    act((s2, at) => beginGame(s2, court, at));
    buzz('tap');
  };

  const endGame = (court: number, winner: Team) => {
    act((s2, at) => finishGame(s2, court, winner, at));
    setEnding(null);
    buzz('done');
  };

  const up = session.queue.slice(0, 4);
  const rest = session.queue.slice(4);
  const endingGame = ending !== null ? session.courts[ending] : null;
  /** The game on the court whose sheet is open (null: an open court; undefined: no sheet). */
  const sheetGame = courtSheet !== null ? session.courts[courtSheet] ?? null : undefined;
  const rules = session.settings.scoring;

  // Android draws the app edge to edge, so the window does not shrink for the keyboard: make room on both phones.
  return (
    <KeyboardAvoidingView style={s.root} behavior="padding">
      <Header
        title={t.courts.title}
        sub={`${t.courts.here(n.waiting + n.playing, session.courts.length)} · ${t.menu.ruleShort[session.settings.rule]}`}
        right={
          <View style={s.headChips}>
            {canUndo ? (
              <Chip onPress={undo} a11y={t.a11y.undo} style={s.iconChip}>
                <Icon name="undo" size={20} />
              </Chip>
            ) : null}
            {!nobody ? (
              <Chip onPress={() => { setSure(false); setClearing(true); }} a11y={t.courts.clear}>
                <Icon name="trash" size={18} />
                <Text style={s.chipText}>{t.courts.clear}</Text>
              </Chip>
            ) : null}
          </View>
        }
      />
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {nobody ? (
          <Glass style={s.card}>
            <View style={s.pad}>
              <CourtSurface left={['1', '2']} right={['3', '4']} height={120} />
              <Text style={s.emptyTitle}>{t.courts.emptyTitle}</Text>
              <Text style={s.emptyBody}>{t.courts.emptyBody}</Text>
              <View style={s.emptyActions}>
                <Button label={t.menu.addPlayers} kind="go" onPress={() => setAdding(true)} style={{ flex: 1.4 }} />
                <Button label={t.menu.guideShort} onPress={openGuide} style={{ flex: 1 }} />
              </View>
              {groups ? <Button label={t.groups.button} onPress={openPlayers} style={{ marginTop: space.s }} /> : null}
            </View>
          </Glass>
        ) : (
          session.courts.map((g, i) => {
            if (!g) {
              const missing = Math.max(0, 4 - session.queue.length);
              return (
                <View key={`open-${i}`} style={[s.card, s.courtCard, { backgroundColor: paintOf(i).out }]}>
                  <View style={s.pad}>
                    <View style={s.head}>
                      <Text style={s.courtNo} maxFontSizeMultiplier={textCap.title}>{t.courts.sheetTitle(i + 1).toUpperCase()}</Text>
                      <Text style={s.onPaint}>{t.courts.open}</Text>
                    </View>
                    <CourtSurface left={[]} right={[]} court={i} framed={false} height={64} dim />
                    {missing === 0 ? (
                      <Button label={t.courts.fill} kind="go" onPress={() => { act((s2, at) => fillCourts(s2, at)); buzz('tap'); }} style={s.startBtn} />
                    ) : (
                      <Text style={s.needs}>{t.courts.needs(missing)}</Text>
                    )}
                  </View>
                </View>
              );
            }
            const sc = scoreFromRallies(g.rallies, rules, g.firstServe);
            const view = courtView(g, rules);
            const scored = g.rallies.length > 0;
            const leaving = [...g.teamA, ...g.teamB].filter((id) => session.players[id]?.leaving);
            const left = timeLeft(g, session.settings, now);
            const over = left !== null && left <= 0;
            const point = isGamePoint(sc, 'A', rules) || isGamePoint(sc, 'B', rules);
            const status = leaving.length
              ? `${leaving.map(name).join(', ')} ${t.courts.leavingAfter}`
              : !g.started
                ? t.courts.readyHint
                : scored
                  ? t.scorer.serves(name(view.serverId), view.side)
                  : null;
            return (
              <Pressable key={g.id} onPress={() => setCourtSheet(i)} accessibilityRole="button" accessibilityLabel={t.courts.edit(i + 1)}>
                <View style={[s.card, s.courtCard, { backgroundColor: paintOf(i).out }]}>
                  <View style={s.pad}>
                    <View style={s.head}>
                      <Text style={s.courtNo} maxFontSizeMultiplier={textCap.title}>{t.courts.sheetTitle(i + 1).toUpperCase()}</Text>
                      <View style={[s.timer, !g.started && s.timerReady, over && s.timerOver]}>
                        {g.started && !over ? <View style={s.live} /> : null}
                        <Text style={[s.timerText, (over || !g.started) && s.timerTextInk]} maxFontSizeMultiplier={textCap.title}>
                          {!g.started ? t.courts.ready : over ? t.courts.time : clock(left ?? Math.max(0, now - g.startedAt))}
                        </Text>
                      </View>
                    </View>
                    <CourtSurface
                      left={view.left.map(name)}
                      right={view.right.map(name)}
                      serve={scored ? view.serve : undefined}
                      court={i}
                      framed={false}
                      score={scored ? [sc.a, sc.b] : undefined}
                      height={scored ? 156 : compact ? 92 : 116}
                      introKey={g.id}
                      startKey={g.started ? `${g.id}:start` : undefined}
                    />
                    {left !== null && session.settings.minutes ? (
                      <View style={s.track}>
                        <View style={[s.trackLeft, { width: `${Math.max(0, Math.min(100, (left / (session.settings.minutes * 60_000)) * 100))}%` }]} />
                      </View>
                    ) : null}
                    {status ? (
                      <View style={s.statusRow}>
                        {scored ? <Text style={s.callText} maxFontSizeMultiplier={textCap.title}>{scoreCall(sc, rules)}</Text> : null}
                        <Text style={s.serve} numberOfLines={2}>{status}</Text>
                        {point ? <Text style={s.hot} maxFontSizeMultiplier={textCap.title}>{t.scorer.gamePoint}</Text> : null}
                      </View>
                    ) : null}
                    {g.started ? (
                      <View style={s.buttons}>
                        <Button label={t.courts.score} kind="paint" onPress={() => openScorer(i)} style={{ flex: 1 }} />
                        <Button label={t.courts.gameOver} kind="go" onPress={() => (over && leader(g, rules) ? endGame(i, leader(g, rules)!) : setEnding(i))} style={{ flex: 1.3 }} />
                      </View>
                    ) : (
                      <Button label={t.courts.startGame} kind="go" onPress={() => startGame(i)} style={s.startBtn} />
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })
        )}

        {canOpenCourt(session) && !moreLocked ? (
          <Pressable onPress={() => { act((s2, at) => updateSettings(s2, { courts: s2.courts.length + 1 }, at)); buzz('tap'); }} style={({ pressed }) => [s.ghost, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={t.menu.openCourt(session.courts.length + 1)}>
            <View style={s.ghostPlus}>
              <Icon name="plus" size={22} tint={c.accentText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.ghostTitle}>{t.menu.openCourt(session.courts.length + 1)}</Text>
              <Text style={s.ghostSub}>{t.menu.waitingOffer(session.queue.length)}</Text>
            </View>
          </Pressable>
        ) : null}
        {up.length ? (
          <>
            <Heading
              title={session.courts.some((g) => !g) && up.length === 4 ? t.courts.nextOn : t.courts.onDeck}
              style={s.lineHead}
              right={
                <Chip onPress={openBoard} a11y={t.board.open}>
                <Icon name="board" size={18} />
                <Text style={s.chipText}>{t.board.open}</Text>
              </Chip>
              }
            />
            <View style={s.stack}>
              {up.map((id, k) => (
                <LineTag key={id} pos={k + 1} name={name(id)} note={wait[id] === undefined ? '' : t.courts.mins(wait[id])} strong onPress={() => setPlayer(id)} a11y={t.why.a11y(name(id))} />
              ))}
            </View>
          </>
        ) : null}
        {rest.length ? (
          <>
            <Heading title={t.courts.theLine} style={s.lineHead} />
            <View style={s.stack}>
              {rest.map((id, k) => (
                <LineTag key={id} pos={k + 5} name={name(id)} note={wait[id] === undefined ? '' : t.courts.mins(wait[id])} onPress={() => setPlayer(id)} a11y={t.why.a11y(name(id))} />
              ))}
            </View>
          </>
        ) : null}
        <View style={{ height: space.l }} />
      </ScrollView>

      <View>
        {/* The message sits just above whatever is at the bottom, with or without the keyboard. */}
        {toast ? (
          <Pressable onPress={() => setToast(null)} style={s.toast}>
            <Text style={s.toastText} numberOfLines={2}>{toast}</Text>
          </Pressable>
        ) : null}
        {adding ? (
          <View style={s.chips}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={s.chipsPad}>
              {offered.map((n) => (
                <Pressable key={n} style={s.nameChip} onPress={() => addOne(n)} accessibilityRole="button" accessibilityLabel={`${t.a11y.add}: ${n}`}>
                  <Icon name="plus" size={16} tint={c.accentText} />
                  <Text style={s.nameChipText} maxFontSizeMultiplier={textCap.title}>{n.toUpperCase()}</Text>
                </Pressable>
              ))}
              {!draft ? (
                <Pressable style={[s.nameChip, s.listChip]} onPress={() => setListing(true)} accessibilityRole="button">
                  <Icon name="paste" size={18} />
                  <Text style={s.listChipText} maxFontSizeMultiplier={textCap.title}>{t.addList.open}</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </View>
        ) : null}
        <View style={[s.bottom, keyboardUp && s.bottomTyping]}>
          {adding ? (
            <Glass radius={radius.pill} style={s.addBar}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={submit}
                submitBehavior="submit"
                autoFocus
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                placeholder={t.courts.addHint}
                placeholderTextColor={c.mute}
                style={s.input}
                maxFontSizeMultiplier={textCap.tight}
                accessibilityLabel={t.a11y.add}
              />
              <Button label={t.courts.done} kind="solid" onPress={() => { if (draft.trim()) submit(); setAdding(false); }} style={s.done} />
            </Glass>
          ) : (
            <View style={s.fabRow}>
              <Pressable onPress={() => { setAdding(true); setToast(null); }} accessibilityRole="button" accessibilityLabel={t.a11y.add} style={{ flex: 1 }}>
                <Glass radius={radius.pill} style={s.addBtn} tint={c.control}>
                  <Icon name="people" size={20} />
                  <Text style={s.addText}>{t.menu.addPlayers}</Text>
                </Glass>
              </Pressable>
              <Pressable onPress={() => setMenu(true)} style={({ pressed }) => [s.fab, pressed && { transform: [{ scale: 0.94 }] }]} accessibilityRole="button" accessibilityLabel={t.menu.open}>
                <Icon name="plus" size={30} tint={c.accentText} />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      <PlayerSheet session={session} id={player} wait={player ? wait[player] : undefined} now={now} act={act} onClose={() => setPlayer(null)} />
      <AddList visible={listing} session={session} onClose={() => setListing(false)} onAdd={(names) => { setListing(false); setAdding(false); addMany(names); }} />
      <Sheet visible={menu} onClose={() => setMenu(false)} title={t.menu.title}>
            <Button label={t.menu.addPlayers} kind="go" onPress={() => { setMenu(false); setAdding(true); }} />
            <View style={s.menuRow}>
              <Button
                label={session.courts.length >= MAX_COURTS ? t.menu.maxCourts : t.menu.openCourt(session.courts.length + 1)}
                disabled={session.courts.length >= MAX_COURTS || moreLocked}
                onPress={() => act((s2, at) => updateSettings(s2, { courts: s2.courts.length + 1 }, at))}
                style={{ flex: 1 }}
              />
              {canRemoveCourt(session) ? (
                <Button label={t.menu.removeCourt(session.courts.length)} onPress={() => act((s2, at) => updateSettings(s2, { courts: s2.courts.length - 1 }, at))} style={{ flex: 1 }} />
              ) : null}
            </View>
            <Label style={s.menuLabel}>{t.settings.length}</Label>
            <Segments<string> items={[['0', t.settings.byScore], ...GAME_MINUTES.map((m) => [String(m), `${m}m`] as [string, string])]} value={String(session.settings.minutes ?? 0)} onChange={(v) => act((s2, at) => updateSettings(s2, { minutes: Number(v) || null }, at))} />
            {moreLocked && session.courts.length < MAX_COURTS ? <Text style={s.clearHelp}>{t.unlock.courtsNote}</Text> : null}
            <RulesPicker session={session} act={act} />
            <Button label={t.groups.button} onPress={() => { setMenu(false); openPlayers(); }} />
            <View style={s.menuRow}>
              <Button label={t.board.open} onPress={() => { setMenu(false); openBoard(); }} style={{ flex: 1 }} />
              <Button label={t.menu.howItWorks} onPress={() => { setMenu(false); openGuide(); }} style={{ flex: 1 }} />
            </View>
      </Sheet>

      <Sheet visible={clearing} onClose={() => setClearing(false)} title={t.courts.clearTitle}>
            <Button label={t.courts.clearCourts} onPress={() => { act((s2) => clearCourts(s2)); setClearing(false); buzz('tap'); }} disabled={session.courts.every((g) => !g)} />
            <Text style={s.clearHelp}>{t.courts.clearCourtsHelp}</Text>
            <Button label={t.courts.clearLine} onPress={() => { act((s2) => clearLine(s2)); setClearing(false); buzz('tap'); }} disabled={session.queue.length === 0 && n.resting === 0} />
            <Text style={s.clearHelp}>{t.courts.clearLineHelp}</Text>
            <Button
              label={sure ? t.courts.clearSure : t.courts.clearBoth}
              kind={sure ? 'stop' : 'glass'}
              onPress={() => {
                if (!sure) return setSure(true);
                closeSession((s2, at) => newSession(s2.settings, at));
                setClearing(false);
                buzz('done');
              }}
            />
            <Text style={s.clearHelp}>{t.courts.clearBothHelp}</Text>
            <Pressable onPress={() => setClearing(false)} style={s.cancelLink} accessibilityRole="button">
              <Text style={s.cancelText}>{t.courts.cancel}</Text>
            </Pressable>
      </Sheet>

      <Sheet visible={sheetGame !== undefined} onClose={() => setCourtSheet(null)} title={t.courts.sheetTitle((courtSheet ?? 0) + 1)}>
            {sheetGame ? (
              <>
                <Text style={s.sheetTeams}>{`${sheetGame.teamA.map(name).join(' & ')}  v  ${sheetGame.teamB.map(name).join(' & ')}`.toUpperCase()}</Text>
                {sheetGame.started ? (
                  <View style={s.menuRow}>
                    <Button label={t.courts.score} onPress={() => { const k = courtSheet!; setCourtSheet(null); openScorer(k); }} style={{ flex: 1 }} />
                    <Button label={t.courts.gameOver} kind="go" onPress={() => { const k = courtSheet!; setCourtSheet(null); setEnding(k); }} style={{ flex: 1 }} />
                  </View>
                ) : (
                  <Button label={t.courts.startGame} kind="go" onPress={() => { startGame(courtSheet!); setCourtSheet(null); }} />
                )}
              </>
            ) : null}
            <RulesPicker session={session} act={act} />
            {sheetGame ? (
              <Pressable onPress={() => { act((s2) => cancelGame(s2, courtSheet!)); setCourtSheet(null); }} style={s.cancelLink} accessibilityRole="button">
                <Text style={s.cancelText}>{t.courts.cancelGame}</Text>
              </Pressable>
            ) : null}
      </Sheet>

      <Sheet visible={endingGame != null} onClose={() => setEnding(null)} title={t.courts.whoWon(ending !== null ? ending + 1 : 0)}>
            {endingGame
              ? (['A', 'B'] as Team[]).map((team) => {
                  const ids = team === 'A' ? endingGame.teamA : endingGame.teamB;
                  return (
                    <Pressable key={team} style={({ pressed }) => [s.winBtn, pressed && { opacity: 0.85 }]} onPress={() => endGame(ending!, team)} accessibilityRole="button">
                      <Text style={s.winText}>{ids.map(name).join(' & ').toUpperCase()}</Text>
                    </Pressable>
                  );
                })
              : null}
            <Button label={t.courts.notNow} onPress={() => setEnding(null)} style={{ marginTop: space.s }} />
            <Pressable onPress={() => { act((s2) => cancelGame(s2, ending!)); setEnding(null); }} style={s.cancelLink} accessibilityRole="button">
              <Text style={s.cancelText}>{t.courts.cancelGame}</Text>
            </Pressable>
      </Sheet>
    </KeyboardAvoidingView>
  );
}

/** Who comes off and how points are counted: in the + menu and on every court's sheet. */
function RulesPicker({ session, act }: { session: Session; act: Props['act'] }) {
  const s = useS();
  const gate = useGate();
  return (
    <>
      <Label style={s.menuLabel}>{t.settings.rotation}</Label>
      {(['all-off', 'winners-stay', 'winners-split'] as RotationRule[]).map((r) => {
        const on = session.settings.rule === r;
        return (
          <Pressable key={r} disabled={gate.rule(r)} onPress={() => act((s2, at) => updateSettings(s2, { rule: r }, at))} style={[s.rule, on && s.ruleOn, gate.rule(r) && { opacity: 0.4 }]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <Text style={[s.ruleTitle, on && s.ruleTitleOn]}>{t.menu.ruleShort[r]}</Text>
            <Text style={[s.ruleHelp, on && s.ruleHelpOn]}>{t.menu.ruleHelp[r]}</Text>
          </Pressable>
        );
      })}
      {gate.rule('winners-stay') ? <Text style={s.clearHelp}>{t.unlock.rulesNote}</Text> : null}
      <Label style={s.menuLabel}>{t.settings.scoring}</Label>
      <Segments<'sideout' | 'rally'> items={[['sideout', t.settings.sideout], ['rally', t.settings.rally]]} value={session.settings.scoring.type} onChange={(v) => act((s2, at) => updateSettings(s2, { scoring: { ...s2.settings.scoring, type: v } }, at))} />
    </>
  );
}

const useS = themed((c) => ({
  root: { flex: 1 },
  scroll: { paddingHorizontal: space.l, paddingBottom: space.l },
  card: { marginBottom: space.m },
  pad: { padding: space.m + 2 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.s },
  courtCard: { borderRadius: radius.xl, overflow: 'hidden' },
  courtNo: { fontFamily: font.heading, fontSize: 28, lineHeight: 32, letterSpacing: 0.4, color: c.line },
  onPaint: { fontFamily: font.bodyBold, fontSize: size.small + 1, color: c.onPaint },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, minHeight: 34, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.28)' },
  timerReady: { backgroundColor: c.line },
  timerOver: { backgroundColor: c.ball },
  timerText: { fontFamily: font.num, fontSize: 17, color: c.line, fontVariant: ['tabular-nums'] },
  timerTextInk: { color: c.ballInk },
  live: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.ball },
  track: { height: 5, borderRadius: 3, marginTop: 10, backgroundColor: 'rgba(0,0,0,0.28)', overflow: 'hidden' },
  trackLeft: { height: 5, borderRadius: 3, backgroundColor: c.line },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s, marginTop: space.m },
  callText: { fontFamily: font.num, fontSize: 18, color: c.line },
  serve: { flexGrow: 1, flexShrink: 1, fontFamily: font.bodyBold, fontSize: size.small + 1, color: c.onPaint },
  hot: { fontFamily: font.bodyBold, fontSize: size.small, color: c.ballInk, backgroundColor: c.ball, borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 5 },
  needs: { fontFamily: font.bodyBold, fontSize: size.body, color: c.onPaint, marginTop: space.m },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m + 2, marginBottom: space.m, borderRadius: radius.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: c.controlEdge },
  ghostPlus: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  buttons: { flexDirection: 'row', gap: space.s, marginTop: space.m },
  chips: { paddingTop: space.s },
  chipsPad: { alignItems: 'center', gap: space.s, paddingHorizontal: space.l },
  nameChip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: space.l, borderRadius: radius.pill, backgroundColor: c.accent },
  nameChipText: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 22, color: c.accentText },
  listChip: { backgroundColor: c.sheet, borderWidth: 1.5, borderColor: c.controlEdge },
  listChipText: { fontFamily: font.bodyBold, fontSize: size.small + 1, color: c.text },
  headChips: { flexDirection: 'row', gap: space.xs },
  iconChip: { paddingHorizontal: space.m },
  clearHelp: { fontFamily: font.body, fontSize: size.small, color: c.textSoft, marginTop: -2, marginBottom: space.xs, paddingHorizontal: space.xs },
  startBtn: { marginTop: space.m },
  sheetTeams: { fontFamily: font.name, textTransform: 'uppercase', fontSize: 24, letterSpacing: 0.6, color: c.textSoft, marginBottom: space.xs },
  emptyTitle: { fontFamily: font.heading, fontSize: size.title, color: c.text, marginTop: space.l },
  emptyBody: { fontFamily: font.body, fontSize: size.body, lineHeight: 23, color: c.textSoft, marginTop: space.xs },
  lineHead: { marginTop: space.l, marginBottom: space.m, marginHorizontal: 4 },
  chipText: { fontFamily: font.bodyBold, fontSize: size.small, color: c.text },
  stack: { gap: 7 },
  bottom: { paddingHorizontal: space.l, paddingBottom: TAB_SPACE, paddingTop: space.s },
  bottomTyping: { paddingBottom: space.s },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, minHeight: touch.big, paddingHorizontal: space.l, borderWidth: 1.5, borderColor: c.controlEdge },
  fabRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  fab: { width: touch.big + 4, height: touch.big + 4, borderRadius: (touch.big + 4) / 2, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderWidth: c.mode === 'light' ? 1.5 : 0, borderColor: c.accentLine },
  emptyActions: { flexDirection: 'row', gap: space.s, marginTop: space.l },
  ghostTitle: { fontFamily: font.heading, fontSize: 23, color: c.text },
  ghostSub: { fontFamily: font.body, fontSize: size.small, color: c.mute },
  menuRow: { flexDirection: 'row', gap: space.s },
  menuLabel: { marginTop: space.s },
  rule: { borderRadius: 16, borderWidth: 1, borderColor: c.controlEdge, paddingHorizontal: space.l, paddingVertical: space.s + 2 },
  ruleOn: { backgroundColor: c.solid, borderColor: c.solid },
  ruleTitle: { fontFamily: font.bodyBold, fontSize: size.body, color: c.text },
  ruleTitleOn: { color: c.solidText },
  ruleHelp: { fontFamily: font.body, fontSize: 13, color: c.mute, marginTop: 1 },
  ruleHelpOn: { color: c.solidMute },
  plus: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: font.bodyBold, fontSize: size.body + 2, color: c.text },
  addBar: { flexDirection: 'row', alignItems: 'center', gap: space.s, padding: 6 },
  input: { flex: 1, minWidth: 0, minHeight: touch.min - 4, paddingHorizontal: space.l, fontFamily: font.bodyBold, fontSize: size.body + 2, color: c.text },
  done: { minWidth: 96 },
  toast: { position: 'absolute', left: space.l, right: space.l, bottom: '100%', backgroundColor: c.solid, borderRadius: radius.chip, paddingVertical: space.m, paddingHorizontal: space.l },
  toastText: { fontFamily: font.bodyBold, fontSize: size.body, color: c.solidText },
  winBtn: { minHeight: 76, backgroundColor: c.cardHi, borderRadius: radius.glass, borderWidth: 1, borderColor: c.edgeHi, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.m },
  winText: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: size.name + 2, color: c.text },
  cancelLink: { minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: font.bodyBold, fontSize: size.body, color: c.mute, textDecorationLine: 'underline' },
}));
