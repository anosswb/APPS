import { freshSave, migrate, SCHEMA } from '../save';

const NOW = 1_800_000_000_000;

/** The anonymous id is random, so it is checked for shape and then set aside. */
function plain<T extends { stats: { id: string } }>(save: T): T {
  expect(save.stats.id).toMatch(/^[0-9a-f]{32}$/);
  return { ...save, stats: { ...save.stats, id: 'x' } };
}

describe('reading a save', () => {
  test('nothing stored gives a fresh save', () => {
    expect(plain(migrate(null, NOW))).toEqual(plain(freshSave(NOW)));
    expect(plain(migrate('garbage', NOW))).toEqual(plain(freshSave(NOW)));
    expect(plain(migrate([], NOW))).toEqual(plain(freshSave(NOW)));
  });

  test('a good save comes back unchanged', () => {
    const s = freshSave(NOW);
    s.book = { level: 14, relief: -2, solved: 13, fast: 1 };
    s.daily['2026-11-13'] = { ms: 200000, hints: 1 };
    s.games['book-14-1'] = { marks: [0, 1, 2, 0], ms: 5000, hints: 0 };
    s.settings.theme = 'dark';
    s.seenRules = true;
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW)).toEqual(s);
  });

  test('missing parts are filled in and progress is kept', () => {
    const out = migrate({ book: { level: 7 } }, NOW);
    expect(out.book).toEqual({ level: 7, relief: 0, solved: 0, fast: 0 });
    expect(out.settings).toEqual(freshSave(NOW).settings);
    expect(out.schema).toBe(SCHEMA);
  });

  test('a version 1 save (before the sound switch) keeps everything and gets sound on', () => {
    const v1 = {
      schema: 1,
      settings: { theme: 'dark', haptics: false },
      book: { level: 22, relief: 0, solved: 21 },
      daily: { '2026-11-13': { ms: 90000, hints: 0 } },
      games: {},
      seenRules: true,
    };
    const out = migrate(v1, NOW);
    expect(out.schema).toBe(SCHEMA);
    expect(out.settings).toEqual({ theme: 'dark', haptics: false, sound: true });
    expect(out.book.level).toBe(22);
    expect(out.daily['2026-11-13']).toEqual({ ms: 90000, hints: 0 });
    expect(out.seenRules).toBe(true);
  });

  test('reading a save never changes the defaults for the next one', () => {
    migrate({ book: { level: 50 }, settings: { theme: 'dark' } });
    expect(freshSave(NOW).book.level).toBe(1);
    expect(freshSave(NOW).settings.theme).toBe('system');
  });

  test('broken pieces are dropped, the rest survives', () => {
    const out = migrate(
      {
      book: { level: -3, relief: 99, solved: 4 },
      settings: { theme: 'pink', haptics: 'yes' },
      games: { a: { marks: [0, 9] }, b: { marks: [0, 2, 1], ms: 10, hints: 2 } },
      daily: { '2026-11-13': { ms: 'long' }, '2026-11-12': { ms: 1, hints: 0 } },
      money: { fullEdition: 'yes', unlockedDays: ['2026-11-02', 7, 'soon'], lastAdAt: -5 },
      },
      NOW,
    );
    expect(out.book).toEqual({ level: 1, relief: 2, solved: 4, fast: 0 });
    expect(out.settings).toEqual(freshSave(NOW).settings);
    expect(Object.keys(out.games)).toEqual(['b']);
    expect(Object.keys(out.daily)).toEqual(['2026-11-12']);
    expect(out.money).toEqual({ fullEdition: false, unlockedDays: ['2026-11-02'], lastAdAt: 0, firstOpenAt: NOW });
  });

  test('a version 2 save (before money) keeps everything; the ad-free start counts from the update', () => {
    const v2 = { schema: 2, settings: { theme: 'light', haptics: true, sound: false }, book: { level: 40, relief: 1, solved: 39 }, daily: {}, games: {}, seenRules: true };
    const out = migrate(v2, NOW);
    expect(out.book.level).toBe(40);
    expect(out.settings.sound).toBe(false);
    expect(out.money).toEqual({ fullEdition: false, unlockedDays: [], lastAdAt: 0, firstOpenAt: NOW });
  });

  test('a version 3 save gets an anonymous id, numbers on, and keeps the rest', () => {
    const v3 = { schema: 3, book: { level: 12, relief: 0, solved: 11 }, money: { fullEdition: true, unlockedDays: [], lastAdAt: 5, firstOpenAt: 7 } };
    const out = migrate(v3, NOW);
    expect(out.stats.on).toBe(true);
    expect(out.stats.id).toMatch(/^[0-9a-f]{32}$/);
    expect(out.book.level).toBe(12);
    expect(out.money.fullEdition).toBe(true);
  });

  test('a version 4 save gets the reminder switched off and not yet asked, and keeps the rest', () => {
    const v4 = { schema: 4, book: { level: 9, relief: 1, solved: 8 }, daily: { '2026-11-13': { ms: 90000, hints: 1 } }, stats: { on: false, id: 'a'.repeat(32) } };
    const out = migrate(v4, NOW);
    expect(out.reminder).toEqual({ on: false, time: 'morning', asked: false });
    expect(out.book.level).toBe(9);
    expect(out.daily['2026-11-13']).toEqual({ ms: 90000, hints: 1 });
    expect(out.stats).toEqual({ on: false, id: 'a'.repeat(32) });
  });

  test('a version 5 save keeps its place in the book and starts with no fast run', () => {
    const v5 = { schema: 5, book: { level: 31, relief: 2, solved: 30 } };
    expect(migrate(v5, NOW).book).toEqual({ level: 31, relief: 2, solved: 30, fast: 0 });
  });

  test('a version 6 save gets fresh challenges; saved ones survive a reload; broken ones are pulled into range', () => {
    const fresh = freshSave(NOW).challenge;
    expect(migrate({ schema: 6, book: { level: 20, relief: -1, solved: 19, fast: 1 } }, NOW).challenge).toEqual(fresh);
    const s = freshSave(NOW);
    s.challenge = { race: { level: 9, fails: 2, factor: 1.61 }, ink: { level: 4, fails: 0, slack: 2 } };
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW).challenge).toEqual(s.challenge);
    const broken = { challenge: { race: { level: 0, factor: 99 }, ink: { level: 3.7, slack: -4 } } };
    expect(migrate(broken, NOW).challenge).toEqual({ race: { level: 1, fails: 0, factor: 4 }, ink: { level: 3, fails: 0, slack: 1 } });
  });

  test('a version 7 save gets empty bests; saved ones survive; broken ones are dropped', () => {
    expect(migrate({ schema: 7 }, NOW).records).toEqual({ best: {}, race: { streak: 0, best: 0 }, ink: { streak: 0, best: 0 } });
    const s = freshSave(NOW);
    s.records = { best: { '6': 71000, '10': 480000 }, race: { streak: 2, best: 5 }, ink: { streak: 0, best: 3 } };
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW).records).toEqual(s.records);
    const broken = { records: { best: { '6': -4, big: 9, '7': 1000.4 }, race: { streak: 4, best: 1 }, ink: 'lots' } };
    expect(migrate(broken, NOW).records).toEqual({ best: { '7': 1000 }, race: { streak: 4, best: 4 }, ink: { streak: 0, best: 0 } });
  });

  test('the reminder choice survives a reload, and a broken time falls back to the morning', () => {
    const s = freshSave(NOW);
    s.reminder = { on: true, time: 'evening', asked: true };
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW).reminder).toEqual(s.reminder);
    const broken = { ...JSON.parse(JSON.stringify(s)), reminder: { on: true, time: 'midnight', asked: 'yes' } };
    expect(migrate(broken, NOW).reminder).toEqual({ on: true, time: 'morning', asked: false });
  });

  test('the numbers switch and the anonymous id survive a reload', () => {
    const s = freshSave(NOW);
    s.stats.on = false;
    const back = migrate(JSON.parse(JSON.stringify(s)), NOW);
    expect(back.stats).toEqual(s.stats);
  });

  test('a purchase and opened days survive a reload', () => {
    const s = freshSave(NOW);
    s.money = { fullEdition: true, unlockedDays: ['2026-11-02', '2026-11-03'], lastAdAt: 123, firstOpenAt: 99 };
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW).money).toEqual(s.money);
  });
});

