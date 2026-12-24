import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFonts, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { BigShoulders_700Bold, BigShoulders_800ExtraBold, BigShoulders_900Black } from '@expo-google-fonts/big-shoulders';
import { SplineSansMono_600SemiBold } from '@expo-google-fonts/spline-sans-mono';
import { t } from './src/i18n/en';
import { AwardId, evaluate, newlyEarned } from './src/logic/achievements';
import { allSessions, toRecord } from './src/logic/history';
import { isGamePoint, scoreCall, scoreFromRallies } from './src/logic/scoring';
import { finishGame, scoreRally, Session, setFirstServe, swapPartners, timeLeft, undoRally, updateSettings } from './src/logic/session';
import { Team } from './src/logic/scoring';
import { useSession } from './src/state/useSession';
import { withPhoto, withPlace } from './src/state/storage';
import { AwardsScreen } from './src/screens/AwardsScreen';
import { BoardScreen } from './src/screens/BoardScreen';
import { GuideScreen } from './src/screens/GuideScreen';
import { CourtsScreen } from './src/screens/CourtsScreen';
import { HistoryScreen, sessionAwards } from './src/screens/HistoryScreen';
import { RecapScreen } from './src/screens/RecapScreen';
import { LicencesScreen } from './src/screens/LicencesScreen';
import { PlayersScreen } from './src/screens/PlayersScreen';
import { ScorerScreen } from './src/screens/ScorerScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { prepareAds, showGameAd } from './src/money/ads';
import { adAfterGame } from './src/money/rules';
import { Ambient } from './src/ui/Ambient';
import { BADGES } from './src/ui/badges';
import { Celebrate } from './src/ui/Celebrate';
import { Glass } from './src/ui/Glass';
import { Icon, IconName } from './src/ui/Icon';
import { Spectrum } from './src/ui/Spectrum';
import { Text } from './src/ui/Text';
import { useKeyboardUp } from './src/ui/useKeyboardUp';
import { UnlockProvider, useGate } from './src/ui/UnlockGate';
import { useReduceMotion } from './src/ui/useReduceMotion';
import { ThemeProvider, themed, useTheme } from './src/theme/theme';
import { celebrate, dark, font, light, motion, radius, space, textCap } from './src/theme/tokens';

SplashScreen.preventAutoHideAsync().catch((e) => console.warn(`[splash] ${String(e)}`));

