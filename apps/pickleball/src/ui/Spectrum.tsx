// The one accent line: the ball's yellow on dark, ink on light. Only for small moments (a new award, the award case).
import { StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme/theme';

export function Spectrum({ height = 3, radius = 2, style }: { height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View pointerEvents="none" style={[{ height, borderRadius: radius, backgroundColor: c.mode === 'dark' ? c.ball : c.text }, style]} />;
}
