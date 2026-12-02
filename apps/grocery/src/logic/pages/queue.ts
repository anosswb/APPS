// The queue behind the hidden WebView: one store page at a time, 15 s each. Pure (timers are passed in), so it is tested
// without a phone. The React host (src/data/pageReader.tsx) shows `current()` in a WebView and calls onPage/onFail.
import { classifyPage, PageOutcome, PageStore, snippetFor } from './index';

export const LOAD_TIMEOUT_MS = 15000;

export interface Job {
  id: number;
  store: PageStore;
  query: string;
  url: string;
  snippet: string;
}

export interface Queue {
  read: (store: PageStore, query: string) => Promise<PageOutcome>;
  current: () => Job | null;
  subscribe: (fn: () => void) => () => void;
  onPage: (jobId: number, html: string, url: string | null) => void;
  onFail: (jobId: number, status: 'blocked' | 'error', reason: string) => void;
}

export function createQueue(opts: { timeoutMs?: number; setTimer?: typeof setTimeout; clearTimer?: typeof clearTimeout } = {}): Queue {
  const timeoutMs = opts.timeoutMs ?? LOAD_TIMEOUT_MS;
  const setT = opts.setTimer ?? setTimeout;
  const clearT = opts.clearTimer ?? clearTimeout;
  const waiting: { job: Job; resolve: (o: PageOutcome) => void }[] = [];
  let active: { job: Job; resolve: (o: PageOutcome) => void; timer: ReturnType<typeof setTimeout> } | null = null;
  const subs = new Set<() => void>();
  let next = 1;
  const emit = () => subs.forEach((f) => f());

  const start = () => {
    if (active || waiting.length === 0) return;
    const w = waiting.shift() as (typeof waiting)[number];
    const timer = setT(() => finish(w.job.id, { status: 'error', reason: 'the page took too long (15 s)' }), timeoutMs);
    active = { ...w, timer };
    emit();
  };
  const finish = (id: number, outcome: PageOutcome) => {
    if (!active || active.job.id !== id) return; // a late message from an old page
    const a = active;
    clearT(a.timer);
    active = null;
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
    current: () => (active ? active.job : null),
    subscribe: (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    onPage: (jobId, html, url) => {
      if (!active || active.job.id !== jobId) return;
      finish(jobId, classifyPage(active.job.store, html, url));
    },
    onFail: (jobId, status, reason) => finish(jobId, { status, reason }),
  };
}
