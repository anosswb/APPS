import { deskAfterSolve, freshDesk, rankOf, runAfterSolve, runShown, tasksFor, tokensFor } from '../career';
import { challengePuzzle, challengeSpec } from '../challenge';
import { cardAt, cardProgress, finishesCard, LAYERS } from '../postcards';
import { easeFor, inkSlack, raceFactor } from '../flow';
import { isSolved, tentHint } from '../hints';
import { nextChallenge } from '../next';
import { freshRecords } from '../records';
import { solveLogic } from '../solver';

describe('the hidden algorithm', () => {
  test('gentler after two losses, smaller after three, tougher on a hot run', () => {
    expect(easeFor(12, 0, 0, 0)).toBe(0);
    expect(easeFor(12, 1, 0, 0)).toBe(0);
    expect(easeFor(12, 2, 0, 0)).toBe(1);
    expect(easeFor(12, 5, 0, 0)).toBe(2);
    expect(easeFor(12, 0, 5, 0)).toBe(-1);
    expect(easeFor(2, 0, 9, 0)).toBe(0);
    expect(easeFor(12, 0, 9, 4)).toBe(1);
  });

  test('the first levels and a comeback get more room, never past the limits', () => {
    expect(inkSlack(4, 1, 0)).toBe(5);
    expect(inkSlack(4, 10, 0)).toBe(4);
    expect(inkSlack(5, 10, 5)).toBe(6);
    expect(raceFactor(3, 1, 0)).toBe(3.5);
    expect(raceFactor(4, 10, 9)).toBe(4);
  });

  test('an eased puzzle is another puzzle of the right size, and still solvable by logic', () => {
    for (const ease of [-1, 1, 2] as const) {
      const p = challengePuzzle('ink', 16, ease);
      expect(p.n).toBe(challengeSpec(16, ease).n);
      expect(solveLogic(p).solved).toBe(true);
      expect(isSolved(p, p.solution.map((t) => (t ? 2 : 0)))).toBe(true);
    }
    // without ease the puzzle is the one it always was
    expect(challengePuzzle('ink', 16, 0)).toEqual(challengePuzzle('ink', 16));
    expect(challengeSpec(16, 2).n).toBeLessThan(challengeSpec(16).n);
  });
});

describe('the career', () => {
  test('every solve pays tokens; no help and a big puzzle pay more', () => {
    expect(tokensFor(6, true)).toBe(1);
    expect(tokensFor(6, false)).toBe(2);
    expect(tokensFor(10, false)).toBe(3);
  });

  test('titles rise with puzzles solved', () => {
    expect(rankOf(0)).toEqual({ index: 0, into: 0, needed: 5 });
    expect(rankOf(5).index).toBe(1);
    expect(rankOf(9999).needed).toBeNull();
  });

  test('days in a row: one missed day a week is forgiven, two are not', () => {
    let run = { days: 0, last: '', forgiven: '' };
    run = runAfterSolve(run, '2027-01-01');
    run = runAfterSolve(run, '2027-01-02');
    run = runAfterSolve(run, '2027-01-02');
    expect(run.days).toBe(2);
    run = runAfterSolve(run, '2027-01-04');
    expect(run.days).toBe(3);
    expect(runShown(run, '2027-01-06')).toBe(0);
    expect(runAfterSolve(run, '2027-01-06').days).toBe(1);
    expect(runShown(run, '2027-01-05')).toBe(3);
  });

  test('three assignments pay once', () => {
    const day = '2027-01-01';
    const tasks = tasksFor(day);
    expect(tasks).toHaveLength(3);
    expect(tasksFor(day)).toEqual(tasks);
    let desk = freshDesk();
    let rewards = 0;
    const modes = ['daily', 'ink', 'ink', 'race', 'book', 'book', 'book', 'book'] as const;
    for (const mode of [...modes, ...modes]) {
      const next = deskAfterSolve(desk, day, { mode, hints: 0 });
      desk = next.desk;
      if (next.reward) rewards++;
    }
    expect(rewards).toBe(1);
    expect(deskAfterSolve(desk, '2027-01-02', { mode: 'book', hints: 0 }).desk.done.any).toBe(1);
  });
});

describe('the next challenge', () => {
  const base = { records: freshRecords(), runs: {}, run: { last: '2027-01-01' } };
  const at = (fails: number) => ({ ...base, challenge: { race: { level: 16, fails, factor: 2 }, ink: { level: 16, fails, slack: 3 } } });

  test('two losses bring a gentler puzzle, and the pot always holds enough ink', () => {
    expect(nextChallenge(at(0), 'ink', '2027-01-01').ease).toBe(0);
    const easier = nextChallenge(at(2), 'ink', '2027-01-01');
    expect(easier.ease).toBe(1);
    expect(easier.room).toBeGreaterThan(easier.puzzle.solution.filter(Boolean).length);
  });

  test('a half-played attempt comes back as it was, even after the losses changed', () => {
    const first = nextChallenge(at(0), 'ink', '2027-01-01');
    const run = { level: 16, ease: 0, room: first.room, marks: first.puzzle.solution.map(() => 0), ms: 5, used: 3, extra: 0, continues: 0, failed: true, lossCounted: true };
    const back = nextChallenge({ ...at(3), runs: { ink: run } }, 'ink', '2027-01-09');
    expect(back.puzzle.id).toBe(first.puzzle.id);
    expect(back.room).toBe(first.room);
    expect(back.run).toBe(run);
  });
});

describe('postcards', () => {
  test('ten wins finish a card, and there is always a next one', () => {
    expect(cardProgress(1)).toEqual({ index: 0, layers: 0 });
    expect(cardProgress(10)).toEqual({ index: 0, layers: LAYERS - 1 });
    expect(finishesCard(10)).toBe(true);
    expect(finishesCard(11)).toBe(false);
    expect(cardProgress(11)).toEqual({ index: 1, layers: 0 });
    expect(cardAt(cardProgress(5000).index)).toBeDefined();
  });
});

describe('the hint paid with tokens', () => {
  test('always shows a right tent, or a mistake first, until the puzzle is solved', () => {
    for (const level of [4, 15, 23, 30]) {
      const p = challengePuzzle('ink', level);
      const marks = p.solution.map(() => 0);
      for (let i = 0; i < 100 && !isSolved(p, marks); i++) {
        const h = tentHint(p, marks);
        expect(h.kind).toBe('reveal');
        if (h.kind !== 'reveal') return;
        expect(p.solution[h.cells[0]]).toBe(true);
        expect(marks[h.cells[0]]).not.toBe(2);
        marks[h.cells[0]] = 2;
      }
      expect(isSolved(p, marks)).toBe(true);
      marks[p.solution.findIndex((tent, i) => !tent && !p.trees[i])] = 2;
      expect(tentHint(p, marks).kind).toBe('mistake');
    }
  });
});
