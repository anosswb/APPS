const mem: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => (k in mem ? mem[k] : null)),
    setItem: jest.fn(async (k: string, v: string) => {
      mem[k] = v;
    }),
  },
}));
import {
  addItem, addRecent, displayItem, emptySaved, KEY, loadSaved, loadWalmartState, makeStore, MAX_STORES, migrate, normalizeItem,
  parseSaved, parseStoreCheck, removeItem, SCHEMA, saveWalmartState, toggleStore, validZip, writeSaved,
} from './storage';

describe('items', () => {
  it('normalizes names', () => {
    expect(normalizeItem('  Chicken   BREAST ')).toBe('chicken breast');
    expect(normalizeItem('   ')).toBe('');
    expect(displayItem('chicken breast')).toBe('Chicken breast');
  });
  it('adds once, ignores blanks, removes', () => {
    let l = addItem([], 'Eggs');
    l = addItem(l, ' eggs ');
    l = addItem(l, '');
    l = addItem(l, 'milk');
    expect(l).toEqual(['eggs', 'milk']);
    expect(removeItem(l, 'eggs')).toEqual(['milk']);
  });
});

describe('stores', () => {
  const names = ['Kroger', 'Meijer', 'Target', 'ALDI', 'Publix', 'Costco '];
  it('keys by trimmed lower-case name and keeps the display name', () => {
    expect(makeStore(' Costco ')).toEqual({ key: 'costco', name: 'Costco' });
  });
  it('picks and drops, never more than the maximum', () => {
    let s: ReturnType<typeof makeStore>[] = [];
    for (const n of names) s = toggleStore(s, makeStore(n));
    expect(s).toHaveLength(MAX_STORES);
    expect(s.map((x) => x.key)).not.toContain('costco');
    s = toggleStore(s, makeStore('kroger'));
    expect(s.map((x) => x.name)).toEqual(['Meijer', 'Target', 'ALDI', 'Publix']);
    s = toggleStore(s, makeStore('Costco'));
    expect(s).toHaveLength(5);
  });
});

describe('zip', () => {
  it('needs 5 numbers', () => {
    expect(validZip('45202')).toBe(true);
    expect(validZip('4520')).toBe(false);
    expect(validZip('45a02')).toBe(false);
  });
});

describe('migrate and parse', () => {
  it('nothing saved gives the empty state', () => {
    expect(parseSaved(null).saved).toEqual(emptySaved());
  });
  it('reads back what it wrote', () => {
    const s = { v: SCHEMA, zip: '45202', stores: [makeStore('Kroger')], items: ['eggs'], look: 'dark' as const, guideSeen: true };
    const out = parseSaved(JSON.stringify(s));
    expect(out.saved).toEqual(s);
    expect(out.problem).toBeUndefined();
  });
  it('a version 0 save (plain store names, "postal") is upgraded, not lost', () => {
    const out = migrate({ postal: '45202', stores: ['Kroger', 'kroger ', 'ALDI'], items: ['Eggs', 'eggs', 7], guideSeen: true });
    expect(out).toEqual({ v: SCHEMA, zip: '45202', stores: [makeStore('Kroger'), makeStore('ALDI')], items: ['eggs'], look: 'auto', guideSeen: true });
  });
  it('repairs bad values', () => {
    const out = migrate({ zip: '12', stores: [1, null, { name: 'Target' }, { name: ' ' }], look: 'neon', items: 'eggs' });
    expect(out.zip).toBeNull();
    expect(out.stores).toEqual([makeStore('Target')]);
    expect(out.look).toBe('auto');
    expect(out.items).toEqual([]);
  });
  it('cuts too many stores', () => {
    const out = migrate({ stores: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
    expect(out.stores).toHaveLength(MAX_STORES);
  });
  it('damaged text starts fresh and says why', () => {
    const out = parseSaved('{not json');
    expect(out.saved).toEqual(emptySaved());
    expect(out.problem).toMatch(/damaged/);
  });
});

describe('save and load', () => {
  it('round-trips through storage', async () => {
    const s = { ...emptySaved(), zip: '45202', items: ['milk'], stores: [makeStore('Meijer')] };
    await writeSaved(s);
    expect(JSON.parse(mem[KEY]).v).toBe(SCHEMA);
    expect((await loadSaved()).saved).toEqual(s);
  });
  it('keeps the Walmart status apart', async () => {
    expect(await loadWalmartState()).toBeNull();
    await saveWalmartState('blocked');
    expect(await loadWalmartState()).toBe('blocked');
  });
});

describe('recent searches', () => {
  it('newest first, no duplicates, normalized, capped', () => {
    expect(addRecent(['milk', 'eggs'], '  EGGS ')).toEqual(['eggs', 'milk']);
    expect(addRecent([], '   ')).toEqual([]);
    const many = Array.from({ length: 12 }, (_, i) => `item ${i}`).reduce<string[]>((l, q) => addRecent(l, q), []);
    expect(many).toHaveLength(8);
    expect(many[0]).toBe('item 11');
  });
});

describe('store check rows', () => {
  it('reads saved rows and drops bad ones', () => {
    const text = JSON.stringify({ target: { status: 'ok', count: 12, cheapest: 1.79, reason: null, at: 5 }, kroger: { status: 'maybe', at: 1 }, cvs: { status: 'blocked', at: 7, reason: 'robot check page' } });
    expect(parseStoreCheck(text)).toEqual({
      target: { status: 'ok', count: 12, cheapest: 1.79, reason: null, at: 5 },
      cvs: { status: 'blocked', count: 0, cheapest: null, reason: 'robot check page', at: 7 },
    });
    expect(parseStoreCheck(null)).toEqual({});
    expect(parseStoreCheck('{broken')).toEqual({});
  });
});
