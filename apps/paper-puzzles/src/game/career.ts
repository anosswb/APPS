/**
 * Reasons to come back, in the paper's own words: a job title that rises with puzzles solved, days in a
 * row, and three small assignments a day that pay an ink bottle. Plain functions, no screen code.
 * Days are local "YYYY-MM-DD" keys.
 */
import { dateKey, keyToDate } from './daily';
import { hashString } from './rng';

export const RANKS = [0, 5, 15, 35, 70, 120, 200, 350] as const;

export interface Rank {
  /** index into the names in en.ts */
  index: number;
  /** puzzles solved since this title, and needed for the next (null at the top) */
  into: number;
  needed: number | null;
}

export function rankOf(solved: number): Rank {
  let index = 0;
  while (index + 1 < RANKS.length && solved >= RANKS[index + 1]) index++;
  const next = RANKS[index + 1];
  return { index, into: solved - RANKS[index], needed: next === undefined ? null : next - RANKS[index] };
}

export function daysBetween(from: string, to: string): number {
  return Math.round((keyToDate(to).getTime() - keyToDate(from).getTime()) / 86400000);
}

/** Every puzzle this player has ever finished, from what is already saved. */
export function totalSolved(s: { daily: Record<string, unknown>; book: { solved: number }; challenge: { ink: { level: number }; race: { level: number } } }): number {
  return Object.keys(s.daily).length + s.book.solved + s.challenge.ink.level - 1 + s.challenge.race.level - 1;
}

export interface Run {
  /** days in a row with at least one solved puzzle */
  days: number;
  /** the last day a puzzle was solved, '' = never */
  last: string;
  /** the day a missed day was last forgiven */
  forgiven: string;
}

/** One missed day a week is forgiven, quietly: a single bad night must not wipe weeks. */
const FORGIVE_EVERY = 7;

/** The run after a solve on `today`. */
export function runAfterSolve(run: Run, today: string): Run {
  if (!run.last) return { days: 1, last: today, forgiven: run.forgiven };
  const gap = daysBetween(run.last, today);
  if (gap <= 0) return run;
  if (gap === 1) return { days: run.days + 1, last: today, forgiven: run.forgiven };
  if (gap === 2 && (!run.forgiven || daysBetween(run.forgiven, today) >= FORGIVE_EVERY)) return { days: run.days + 1, last: today, forgiven: today };
  return { days: 1, last: today, forgiven: run.forgiven };
}

/** What to show today: 0 once the run can no longer be continued. */
export function runShown(run: Run, today: string): number {
  if (!run.last) return 0;
  const gap = daysBetween(run.last, today);
  if (gap <= 1) return run.days;
  return gap === 2 && (!run.forgiven || daysBetween(run.forgiven, today) >= FORGIVE_EVERY) ? run.days : 0;
}

export type TaskKind = 'daily' | 'ink' | 'race' | 'free' | 'clean' | 'any';

export interface Task {
  kind: TaskKind;
  want: number;
}

/** Today's three assignments: today's puzzle, one challenge, and one more. The same all day. */
export function tasksFor(day: string): Task[] {
  const pick = hashString(`tasks-${day}`);
  const challenge: Task = pick % 3 === 0 ? { kind: 'race', want: 1 } : { kind: 'ink', want: 2 };
  const extra: Task[] = [
    { kind: 'clean', want: 1 },
    { kind: 'free', want: 2 },
    { kind: 'any', want: 4 },
  ];
  return [{ kind: 'daily', want: 1 }, challenge, extra[(pick >>> 8) % extra.length]];
}

export interface Desk {
  /** the day these counts belong to */
  day: string;
  done: Partial<Record<TaskKind, number>>;
  /** the bottle for all three was given; then it can be doubled once with a video */
  paid: boolean;
  doubled: boolean;
  /** bottles taken with a video from the front page today */
  videos: number;
  /** what the last solve paid, for the solved page. Not kept after a restart */
  last?: { tokens: number; promoted: boolean };
}

export const freshDesk = (day = ''): Desk => ({ day, done: {}, paid: false, doubled: false, videos: 0 });

export const deskFor = (desk: Desk, today: string): Desk => (desk.day === today ? desk : freshDesk(today));

export interface Solved {
  mode: 'daily' | 'past' | 'book' | 'ink' | 'race';
  hints: number;
}

/** Counts one solve. `reward` is true once, when the third assignment is finished. */
export function deskAfterSolve(desk: Desk, today: string, s: Solved): { desk: Desk; reward: boolean } {
  const now = deskFor(desk, today);
  const done = { ...now.done };
  const add = (kind: TaskKind) => (done[kind] = (done[kind] ?? 0) + 1);
  add('any');
  if (s.mode === 'daily') add('daily');
  if (s.mode === 'ink') add('ink');
  if (s.mode === 'race') add('race');
  if (s.mode === 'book') add('free');
  if (s.hints === 0 && s.mode !== 'ink' && s.mode !== 'race') add('clean');
  const all = tasksFor(today).every((t) => (done[t.kind] ?? 0) >= t.want);
  return { desk: { ...now, done, paid: now.paid || all }, reward: all && !now.paid };
}

/** Tokens: won with every solved puzzle, never sold. They buy help inside the ink and clock puzzles. */
export const FREE_TOKENS = 5;
export const HINT_COST = 3;
export const ROOM_COST = 5;
/** what ROOM_COST buys */
export const ROOM_DROPS = 2;
export const ROOM_MS = 20 * 1000;

/** One for finishing, one more for doing it with no help, one more for a big puzzle (9 x 9 and up). */
export function tokensFor(n: number, helped: boolean): number {
  return 1 + (helped ? 0 : 1) + (n >= 9 ? 1 : 0);
}

export const today = () => dateKey(new Date());
