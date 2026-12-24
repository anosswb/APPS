// Ratings and even teams, names in a hurry, the recap, and the small line actions.
import { game, session } from './fixtures';
import { parseNames, suggest } from './names';
import { ratingsFrom, START_RATING } from './ratings';
import { recap } from './recap';
import { addPlayer, beginGame, bestTeams, checkOut, DEFAULT_SETTINGS, fillCourts, leader, newSession, scoreRally, skipTurn, swapPartners, timeLeft, toFront } from './session';

const MIN = 60_000;
const line = (n: number) => {
  let s = newSession();
  for (let i = 1; i <= n; i++) s = addPlayer(s, `P${i}`, 0);
  return s;
};

describe('even teams', () => {
  it('winning makes you stronger, and beating strong players more so', () => {
    const r = ratingsFrom([{ winners: ['A', 'B'], losers: ['C', 'D'] }]);
    expect(r.a).toBeGreaterThan(START_RATING);
    expect(r.a - START_RATING).toBeCloseTo(START_RATING - r.c);
    const upset = ratingsFrom([{ winners: ['C', 'D'], losers: ['A', 'B'] }], r);
    expect(upset.c - r.c).toBeGreaterThan(16);
  });
  it('puts the strongest with the weakest', () => {
    const strength: Record<string, number> = { a: 1200, b: 1150, c: 900, d: 850 };
    expect(bestTeams(['a', 'b', 'c', 'd'], {}, (id) => strength[id])).toEqual({ teamA: ['a', 'd'], teamB: ['b', 'c'] });
  });
  it('still changes partners when the same pair keeps coming up', () => {
    const strength: Record<string, number> = { a: 1010, b: 1000, c: 1000, d: 990 };
    const t = bestTeams(['a', 'b', 'c', 'd'], { 'a|d': 2, 'b|c': 2 }, (id) => strength[id]);
    expect(t.teamA).not.toEqual(['a', 'd']);
  });
  it('the session uses past strength only when even teams is on', () => {
    const ratings = { p1: 1300, p2: 1250, p3: 800, p4: 750 };
    const mixed = fillCourts({ ...line(4), ratings }, 0).courts[0]!;
    expect(mixed.teamA).toEqual(['p1', 'p2']);
    const even = fillCourts({ ...line(4), ratings, settings: { ...DEFAULT_SETTINGS, teams: 'even' } }, 0).courts[0]!;
    expect(even.teamA).toEqual(['p1', 'p4']);
  });
});

describe('names in a hurry', () => {
  it('reads a pasted list in the usual shapes', () => {
    expect(parseNames('1. Dana\n2) Marcus Lee\n- Priya, Ted; dana\n\n✅ Jo')).toEqual(['Dana', 'Marcus Lee', 'Priya', 'Ted', 'Jo']);
    expect(parseNames('  Mary Ann ')).toEqual(['Mary Ann']);
  });
  it('offers people sitting out, then regulars, and narrows as you type', () => {
    let s = addPlayer(addPlayer(newSession(), 'Dana', 0), 'Zoe', 0);
    s = checkOut(s, 'p2');
    const past = [session('a', 0, [], ['Dana', 'Marcus', 'Mia Lopez']), session('b', 9, [], ['Marcus', 'Ted'])];
    expect(suggest(s, past, '')).toEqual(['Zoe', 'Marcus', 'Ted', 'Mia Lopez']);
    expect(suggest(s, past, 'm')).toEqual(['Marcus', 'Mia Lopez']);
    expect(suggest(s, past, 'lop')).toEqual(['Mia Lopez']);
  });
});

describe('the recap', () => {
  const r = session('s', 0, [
    game(['A', 'B'], ['C', 'D'], [11, 9], 0, 12),
    game(['A', 'B'], ['C', 'E'], [12, 10], 20 * MIN, 25, { maxDeficit: 6 }),
    game(['A', 'C'], ['B', 'D'], [11, 2], 50 * MIN, 8),
  ]);
  it('finds the moments', () => {
    const x = recap(r);
    expect(x.top).toEqual({ name: 'A', wins: 3, games: 3 });
    expect(x.pair).toEqual({ names: ['A', 'B'], wins: 2 });
    expect(x.closest!.score).toEqual([12, 10]);
    expect(x.comeback!.maxDeficit).toBe(6);
    expect(x.longest!.score).toEqual([12, 10]);
    expect(x.social).toEqual({ name: 'C', partners: 3 });
  });
  it('leaves out what did not happen', () => {
    const x = recap(session('s', 0, [game(['A', 'B'], ['C', 'D'], [0, 0], 0, 12)]));
    expect(x.pair).toBeNull();
    expect(x.closest).toBeNull();
    expect(x.comeback).toBeNull();
    expect(x.social).toBeNull();
  });
});

describe('the line and the court', () => {
  it('skip one turn: four people go ahead', () => {
    expect(skipTurn(line(8), 'p2').queue).toEqual(['p1', 'p3', 'p4', 'p5', 'p6', 'p2', 'p7', 'p8']);
    expect(skipTurn(line(3), 'p1').queue).toEqual(['p2', 'p3', 'p1']);
    const s = line(3);
    expect(skipTurn(s, 'p3')).toBe(s);
  });
  it('to the front', () => {
    expect(toFront(line(3), 'p3').queue).toEqual(['p3', 'p1', 'p2']);
  });
  it('partners trade places only before the first rally', () => {
    let s = swapPartners(fillCourts(line(4), 0), 0, 'A');
    expect(s.courts[0]!.teamA).toEqual(['p2', 'p1']);
    s = scoreRally(s, 0, 'A');
    expect(swapPartners(s, 0, 'A')).toBe(s);
    expect(leader(s.courts[0]!, s.settings.scoring)).toBe('A');
  });
  it('the clock of a timed game', () => {
    let s = fillCourts({ ...line(4), settings: { ...DEFAULT_SETTINGS, minutes: 10 } }, 0);
    expect(timeLeft(s.courts[0], s.settings, 5)).toBeNull();
    s = beginGame(s, 0, 0);
    expect(timeLeft(s.courts[0], s.settings, 4 * MIN)).toBe(6 * MIN);
    expect(timeLeft(s.courts[0], { ...s.settings, minutes: null }, 0)).toBeNull();
  });
});