type Tab = 'courts' | 'players' | 'history' | 'awards' | 'settings';

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SplineSansMono_600SemiBold,
    BigShoulders_700Bold,
    BigShoulders_800ExtraBold,
    BigShoulders_900Black,
  });
  const app = useSession();
  const system = useColorScheme();
  // Dark or light: Auto follows the phone, or the host's pick in Settings (Anass, 22 Nov 2026).
  const look = app.prefs.look;
  const palette = look === 'light' || (look === 'system' && system === 'light') ? light : dark;

  useEffect(() => {
    if (fontsLoaded && app.ready) SplashScreen.hideAsync().catch((e) => console.warn(`[splash] ${String(e)}`));
  }, [fontsLoaded, app.ready]);

  if (!fontsLoaded || !app.ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider palette={palette}>
        <UnlockProvider pastSessions={app.history.sessions.length}>
          <Shell app={app} />
        </UnlockProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Shell({ app }: { app: ReturnType<typeof useSession> }) {
  const { session, act, undo, canUndo, prefs, setPrefs, history, setHistory, closeSession } = app;
  const c = useTheme();
  const s = useS();
  const [tab, setTab] = useState<Tab>('courts');
  const [scoring, setScoring] = useState<number | null>(null);
  const [board, setBoard] = useState(false);
  const [licences, setLicences] = useState(false);
  const [banner, setBanner] = useState<{ id: AwardId; who: string } | null>(null);
  const [guide, setGuide] = useState(false);
  const [recapId, setRecapId] = useState<string | null>(null);
  const [startAdding, setStartAdding] = useState(false);
  const [win, setWin] = useState<{ key: string; court: number; names: string[]; score: [number, number] } | null>(null);
  const closeWin = useCallback(() => setWin(null), []);

  // One full-screen ad when a game ends, if src/money/rules.ts allows it (docs/money.md). The first game
  // that ends asks for ad consent and loads an ad; later games may show it. Never during a game.
  const lastResults = useRef(session.results.length);
  const lastAdAt = useRef<number | null>(null);
  useEffect(() => {
    const count = session.results.length;
    const ended = count > lastResults.current ? session.results[count - 1] : null;
    lastResults.current = count;
    if (!ended) return;
    setWin({ key: `${ended.endedAt}-${ended.court}`, court: ended.court, names: ended.winners.map((id) => session.players[id]?.name ?? '?'), score: ended.score });
    prepareAds().catch((e) => console.warn(`[ads] did not start: ${String(e)}`));
    const game = { started: ended.started ?? true, startedAt: ended.startedAt, endedAt: ended.endedAt };
    if (!adAfterGame(Platform.OS === 'android' ? 'android' : Platform.OS === 'ios' ? 'ios' : 'web', game, lastAdAt.current)) return;
    // The ad waits for the win moment to finish, so the winners get their few seconds first.
    const id = setTimeout(() => {
      if (showGameAd()) lastAdAt.current = ended.endedAt;
    }, celebrate.burst + celebrate.hold + 400);
    return () => clearTimeout(id);
  }, [session.results]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const tag = 'court';
    if (prefs.keepAwake) activateKeepAwakeAsync(tag).catch((e) => console.warn(`[awake] ${String(e)}`));
    else deactivateKeepAwake(tag).catch((e) => console.warn(`[awake] ${String(e)}`));
  }, [prefs.keepAwake]);

  const buzz = useCallback(
    (kind: 'tap' | 'done') => {
      if (!prefs.haptics) return;
      const run = kind === 'done' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      run.catch((e) => console.warn(`[haptics] ${String(e)}`));
    },
    [prefs.haptics],
  );

  // Voice: when a new game starts on a court, say who goes on. Skips the games already there at app start.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = session.courts.flatMap((g, i) => (g ? [[g.id, i] as const] : []));
    if (known.current === null) {
      known.current = new Set(ids.map(([id]) => id));
      return;
    }
    for (const [id, court] of ids) {
      if (known.current.has(id)) continue;
      known.current.add(id);
      const g = session.courts[court]!;
      if (prefs.voice && Platform.OS !== 'web') {
        const names = [...g.teamA, ...g.teamB].map((p) => session.players[p]?.name ?? '');
        Speech.speak(t.voice.open(court + 1, names), { language: 'en-US', rate: 0.95 });
      }
    }
  }, [session.courts, session.players, prefs.voice]);

  const speak = useCallback((text: string) => {
    if (Platform.OS === 'web') return;
    Speech.stop().catch((e) => console.warn(`[voice] ${String(e)}`));
    Speech.speak(text, { language: 'en-US', rate: 0.95 });
  }, []);

  /** The score as a player calls it, with side outs and game points; after the last point, who won. */
  const sayScore = useCallback(
    (x: Session, court: number, before?: Session) => {
      const g = x.courts[court];
      if (!g) return;
      const rules = x.settings.scoring;
      const sc = scoreFromRallies(g.rallies, rules, g.firstServe);
      if (sc.winner) {
        const names = (sc.winner === 'A' ? g.teamA : g.teamB).map((id) => x.players[id]?.name ?? '');
        speak(t.voice.game(names, Math.max(sc.a, sc.b), Math.min(sc.a, sc.b)));
        return;
      }
      const old = before?.courts[court];
      const turned = old && scoreFromRallies(old.rallies, rules, old.firstServe).serving !== sc.serving;
      const point = isGamePoint(sc, 'A', rules) || isGamePoint(sc, 'B', rules);
      speak([turned ? t.voice.sideOut : '', `${t.voice.call(scoreCall(sc, rules).split('-'))}.`, point ? t.voice.gamePoint : ''].filter(Boolean).join(' '));
    },
    [speak],
  );

  // Timed games: when a court's time runs out, buzz and say so, once per game.
  const timed = useRef(new Set<string>());
  useEffect(() => {
    if (!session.settings.minutes) return;
    const check = () => {
      session.courts.forEach((g, i) => {
        const left = timeLeft(g, session.settings, Date.now());
        if (!g || left === null || left > 0 || timed.current.has(g.id)) return;
        timed.current.add(g.id);
        // An old game found long past its time (the app was closed) is not news.
        if (left < -60_000) return;
        buzz('done');
        if (prefs.voice) speak(t.voice.time(i + 1));
      });
    };
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [session.courts, session.settings, buzz, prefs.voice, speak]);

  /** The end of the day: save the session, then show its best moments. */
  const endSession = useCallback(
    (next: (s: Session, now: number) => Session) => {
      const rec = toRecord(session);
      closeSession(next);
      if (rec) setRecapId(rec.id);
    },
    [session, closeSession],
  );

  // Awards, worked out again from all sessions. A new one shows a banner once.
  const sessions = useMemo(() => allSessions(history.sessions, session), [history.sessions, session]);
  const awards = useMemo(() => evaluate(sessions), [sessions]);
  useEffect(() => {
    const fresh = newlyEarned(awards, history.seen);
    if (!fresh.length) return;
    setHistory((h) => ({ ...h, seen: [...h.seen, ...fresh] }));
    const id = fresh[fresh.length - 1];
    setBanner({ id, who: t.awards.how[id] });
    buzz('done');
  }, [awards, history.seen, setHistory, buzz]);

  const gate = useGate();

  if (guide || !prefs.guideDone) {
    return (
      <>
        <StatusBar style={c.mode === 'dark' ? 'light' : 'dark'} />
        <GuideScreen
          settings={session.settings}
          onDone={(st) => {
            act((x, now) =>
              updateSettings(x, { courts: gate.courts(st.courts) ? x.settings.courts : st.courts, rule: gate.rule(st.rule) ? x.settings.rule : st.rule, scoring: st.scoring }, now),
            );
            setPrefs({ ...prefs, guideDone: true });
            setGuide(false);
            setTab('courts');
            setStartAdding(Object.keys(session.players).length === 0);
          }}
        />
      </>
    );
  }
  const recapOf = recapId ? sessions.find((r) => r.id === recapId) : undefined;
  if (recapOf) {
    return (
      <>
        <StatusBar style="light" />
        <RecapScreen record={recapOf} meta={history.meta[recapOf.id]} awards={sessionAwards(awards, recapOf)} onClose={() => setRecapId(null)} />
      </>
    );
  }
  if (licences) {
    return (
      <>
        <StatusBar style={c.mode === 'dark' ? 'light' : 'dark'} />
        <Ambient />
        <LicencesScreen onClose={() => setLicences(false)} />
      </>
    );
  }
  if (board) {
    return (
      <>
        <StatusBar style={c.mode === 'dark' ? 'light' : 'dark'} />
        <Ambient />
        <BoardScreen session={session} onClose={() => setBoard(false)} />
      </>
    );
  }
  if (scoring !== null && session.courts[scoring]) {
    const ct = scoring;
    return (
      <>
        <StatusBar style="light" />
        <ScorerScreen
          session={session}
          court={ct}
          onRally={(team: Team) => {
            act((x) => scoreRally(x, ct, team));
            buzz('tap');
            if (prefs.callScore) sayScore(scoreRally(session, ct, team), ct, session);
          }}
          onUndo={() => act((x) => undoRally(x, ct))}
          onFirstServe={(team) => act((x) => setFirstServe(x, ct, team))}
          onSwap={(team) => act((x) => swapPartners(x, ct, team))}
          onSay={() => sayScore(session, ct)}
          calling={prefs.callScore}
          setCalling={(on) => setPrefs({ ...prefs, callScore: on })}
          onFinish={(winner) => {
            act((x, now) => finishGame(x, ct, winner, now));
            buzz('done');
            setScoring(null);
          }}
          onClose={() => setScoring(null)}
        />
      </>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={c.mode === 'dark' ? 'light' : 'dark'} />
      <Ambient />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        {tab === 'courts' ? <CourtsScreen session={session} act={act} undo={undo} canUndo={canUndo} closeSession={endSession} openScorer={setScoring} openBoard={() => setBoard(true)} openGuide={() => setGuide(true)} openPlayers={() => setTab('players')} groups={history.groups.length} past={history.sessions} startAdding={startAdding} buzz={buzz} /> : null}
        {tab === 'players' ? <PlayersScreen session={session} act={act} groups={history.groups} setGroups={(change) => setHistory((h) => ({ ...h, groups: change(h.groups) }))} /> : null}
        {tab === 'history' ? (
          <HistoryScreen
            sessions={sessions}
            awards={awards}
            meta={history.meta}
            places={history.places}
            setPlace={(id, p) => setHistory((h) => withPlace(h, id, p))}
            openRecap={setRecapId}
            setPhoto={(id, uri) => setHistory((h) => withPhoto(h, id, uri))}
          />
        ) : null}
        {tab === 'awards' ? <AwardsScreen awards={awards} sessions={sessions} goals={history.goals} setGoals={(goals) => setHistory((h) => ({ ...h, goals }))} /> : null}
        {tab === 'settings' ? <SettingsScreen session={session} act={act} closeSession={closeSession} endSession={endSession} prefs={prefs} setPrefs={setPrefs} openLicences={() => setLicences(true)} openGuide={() => setGuide(true)} /> : null}
      </SafeAreaView>
      <TabBar tab={tab} setTab={setTab} />
      {win ? <Celebrate key={win.key} court={win.court} names={win.names} score={win.score} onDone={closeWin} /> : null}
      {banner ? <Banner id={banner.id} who={banner.who} onDone={() => setBanner(null)} onOpen={() => { setBanner(null); setTab('awards'); }} /> : null}
    </View>
  );
}

function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const s = useS();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  // Out of the way while typing: it would sit on top of the add bar or behind the keyboard.
  const typing = useKeyboardUp();
  const items: [Tab, IconName, string][] = [
    ['courts', 'courts', t.tabs.courts],
    ['players', 'people', t.tabs.players],
    ['history', 'chart', t.tabs.history],
    ['awards', 'award', t.tabs.awards],
    ['settings', 'gear', t.tabs.settings],
  ];
  if (typing) return null;
  return (
    <View style={[s.tabWrap, { bottom: Math.max(insets.bottom, 10) + 6 }]} pointerEvents="box-none">
      <Glass radius={radius.pill} style={s.tabs} tint={c.bar}>
        {items.map(([key, icon, label]) => {
          const on = tab === key;
          return (
            <Pressable key={key} style={s.tab} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}>
              <View style={[s.tabIcon, on && s.tabIconOn]}>
                <Icon name={icon} size={21} tint={on ? (c.highlight) : c.mute} />
              </View>
              <Text style={[s.tabText, on && s.tabTextOn]} numberOfLines={1} maxFontSizeMultiplier={textCap.tight}>{label}</Text>
            </Pressable>
          );
        })}
      </Glass>
    </View>
  );
}

