/**
 * The hidden algorithm: which puzzle and how much room this player gets next, so that they stay where the
 * game is neither boring nor too much (playbook/06). Nothing here is shown to the player.
 *
 * What it may do: choose a gentler or a tougher puzzle, and give more or less ink or time, BETWEEN attempts.
 * What it never does: change a puzzle while it is played, make a loss on purpose, or look at money.
 *
 *   first levels   a generous pot and clock, so the first wins come fast
 *   two losses     the next try is a gentler puzzle; three or more, a smaller one too
 *   hot run        five wins in a row and the next puzzle is a step tougher
 *   back again     after three days away, the first puzzles are kinder
 */
import { INK, RACE } from './challenge';

/** 2 = smaller and gentler · 1 = gentler · 0 = as written · -1 = a step tougher */
export type Ease = -1 | 0 | 1 | 2;

/** Levels that are made very winnable. */
export const WELCOME_LEVELS = 3;
/** Wins in a row before the puzzles step up. */
export const HOT_RUN = 5;
/** Days without playing that count as having been away. */
export const AWAY_DAYS = 3;

export function easeFor(level: number, fails: number, winRun: number, daysAway: number): Ease {
  if (fails >= 3) return 2;
  if (fails >= 2) return 1;
  if (daysAway >= AWAY_DAYS) return 1;
  if (fails === 0 && winRun >= HOT_RUN && level > WELCOME_LEVELS) return -1;
  return 0;
}

export function inkSlack(slack: number, level: number, daysAway: number): number {
  let out = slack;
  if (level <= WELCOME_LEVELS) out = Math.max(out, INK.max - 1);
  if (daysAway >= AWAY_DAYS) out += 2;
  return Math.min(INK.max, out);
}

export function raceFactor(factor: number, level: number, daysAway: number): number {
  let out = factor;
  if (level <= WELCOME_LEVELS) out = Math.max(out, 3.5);
  if (daysAway >= AWAY_DAYS) out *= 1.2;
  return Math.min(RACE.max, out);
}
