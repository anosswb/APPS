// Web only: `?demo` seeds the list from the real samples so screenshots show a full app.
//   ?demo&look=light&screen=item&q=eggs     (screen: home | item | deals | stores | settings | search)
import { Platform } from 'react-native';
import { makeStore, Saved, SCHEMA } from './storage';

export interface DemoFlags {
  saved: Saved;
  start: string | null;
  screen: 'home' | 'item' | 'deals' | 'stores' | 'settings' | 'search' | 'storecheck';
  query: string | null;
}

export function demoFlags(): DemoFlags | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const p = new URLSearchParams(window.location.search);
  if (!p.has('demo')) return null;
  const look = p.get('look');
  const screen = p.get('screen');
  // &start=guide | setup | stores shows the first run; &empty=1 is a list with nothing on it.
  const start = p.get('start');
  return {
    start,
    saved: {
      v: SCHEMA,
      zip: start === 'setup' ? null : '45202',
      // The Search demo has Walmart in place of Publix so the sample Walmart rows show.
      stores: start === 'stores' || start === 'setup' ? [] : (screen === 'search' || p.get('sim') === 'blocked' ? ['Walmart', 'Kroger', 'Meijer', 'Target', 'ALDI'] : ['Kroger', 'Meijer', 'Target', 'ALDI', 'Publix']).map(makeStore),
      items: p.has('empty') ? [] : ['eggs', 'milk', 'bread', 'chicken breast', 'butter', 'cereal', 'coffee', 'bananas'],
      look: look === 'light' || look === 'dark' ? look : 'auto',
      guideSeen: start !== 'guide',
    },
    screen: screen === 'item' || screen === 'deals' || screen === 'stores' || screen === 'settings' || screen === 'search' || screen === 'storecheck' ? screen : 'home',
    query: p.get('q'),
  };
}
