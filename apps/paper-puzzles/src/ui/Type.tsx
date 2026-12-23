import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { font, size } from '../theme/tokens';

type Variant = 'masthead' | 'headline' | 'title' | 'body' | 'bodyItalic' | 'label' | 'number';
type Tone = 'text' | 'muted' | 'accent' | 'onPrimary';

const STYLES: Record<Variant, TextStyle> = {
  masthead: { fontFamily: font.serifBold, fontSize: size.masthead, lineHeight: size.masthead * 1.05, letterSpacing: -0.5 },
  headline: { fontFamily: font.serifBold, fontSize: size.headline, lineHeight: size.headline * 1.08, letterSpacing: -0.4 },
  title: { fontFamily: font.serifMedium, fontSize: size.title, lineHeight: size.title * 1.15 },
  body: { fontFamily: font.serif, fontSize: size.body, lineHeight: size.body * 1.4 },
  bodyItalic: { fontFamily: font.serifItalic, fontSize: size.body, lineHeight: size.body * 1.4 },
  label: { fontFamily: font.sansBold, fontSize: size.label, lineHeight: size.label * 1.4, letterSpacing: 1.4, textTransform: 'uppercase' },
  number: { fontFamily: font.serifMedium, fontSize: size.body, lineHeight: size.body * 1.2 },
};

/** How far each kind of text may grow with the phone's text size. Big headings are already big. */
const GROWTH: Record<Variant, number> = { masthead: 1.1, headline: 1.2, title: 1.25, body: 1.4, bodyItalic: 1.4, label: 1.4, number: 1.4 };
/** The most that reading text grows. Layouts that must fit the screen use it to leave room. */
export const MAX_TEXT_GROWTH = 1.4;

interface Props extends TextProps {
  variant?: Variant;
  tone?: Tone;
}

/** The only way text is put on screen. Four sizes, two families. */
export function Type({ variant = 'body', tone = 'text', style, ...rest }: Props) {
  const { c } = useTheme();
  return <RNText maxFontSizeMultiplier={GROWTH[variant]} {...rest} style={[STYLES[variant], { color: c[tone] }, style]} />;
}
