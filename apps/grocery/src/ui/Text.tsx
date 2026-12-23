// The app's Text and TextInput. They follow the phone's text size up to a cap, so large text stays readable without
// pushing buttons off the screen. Screens import these, never the ones from react-native.
import { ComponentProps, ComponentRef, Ref } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, TextStyle, StyleProp, useWindowDimensions } from 'react-native';
import { webFontScale } from '../state/sim';
import { fontCap } from '../theme/tokens';

/** The web preview has no text size setting: the demo scales the styles itself, with the same cap a phone applies. */
function demoScale(style: StyleProp<TextStyle>, cap: number): StyleProp<TextStyle> {
  const k = Math.min(webFontScale(), cap);
  if (k === 1) return style;
  const f = StyleSheet.flatten(style) ?? {};
  return { ...f, fontSize: (f.fontSize ?? 14) * k, ...(f.lineHeight ? { lineHeight: f.lineHeight * k } : null) };
}

export function Text({ style, maxFontSizeMultiplier = fontCap.text, ...rest }: ComponentProps<typeof RNText>) {
  return <RNText {...rest} maxFontSizeMultiplier={maxFontSizeMultiplier} style={demoScale(style, maxFontSizeMultiplier ?? fontCap.text)} />;
}

export function TextInput({ style, maxFontSizeMultiplier = fontCap.field, ...rest }: ComponentProps<typeof RNTextInput> & { ref?: Ref<TextInputRef> }) {
  return <RNTextInput {...rest} maxFontSizeMultiplier={maxFontSizeMultiplier} style={demoScale(style, maxFontSizeMultiplier ?? fontCap.field)} />;
}

export type TextInputRef = ComponentRef<typeof RNTextInput>;

/** True when the phone's text is much bigger than normal: side-by-side layouts then stack. */
export function useLargeText(): boolean {
  const { fontScale } = useWindowDimensions();
  return Math.max(fontScale, webFontScale()) > fontCap.big;
}
