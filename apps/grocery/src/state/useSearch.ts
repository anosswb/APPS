// Search tab state: runs one search when the user submits (never on a keystroke, never in a loop).
// Walmart and Flipp are asked in parallel; each keeps its last good answer when a refresh fails (data/*.ts).
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSearchItems } from '../data/flipp';
import { fetchWalmart, WalmartResult } from '../data/walmart';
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
  /** null = Walmart was not asked (not one of the chosen stores). */
  walmart: WalmartResult | null;
  /** Weekly ads: null = could not load and nothing saved. */
  flipp: { error: FetchFail | null; stale: boolean; at: number | null };
  recents: string[];
  submit: (raw: string, opts?: { force?: boolean }) => void;
  clear: () => void;
}

export function useSearch(args: { zip: string | null; hasWalmart: boolean; demo: boolean }): SearchState {
  const { zip, hasWalmart, demo } = args;
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<FlippItem[]>([]);
  const [walmart, setWalmart] = useState<WalmartResult | null>(null);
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
      Promise.all([fetchSearchItems(zip, q, opts), hasWalmart ? fetchWalmart(q, opts) : Promise.resolve(null)]).then(([f, w]) => {
        if (id !== run.current) return; // a newer search started
        setItems([...(f.ok ? f.data : []), ...(w ? w.items : [])]);
        setWalmart(w);
        setFlipp(f.ok ? { error: null, stale: !!f.stale, at: f.at } : { error: f.error, stale: false, at: null });
        setStatus('done');
      });
    },
    [zip, hasWalmart, demo],
  );

  const clear = useCallback(() => {
    run.current += 1;
    setStatus('idle');
    setQuery('');
    setItems([]);
    setWalmart(null);
  }, []);

  return { status, query, items, walmart, flipp, recents, submit, clear };
}
