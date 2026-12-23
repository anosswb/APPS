/**
 * Text and TextInput that follow the phone's font size, up to a limit per kind of text (tokens `fontLimit`),
 * so the largest setting stays readable without cutting words in half. Every screen uses these.
 */
import React from 'react';
import { Text as RNText, TextInput as RNTextInput, TextInputProps, TextProps } from 'react-native';
import { fontLimit } from '../theme/tokens';

export function Text({ maxFontSizeMultiplier = fontLimit.text, ...rest }: TextProps) {
  return <RNText maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}

export function TextInput({ maxFontSizeMultiplier = fontLimit.tight, ...rest }: TextInputProps) {
  return <RNTextInput maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}
