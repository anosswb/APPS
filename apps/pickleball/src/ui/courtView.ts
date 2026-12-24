// Where the four names go on the drawn court: every player stands where they really stand (logic/positions.ts).
import { positions } from '../logic/positions';
import { ScoreRules } from '../logic/scoring';
import type { Game } from '../logic/session';

export interface CourtView {
  /** Player ids, [top, bottom] of the drawing. Team A plays on the left, facing right: their right side is the bottom. */
  left: [string, string];
  right: [string, string];
  /** The server's half and row. */
  serve: { half: 'left' | 'right'; row: 0 | 1 };
  serverId: string;
  side: 'right' | 'left';
}

export function courtView(g: Game, rules: ScoreRules): CourtView {
  const p = positions(g.rallies, rules, g.firstServe);
  const a = p.right.A;
  const b = p.right.B;
  const left: [string, string] = [g.teamA[a === 0 ? 1 : 0], g.teamA[a]];
  const right: [string, string] = [g.teamB[b], g.teamB[b === 0 ? 1 : 0]];
  const onRight = p.server.side === 'right';
  const half = p.server.team === 'A' ? 'left' : 'right';
  const row = (p.server.team === 'A' ? (onRight ? 1 : 0) : onRight ? 0 : 1) as 0 | 1;
  return { left, right, serve: { half, row }, serverId: (p.server.team === 'A' ? g.teamA : g.teamB)[p.server.mate], side: p.server.side };
}
