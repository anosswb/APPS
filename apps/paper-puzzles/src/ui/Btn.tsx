import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { hairline, radius, space, tapMin } from '../theme/tokens';
import { Token } from './Glyphs';
import { Type } from './Type';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'ink' | 'outline' | 'quiet';
  disabled?: boolean;
  style?: ViewStyle;
  /** price in tokens, shown with a coin after the label */
  cost?: number;
  /** read aloud instead of the label */
  spoken?: string;
}

/** Ink = the one main action on a screen. Outline = second choice. Quiet = small tools. */
export function Btn({ label, onPress, kind = 'ink', disabled, style, cost, spoken }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        kind === 'ink' && { backgroundColor: c.primary },
        kind === 'outline' && { borderWidth: hairline, borderColor: c.text },
        kind === 'quiet' && styles.quiet,
        { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Type variant={kind === 'quiet' ? 'label' : 'number'} tone={kind === 'ink' ? 'onPrimary' : 'text'} style={styles.label}>
        {label}
      </Type>
      {cost ? (
        <View style={styles.cost}>
          <Token size={13} color={c.accent} paper={c.bg} />
          <Type variant="label">{`${cost}`}</Type>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: tapMin + 4,
    paddingHorizontal: space.xl,
    borderRadius: radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  quiet: { paddingHorizontal: space.m, minHeight: tapMin },
});
