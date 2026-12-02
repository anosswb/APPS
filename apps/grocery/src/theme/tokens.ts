// The one token file. Every colour, size, radius and duration in the app comes from here (docs/world.md).
// Dark = look C v2 (docs/look-c2.html). Light is designed on its own: warm paper, white cards, deep green ink.
// Plain fills and 1 px borders only: no see-through gradients (they render black on Android).

export const dark = {
  mode: 'dark' as 'dark' | 'light',
  bg: '#0C1712',
  card: '#14231C',
  line: '#2B4037',
  ink: '#F1EBDD',
  mute: '#A9B3A8',
  dim: '#7C877E',
  /** Fill of the lime button, the + button and the winner badge. Always with `limeInk` on top. */
  lime: '#C9F25B',
  limeInk: '#0C1712',
  /** Lime used as text or as a border (the same as `lime` on dark; darker on light for contrast). */
  accent: '#C9F25B',
  chip: '#101D17', // store chip and input fill, one step below the card
  badge: '#22362D', // round store badge
  bar: '#16271F', // floating tab bar
  scrim: '#000000CC',
  sheet: '#14231C',
  photo: '#FFFFFF', // the tile behind a product photo: always white
  photoInk: '#5B6B62',
};
export type Palette = typeof dark;

export const light: Palette = {
  mode: 'light',
  bg: '#F4F1E8',
  card: '#FFFFFF',
  line: '#D9D3C4',
  ink: '#13261E',
  mute: '#5B6B62',
  dim: '#6B786F',
  lime: '#C9F25B',
  limeInk: '#13261E',
  accent: '#4E7A0C',
  chip: '#FAF8F1',
  badge: '#E7E2D3',
  bar: '#FFFFFF',
  scrim: '#00000066',
  sheet: '#FFFFFF',
  photo: '#FFFFFF',
  photoInk: '#5B6B62',
};

/** Font families as loaded in App.tsx (React Native picks the weight from the family name). */
export const font = {
  title: 'Fraunces_600SemiBold',
  text: 'Archivo_400Regular',
  bold: 'Archivo_700Bold',
  black: 'Archivo_900Black',
};

/** Type sizes (px). Nothing under 13. */
export const type = {
  h1: 34,
  hero: 28,
  h2: 19,
  itemName: 17,
  rowName: 15,
  price: 20,
  priceBig: 34,
  count: 30,
  body: 14,
  small: 13,
  kicker: 13,
  input: 30,
  button: 17,
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 18, xxl: 24, screen: 18 };

export const radius = {
  card: 22,
  photo: 24,
  chip: 14,
  tile: 14,
  bar: 24,
  button: 24,
  pill: 999,
  sheet: 28,
};

export const size = {
  tap: 44,
  circle: 40, // visible circle; its hit area is padded up to `tap`
  tileSmall: 58,
  tileMid: 46,
  badgeStore: 30,
  badgeRow: 34,
  badgeSmall: 28,
  field: 60, // the big search field
  iconSmall: 16,
  photoBig: 200,
  bar: 64,
  plus: 64,
  barSide: 16,
  barGap: 16,
  barReserve: 100, // space the floating bar covers at the bottom of every list
  icon: 22,
  iconPlus: 28,
  border: 1,
  borderHot: 1,
  dot: 8,
  skeletonLine: 14,
};

/** Share of the screen height a bottom sheet may use. */
export const ratio = { sheetMax: 0.88 };

/** Durations in ms. */
export const motion = { page: 260, sheet: 220, fade: 180, slide: 18 };
