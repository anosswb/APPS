// Store check: runs the "eggs" test on every reader store, one after the other, and keeps the last result per store.
import { useCallback, useEffect, useRef, useState } from 'react';
import { runStoreCheck } from '../data/pageStores';
import { PAGE_STORES, PageStoreId } from '../logic/pages';
import { loadStoreCheck, saveStoreCheck, StoreCheckMap } from './storage';

export const TEST_QUERY = 'eggs';

export function useStoreCheck() {
  const [rows, setRows] = useState<StoreCheckMap>({});
  const [running, setRunning] = useState<PageStoreId | null>(null);
  const [queued, setQueued] = useState<PageStoreId[]>([]);
  const alive = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    alive.current = true;
    loadStoreCheck().then((m) => alive.current && setRows(m));
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setQueued(PAGE_STORES.map((s) => s.id));
    let map: StoreCheckMap = {};
    for (const s of PAGE_STORES) {
      if (alive.current) {
        setRunning(s.id);
        setQueued((q) => q.filter((x) => x !== s.id));
      }
      const row = await runStoreCheck(s.id, TEST_QUERY);
      map = { ...map, [s.id]: row };
      if (alive.current) setRows((prev) => ({ ...prev, [s.id]: row }));
      // Saved after every store, so a closed screen loses nothing. Stores not tested in this run keep their old row.
      await saveStoreCheck({ ...(await loadStoreCheck()), ...map });
    }
    busy.current = false;
    if (alive.current) setRunning(null);
  }, []);

  /** Re-check one store (after the user passed its robot check). */
  const runOne = useCallback(async (id: PageStoreId) => {
    if (busy.current) return;
    busy.current = true;
    if (alive.current) setRunning(id);
    const row = await runStoreCheck(id, TEST_QUERY);
    if (alive.current) setRows((prev) => ({ ...prev, [id]: row }));
    await saveStoreCheck({ ...(await loadStoreCheck()), [id]: row });
    busy.current = false;
    if (alive.current) setRunning(null);
  }, []);

  return { rows, running, queued, run, runOne };
}
