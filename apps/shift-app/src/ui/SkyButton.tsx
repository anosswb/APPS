/** A round glass button for the sky, white in both looks because the sky is dark enough in both. */
import React from 'react';
import { Pressable } from 'react-native';
import { tick } from '../feel';
import { onSky, size } from '../theme/tokens';
import { Icon, IconName } from './Icon';

export function SkyButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tick(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => ({ width: size.step, height: size.step, borderRadius: size.step / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: onSky.glass, borderWidth: 1, borderColor: onSky.glassEdge, transform: [{ scale: pressed ? 0.92 : 1 }] })}>
      <Icon name={icon} color={onSky.text} s={size.icon - 2} />
    </Pressable>
  );
}
