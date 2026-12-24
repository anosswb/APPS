// The one token file. Every colour, size, radius and duration in the app comes from here (docs/world.md).
// Look C "Widgets" (Anass, 2 Dec 2026, picture research/2026-12-02-grocery-ios-C-widgets.png): iOS-style large titles,
// white cards on warm off-white, the cheapest result in one big mint tile, the next ones in soft colour tiles.
// Dark is designed on its own: true black, #1C1C1E cards, deep tinted tiles. Plain fills only (no see-through gradients).

export const light = {
  mode: 'light' as 'dark' | 'light',
  bg: '#F6F5F2',
  card: '#FFFFFF',
  line: '#E4E1DA',
  ink: '#111111',
  mute: '#6C6C70',
  dim: '#8A8A8E',
  /** Primary fill (buttons, ticks, selected options). Always with `limeInk` on top. */
  lime: '#111111',
  limeInk: '#FFFFFF',
  /** Green used as text or a border: the cheapest, links, "on your list". */
  accent: '#1E7A3C',
  chip: '#FFFFFF', // search field and chips
  badge: '#ECEAE4', // round store badge without a logo
  bar: '#FFFFFF', // floating tab bar and + button
  barOn: '#CFF5D9', // the selected tab
  scrim: '#00000066',
  sheet: '#F6F5F2',
  photo: '#FFFFFF', // the tile behind a product photo: always white
  photoInk: '#8A8A8E',
  /** The winner tile: cheapest result only. */
  win: '#CFF5D9',
  winInk: '#0B3D1C',
  winSub: '#14632F',
  /** Soft tiles for results #2 to #5 (background, text). */
  tiles: [
    ['#DCE9FF', '#0A2A66'],
    ['#E9E4FF', '#2A1B66'],
    ['#FFE3DE', '#661A0E'],
    ['#FFF0C7', '#5A4100'],
  ] as [string, string][],
  /** "Sale" pill. */
  sale: '#111111',
  saleInk: '#FFFFFF',
};
export type Palette = typeof light;

export const dark: Palette = {
  mode: 'dark',
  bg: '#000000',
  card: '#1C1C1E',
  line: '#2C2C2E',
  ink: '#FFFFFF',
  mute: '#AEAEB2',
  dim: '#8E8E93',
  lime: '#FFFFFF',
  limeInk: '#000000',
  accent: '#30D158',
  chip: '#1C1C1E',
  badge: '#2C2C2E',
  bar: '#1C1C1E',
  barOn: '#12351F',
  scrim: '#000000AA',
  sheet: '#111113',
  photo: '#FFFFFF',
  photoInk: '#8A8A8E',
  win: '#12351F',
  winInk: '#E2FBE8',
  winSub: '#7EE3A0',
  tiles: [
    ['#16233A', '#DCE9FF'],
    ['#221C3A', '#E9E4FF'],
    ['#381B17', '#FFE3DE'],
    ['#332910', '#FFF0C7'],
  ],
  sale: '#FFFFFF',
  saleInk: '#000000',
};

/** Font families as loaded in App.tsx (React Native picks the weight from the family name). Geist, SIL OFL. */
export const font = {
  title: 'Geist_700Bold',
  text: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  bold: 'Geist_600SemiBold',
  black: 'Geist_700Bold',
};

/** Type sizes (px). Nothing under 13. */
export const type = {
  h1: 34,
  winPrice: 54,
  tilePrice: 28,
  hero: 28,
  h2: 19,
  itemName: 17,
  rowName: 15,
  price: 20,
  priceBig: 34,
  count: 30,
  body: 14,
  small: 13,
  tag: 11,
  tabLabel: 11,
  kicker: 13,
  input: 30,
  button: 17,
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 18, xxl: 24, screen: 18 };

export const radius = {
  card: 24,
  photo: 24,
  chip: 12,
  tile: 12,
  widget: 28,
  bar: 31,
  button: 26,
  pill: 999,
  sheet: 16,
};

export const size = {
  tap: 44,
  circle: 40, // visible circle; its hit area is padded up to `tap`
  tileSmall: 58,
  tileMid: 46,
  badgeStore: 30,
  badgeRow: 34,
  badgeSmall: 28,
  field: 46, // the search field
  iconSmall: 16,
  photoBig: 200,
  bar: 62,
  plus: 62,
  winH: 186,
  winPhoto: 150,
  tileH: 124,
  grabber: 36,
  rowThumb: 52,
  rowMin: 72,
  metaLogo: 20,
  tileLogo: 32,
  winLogo: 28,
  barSide: 16,
  barGap: 16,
  barReserve: 100, // space the floating bar covers at the bottom of every list
  icon: 22,
  iconPlus: 28,
  border: 1,
  hair: 0.5,
  borderHot: 1,
  dot: 8,
  skeletonLine: 14,
};

/** Share of the screen height a bottom sheet may use. */
export const ratio = { sheetMax: 0.88 };

/** Durations in ms. */
export const motion = { page: 260, sheet: 220, fade: 180, slide: 18 };

/** Highest text size multiplier per kind of text (the phone's setting can be higher; Android stops at 2). */
export const fontCap = {
  /** Reading text: names, notes, rows. */
  text: 2,
  /** Text inside a field or a button. */
  field: 1.6,
  /** Already-big text: titles and prices. */
  big: 1.3,
  /** Fixed chrome: the tab bar and round store marks. */
  chrome: 1.2,
};
