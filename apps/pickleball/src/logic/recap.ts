// The best moments of a session, for the recap at the end of the day. Only true things, and only those that happened.
import { duration, GameRecord, SessionRecord, stats } from './history';

export interface Recap {
  /** Won the most games. */
  top: { name: string; wins: number; games: number } | null;
  /** The two who won the most games side by side (at least two). */
  pair: { names: [string, string]; wins: number } | null;
  /** The scored game with the smallest gap; more points wins a tie. */
  closest: GameRecord | null;
  /** The game where the winners came back from furthest behind (4 points or more). */
  comeback: GameRecord | null;
  longest: GameRecord | null;
  /** Played the most games. */
  iron: { name: string; games: number } | null;
  /** Played beside the most different partners (three or more). */
  social: { name: string; partners: number } | null;
}

const best = <T>(list: T[], better: (a: T, b: T) => number): T | null => (list.length ? [...list].sort(better)[0] : null);

export function recap(r: SessionRecord): Recap {
  const table = stats(r.games).table;
  const pairs = new Map<string, { names: [string, string]; wins: number }>();
  const partners = new Map<string, Set<string>>();
  for (const g of r.games) {
    const names = [...g.winners].sort((a, b) => a.localeCompare(b)) as [string, string];
    const k = names.join('|');
    pairs.set(k, { names, wins: (pairs.get(k)?.wins ?? 0) + 1 });
    for (const [x, y] of [g.winners, g.losers]) {
      partners.set(x, (partners.get(x) ?? new Set()).add(y));
      partners.set(y, (partners.get(y) ?? new Set()).add(x));
    }
  }
  const scored = r.games.filter((g) => g.score[0] > g.score[1]);
  const iron = best(table, (a, b) => b.games - a.games || b.wins - a.wins || a.name.localeCompare(b.name));
  const social = best([...partners].map(([name, set]) => ({ name, partners: set.size })), (a, b) => b.partners - a.partners || a.name.localeCompare(b.name));
  const top = table[0];
  return {
    top: top && top.wins > 0 ? { name: top.name, wins: top.wins, games: top.games } : null,
    pair: best([...pairs.values()].filter((p) => p.wins >= 2), (a, b) => b.wins - a.wins),
    closest: best(scored, (a, b) => a.score[0] - a.score[1] - (b.score[0] - b.score[1]) || b.score[0] - a.score[0]),
    comeback: best(scored.filter((g) => g.maxDeficit >= 4), (a, b) => b.maxDeficit - a.maxDeficit),
    longest: best(r.games, (a, b) => duration(b) - duration(a)),
    iron: iron ? { name: iron.name, games: iron.games } : null,
    social: social && social.partners >= 3 ? social : null,
  };
}
