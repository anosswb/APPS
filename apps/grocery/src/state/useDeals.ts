// Fetches this week's real matches for every item on the list (and the ads list for end dates).
// One place, shared by Home, Item, Deals and Stores so a screen never fetches on its own.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchFlyers, fetchItems } from '../data/flipp';
import { fetchWalmart, WALMART_NAME } from '../data/walmart';
import type { FetchFail } from '../data/types';
import type { FlippItem, Flyer } from '../logic/flipp';
import { loadWalmartState, WalmartState } from './storage';

export type DealsStatus = 'loading' | 'ready' | 'error';

export interface DealsData {
  status: DealsStatus;
  results: Record<string, FlippItem[]>;
  /** Queries that could not be loaded. */
  failed: string[];
  error: FetchFail | null;
  flyers: Flyer[];
  /** A refresh failed and saved ads are shown: when they were saved. */
  staleAt: number | null;
  walmart: WalmartState;
  refresh: () => void;
  /** One-off search for the Deals tab (not part of the list). */
  search: (query: string) => Promise<{ items: FlippItem[]; error: FetchFail | null }>;
}

export function useDeals(args: { zip: string | null; queries: string[]; hasWalmart: boolean; enabled: boolean }): DealsData {
  const { zip, queries, hasWalmart, enabled } = args;
  const [results, setResults] = useState<Record<string, FlippItem[]>>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [error, setError] = useState<FetchFail | null>(null);
  const [pending, setPending] = useState(0);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const [walmart, setWalmart] = useState<WalmartState>(null);
  const [bump, setBump] = useState(0);
  const [staleAt, setStaleAt] = useState<number | null>(null);
  const forceRef = useRef(false);
  const doneRef = useRef<{ zip: string | null; walmart: boolean; got: Set<string> }>({ zip: null, walmart: false, got: new Set() });

  useEffect(() => {
    loadWalmartState().then(setWalmart);
  }, []);

  // Ads list (end dates) once per ZIP.
  useEffect(() => {
    if (!enabled || !zip) return;
    let alive = true;
    fetchFlyers(zip).then((r) => {
      if (alive && r.ok) setFlyers(r.data);
    });
    return () => {
      alive = false;
    };
  }, [zip, enabled, bump]);

  const key = queries.join('|');
  useEffect(() => {
    if (!enabled || !zip) return;
    const done = doneRef.current;
    const force = forceRef.current;
    forceRef.current = false;
    if (done.zip !== zip || done.walmart !== hasWalmart || force) {
      done.zip = zip;
      done.walmart = hasWalmart;
      done.got = new Set();
      setResults({});
      setStaleAt(null);
    }
    const todo = queries.filter((q) => !done.got.has(q));
    // Items removed from the list leave the results.
    setResults((r) => Object.fromEntries(Object.entries(r).filter(([q]) => queries.includes(q))));
    setFailed((f) => f.filter((q) => queries.includes(q)));
    if (todo.length === 0) return;
    let alive = true;
    setPending((n) => n + todo.length);
    for (const q of todo) {
      (async () => {
        const r = await fetchItems(zip, q, { force });
        let items: FlippItem[] = r.ok ? r.data : [];
        if (r.ok && hasWalmart) {
          const w = await fetchWalmart(q, { force });
          if (alive) setWalmart(w.status);
          items = [...items, ...w.items];
        }
        if (!alive) return;
        setPending((n) => n - 1);
        if (r.ok) {
          done.got.add(q);
          if (r.stale) setStaleAt(r.at);
          setResults((prev) => ({ ...prev, [q]: items }));
          setFailed((f) => f.filter((x) => x !== q));
          setError(null);
        } else {
          setFailed((f) => (f.includes(q) ? f : [...f, q]));
          setError(r.error);
        }
      })();
    }
    return () => {
      alive = false;
      setPending((n) => Math.max(0, n - todo.length));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zip, key, hasWalmart, enabled, bump]);

  const refresh = useCallback(() => {
    forceRef.current = true;
    setFailed([]);
    setBump((n) => n + 1);
  }, []);

  const search = useCallback(
    async (query: string) => {
      if (!zip) return { items: [], error: null };
      const r = await fetchItems(zip, query);
      // The Deals tab is for weekly ads and types as it goes: it never asks Walmart (that is the Search tab, on submit).
      return { items: r.ok ? r.data : [], error: r.ok ? null : r.error };
    },
    [zip],
  );

  const status: DealsStatus = useMemo(() => {
    if (queries.length === 0) return 'ready';
    const resolved = queries.filter((q) => q in results).length;
    if (pending > 0 && resolved === 0) return 'loading';
    if (resolved === 0 && failed.length > 0) return 'error';
    return 'ready';
  }, [queries, results, pending, failed]);

  return { status, results, failed, error, flyers, staleAt, walmart, refresh, search };
}

export { WALMART_NAME };
