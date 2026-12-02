import { useCallback, useEffect, useRef, useState } from 'react';
import { emptySaved, loadSaved, Saved, writeSaved } from './storage';
import { demoFlags } from './demo';

/** The saved state: loaded once, written on every change. In a `?demo` web page nothing is read or written. */
export function useSaved() {
  const [saved, setSaved] = useState<Saved>(emptySaved);
  const [ready, setReady] = useState(false);
  const demo = useRef(demoFlags()).current;

  useEffect(() => {
    if (demo) {
      setSaved(demo.saved);
      setReady(true);
      return;
    }
    loadSaved().then((l) => {
      if (l.problem) console.warn(`[saved] ${l.problem}`);
      setSaved(l.saved);
      setReady(true);
    });
  }, [demo]);

  const update = useCallback(
    (fn: (s: Saved) => Saved) => {
      setSaved((prev) => {
        const next = fn(prev);
        if (next !== prev && !demo) writeSaved(next);
        return next;
      });
    },
    [demo],
  );
  return { saved, ready, update, demo };
}
