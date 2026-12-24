// How strong each player is, only used to make even teams. Never shown to anyone: it is a guess from who beat
// whom (the Elo idea from chess, with the two partners' average as the team's strength).
import type { GameRecord } from './history';
import type { Session } from './session';

export type Ratings = Record<string, number>;
export const START_RATING = 1000;
const STEP = 32;

export const ratingKey = (name: string) => name.toLowerCase();

function play(r: Ratings, winners: string[], losers: string[]): Ratings {
  const of = (n: string) => r[ratingKey(n)] ?? START_RATING;
  const avg = (l: string[]) => l.reduce((a, n) => a + of(n), 0) / l.length;
  const expected = 1 / (1 + 10 ** ((avg(losers) - avg(winners)) / 400));
  const change = STEP * (1 - expected);
  const next = { ...r };
  for (const n of winners) next[ratingKey(n)] = of(n) + change;
  for (const n of losers) next[ratingKey(n)] = of(n) - change;
  return next;
}

/** Strengths after a list of past games, oldest first. */
export function ratingsFrom(games: Pick<GameRecord, 'winners' | 'losers'>[], base: Ratings = {}): Ratings {
  return games.reduce((r, g) => play(r, g.winners, g.losers), base);
}

/** Strength of a player in this session: what past sessions say, plus today's games. */
export function sessionRating(s: Session): (id: string) => number {
  const name = (id: string) => s.players[id]?.name ?? '?';
  const r = ratingsFrom(s.results.map((x) => ({ winners: [name(x.winners[0]), name(x.winners[1])], losers: [name(x.losers[0]), name(x.losers[1])] })), s.ratings);
  return (id) => r[ratingKey(name(id))] ?? START_RATING;
}