describe('a challenge in progress (version 9)', () => {
  const run = { level: 4, ease: 1, room: 9, marks: [0, 2, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ms: 41000, used: 7, extra: 0, continues: 0, failed: false, lossCounted: false, tools: 2 };

  test('the ink used and the board survive a save and a reload', () => {
    const s = freshSave(NOW);
    s.runs = { ink: run };
    expect(migrate(JSON.parse(JSON.stringify(s)), NOW).runs).toEqual({ ink: run });
  });

  test('an old save has no attempt in progress and keeps everything else', () => {
    const v8 = { ...JSON.parse(JSON.stringify(freshSave(NOW))), schema: 8, runs: undefined, book: { level: 12, relief: 0, solved: 11, fast: 0 } };
    const out = migrate(v8, NOW);
    expect(out.runs).toEqual({});
    expect(out.book.level).toBe(12);
  });

  test('a broken attempt is dropped, never half-read', () => {
    const s = { ...JSON.parse(JSON.stringify(freshSave(NOW))), runs: { ink: { ...run, used: -3 }, race: { ...run, marks: [7] } } };
    expect(migrate(s, NOW).runs).toEqual({});
  });
});

describe('ink bottles (version 10)', () => {
  test('a new player starts with 3 free bottles, and so does an old save', () => {
    expect(freshSave(NOW).bottles).toBe(3);
    const v9 = { ...JSON.parse(JSON.stringify(freshSave(NOW))), schema: 9, bottles: undefined };
    expect(migrate(v9, NOW).bottles).toBe(3);
  });

  test('bought bottles survive a reload; broken counts are ignored', () => {
    const s = { ...JSON.parse(JSON.stringify(freshSave(NOW))), bottles: 27 };
    expect(migrate(s, NOW).bottles).toBe(27);
    expect(migrate({ ...s, bottles: 0 }, NOW).bottles).toBe(0);
    expect(migrate({ ...s, bottles: -5 }, NOW).bottles).toBe(3);
    expect(migrate({ ...s, bottles: 'lots' }, NOW).bottles).toBe(3);
  });
});

describe('the career (version 11)', () => {
  test('days in a row and today\'s assignments survive a reload', () => {
    const s = freshSave(NOW);
    s.tokens = 14;
    s.run = { days: 6, last: '2026-12-23', forgiven: '2026-12-20' };
    s.desk = { day: '2026-12-23', done: { daily: 1, any: 3 }, paid: true, doubled: false, videos: 1 };
    const back = migrate(JSON.parse(JSON.stringify(s)), NOW);
    expect(back.tokens).toBe(14);
    expect(back.run).toEqual(s.run);
    expect(back.desk).toEqual(s.desk);
  });

  test('an old save starts a fresh desk and keeps everything else', () => {
    const { run, desk, tokens, ...rest } = freshSave(NOW);
    const back = migrate(JSON.parse(JSON.stringify({ ...rest, schema: 10, bottles: 12, book: { level: 20, relief: 0, solved: 19, fast: 0 } })), NOW);
    expect(back.run).toEqual(run);
    expect(back.desk).toEqual(desk);
    expect(back.tokens).toBe(tokens);
    expect(back.bottles).toBe(12);
    expect(back.book.solved).toBe(19);
  });

  test('broken values are ignored', () => {
    const back = migrate({ run: { days: -3, last: 'soon' }, desk: { day: 'today', done: 5 } }, NOW);
    expect(back.run.days).toBe(0);
    expect(back.desk.day).toBe('');
  });
});
