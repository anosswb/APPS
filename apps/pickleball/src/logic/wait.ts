// "How long until I play?" in minutes: how long games take today, how far each court is into its game, and how many
// people each free court takes from the line. A guess, so screens show it with "~".
import type { Session } from './session';

const MIN = 60_000;
/** A game shorter than this was cut short or a mistake; it says nothing about how long games take. */
const REAL_GAME = 3 * MIN;

/** How long a game takes: the last games of today, or a usual length before there are any. */
export function usualGameMs(s: Session): number {
  const limit = s.settings.minutes;
  const real = s.results.filter((r) => r.started !== false && r.endedAt - r.startedAt >= REAL_GAME).slice(-8);
  const usual = s.settings.scoring.target >= 21 ? 20 * MIN : s.settings.scoring.target >= 15 ? 16 * MIN : 13 * MIN;
  // Before three real games, lean on the usual length.
  const fill = Array(Math.max(0, 3 - real.length)).fill(limit ? limit * MIN : usual) as number[];
  const all = [...real.map((r) => r.endedAt - r.startedAt), ...fill];
  const avg = all.reduce((a, b) => a + b, 0) / all.length;
  return limit ? Math.min(avg, limit * MIN) : avg;
}

/** Minutes until each waiting player goes on court, by player id. Empty when nobody can be told yet. */
export function waits(s: Session, now: number): Record<string, number> {
  const game = usualGameMs(s);
  // When each court is next free. A game past its usual length should end any minute.
  const free = s.courts.map((g) => (g ? Math.max(MIN, (g.started ? g.startedAt : now) + game - now) : 0));
  const four = s.settings.rule === 'all-off';
  const out: Record<string, number> = {};
  // Not enough people to fill an open court: they are waiting for people, not for a court.
  if (s.queue.length < 4 && s.courts.every((g) => !g)) return out;
  const turns = s.courts.map(() => 0);
  let i = 0;
  while (i < s.queue.length) {
    const c = free.indexOf(Math.min(...free));
    const at = free[c];
    // Winners rules keep two on court after a game, so two go on; every second game all four come off.
    const spots = four || !s.courts[c] || turns[c] % 2 === 1 ? 4 : 2;
    for (const id of s.queue.slice(i, i + spots)) out[id] = Math.max(1, Math.round(at / MIN));
    i += spots;
    turns[c] += 1;
    free[c] = at + game;
  }
  return out;
}
