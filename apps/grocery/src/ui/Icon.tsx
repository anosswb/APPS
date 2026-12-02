// The app's one icon set: simple 1.8 px stroke icons drawn for this app. No emoji, no mixed sets.
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/theme';

export type IconName =
  | 'list' | 'tag' | 'shop' | 'plus' | 'back' | 'gear' | 'close' | 'trash' | 'check' | 'pin' | 'search' | 'chevron'
  | 'alert' | 'basket';

export function Icon({ name, size, tint, stroke = 1.8 }: { name: IconName; size: number; tint?: string; stroke?: number }) {
  const c = useTheme();
  const col = tint ?? c.ink;
  const p = { stroke: col, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'list' && (
        <>
          <Path d="M8 6h12M8 12h12M8 18h12" {...p} />
          <Circle cx={4} cy={6} r={1} {...p} />
          <Circle cx={4} cy={12} r={1} {...p} />
          <Circle cx={4} cy={18} r={1} {...p} />
        </>
      )}
      {name === 'tag' && (
        <>
          <Path d="M3 12V4h8l10 10-8 8z" {...p} />
          <Circle cx={7.5} cy={8.5} r={1.5} {...p} />
        </>
      )}
      {name === 'shop' && <Path d="M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6" {...p} />}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...p} />}
      {name === 'search' && (
        <>
          <Circle cx={11} cy={11} r={6.5} {...p} />
          <Path d="M16 16l4.5 4.5" {...p} />
        </>
      )}
      {name === 'trash' && <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" {...p} />}
      {name === 'pin' && (
        <>
          <Path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.800 12 21 12 21z" {...p} />
          <Circle cx={12} cy={9.5} r={2.5} {...p} />
        </>
      )}
      {name === 'gear' && (
        <>
          <Circle cx={12} cy={12} r={3} {...p} />
          <Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" {...p} />
        </>
      )}
      {name === 'alert' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M12 7.5v5.5M12 16.5v.01" {...p} />
        </>
      )}
      {name === 'basket' && <Path d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6" {...p} />}
    </Svg>
  );
}
