import { ageLabel, FLIPP_TTL, HOUR, isBotPage, isFresh, isUsable, KEEP_MAX, settle, WALMART_TTL, withRetry, Attempt, walmartNotRead } from './cacheRules';

const NOW = 1_800_000_000_000;
const good = { at: NOW - 2 * HOUR, data: ['eggs'] };

describe('settle: good data is never replaced by a failure', () => {
  it('a good answer is stored and shown fresh', () => {
    const r = settle(good, { ok: true, data: ['new'] }, NOW);
    expect(r.write).toEqual({ at: NOW, data: ['new'] });
    expect(r.shown).toEqual({ data: ['new'], at: NOW, stale: false });
    expect(r.status).toBe('ok');
  });
  it('a blocked refresh keeps the old answer, marked stale, and writes nothing', () => {
    const r = settle(good, { ok: false, reason: 'blocked' }, NOW);
    expect(r.write).toBeNull();
    expect(r.shown).toEqual({ data: ['eggs'], at: good.at, stale: true });
    expect(r.status).toBe('blocked');
  });
  it('an error refresh keeps the old answer too', () => {
    const r = settle(good, { ok: false, reason: 'error' }, NOW);
    expect(r.write).toBeNull();
    expect(r.shown?.stale).toBe(true);
    expect(r.status).toBe('error');
  });
  it('a failure with nothing stored shows nothing', () => {
    const r = settle(null, { ok: false, reason: 'blocked' }, NOW);
    expect(r.shown).toBeNull();
    expect(r.write).toBeNull();
  });
  it('an answer older than a week is not shown after a failure', () => {
    const r = settle({ at: NOW - KEEP_MAX - 1, data: ['x'] }, { ok: false, reason: 'error' }, NOW);
    expect(r.shown).toBeNull();
  });
});

describe('freshness', () => {
  it('Walmart answers are fresh for 24 h, Flipp for 12 h', () => {
    expect(isFresh(NOW - 23 * HOUR, NOW, WALMART_TTL)).toBe(true);
    expect(isFresh(NOW - 25 * HOUR, NOW, WALMART_TTL)).toBe(false);
    expect(isFresh(NOW - 13 * HOUR, NOW, FLIPP_TTL)).toBe(false);
  });
  it('a time far in the future is not trusted', () => {
    expect(isFresh(NOW + 3 * HOUR, NOW, WALMART_TTL)).toBe(false);
    expect(isUsable(NOW + 3 * HOUR, NOW)).toBe(false);
  });
});

describe('bot page', () => {
  it('sees /blocked in the final URL', () => {
    expect(isBotPage('https://www.walmart.com/blocked?url=abc', '<html></html>')).toBe(true);
    expect(isBotPage('https://www.walmart.com/search?q=eggs', '<html></html>')).toBe(false);
  });
  it('sees the robot page text', () => {
    expect(isBotPage(null, '<title>Robot or human?</title>')).toBe(true);
    expect(isBotPage('https://www.walmart.com/search?q=eggs', 'blocked - redirecting')).toBe(true);
    expect(isBotPage(undefined, '<html><body>3 eggs</body></html>')).toBe(false);
  });
});

describe('ageLabel', () => {
  it('reads like a person', () => {
    expect(ageLabel(NOW - 30000, NOW)).toBe('just now');
    expect(ageLabel(NOW - 35 * 60000, NOW)).toBe('35 min ago');
    expect(ageLabel(NOW - 2 * HOUR, NOW)).toBe('2 h ago');
    expect(ageLabel(NOW - 49 * HOUR, NOW)).toBe('2 days ago');
  });
});

describe('withRetry', () => {
  const sleeps: number[] = [];
  const sleep = async (ms: number) => void sleeps.push(ms);
  beforeEach(() => void (sleeps.length = 0));
  it('does not retry a success', async () => {
    const run = jest.fn(async (): Promise<Attempt<number>> => ({ ok: true, data: 1 }));
    expect(await withRetry(run, { sleep })).toEqual({ ok: true, data: 1 });
    expect(run).toHaveBeenCalledTimes(1);
    expect(sleeps).toEqual([]);
  });
  it('retries once after 2 s and takes the second answer', async () => {
    const run = jest.fn<Promise<Attempt<number>>, []>().mockResolvedValueOnce({ ok: false, reason: 'blocked' }).mockResolvedValueOnce({ ok: true, data: 2 });
    expect(await withRetry(run, { sleep })).toEqual({ ok: true, data: 2 });
    expect(sleeps).toEqual([2000]);
  });
  it('gives up after one retry', async () => {
    const run = jest.fn(async (): Promise<Attempt<number>> => ({ ok: false, reason: 'error' }));
    expect(await withRetry(run, { sleep })).toEqual({ ok: false, reason: 'error' });
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('walmartNotRead', () => {
  const stores = [{ key: 'walmart', name: 'Walmart' }, { key: 'aldi', name: 'ALDI' }];
  it('is true when the read failed and nothing of Walmart is shown', () => {
    expect(walmartNotRead(stores, 'blocked', {})).toBe(true);
    expect(walmartNotRead(stores, 'error', { ALDI: 2 })).toBe(true);
  });
  it('is false when it worked, was not tried, still has prices, or is not picked', () => {
    expect(walmartNotRead(stores, 'ok', {})).toBe(false);
    expect(walmartNotRead(stores, null, {})).toBe(false);
    expect(walmartNotRead(stores, 'blocked', { Walmart: 1 })).toBe(false);
    expect(walmartNotRead([stores[1]], 'blocked', {})).toBe(false);
  });
});
