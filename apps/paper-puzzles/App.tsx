import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Newsreader_700Bold } from '@expo-google-fonts/newsreader/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MONEY_MODE } from './src/config/money';
import { bookPuzzle } from './src/game/book';
import { Month, monthOf } from './src/game/archive';
import { ChallengeKind } from './src/game/challenge';
import { totalSolved } from './src/game/career';
import { nextChallenge } from './src/game/next';
import { dailyPuzzle, dateKey, keyToDate } from './src/game/daily';
import { t } from './src/i18n/en';
import { ads } from './src/money/ads';
import { CardWon } from './src/ui/CardWon';
import { DeskNote } from './src/ui/DeskNote';
import { purchases } from './src/money/purchases';
import { adMood } from './src/money/mood';
import { bookLocked, bottleShopOpen, interstitialDue, puzzlesFinished } from './src/money/rules';
import { planReminders, shouldAsk } from './src/reminder/plan';
import { ReminderAsk } from './src/reminder/ReminderAsk';
import { reminders } from './src/reminder/reminders';
import { Album } from './src/screens/Album';
import { Archive } from './src/screens/Archive';
import { FullEdition } from './src/screens/FullEdition';
import { Game } from './src/screens/Game';
import { Home } from './src/screens/Home';
import { Licenses } from './src/screens/Licenses';
import { Rules } from './src/screens/Rules';
import { Settings } from './src/screens/Settings';
import { configureStats, count } from './src/stats/stats';
import { GameSave } from './src/store/save';
import { StoreProvider, useStore } from './src/store/Store';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { setHaptics } from './src/ui/haptics';
import { initSound, setSound } from './src/ui/sound';

type Route =
  | { name: 'home' }
  | { name: 'daily'; key: string; back?: Route }
  | { name: 'archive'; month: Month }
  | { name: 'settings' }
  | { name: 'album' }
  | { name: 'licenses' }
  | { name: 'full'; back: Route }
  | { name: 'book'; level: number; relief: number }
  | { name: 'challenge'; kind: ChallengeKind; level: number; attempt: number }
  | { name: 'rules'; back: Route };

