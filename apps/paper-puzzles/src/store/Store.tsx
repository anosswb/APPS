import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { SAVE_KEY } from '../config/app';
import { bookSpec, nextPace } from '../game/book';
import { deskAfterSolve, deskFor, rankOf, runAfterSolve, Solved, today, tokensFor, totalSolved } from '../game/career';
import { afterInk, afterRace, ChallengeKind, ChallengeRun } from '../game/challenge';
import { dailySpec } from '../game/daily';
import { CARD_TOKENS, finishesCard } from '../game/postcards';
import { recordChallenge, recordSolve } from '../game/records';
import { ReminderState } from '../reminder/plan';
import { ThemeChoice } from '../theme/ThemeContext';
import { freshSave, GameSave, migrate, Save } from './save';

interface StoreApi {
  save: Save;
  ready: boolean;
  keepGame: (id: string, game: GameSave) => void;
  finishDaily: (key: string, ms: number, hints: number) => void;
  finishBook: (id: string, hints: number, ms: number) => void;
  setTheme: (theme: ThemeChoice) => void;
  setHapticsOn: (on: boolean) => void;
  setSoundOn: (on: boolean) => void;
  setSeenRules: () => void;
  unlockDay: (key: string) => void;
  setFullEdition: (owned: boolean) => void;
  markAdShown: (now: number) => void;
  setStatsOn: (on: boolean) => void;
  setReminder: (change: Partial<ReminderState>) => void;
  /** a challenge attempt ended. helped = won only after extra time or ink */
  finishChallenge: (kind: ChallengeKind, won: boolean, helped: boolean, n: number, raceMs?: number) => void;
  /** keep (or with null, clear) the challenge attempt in progress */
  keepRun: (kind: ChallengeKind, run: ChallengeRun | null) => void;
  /** add bought bottles, or spend one (-1) */
  changeBottles: (by: number) => void;
  /** pay for help inside a challenge */
  spendTokens: (n: number) => void;
  /** a bottle for watching a video: 'double' the assignments' pay, or one from the front page */
  videoBottle: (from: 'double' | 'desk') => void;
}

