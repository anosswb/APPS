import { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { themed } from '../theme/theme';
import { space } from '../theme/tokens';

const useS = themed((c) => ({ root: { flex: 1, backgroundColor: c.bg, paddingHorizontal: space.screen } }));

/** Every screen: the background, the side gutter, and room for the status bar. */
export function Screen({ children, bottom }: { children: ReactNode; bottom?: boolean }) {
  const s = useS();
  const i = useSafeAreaInsets();
  return <View style={[s.root, { paddingTop: i.top + space.s, paddingBottom: bottom ? i.bottom : 0 }]}>{children}</View>;
}
