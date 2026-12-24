/** What the two challenges hold for this player right now. The front page and the game ask the same question here. */
import { daysBetween } from './career';
import { ChallengeKind, ChallengeRun, ChallengeSave, challengePuzzle, inkDrops, raceLimitMs } from './challenge';
import { easeFor, inkSlack, raceFactor } from './flow';
import { Records } from './records';
import { Puzzle } from './types';

export interface NextChallenge {
  puzzle: Puzzle;
  ease: number;
  /** drops of ink, or the clock in ms */
  room: number;
  /** the saved attempt this continues, if any */
  run?: ChallengeRun;
}

export function nextChallenge(
  save: { challenge: ChallengeSave; records: Records; runs: Partial<Record<ChallengeKind, ChallengeRun>>; run: { last: string } },
  kind: ChallengeKind,
  day: string,
): NextChallenge {
  const state = save.challenge[kind];
  const kept = save.runs[kind];
  const run = kept && kept.level === state.level ? kept : undefined;
  const away = save.run.last ? daysBetween(save.run.last, day) : 0;
  const ease = run ? (run.ease ?? 0) : easeFor(state.level, state.fails ?? 0, save.records[kind].streak, away);
  const puzzle = challengePuzzle(kind, state.level, ease);
  const room = run
    ? run.room
    : kind === 'race'
      ? raceLimitMs(puzzle.n, puzzle.grade, raceFactor(save.challenge.race.factor, state.level, away))
      : inkDrops(puzzle.solution.filter(Boolean).length, inkSlack(save.challenge.ink.slack, state.level, away));
  return { puzzle, ease, room, run: run && run.marks.length === puzzle.n * puzzle.n ? run : undefined };
}
