import { positions } from './positions';
import { DEFAULT_RULES, ScoreRules, Team } from './scoring';

const rally: ScoreRules = { ...DEFAULT_RULES, type: 'rally' };
const at = (r: string, rules = DEFAULT_RULES) => positions(r.split('') as Team[], rules);

describe('who serves and from where (side-out)', () => {
  it('starts with the first player serving from the right to the first player across', () => {
    expect(at('')).toEqual({ right: { A: 0, B: 0 }, server: { team: 'A', mate: 0, side: 'right' }, receiver: { team: 'B', mate: 0 } });
  });
  it('after a point the server and partner switch and the same player serves from the left', () => {
    const p = at('A');
    expect(p.server).toEqual({ team: 'A', mate: 0, side: 'left' });
    expect(p.right.A).toBe(1);
    expect(p.receiver).toEqual({ team: 'B', mate: 1 });
  });
  it('0-0-2: the first lost rally is a side out and the player on the right serves', () => {
    expect(at('B').server).toEqual({ team: 'B', mate: 0, side: 'right' });
  });
  it('when the first server loses the rally the partner serves from where they stand', () => {
    // B serves, scores once (server now on the left), then loses: the partner is on the right.
    expect(at('BBA').server).toEqual({ team: 'B', mate: 1, side: 'right' });
    expect(at('BA').server).toEqual({ team: 'B', mate: 1, side: 'left' });
  });
  it('after a side out at an odd score the second player is on the right and serves first', () => {
    // A scores 1, side out to B, B loses twice, back to A at 1.
    expect(at('ABAA').server).toEqual({ team: 'A', mate: 1, side: 'right' });
  });
  it('receivers never move', () => {
    expect(at('AAA').right.B).toBe(0);
  });
});

describe('rally scoring', () => {
  it('places follow each score, and a side out is served from the right', () => {
    const p = at('B', rally); // B wins the point and the serve: 1, odd
    expect(p.right).toEqual({ A: 0, B: 1 });
    expect(p.server).toEqual({ team: 'B', mate: 1, side: 'right' });
  });
  it('the same player keeps serving from the other side', () => {
    expect(at('BB', rally).server).toEqual({ team: 'B', mate: 1, side: 'left' });
  });
});
