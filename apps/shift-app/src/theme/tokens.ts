/**
 * The one token file of the Shift app. Every colour, size, radius and duration comes from here.
 * World: "Daybreak", third pass (docs/world.md): calm blue, black and green, soft glass panels.
 * Two modes, each designed on its own. Checked with tools/contrast.py on docs/palette.json;
 * the two chart colours (work, rest/overtime) checked with the dataviz palette validator.
 */
export interface Theme {
  dark: boolean;
  bg: string;
  /** a glass panel: a see-through fill with a light edge */
  card: string;
  cardLine: string;
  /** the panel that sits on the sky: darker in dark mode so its text stays easy to read */
  cardOnSky: string;
  /** a solid raised piece: the chosen day, a stepper button */
  raised: string;
  line: string;
  text: string;
  textSoft: string;
  muted: string;
  /** the main button: a plain pill, black on light and white on dark */
  primary: string;
  onPrimary: string;
  /** work, links, the active tab */
  blue: string;
  /** rest days, overtime, money earned */
  green: string;
  sleep: string;
  /** night shifts, everywhere they are shown */
  night: string;
  /** the main buttons: dark enough for white words (4.5:1 or more) */
  fillBlue: string;
  fillGreen: string;
  track: string;
  trackSolid: string;
  /** liquid glass: the see-through fill, its edge, the light that sits on its top, and the lit (on) state */
  glass: { fill: string; edge: string; hi: string; on: string; onEdge: string };
  /** the quiet gradient behind every screen, so the glass has something to sit on */
  backdrop: string[];
  /** a soft wash behind a run of rest days, and behind a lit choice */
  greenWash: string;
  blueWash: string;
  /** text on a blue or green fill */
  onColor: string;
  /** a sheet that slides up, and the shade behind it */
  sheet: string;
  shade: string;
  /** the plant on the horizon of Today: far buildings, lit windows, steam. The near ones use `bg`. */
  scene: { far: string; window: string; steam: string };
  navFill: string;
  navOn: string;
  /** behind Today, top to bottom, by hour. The last stop is the background. */
  sky: { night: string[]; dawn: string[]; day: string[]; dusk: string[] };
}

export const themes: { dark: Theme; light: Theme } = {
  dark: {
    dark: true,
    bg: '#0A0B0D',
    card: 'rgba(255,255,255,0.07)',
    cardLine: 'rgba(255,255,255,0.12)',
    cardOnSky: 'rgba(12,14,20,0.66)',
    raised: '#24272D',
    line: 'rgba(255,255,255,0.09)',
    text: '#F5F6F7',
    textSoft: '#C6CAD1',
    muted: '#8A909B',
    primary: '#F5F6F7',
    onPrimary: '#0A0B0D',
    blue: '#4C82F7',
    green: '#27A866',
    sleep: '#3A4670',
    night: '#A9B8FF',
    fillBlue: '#2F63E0',
    fillGreen: '#1A7F4A',
    glass: { fill: 'rgba(255,255,255,0.08)', edge: 'rgba(255,255,255,0.20)', hi: 'rgba(255,255,255,0.18)', on: 'rgba(39,168,102,0.62)', onEdge: 'rgba(150,235,190,0.55)' },
    backdrop: ['#0F1E30', '#0A0F15', '#08090B'],
    track: '#22252B',
    trackSolid: '#3A3F48',
    greenWash: 'rgba(39,168,102,0.20)',
    blueWash: 'rgba(76,130,247,0.20)',
    onColor: '#FFFFFF',
    sheet: '#14171C',
    shade: 'rgba(0,0,0,0.62)',
    scene: { far: 'rgba(8,12,24,0.55)', window: '#CFE0FF', steam: 'rgba(214,226,255,0.16)' },
    navFill: 'rgba(22,25,31,0.97)',
    navOn: 'rgba(255,255,255,0.12)',
    sky: {
      night: ['#030406', '#0A1230', '#16296A', '#1C3480'],
      dawn: ['#060912', '#12265E', '#2E55B0', '#6C93E4'],
      day: ['#0A1A44', '#1C3F96', '#3566D6', '#6E9BF2'],
      dusk: ['#07091A', '#1A1F5C', '#3A3F9E', '#6A74D2'],
    },
  },
  light: {
    dark: false,
    bg: '#E9ECF1',
    card: 'rgba(255,255,255,0.74)',
    cardLine: 'rgba(255,255,255,0.95)',
    cardOnSky: 'rgba(255,255,255,0.80)',
    raised: '#FFFFFF',
    line: 'rgba(14,16,19,0.09)',
    text: '#0E1013',
    textSoft: '#2F343C',
    muted: '#5D6470',
    primary: '#0E1013',
    onPrimary: '#FFFFFF',
    blue: '#2458E6',
    green: '#12824A',
    sleep: '#7C8DBE',
    night: '#2A2F7A',
    fillBlue: '#2458E6',
    fillGreen: '#12784A',
    glass: { fill: 'rgba(255,255,255,0.58)', edge: 'rgba(14,16,19,0.08)', hi: 'rgba(255,255,255,0.85)', on: 'rgba(18,130,74,0.92)', onEdge: 'rgba(255,255,255,0.55)' },
    backdrop: ['#CFDCEA', '#E2E8F0', '#EDF0F4'],
    track: '#D9DDE4',
    trackSolid: '#B4BBC6',
    greenWash: 'rgba(18,130,74,0.14)',
    blueWash: 'rgba(36,88,230,0.12)',
    onColor: '#FFFFFF',
    sheet: '#F4F6F9',
    shade: 'rgba(14,16,19,0.45)',
    scene: { far: 'rgba(233,236,241,0.42)', window: '#5E86BC', steam: 'rgba(255,255,255,0.34)' },
    navFill: 'rgba(255,255,255,0.97)',
    navOn: 'rgba(14,16,19,0.07)',
    sky: {
      // Darker at the top than before: white text sits there and must stay readable (checked 16 Nov: 4.5:1 or more).
      night: ['#14264A', '#213D68', '#355A8C', '#4C73A6'],
      dawn: ['#25466F', '#34598A', '#5B83B4', '#94B4D6'],
      day: ['#2A5488', '#3A6AA2', '#6394C6', '#9DC0E2'],
      dusk: ['#26356A', '#374A88', '#5F74B0', '#93A6D4'],
    },
  },
};
export const skyStops = [0, 0.35, 0.68, 1] as const;
/** Text that sits on the top of the sky, in both modes. */
export const onSky = { text: '#FFFFFF', soft: 'rgba(255,255,255,0.84)', rest: '#9BF0C3', disc: '#FFFFFF', halo: 'rgba(255,255,255,0.22)', arc: 'rgba(255,255,255,0.26)', glass: 'rgba(255,255,255,0.16)', glassEdge: 'rgba(255,255,255,0.28)' } as const;

