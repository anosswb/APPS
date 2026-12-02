// The queue behind the hidden WebViews: `slots` store pages at a time (the app uses 2, so 4 stores take about half as
// long), 12 s each. Pure (timers are passed in), so it is tested without a phone. The React host (src/data/pageReader.tsx)
// shows each of `jobs()` in its own WebView and calls onPage/onFail.
import { classifyPage, PageOutcome, PageStore, snippetFor } from './index';

export const LOAD_TIMEOUT_MS = 12000;

export interface Job {
  id: number;
  store: PageStore;
  query: string;
  url: string;
  snippet: string;
}

export interface Queue {
  read: (store: PageStore, query: string) => Promise<PageOutcome>;
  /** The first job being read (null when idle). */
  current: () => Job | null;
  /** Every job being read; the same array until something changes (safe for useSyncExternalStore). */
  jobs: () => Job[];
  subscribe: (fn: () => void) => () => void;
  onPage: (jobId: number, html: string, url: string | null) => void;
  onFail: (jobId: number, status: 'blocked' | 'error', reason: string) => void;
}

export function createQueue(opts: { timeoutMs?: number; slots?: number; setTimer?: typeof setTimeout; clearTimer?: typeof clearTimeout } = {}): Queue {
  const timeoutMs = opts.timeoutMs ?? LOAD_TIMEOUT_MS;
  const slots = Math.max(1, opts.slots ?? 1);
  const setT = opts.setTimer ?? setTimeout;
  const clearT = opts.clearTimer ?? clearTimeout;
  const waiting: { job: Job; resolve: (o: PageOutcome) => void }[] = [];
  type Active = { job: Job; resolve: (o: PageOutcome) => void; timer: ReturnType<typeof setTimeout> };
  let active: Active[] = [];
  let snapshot: Job[] = [];
  const subs = new Set<() => void>();
  let next = 1;
  const emit = () => {
    snapshot = active.map((a) => a.job);
    subs.forEach((f) => f());
  };
  const find = (id: number): Active | undefined => active.find((a) => a.job.id === id);

  const start = () => {
    let changed = false;
    while (active.length < slots && waiting.length > 0) {
      const w = waiting.shift() as (typeof waiting)[number];
      const timer = setT(() => finish(w.job.id, { status: 'error', reason: `the page took too long (${Math.round(timeoutMs / 1000)} s)` }), timeoutMs);
      active = [...active, { ...w, timer }];
      changed = true;
    }
    if (changed) emit();
  };
  const finish = (id: number, outcome: PageOutcome) => {
    const a = find(id);
    if (!a) return; // a late message from an old page
    clearT(a.timer);
    active = active.filter((x) => x !== a);
    a.resolve(outcome);
    emit();
    start();
  };

  return {
    read: (store, query) =>
      new Promise<PageOutcome>((resolve) => {
        const job: Job = { id: next++, store, query, url: store.url(query), snippet: snippetFor(store) };
        waiting.push({ job, resolve });
        start();
      }),
    current: () => (active.length ? active[0].job : null),
    jobs: () => snapshot,
    subscribe: (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    onPage: (jobId, html, url) => {
      const a = find(jobId);
      if (!a) return;
      finish(jobId, classifyPage(a.job.store, html, url));
    },
    onFail: (jobId, status, reason) => finish(jobId, { status, reason }),
  };
}
