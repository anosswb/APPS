import { addPlayer, checkIn, checkOut, DEFAULT_SETTINGS, fillCourts, finishGame, newSession } from './session';
import { whySitting } from './why';

function session(n: number, courts = 1) {
  let s = newSession({ ...DEFAULT_SETTINGS, courts });
  for (let i = 1; i <= n; i++) s = addPlayer(s, `P${i}`, 100);
  return fillCourts(s, 100);
}

describe('why a player is sitting', () => {
  it('is null for someone playing, sitting out or unknown', () => {
    const s = checkOut(session(6), 'p6');
    expect(whySitting(s, 'p1')).toBeNull();
    expect(whySitting(s, 'p6')).toBeNull();
    expect(whySitting(s, 'nobody')).toBeNull();
  });
  it('a new player: next court, or how many are ahead', () => {
    const s = session(10);
    expect(whySitting(s, 'p5')).toEqual({ cause: { kind: 'new', at: 100 }, wait: { kind: 'next' } });
    expect(whySitting(s, 'p9')!.wait).toEqual({ kind: 'behind', ahead: 4 });
  });
  it('says how many more are needed while a court is open', () => {
    expect(whySitting(session(2), 'p1')!.wait).toEqual({ kind: 'short', needs: 2 });
    // Every court busy: they are simply next.
    expect(whySitting(session(6), 'p5')!.wait).toEqual({ kind: 'next' });
  });
  it('after a game: which court they came off and whether they won', () => {
    const s = finishGame(session(9), 0, 'A', 500);
    const g = s.results[0];
    expect(whySitting(s, g.losers[0])!.cause).toEqual({ kind: 'played', court: 1, won: false, at: 500 });
    expect(whySitting(s, g.winners[0])!.cause).toEqual({ kind: 'played', court: 1, won: true, at: 500 });
  });
  it('back from a break after their last game', () => {
    let s = finishGame(session(9), 0, 'A', 500);
    const id = s.results[0].losers[0];
    s = checkIn(checkOut(s, id), id, 900);
    expect(whySitting(s, id)!.cause).toEqual({ kind: 'back', at: 900 });
  });
});