export const font = {
  display: 'BricolageGrotesque_600SemiBold', // big words and numbers
  number: 'BricolageGrotesque_600SemiBold',
  text: 'InstrumentSans_500Medium',
  textBold: 'InstrumentSans_600SemiBold',
  textHeavy: 'InstrumentSans_700Bold',
} as const;

/** How far the phone's font size may grow our text. `tight` is for grids, tabs and boxes of a set size. */
export const fontLimit = { text: 1.4, display: 1.15, tight: 1.15 } as const;

export const type = {
  giant: { size: 64, line: 64, tracking: -2.4 },
  hero: { size: 48, line: 52, tracking: -1.6 },
  title: { size: 28, line: 32, tracking: -0.6 },
  big: { size: 21, line: 26, tracking: -0.3 },
  body: { size: 16, line: 22, tracking: 0 },
  label: { size: 14, line: 18, tracking: 0 },
  small: { size: 13, line: 17, tracking: 0 },
  caps: { size: 11, line: 14, tracking: 1.1 },
} as const;

export const space = { xs: 6, s: 10, m: 16, l: 22, xl: 34 } as const;
export const radius = { card: 28, inner: 18, pill: 999 } as const;
export const size = { scene: 430, sceneMin: 372, sun2: 30, mini: 13, grab: 40, chip: 44, tap: 50, button: 56, ring: 20, ringR: 100, ringSmall: 58, icon: 22, iconBig: 24, dot: 6, sun: 9, sky: 430, skyPart: 0.62, nav: 64, navSpace: 104, maxContent: 600, maxNav: 520, glassBtn: 52, glassIcon: 40, step: 44, bar: 6, timeCol: 108, valCol: 92, dayPill: 78, chart: 72, chartBar: 18 } as const;
export const motion = { quick: 160, soft: 420, sheet: 260, twinkle: 2600, steam: 9000 } as const;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
/** The four colours of the sky at this minute of the day. They slide from one hour to the next, so the sky never jumps. */
export function skyAt(c: Theme, minutes: number): string[] {
  const h = minutes / 60, s = c.sky;
  const steps: [number, string[]][] = [[0, s.night], [4.5, s.night], [6.5, s.dawn], [9, s.day], [16, s.day], [18.5, s.dusk], [20.5, s.night], [24, s.night]];
  const i = Math.max(0, steps.findIndex(([at]) => at > h) - 1);
  const [a, from] = steps[i], [b, to] = steps[i + 1];
  return from.map((v, j) => mix(v, to[j], (h - a) / (b - a)));
}
