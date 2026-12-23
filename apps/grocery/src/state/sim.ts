// Web demo only: `?demo&sim=offline` and `&fs=2` let screenshots show the states a phone meets (no network, a store that
// cannot be read, loading, nothing found) and large text. On a phone both return nothing.
import { Platform } from 'react-native';

/** offline: no network. down: weekly ads fail, store pages work. blocked: store pages refuse. loading: nothing answers. none: nothing found. */
export type Sim = 'offline' | 'down' | 'blocked' | 'loading' | 'none';

const param = (name: string): string | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location) return null;
  const p = new URLSearchParams(window.location.search);
  return p.has('demo') ? p.get(name) : null;
};

export const webSim = (): Sim | null => param('sim') as Sim | null;

/** Now. In the web demo: the day the sample ads were saved, so they are still running. */
export const appNow = (): Date => (param('demo') === null ? new Date() : new Date('2026-12-02T15:00:00-05:00'));

/** Text size the demo pretends the phone is set to (1 = normal). */
export const webFontScale = (): number => Number(param('fs')) || 1;