/** What every solved puzzle counts toward: days in a row and today's assignments (a bottle when all three are done). */
function credit(before: Save, s: Save, solve: Solved & { n: number; helped: boolean; bonus?: number }): Save {
  const day = today();
  const { desk, reward } = deskAfterSolve(s.desk, day, solve);
  // one bottle for the three assignments, and one for a new job title
  const promoted = rankOf(totalSolved(s)).index > rankOf(totalSolved(before)).index;
  const tokens = tokensFor(solve.n, solve.helped) + (solve.bonus ?? 0);
  return {
    ...s,
    desk: { ...desk, last: { tokens, promoted } },
    run: runAfterSolve(s.run, day),
    bottles: s.bottles + (reward ? 1 : 0) + (promoted ? 1 : 0),
    tokens: s.tokens + tokens,
  };
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [save, setSave] = useState<Save>(freshSave);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(SAVE_KEY)
      .then((text) => {
        if (!alive) return;
        if (text) setSave(migrate(JSON.parse(text)));
      })
      .catch((error) => {
        // A broken save must never block the app. We start fresh and say so in the log.
        console.warn('Could not read the save', error);
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(SAVE_KEY, JSON.stringify(save)).catch((error) => console.warn('Could not write the save', error));
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [save, ready]);

  const keepGame = useCallback((id: string, game: GameSave) => {
    setSave((s) => ({ ...s, games: { ...s.games, [id]: game } }));
  }, []);

  const finishDaily = useCallback((key: string, ms: number, hints: number) => {
    setSave((s) => {
      if (s.daily[key]) return s;
      return credit(s, { ...s, daily: { ...s.daily, [key]: { ms, hints } }, records: recordSolve(s.records, dailySpec(key).n, ms, hints) }, { mode: key === today() ? 'daily' : 'past', hints, n: dailySpec(key).n, helped: hints > 0 });
    });
  }, []);

  const finishBook = useCallback((id: string, hints: number, ms: number) => {
    setSave((s) => {
      const games = { ...s.games };
      delete games[id];
      return credit(s, {
        ...s,
        games,
        records: recordSolve(s.records, bookSpec(s.book.level, s.book.relief).n, ms, hints),
        book: {
          level: s.book.level + 1,
          solved: s.book.solved + 1,
          ...nextPace({ relief: s.book.relief, fast: s.book.fast }, bookSpec(s.book.level, s.book.relief), hints, ms),
        },
      }, { mode: 'book', hints, n: bookSpec(s.book.level, s.book.relief).n, helped: hints > 0 });
    });
  }, []);

  const setTheme = useCallback((theme: ThemeChoice) => {
    setSave((s) => ({ ...s, settings: { ...s.settings, theme } }));
  }, []);

  const setHapticsOn = useCallback((on: boolean) => {
    setSave((s) => ({ ...s, settings: { ...s.settings, haptics: on } }));
  }, []);

  const setSoundOn = useCallback((on: boolean) => {
    setSave((s) => ({ ...s, settings: { ...s.settings, sound: on } }));
  }, []);

  const setSeenRules = useCallback(() => {
    setSave((s) => (s.seenRules ? s : { ...s, seenRules: true }));
  }, []);

  const unlockDay = useCallback((key: string) => {
    setSave((s) => (s.money.unlockedDays.includes(key) ? s : { ...s, money: { ...s.money, unlockedDays: [...s.money.unlockedDays, key] } }));
  }, []);

  const setFullEdition = useCallback((owned: boolean) => {
    setSave((s) => (s.money.fullEdition === owned ? s : { ...s, money: { ...s.money, fullEdition: owned } }));
  }, []);

  const setStatsOn = useCallback((on: boolean) => {
    setSave((s) => ({ ...s, stats: { ...s.stats, on } }));
  }, []);

  const setReminder = useCallback((change: Partial<ReminderState>) => {
    setSave((s) => ({ ...s, reminder: { ...s.reminder, ...change } }));
  }, []);

  const finishChallenge = useCallback((kind: ChallengeKind, won: boolean, helped: boolean, n: number, raceMs?: number) => {
    setSave((s) => {
      const next: Save = {
        ...s,
        // a race won without extra time also counts for the best-time list
        records: recordChallenge(raceMs !== undefined && !helped ? recordSolve(s.records, n, raceMs, 0) : s.records, kind, won, helped),
        challenge:
          kind === 'race'
            ? { ...s.challenge, race: afterRace(s.challenge.race, won, helped) }
            : { ...s.challenge, ink: afterInk(s.challenge.ink, won, helped) },
      };
      return won ? credit(s, next, { mode: kind, hints: 0, n, helped, bonus: kind === 'ink' && finishesCard(s.challenge.ink.level) ? CARD_TOKENS : 0 }) : next;
    });
  }, []);

  const keepRun = useCallback((kind: ChallengeKind, run: ChallengeRun | null) => {
    setSave((s) => {
      const runs = { ...s.runs };
      if (run) runs[kind] = run;
      else delete runs[kind];
      return { ...s, runs };
    });
  }, []);

  const changeBottles = useCallback((by: number) => {
    setSave((s) => ({ ...s, bottles: Math.max(0, s.bottles + by) }));
  }, []);

  const spendTokens = useCallback((n: number) => {
    setSave((s) => ({ ...s, tokens: Math.max(0, s.tokens - n) }));
  }, []);

  const videoBottle = useCallback((from: 'double' | 'desk') => {
    setSave((s) => {
      const desk = deskFor(s.desk, today());
      if (from === 'double' && (!desk.paid || desk.doubled)) return s;
      return { ...s, bottles: s.bottles + 1, desk: from === 'double' ? { ...desk, doubled: true } : { ...desk, videos: desk.videos + 1 } };
    });
  }, []);

  const markAdShown = useCallback((now: number) => {
    setSave((s) => ({ ...s, money: { ...s.money, lastAdAt: now } }));
  }, []);

  return (
    <Ctx.Provider value={{ save, ready, keepGame, finishDaily, finishBook, setTheme, setHapticsOn, setSoundOn, setSeenRules, unlockDay, setFullEdition, markAdShown, setStatsOn, setReminder, finishChallenge, keepRun, changeBottles, spendTokens, videoBottle }}>{children}</Ctx.Provider>
  );
}

export function useStore(): StoreApi {
  const api = useContext(Ctx);
  if (!api) throw new Error('useStore needs a StoreProvider above it');
  return api;
}
