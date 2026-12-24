// The one token file. Every colour, size, radius and duration in the app comes from here (docs/world.md).
// Two palettes, dark and light (the light one doubles as "sun mode"), same keys. Court paint is the same in both.

// The signature (24 Dec 2026): every court has its own paint, like at real US venues, so "you're on the green one" is
// enough. `paint` is the court, `kitchen` the non-volley zone, `out` the surround. White reads on all of them (4.5:1+).
export interface Paint {
  paint: string;
  kitchen: string;
  out: string;
}
export const COURT_PAINT: Paint[] = [
  { paint: '#1F55D6', kitchen: '#3E78F5', out: '#153C9C' }, // 1 blue
  { paint: '#1B7A4B', kitchen: '#2A9C64', out: '#125636' }, // 2 green
  { paint: '#6A3CC7', kitchen: '#8759E3', out: '#4A2794' }, // 3 purple
  { paint: '#BF4527', kitchen: '#DB6244', out: '#8C2F18' }, // 4 clay
  { paint: '#0B7580', kitchen: '#17949F', out: '#07535B' }, // 5 teal
  { paint: '#AE2D78', kitchen: '#CB4C95', out: '#7D1D55' }, // 6 pink
  { paint: '#45566E', kitchen: '#5F728D', out: '#303D50' }, // 7 slate
  { paint: '#8A5F0A', kitchen: '#A97A1E', out: '#644405' }, // 8 bronze
];
export const paintOf = (court: number): Paint => COURT_PAINT[((court % COURT_PAINT.length) + COURT_PAINT.length) % COURT_PAINT.length];

const court = {
  line: '#FFFFFF',
  onPaint: 'rgba(255,255,255,0.78)', // quiet text on a painted court
  net: '#0B0D10',
  paint: '#FFFFFF',
  ball: '#E3F23A', // optic yellow, the ball: fills only, always with ink on top
  ballInk: '#0B0D10',
  courtOut: '#0B0D10',
};

/** Small colour moments (a new award, the confetti of a win): the courts' own paints and the ball. */
export const spectrum = { blue: '#3E78F5', green: '#2FB573', purple: '#8759E3', clay: '#F0714F', yellow: '#E3F23A' };
export const spectral = {
  full: [spectrum.blue, spectrum.purple, spectrum.clay, spectrum.yellow, spectrum.green],
  cool: [spectrum.blue, spectrum.green, spectrum.yellow],
} as const;

// Dark: warm ink, so the painted courts glow. Everything that is not a court stays quiet; the ball's yellow is the one
// colour that means "press here".
export const dark = {
  mode: 'dark' as 'dark' | 'light',
  ...court,
  bg: '#0B0D10',
  card: '#171A1F',
  cardHi: '#22262D',
  edge: 'rgba(255,255,255,0.10)',
  edgeHi: 'rgba(255,255,255,0.18)',
  text: '#FFFFFF',
  textSoft: '#C3C8D0',
  mute: '#98A0AB',
  hair: 'rgba(255,255,255,0.12)',
  hairHex: '#FFFFFF', // the same line colour for drawings that need a plain colour plus an opacity
  hairOpacity: 0.14,
  solid: '#FFFFFF', // selected surfaces
  solidText: '#0B0D10',
  solidMute: 'rgba(11,13,16,0.62)',
  accent: '#E3F23A', // the main button
  accentText: '#0B0D10',
  accentLine: '#0B0D10',
  accentSoft: 'rgba(255,255,255,0.14)', // the active tab's pill
  highlight: '#FFFFFF',
  live: '#3DDC84',
  on: '#2FB573',
  stop: '#FF7A66',
  scrim: 'rgba(0,0,0,0.70)',
  sheet: '#171A1F',
  showcase: '#0B0D10',
  bar: 'rgba(30,34,40,0.97)',
  handle: '#2B3038',
  handleWrap: '#4A515C',
  /** Buttons that are not the main one: a lighter fill and an edge over 3:1 (WCAG 1.4.11). */
  control: '#262B32',
  controlEdge: '#79818C',
  titleLine: 'rgba(255,255,255,0.16)',
};

export type Palette = typeof dark;

