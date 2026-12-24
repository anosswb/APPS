/**
 * The whole look in one file. World: the puzzle page of a Sunday newspaper, printed in two inks.
 * No colours, sizes or font names anywhere else in the code.
 */
export interface Palette {
  /** the paper */
  bg: string;
  /** a slightly lighter sheet, for the board */
  surface: string;
  /** black ink */
  text: string;
  /** pencil grey */
  muted: string;
  /** main buttons */
  primary: string;
  onPrimary: string;
  /** red ink: tents, the stamp, problems */
  accent: string;
  /** green ink: trees */
  pine: string;
  /** hairlines */
  rule: string;
  /** highlighter pen, for hints */
  highlight: string;
  /** light red wash under a mistake */
  wash: string;
}

export const palettes: { light: Palette; dark: Palette } = {
  light: {
    bg: '#F6F1E7',
    surface: '#FFFDF8',
    text: '#22201C',
    muted: '#655F55',
    primary: '#22201C',
    onPrimary: '#F6F1E7',
    accent: '#B3261E',
    pine: '#2F4A3A',
    rule: 'rgba(34,32,28,0.24)',
    highlight: '#F3DF7C',
    wash: 'rgba(179,38,30,0.14)',
  },
  dark: {
    bg: '#181613',
    surface: '#23201C',
    text: '#EFE8DA',
    muted: '#A89F90',
    primary: '#EFE8DA',
    onPrimary: '#181613',
    accent: '#FF8A7A',
    pine: '#9CC7A8',
    rule: 'rgba(239,232,218,0.24)',
    highlight: '#5F5320',
    wash: 'rgba(255,138,122,0.18)',
  },
};

export const font = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifMedium: 'Newsreader_500Medium',
  serifBold: 'Newsreader_700Bold',
  sans: 'LibreFranklin_500Medium',
  sansBold: 'LibreFranklin_700Bold',
} as const;

export const size = { masthead: 44, headline: 38, title: 28, body: 17, label: 12 } as const;
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
/** Print has square corners. */
export const radius = 2;
export const hairline = 1;
export const tapMin = 44;

/** The inks of the postcards: flat colours, like an old travel print. The same by day and by night. */
export interface CardInks {
  sky: [string, string, string];
  sun: string;
  far: string;
  near: string;
  ground: string;
  tree: string;
  tent: string;
  light: string;
}
export const cardInks = {
  dawn: { sky: ['#F0A884', '#F5C49A', '#F9DDB6'], sun: '#FFF4D6', far: '#C08573', near: '#855C63', ground: '#55664F', tree: '#24382E', tent: '#B3261E', light: '#FFD98A' },
  day: { sky: ['#A9CBC9', '#C6DCD2', '#E6E8D2'], sun: '#FCEBAE', far: '#8FAFA8', near: '#5E8579', ground: '#8BA362', tree: '#2F4A3A', tent: '#B3261E', light: '#FFD98A' },
  dusk: { sky: ['#5B4A6B', '#A35F6D', '#E58F65'], sun: '#FFD79A', far: '#6B4560', near: '#432F4A', ground: '#2D2A3A', tree: '#181A25', tent: '#E0523F', light: '#FFC46B' },
  night: { sky: ['#16233A', '#223654', '#35507A'], sun: '#F3EBCF', far: '#2B4160', near: '#1B2C45', ground: '#132031', tree: '#0A131D', tent: '#E26A4B', light: '#FFC46B' },
  desert: { sky: ['#EE9F68', '#F3BF85', '#F8DDAE'], sun: '#FFF3D0', far: '#C96F50', near: '#97472F', ground: '#DDA76C', tree: '#3F5B3C', tent: '#7A1F1A', light: '#FFE09A' },
  autumn: { sky: ['#C9D3C4', '#E6DDBB', '#F3D9A0'], sun: '#FFF1C4', far: '#B9905E', near: '#8F5A35', ground: '#A98445', tree: '#7C3419', tent: '#2F4A3A', light: '#FFD98A' },
  winter: { sky: ['#B4C9D6', '#CDDBE2', '#EDEBE2'], sun: '#FFF8E0', far: '#A3BAC8', near: '#7893A6', ground: '#F4F5F1', tree: '#2C4453', tent: '#B3261E', light: '#FFD07A' },
} satisfies Record<string, CardInks>;
export type CardInk = keyof typeof cardInks;
/** The card itself is printed paper, also at night, with the unfinished parts in pencil. */
export const cardPaper = '#FBF5E6';
export const cardPencil = '#6E675B';