/** "Award unlocked" slides down from the top with the badge, then leaves by itself. */
function Banner({ id, who, onDone, onOpen }: { id: AwardId; who: string; onDone: () => void; onOpen: () => void }) {
  const s = useS();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const y = useRef(new Animated.Value(reduce ? 0 : -160)).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const show = reduce ? Animated.delay(0) : Animated.spring(y, { toValue: 0, useNativeDriver: native, damping: 16, stiffness: 160 });
    const hide = reduce ? Animated.delay(0) : Animated.timing(y, { toValue: -180, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: native });
    const run = Animated.sequence([show, Animated.delay(motion.banner), hide]);
    run.start(({ finished }) => finished && onDone());
    return () => run.stop();
  }, [y, reduce, onDone]);
  return (
    <Animated.View style={[s.bannerWrap, { top: insets.top + 6, transform: [{ translateY: y }] }]}>
      <Pressable onPress={onOpen} accessibilityRole="button">
        <Glass radius={radius.xl} style={s.banner} tint={c.bar}>
          <Spectrum height={2} style={s.bannerLine} />
          <View style={s.bannerCase}>
            <Image source={BADGES[id]} style={s.bannerBadge} resizeMode="contain" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.bannerKicker}>{t.awards.unlocked.toUpperCase()}</Text>
            <Text style={s.bannerName}>{t.awards.name[id]}</Text>
            {who ? <Text style={s.bannerWho} numberOfLines={2}>{who}</Text> : null}
          </View>
        </Glass>
      </Pressable>
    </Animated.View>
  );
}

const useS = themed((c) => ({
  tabWrap: { position: 'absolute', left: space.m, right: space.m },
  tabs: { flexDirection: 'row', paddingHorizontal: 6, paddingVertical: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 58 },
  tabIcon: { width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: c.accentSoft },
  tabText: { fontFamily: font.body, fontSize: 11.5, color: c.mute, marginTop: 2 },
  tabTextOn: { fontFamily: font.bodyBold, color: c.text },
  bannerWrap: { position: 'absolute', left: space.m, right: space.m },
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.s },
  bannerLine: { position: 'absolute', left: space.xl, right: space.xl, top: 0 },
  bannerCase: { width: 64, height: 72, borderRadius: 18, backgroundColor: c.showcase, alignItems: 'center', justifyContent: 'center' },
  bannerBadge: { width: 52, height: 64 },
  bannerKicker: { fontFamily: font.micro, fontSize: 12.5, letterSpacing: 1, color: c.highlight },
  bannerName: { fontFamily: font.heading, fontSize: 25, color: c.text },
  bannerWho: { fontFamily: font.body, fontSize: 13, color: c.mute },
}));

