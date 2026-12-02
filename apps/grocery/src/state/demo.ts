// Web only: `?demo` seeds the list from the real samples so screenshots show a full app.
//   ?demo&look=light&screen=item&q=eggs     (screen: home | item | deals | stores | settings)
import { Platform } from 'react-native';
import { makeStore, Saved, SCHEMA } from './storage';

export interface DemoFlags {
  saved: Saved;
  screen: 'home' | 'item' | 'deals' | 'stores' | 'settings';
  query: string | null;
}

export function demoFlags(): DemoFlags | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const p = new URLSearchParams(window.location.search);
  if (!p.has('demo')) return null;
  const look = p.get('look');
  const screen = p.get('screen');
  return {
    saved: {
      v: SCHEMA,
      zip: '45202',
      stores: ['Kroger', 'Meijer', 'Target', 'ALDI', 'Publix'].map(makeStore),
      items: ['eggs', 'milk', 'bread', 'chicken breast', 'butter', 'cereal', 'coffee', 'bananas'],
      look: look === 'light' || look === 'dark' ? look : 'auto',
      guideSeen: true,
    },
    screen: screen === 'item' || screen === 'deals' || screen === 'stores' || screen === 'settings' ? screen : 'home',
    query: p.get('q'),
  };
}
