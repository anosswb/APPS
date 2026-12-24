// Who serves, from which side, and where all four players stand (doubles). Worked out from the rallies.
// The one rule (USA Pickleball, read 24 Dec 2026): a team's starting player is on the right when the team's
// score is even and on the left when it is odd, in side-out and in rally scoring. After a side out the player on
// the right serves. The starting player of each team is the first name of the pair.
import { applyRally, other, ScoreRules, ScoreState, startState, Team } from './scoring';

export type Side = 'right' | 'left';
/** 0 or 1: which player of the pair. */
export type Mate = 0 | 1;

export interface Positions {
  /** Who stands on the right half of their own side, facing the net. */
  right: Record<Team, Mate>;
  server: { team: Team; mate: Mate; side: Side };
  /** The player who must return this serve: straight across the diagonal. */
  receiver: { team: Team; mate: Mate };
}

const flip = (m: Mate): Mate => (m === 0 ? 1 : 0);
const rightOf = (score: number): Mate => (score % 2 === 0 ? 0 : 1);

export function positions(rallies: readonly Team[], rules: ScoreRules, firstServe: Team = 'A'): Positions {
  let s: ScoreState = startState(rules, firstServe);
  let mate: Mate = 0;
  for (const team of rallies) {
    const next = applyRally(s, team, rules);
    if (next.serving !== s.serving) mate = rightOf(next.serving === 'A' ? next.a : next.b);
    else if (next.server !== s.server) mate = flip(mate); // the partner serves, from where they stand
    s = next;
  }
  const right = { A: rightOf(s.a), B: rightOf(s.b) };
  const side: Side = right[s.serving] === mate ? 'right' : 'left';
  const them = other(s.serving);
  // The serve goes across: from the right to the other team's right, from the left to their left.
  return { right, server: { team: s.serving, mate, side }, receiver: { team: them, mate: side === 'right' ? right[them] : flip(right[them]) } };
}
