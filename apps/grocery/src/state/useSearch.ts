// Search tab state: runs one search when the user submits (never on a keystroke, never in a loop).
// Flipp (weekly ads) and the store pages (read one at a time by the hidden WebView, data/pageReader.tsx) are asked together;
// each keeps its last good answer when a refresh fails (data/*.ts). Results show as soon as the weekly ads answer (1-2 s);
// a store page takes 3-15 s, so the stores join the list as they answer (`pending` counts them, `checking` names them).
// Only when the ads fail does the screen wait for the first store with prices.
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSearchItems } from '../data/flipp';
import { fetchPageStore, StoreResult } from '../data/pageStores';
import type { PageStoreId } from '../logic/pages';
import type { FetchFail } from '../data/types';
import type { FlippItem } from '../logic/flipp';
import { addRecent, loadRecents, normalizeItem, saveRecents } from './storage';

export type SearchStatus = 'idle' | 'loading' | 'done';

export interface SearchState {
  status: SearchStatus;
  /** The query that was searched (normalized). */
  query: string;
  /** Walmart items + weekly-ad items for the query, before the stores filter. */
  items: FlippItem[];
  /** Walmart's answer (it is always asked); null before it answers. */
  walmart: StoreResult | null;
  /** Every store page read so far for this query. */
  stores: StoreResult[];
  /** Store pages still being read. */
  pending: number;
  /** Names of the stores still being read. */
  checking: string[];
  /** Weekly ads: null = could not load and nothing saved. */
  flipp: { error: FetchFail | null; stale: boolean; at: number | null };
  recents: string[];
  submit: (raw: string, opts?: { force?: boolean }) => void;
  clear: () => void;
}

export function useSearch(args: { zip: string | null; plan: { id: PageStoreId; merchant: string }[]; demo: boolean }): SearchState {
  const { zip, plan, demo } = args;
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<FlippItem[]>([]);
  const [stores, setStores] = useState<StoreResult[]>([]);
  const [pending, setPending] = useState(0);
  const [flipp, setFlipp] = useState<SearchState['flipp']>({ error: null, stale: false, at: null });
  const [recents, setRecents] = useState<string[]>([]);
  const run = useRef(0);

  useEffect(() => {
    if (!demo) loadRecents().then(setRecents);
  }, [demo]);

  const submit = useCallback(
    (raw: string, opts: { force?: boolean } = {}) => {
      const q = normalizeItem(raw);
      if (!q || !zip) return;
      const id = ++run.current;
      setQuery(q);
      setStatus('loading');
      setRecents((r) => {
        const next = addRecent(r, q);
        if (!demo) saveRecents(next);
        return next;
      });
      setStores([]);
      setPending(plan.length);
      const results: StoreResult[] = [];
      let flippRes: Awaited<ReturnType<typeof fetchSearchItems>> | null = null;
      const publish = () => {
        if (id !== run.current) return; // a newer search started
        const left = plan.length - results.length;
        setStores([...results]);
        setPending(left);
        setItems([...(flippRes && flippRes.ok ? flippRes.data : []), ...results.flatMap((r) => r.items)]);
        if (flippRes) setFlipp(flippRes.ok ? { error: null, stale: !!flippRes.stale, at: flippRes.at } : { error: flippRes.error, stale: false, at: null });
        if (flippRes && (flippRes.ok || left === 0 || results.some((r) => r.items.length > 0))) setStatus('done');
      };
      fetchSearchItems(zip, q, opts).then((f) => {
        flippRes = f;
        publish();
      });
      for (const p of plan) {
        fetchPageStore(p.id, p.merchant, q, opts).then((r) => {
          results.push(r);
          publish();
        });
      }
    },
    [zip, plan, demo],
  );

  const clear = useCallback(() => {
    run.current += 1;
    setStatus('idle');
    setQuery('');
    setItems([]);
    setStores([]);
    setPending(0);
  }, []);

  const walmart = stores.find((r) => r.id === 'walmart') ?? null;
  const checking = pending > 0 ? plan.filter((p) => !stores.some((r) => r.id === p.id)).map((p) => p.merchant) : [];
  return { status, query, items, walmart, stores, pending, checking, flipp, recents, submit, clear };
}
