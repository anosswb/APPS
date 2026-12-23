// The app's Text and TextInput: the same as React Native's, but with a limit on how far the phone's font
// size setting can grow them (tokens.ts, textCap). Pass maxFontSizeMultiplier for a tighter limit.
import { Text as NativeText, TextInput as NativeInput, TextInputProps, TextProps } from 'react-native';
import { textCap } from '../theme/tokens';

export function Text({ maxFontSizeMultiplier = textCap.body, ...props }: TextProps) {
  return <NativeText maxFontSizeMultiplier={maxFontSizeMultiplier} {...props} />;
}

export function TextInput({ maxFontSizeMultiplier = textCap.title, ...props }: TextInputProps) {
  return <NativeInput maxFontSizeMultiplier={maxFontSizeMultiplier} {...props} />;
}
