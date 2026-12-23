// "Why am I sitting?" One short reason per player, read from the session itself (nothing extra is stored).
// The screen turns it into words (src/i18n/en.ts).
import { Session } from './session';

export type Cause =
  /** Their last game ended and they went back to the line. */
  | { kind: 'played'; court: number; won: boolean; at: number }
  /** No game yet tonight. */
  | { kind: 'new'; at: number }
  /** Sat out, or was away, then came back into the line after their last game. */
  | { kind: 'back'; at: number };

export type Wait =
  /** On the first court that ends (or opens). */
  | { kind: 'next' }
  /** Not enough people for a game yet. */
  | { kind: 'short'; needs: number }
  /** This many people are in front. */
  | { kind: 'behind'; ahead: number };

export interface Why {
  cause: Cause;
  wait: Wait;
}

/** Why a waiting player is not on court. Null for anyone who is playing, sitting out or unknown. */
export function whySitting(s: Session, id: string): Why | null {
  const p = s.players[id];
  const i = s.queue.indexOf(id);
  if (!p || i < 0 || p.status !== 'waiting') return null;

  let cause: Cause = { kind: 'new', at: p.waitingSince };
  for (let k = s.results.length - 1; k >= 0; k--) {
    const r = s.results[k];
    const won = r.winners.includes(id);
    if (!won && !r.losers.includes(id)) continue;
    cause = p.waitingSince > r.endedAt ? { kind: 'back', at: p.waitingSince } : { kind: 'played', court: r.court + 1, won, at: r.endedAt };
    break;
  }

  let wait: Wait;
  if (i >= 4) wait = { kind: 'behind', ahead: i };
  else if (s.queue.length < 4 && s.courts.some((g) => !g)) wait = { kind: 'short', needs: 4 - s.queue.length };
  else wait = { kind: 'next' };

  return { cause, wait };
}
