import { createContext, ReactNode, useContext } from 'react';
import { StyleSheet } from 'react-native';
import { dark, Palette } from './tokens';

export type LookChoice = 'auto' | 'dark' | 'light';

const Ctx = createContext<Palette>(dark);

export function ThemeProvider({ palette, children }: { palette: Palette; children: ReactNode }) {
  return <Ctx.Provider value={palette}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/** Auto follows the phone (default); Dark and Light are the user's pick. */
export function resolvePalette(look: LookChoice, system: 'light' | 'dark' | null | undefined, palettes: { dark: Palette; light: Palette }): Palette {
  if (look === 'dark') return palettes.dark;
  if (look === 'light') return palettes.light;
  return system === 'light' ? palettes.light : palettes.dark;
}

type Styles = Parameters<typeof StyleSheet.create>[0];

/** Styles that depend on the palette, made once per palette. */
export function themed<S extends Styles>(make: (c: Palette) => S & Styles): () => Readonly<S> {
  const cache = new Map<Palette, Readonly<S>>();
  return function useStyles() {
    const c = useTheme();
    const hit = cache.get(c);
    if (hit) return hit;
    const made = StyleSheet.create(make(c));
    cache.set(c, made);
    return made;
  };
}
