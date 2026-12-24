import { addPlayer, beginGame, DEFAULT_SETTINGS, fillCourts, finishGame, newSession, Settings } from './session';
import { usualGameMs, waits } from './wait';

const MIN = 60_000;
function make(n: number, change: Partial<Settings> = {}) {
  let s = newSession({ ...DEFAULT_SETTINGS, courts: 2, ...change });
  for (let i = 1; i <= n; i++) s = addPlayer(s, `P${i}`, 0);
  s = fillCourts(s, 0);
  return beginGame(beginGame(s, 0, 0), 1, 5 * MIN);
}

describe('the wait', () => {
  it('uses a usual length until there are real games, then today’s games', () => {
    let s = make(12);
    expect(usualGameMs(s)).toBe(13 * MIN);
    for (let i = 1; i <= 8; i++) s = finishGame(beginGame(s, 0, (i - 1) * 9 * MIN), 0, 'A', i * 9 * MIN);
    expect(Math.round(usualGameMs(s) / MIN)).toBe(9);
  });
  it('the first four get the court that ends first, the next four the other court', () => {
    const w = waits(make(16), 6 * MIN);
    expect([w.p9, w.p12]).toEqual([7, 7]); // court 1: 13 minus 6
    expect([w.p13, w.p16]).toEqual([12, 12]); // court 2 started at 5
  });
  it('a game past its usual length should end any minute', () => {
    expect(waits(make(12), 40 * MIN).p9).toBe(1);
  });
  it('winners stay: only two go on when a game ends', () => {
    const w = waits(make(12, { rule: 'winners-stay' }), 6 * MIN);
    expect([w.p9, w.p10, w.p11]).toEqual([7, 7, 12]);
  });
  it('timed games end on time', () => {
    expect(waits(make(12, { minutes: 10 }), 6 * MIN).p9).toBe(4);
  });
  it('says nothing while there are not enough people for a game', () => {
    let s = newSession();
    s = addPlayer(s, 'A', 0);
    expect(waits(s, 0)).toEqual({});
  });
});
