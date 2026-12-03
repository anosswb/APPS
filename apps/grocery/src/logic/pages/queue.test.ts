import { pageStore } from './index';
import { createQueue } from './queue';
import { buildSnippet } from './snippet';
import { androidUserAgent } from './ua';

describe('queue', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const html = '<html><title>Access Denied</title></html>';

  it('runs one page at a time, in order', async () => {
    const q = createQueue();
    const a = q.read(pageStore('target'), 'eggs');
    const b = q.read(pageStore('kroger'), 'eggs');
    expect(q.current()?.store.id).toBe('target');
    expect(q.current()?.url).toBe('https://www.target.com/s?searchTerm=eggs');
    q.onPage(q.current()!.id, html, null);
    await expect(a).resolves.toMatchObject({ status: 'blocked' });
    expect(q.current()?.store.id).toBe('kroger');
    q.onFail(q.current()!.id, 'error', 'load failed');
    await expect(b).resolves.toEqual({ status: 'error', reason: 'load failed' });
    expect(q.current()).toBeNull();
  });
  it('times out after 12 s and moves on', async () => {
    const q = createQueue();
    const a = q.read(pageStore('aldi'), 'eggs');
    const b = q.read(pageStore('cvs'), 'eggs');
    jest.advanceTimersByTime(11999);
    expect(q.current()?.store.id).toBe('aldi');
    jest.advanceTimersByTime(2);
    await expect(a).resolves.toMatchObject({ status: 'error' });
    expect(q.current()?.store.id).toBe('cvs');
    jest.advanceTimersByTime(12001);
    await expect(b).resolves.toMatchObject({ status: 'error' });
  });
  it('ignores a late message from an old page', async () => {
    const q = createQueue();
    const a = q.read(pageStore('target'), 'eggs');
    const oldId = q.current()!.id;
    q.onFail(oldId, 'error', 'x');
    await a;
    const b = q.read(pageStore('kroger'), 'eggs');
    q.onPage(oldId, html, null);
    expect(q.current()?.store.id).toBe('kroger');
    q.onFail(q.current()!.id, 'blocked', 'y');
    await b;
  });
  it('tells subscribers when the page changes', async () => {
    const q = createQueue();
    const fn = jest.fn();
    q.subscribe(fn);
    const a = q.read(pageStore('target'), 'eggs');
    expect(fn).toHaveBeenCalledTimes(1);
    q.onFail(q.current()!.id, 'error', 'x');
    await a;
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe('snippet', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const run = (waitExpr: string, doc: Record<string, unknown>) => {
    const posted: string[] = [];
    const win = { ReactNativeWebView: { postMessage: (m: string) => posted.push(m) } };
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    new Function('window', 'document', 'location', buildSnippet(waitExpr, 8000))(win, doc, { href: 'https://x.test/s' });
    return posted;
  };
  it('sends the HTML once the products show and the page has stopped growing (about 1 s)', () => {
    const posted = run('document.ready', { ready: true, title: 't', documentElement: { outerHTML: '<html>ok</html>' }, body: { innerText: '', innerHTML: '<div>ok</div>' } });
    jest.advanceTimersByTime(600);
    expect(posted).toHaveLength(0);
    jest.advanceTimersByTime(900);
    expect(JSON.parse(posted[0])).toEqual({ type: 'page', url: 'https://x.test/s', html: '<html>ok</html>' });
  });
  it('sends anyway after 8 s when nothing shows', () => {
    const posted = run('document.ready', { ready: false, title: 't', documentElement: { outerHTML: '<html>empty</html>' }, body: { innerText: '' } });
    jest.advanceTimersByTime(7900);
    expect(posted).toHaveLength(0);
    jest.advanceTimersByTime(600);
    expect(posted).toHaveLength(1);
  });
  it('sends at once on a robot page', () => {
    const posted = run('false', { title: 'Robot or human?', documentElement: { outerHTML: '<html>bot</html>' }, body: { innerText: '' } });
    jest.advanceTimersByTime(10);
    expect(posted).toHaveLength(1);
  });
});

describe('user agent', () => {
  it('Android: the phone version and model in a Chrome mobile string', () => {
    expect(androidUserAgent('14', 'Pixel 8')).toMatch(/^Mozilla\/5\.0 \(Linux; Android 14; Pixel 8\) AppleWebKit\/537\.36 .* Chrome\/\d+\.0\.0\.0 Mobile Safari\/537\.36$/);
    expect(androidUserAgent(undefined, undefined)).toContain('Android 14');
  });
  it('reads two pages at once with 2 slots and starts the next when one ends', () => {
    const q = createQueue({ slots: 2, setTimer: (() => 0) as unknown as typeof setTimeout, clearTimer: () => undefined });
    q.read(pageStore('target'), 'eggs');
    q.read(pageStore('kroger'), 'eggs');
    q.read(pageStore('aldi'), 'eggs');
    expect(q.jobs().map((j) => j.store.id)).toEqual(['target', 'kroger']);
    const same = q.jobs();
    expect(q.jobs()).toBe(same);
    q.onFail(q.jobs()[1].id, 'blocked', 'x');
    expect(q.jobs().map((j) => j.store.id)).toEqual(['target', 'aldi']);
  });
});