// Light ("sun mode"): chalky concrete and ink. The courts keep their paint.
export const light: Palette = {
  mode: 'light',
  ...court,
  bg: '#EFEEE8',
  card: '#FFFFFF',
  cardHi: '#F6F5F0',
  edge: 'rgba(11,13,16,0.16)',
  edgeHi: 'rgba(11,13,16,0.24)',
  text: '#0B0D10',
  textSoft: '#363B43',
  mute: '#59606A',
  hair: 'rgba(11,13,16,0.16)',
  hairHex: '#0B0D10',
  hairOpacity: 0.16,
  solid: '#0B0D10',
  solidText: '#FFFFFF',
  solidMute: 'rgba(255,255,255,0.72)',
  accent: '#E3F23A',
  accentText: '#0B0D10',
  accentLine: '#0B0D10',
  accentSoft: 'rgba(11,13,16,0.10)',
  highlight: '#0B0D10',
  live: '#137A36',
  on: '#1B7A4B',
  stop: '#B92A1C',
  scrim: 'rgba(11,13,16,0.45)',
  sheet: '#FFFFFF',
  showcase: '#0B0D10',
  bar: 'rgba(255,255,255,0.97)',
  handle: '#2B3038',
  handleWrap: '#4A515C',
  control: '#FFFFFF',
  controlEdge: '#6C737D',
  titleLine: 'rgba(11,13,16,0.24)',
};

// One display face does everything loud: Big Shoulders (SIL OFL, free to ship), made after Chicago's big street and
// stadium lettering. Condensed, so real names fit; heavy, so they read like the back of a jersey. Inter for reading.
export const font = {
  /** The giant score and hero figures. */
  display: 'BigShoulders_900Black',
  /** Screen and section titles. */
  heading: 'BigShoulders_800ExtraBold',
  /** Key figures: stats, scores in lists. */
  figure: 'BigShoulders_800ExtraBold',
  /** Clocks and score calls: digits that do not jump. */
  num: 'SplineSansMono_600SemiBold',
  /** Big uppercase labels, 20 and up. */
  label: 'BigShoulders_700Bold',
  /** Small uppercase labels like GAMES, LONGEST. */
  micro: 'Inter_600SemiBold',
  /** Player names. */
  name: 'BigShoulders_800ExtraBold',
  body: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
} as const;

export const size = {
  hero: 42, // screen titles
  title: 30, // sheet titles
  name: 27, // condensed names need more size than a normal face
  nameSmall: 22,
  body: 16,
  small: 14,
  label: 12,
  scoreGiant: 176,
  scoreShort: 118,
  call: 34,
  stat: 42,
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

/** Card radius 18 (design system), large surfaces 24. */
export const radius = { box: 8, tag: 18, glass: 18, xl: 24, pill: 999, chip: 12 } as const;

/** Tap targets: 56 minimum (sweaty hands, outdoor glare, older players). */
export const touch = { min: 56, big: 64 } as const;

export const line = { court: 3, hair: 1, button: 2 } as const;

/** The win moment (src/ui/Celebrate.tsx): burst length and how long the names stay. */
export const celebrate = { burst: 1100, hold: 1700 } as const;

export const motion = { quick: 140, slide: 220, courtIn: 560, ballFlight: 760, sweep: 900, nameStagger: 90, namesIn: 900, hotPulse: 650, livePulse: 1400, banner: 3600 } as const;

/**
 * The largest size at which `text` fits `width` on one line. `em`: how wide a letter is on average (0.5 for the jersey
 * face in capitals, 0.47 for its digits). Works the same on every phone and on the web.
 */
export function fitText(text: string, width: number, em: number, max: number): { fontSize: number; lineHeight: number } {
  const fontSize = Math.min(max, width / Math.max(1, text.length * em));
  return { fontSize, lineHeight: fontSize * 1.06 };
}

/** The shine that sweeps over a court when four players walk on. */
export const sweep = 0.32;

/** Space the floating tab bar takes at the bottom of every tab. */
export const TAB_SPACE = 104;

/**
 * How far text grows with the phone's font size setting (1 = not at all). Body text grows the most; big
 * display text is already large, and text inside fixed shapes (the painted court, the tab bar) would be cut.
 */
export const textCap = { body: 1.6, title: 1.3, tight: 1.15, fixed: 1 } as const;