function Screens() {
  const { c, dark } = useTheme();
  const store = useStore();
  const { save } = store;
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [today, setToday] = useState(() => dateKey(new Date()));
  /** goes up each time the app comes back to the front, so the week of reminders is planned again */
  const [wakes, setWakes] = useState(0);
  const [askResult, setAskResult] = useState<'on' | 'blocked' | null>(null);

  useEffect(() => setHaptics(save.settings.haptics), [save.settings.haptics]);
  useEffect(() => setSound(save.settings.sound), [save.settings.sound]);
  useEffect(() => initSound(), []);
  useEffect(() => configureStats(save.stats.on, save.stats.id), [save.stats.on, save.stats.id]);
  useEffect(() => {
    if (store.ready) count('app_open');
  }, [store.ready]);

  // Money: get ads ready (Android) and ask the store what is owned (iPhone). Both are quiet no-ops elsewhere.
  const { setFullEdition, markAdShown } = store;
  useEffect(() => {
    ads.init().catch((error) => console.warn('Ads did not start', error));
  }, []);
  /** goes up when the store has answered, so the screens ask again what can be sold */
  const [, setStoreAnswers] = useState(0);
  useEffect(() => {
    purchases
      .init()
      .then(() => (purchases.available() ? purchases.ownsFullEdition() : null))
      .then((owned) => {
        if (owned !== null) setFullEdition(owned);
        setStoreAnswers((n) => n + 1);
      })
      .catch((error) => console.warn('The store did not answer', error));
  }, [setFullEdition, wakes]);
  const canSell = purchases.available();
  const bookIsLocked = bookLocked(save.book.level, MONEY_MODE, canSell, save.money);

  // A new day gives a new puzzle when the app comes back to the front.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setToday(dateKey(new Date()));
        setWakes((n) => n + 1);
      }
    });
    return () => sub.remove();
  }, []);

  // The daily reminder: plan the next week of notes whenever something that matters changes.
  const { setReminder } = store;
  const reminderOn = save.reminder.on;
  const reminderTime = save.reminder.time;
  const solvedToday = !!save.daily[today];
  useEffect(() => {
    if (!store.ready || !reminders.available()) return;
    const plan = async () => {
      if (!reminderOn) return reminders.clear();
      // The player may have switched notes off in the phone's own settings. Then there is nothing to plan.
      if (!(await reminders.allowed())) return;
      await reminders.set(planReminders(new Date(), reminderTime, (key) => key === today && solvedToday));
    };
    plan().catch((error) => console.warn('Could not plan the reminder', error));
  }, [store.ready, reminderOn, reminderTime, today, solvedToday, wakes]);

  // A tap on the note opens today's puzzle.
  useEffect(
    () =>
      reminders.onOpen(() => {
        count('reminder_open');
        const key = dateKey(new Date());
        setToday(key);
        setRoute({ name: 'daily', key });
      }),
    [],
  );

  const answerReminder = useCallback(
    async (yes: boolean) => {
      if (!yes) {
        setReminder({ asked: true, on: false });
        count('reminder_answer', { value: 'no' });
        return;
      }
      let ok = false;
      try {
        ok = await reminders.ask();
      } catch (error) {
        console.warn('Could not ask for notes', error);
      }
      setAskResult(ok ? 'on' : 'blocked');
      setReminder({ asked: true, on: ok });
      count('reminder_answer', { value: ok ? 'yes' : 'blocked' });
    },
    [setReminder],
  );
  // The thank-you line belongs to the puzzle it was answered on.
  useEffect(() => setAskResult(null), [route]);

  // Android back button: leave a puzzle or the rules, never close the app by surprise.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'home') return false;
      setRoute(route.name === 'licenses' ? { name: 'settings' } : route.name === 'rules' || route.name === 'full' ? route.back : route.name === 'daily' && route.back ? route.back : { name: 'home' });
      return true;
    });
    return () => sub.remove();
  }, [route]);

  // Count each puzzle opened and each visit to the rules or the full-edition page.
  useEffect(() => {
    if (route.name === 'rules') count('rules_seen');
    else if (route.name === 'archive') count('past_puzzles_open');
    else if (route.name === 'full') count('full_edition_view', { from: route.back.name === 'archive' ? 'calendar' : 'home' });
  }, [route.name]); // eslint-disable-line react-hooks/exhaustive-deps

  // A challenge is fixed when the attempt starts: which puzzle (the hidden algorithm, flow.ts) and how much room.
  // A half-played attempt comes back exactly as it was.
  const attempt = useMemo(() => (route.name === 'challenge' ? nextChallenge(save, route.kind, today) : null), [route]); // eslint-disable-line react-hooks/exhaustive-deps

  const puzzle = useMemo(() => {
    if (route.name === 'daily') return dailyPuzzle(route.key);
    if (route.name === 'book') return bookPuzzle(route.level, route.relief);
    return attempt?.puzzle ?? null;
  }, [route, attempt]);

  const keep = useCallback(
    (game: GameSave) => {
      if (puzzle) store.keepGame(puzzle.id, game);
    },
    [puzzle, store],
  );

  const challengeRun = attempt?.run;
  const challengeRoom = attempt?.room ?? 0;

  const openChallenge = useCallback(
    (kind: ChallengeKind, attempt = 0) => {
      const next: Route = { name: 'challenge', kind, level: save.challenge[kind].level, attempt };
      if (!save.seenRules) {
        store.setSeenRules();
        setRoute({ name: 'rules', back: next });
      } else setRoute(next);
    },
    [save.challenge, save.seenRules, store],
  );
  useEffect(() => {
    if (route.name === 'challenge' && puzzle) count('challenge_start', { kind: route.kind, level: route.level, size: puzzle.n, grade: puzzle.grade, room: route.kind === 'race' ? challengeRoom / 1000 : challengeRoom, ease: attempt?.ease });
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Keep playing" in a challenge: one optional video. If no video is ready the player keeps going anyway:
  // nobody is left waiting for an ad that is not there.
  const keepPlaying = useCallback(async () => {
    const result = await ads.showRewarded();
    count('video_result', { result });
    return result !== 'dismissed';
  }, []);

  const openBook = useCallback(() => {
    if (bookIsLocked) {
      setRoute({ name: 'full', back: { name: 'home' } });
      return;
    }
    const next: Route = { name: 'book', level: save.book.level, relief: save.book.relief };
    if (!save.seenRules) {
      store.setSeenRules();
      setRoute({ name: 'rules', back: next });
    } else setRoute(next);
  }, [bookIsLocked, save.book.level, save.book.relief, save.seenRules, store]);

  // After a Book puzzle: maybe one full-screen ad (Android, by the rules in money/rules.ts), then the next puzzle.
  // After a won puzzle the player taps "Next": the one moment a full-screen ad may come (rules.ts decides).
  const maybeAd = useCallback(async () => {
    const finished = puzzlesFinished({ book: save.book.level, ink: save.challenge.ink.level, race: save.challenge.race.level });
    if (!interstitialDue(MONEY_MODE, finished, Date.now(), save.money, adMood.now())) return;
    try {
      if (await ads.showInterstitial()) {
        adMood.adShown();
        markAdShown(Date.now());
        count('ad_shown');
      }
    } catch (error) {
      console.warn('Ad error', error);
    }
  }, [markAdShown, save.book.level, save.challenge, save.money]);

  const nextBook = useCallback(async () => {
    await maybeAd();
    if (bookIsLocked) setRoute({ name: 'full', back: { name: 'home' } });
    else setRoute({ name: 'book', level: save.book.level, relief: save.book.relief });
  }, [bookIsLocked, maybeAd, save.book.level, save.book.relief]);

  // A video the player chose to watch. If none is ready they are not made to wait.
  const watchFor = useCallback(async (from: 'double' | 'desk') => {
    const result = await ads.showRewarded();
    count('bottle_video', { from, result });
    return result !== 'dismissed';
  }, []);
  // Puzzles solved when this page was opened: the solved page shows its pay only for a fresh solve.
  const solvedAtOpen = useMemo(() => totalSolved(save), [route]); // eslint-disable-line react-hooks/exhaustive-deps
  const deskNote = <DeskNote fresh={totalSolved(save) > solvedAtOpen} onVideo={MONEY_MODE === 'ads' ? () => watchFor('double') : undefined} />;

  // Back to the front page after a won puzzle: the same ad rules as "Next". Never after the daily puzzle.
  const doneHome = useCallback(async () => {
    await maybeAd();
    setRoute({ name: 'home' });
  }, [maybeAd]);

  const goNextChallenge = useCallback(
    async (kind: ChallengeKind) => {
      await maybeAd();
      openChallenge(kind);
    },
    [maybeAd, openChallenge],
  );

  let screen: React.ReactNode;
  if (route.name === 'rules') {
    screen = <Rules onDone={() => setRoute(route.back)} />;
  } else if (route.name === 'full') {
    screen = <FullEdition onExit={() => setRoute(route.back)} />;
  } else if (route.name === 'settings') {
    screen = (
      <Settings
        onExit={() => setRoute({ name: 'home' })}
        onRules={() => setRoute({ name: 'rules', back: route })}
        onLicenses={() => setRoute({ name: 'licenses' })}
      />
    );
  } else if (route.name === 'album') {
    screen = <Album onExit={() => setRoute({ name: 'home' })} />;
  } else if (route.name === 'licenses') {
    screen = <Licenses onExit={() => setRoute({ name: 'settings' })} />;
  } else if (route.name === 'archive') {
    screen = (
      <Archive
        today={today}
        month={route.month}
        onMonth={(month) => setRoute({ name: 'archive', month })}
        onOpen={(key) => setRoute({ name: 'daily', key, back: route })}
        onExit={() => setRoute({ name: 'home' })}
        onFullEdition={() => setRoute({ name: 'full', back: route })}
      />
    );
  } else if (route.name === 'daily' && puzzle) {
    screen = (
      <Game
        key={puzzle.id}
        puzzle={puzzle}
        title={route.key === today ? t.home.dailyTitle(keyToDate(route.key)) : t.archive.dayTitle(keyToDate(route.key))}
        initial={save.games[puzzle.id]}
        bestBefore={save.records.best[String(puzzle.n)]}
        alreadySolved={!!save.daily[route.key]}
        afterLine={route.key === today ? t.game.dailyDone : undefined}
        afterExtra={
          <>
            {deskNote}
            {route.key === today && (askResult || shouldAsk(save.reminder, reminders.available(), solvedToday)) ? (
              <ReminderAsk result={askResult} time={save.reminder.time} onAnswer={(yes) => void answerReminder(yes)} />
            ) : null}
          </>
        }
        nextLabel={t.challenge.keepGoing(save.challenge.ink.level)}
        onNext={() => openChallenge('ink')}
        onKeep={keep}
        onSolved={(ms, hints) => {
          store.finishDaily(route.key, ms, hints);
          adMood.game(true);
          count('puzzle_solved', { kind: route.key === today ? 'daily' : 'past', size: puzzle.n, grade: puzzle.grade, seconds: ms / 1000, hints });
        }}
        onHint={(kind, what) => count('hint_used', { kind, what })}
        onStuck={() => count('stuck_nudge', { kind: route.key === today ? 'daily' : 'past', size: puzzle.n, grade: puzzle.grade })}
        onExit={() => setRoute(route.back ?? { name: 'home' })}
        onRules={() => setRoute({ name: 'rules', back: route })}
      />
    );
  } else if (route.name === 'book' && puzzle) {
    screen = (
      <Game
        key={puzzle.id}
        puzzle={puzzle}
        title={t.home.bookTitle(route.level)}
        initial={save.games[puzzle.id]}
        bestBefore={save.records.best[String(puzzle.n)]}
        showLegend={route.level <= 3}
        afterExtra={deskNote}
        onDone={() => void doneHome()}
        onKeep={keep}
        onSolved={(ms, hints) => {
          store.finishBook(puzzle.id, hints, ms);
          adMood.game(true);
          count('puzzle_solved', { kind: 'book', size: puzzle.n, grade: puzzle.grade, level: route.level, seconds: ms / 1000, hints, relief: route.relief });
        }}
        onHint={(kind, what) => count('hint_used', { kind, what })}
        onStuck={() => count('stuck_nudge', { kind: 'book', size: puzzle.n, grade: puzzle.grade })}
        onNext={() => void nextBook()}
        onExit={() => setRoute({ name: 'home' })}
        onRules={() => setRoute({ name: 'rules', back: route })}
      />
    );
  } else if (route.name === 'challenge' && puzzle) {
    const kind = route.kind;
    screen = (
      <Game
        key={`${puzzle.id}-${route.attempt}`}
        puzzle={puzzle}
        title={t.challenge.title[kind](route.level)}
        challenge={{ kind, room: challengeRoom }}
        reward={kind === 'ink' ? <CardWon level={route.level} width={280} /> : undefined}
        afterExtra={deskNote}
        onDone={() => void doneHome()}
        initial={challengeRun ? { marks: challengeRun.marks, ms: challengeRun.ms, hints: 0 } : undefined}
        resume={challengeRun}
        bottles={save.bottles}
        onBottle={() => store.changeBottles(-1)}
        tokens={save.tokens}
        onSpend={(n, what) => {
          store.spendTokens(n);
          count('token_spent', { kind, what });
        }}
        onShop={bottleShopOpen(MONEY_MODE, canSell) ? () => setRoute({ name: 'full', back: route }) : undefined}
        onKeepRun={(run) => store.keepRun(kind, run ? { ...run, level: route.level, room: challengeRoom, ease: attempt?.ease ?? 0 } : null)}
        bestBefore={save.records.best[String(puzzle.n)]}
        afterLine={save.records[kind].streak >= 2 ? t.records.run(save.records[kind].streak, save.records[kind].best) : undefined}
        canContinue={MONEY_MODE === 'ads'}
        onContinue={keepPlaying}
        onRetry={() => setRoute({ ...route, attempt: route.attempt + 1 })}
        onLost={(right, total, ms) => {
          adMood.game(false);
          store.finishChallenge(kind, false, false, puzzle.n);
          count('challenge_end', { kind, result: 'lost', level: route.level, size: puzzle.n, grade: puzzle.grade, seconds: ms / 1000, closeness: Math.round((right / total) * 100) });
        }}
        nextLabel={t.challenge.next[kind]}
        onKeep={() => {}}
        onSolved={(ms, _hints, helped) => {
          adMood.game(true);
          store.finishChallenge(kind, true, helped, puzzle.n, kind === 'race' ? ms : undefined);
          count('challenge_end', { kind, result: 'won', level: route.level, size: puzzle.n, grade: puzzle.grade, seconds: ms / 1000, closeness: 100, helped });
        }}
        onNext={() => void goNextChallenge(kind)}
        onExit={() => setRoute({ name: 'home' })}
        onRules={() => setRoute({ name: 'rules', back: route })}
      />
    );
  } else {
    screen = (
      <Home
        today={today}
        onDaily={() => setRoute({ name: 'daily', key: today })}
        onBook={openBook}
        onChallenge={openChallenge}
        onBottleVideo={() => void watchFor('desk').then((ok) => ok && store.videoBottle('desk'))}
        onRules={() => setRoute({ name: 'rules', back: { name: 'home' } })}
        onArchive={() => setRoute({ name: 'archive', month: monthOf(today) })}
        onAlbum={() => setRoute({ name: 'album' })}
        onSettings={() => setRoute({ name: 'settings' })}
        onFullEdition={canSell ? () => setRoute({ name: 'full', back: { name: 'home' } }) : undefined}
        bookIsLocked={bookIsLocked}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {store.ready ? screen : null}
      <StatusBar style={dark ? 'light' : 'dark'} />
    </View>
  );
}

function Themed() {
  const { save } = useStore();
  return (
    <ThemeProvider choice={save.settings.theme}>
      <Screens />
    </ThemeProvider>
  );
}

export default function App() {
  const [loaded, error] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_700Bold,
    LibreFranklin_500Medium,
    LibreFranklin_700Bold,
  });
  if (error) console.warn('Fonts did not load, falling back to system fonts', error);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Themed />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
