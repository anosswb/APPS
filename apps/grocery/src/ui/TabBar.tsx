import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, radius, size, type } from '../theme/tokens';
import { Icon, IconName } from './Icon';

export type Tab = 'search' | 'deals' | 'compare' | 'stores';
const TABS: { id: Tab; icon: IconName; label: string }[] = [
  { id: 'search', icon: 'search', label: t.tabs.search },
  { id: 'deals', icon: 'tag', label: t.tabs.deals },
  { id: 'compare', icon: 'list', label: t.tabs.compare },
  { id: 'stores', icon: 'shop', label: t.tabs.stores },
];

const useS = themed((c) => ({
  cover: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bg },
  bar: {
    position: 'absolute', left: size.barSide, right: size.barSide + size.plus + size.barGap, height: size.bar,
    borderRadius: radius.bar, backgroundColor: c.bar, borderWidth: size.hair, borderColor: c.line,
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 6,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  tab: { flex: 1, minHeight: size.bar - 12, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.bar },
  tabOn: { backgroundColor: c.barOn },
  label: { fontFamily: font.medium, fontSize: type.tabLabel, color: c.dim },
  labelOn: { color: c.ink, fontFamily: font.bold },
  plus: {
    position: 'absolute', right: size.barSide, width: size.plus, height: size.plus, borderRadius: radius.bar,
    backgroundColor: c.bar, borderWidth: size.hair, borderColor: c.line, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
}));

/** Floating tab bar with the lime + button, like the approved look. A plain fill under it hides what scrolls behind. */
export function TabBar({ tab, onTab, onAdd }: { tab: Tab; onTab: (t: Tab) => void; onAdd: () => void }) {
  const s = useS();
  const c = useTheme();
  const inset = useSafeAreaInsets().bottom;
  const bottom = size.barGap + inset;
  return (
    <>
      <View pointerEvents="none" style={[s.cover, { height: size.barReserve + inset }]} />
      <View style={[s.bar, { bottom }]} accessibilityRole="tablist">
        {TABS.map((x) => {
          const on = x.id === tab;
          return (
            <Pressable
              key={x.id}
              style={[s.tab, on && s.tabOn]}
              accessibilityRole="tab"
              accessibilityLabel={t.a11y.tab(x.label)}
              accessibilityState={{ selected: on }}
              onPress={() => onTab(x.id)}
            >
              <Icon name={x.icon} size={size.icon} tint={on ? c.ink : c.dim} />
              <Text style={[s.label, on && s.labelOn]} numberOfLines={1} maxFontSizeMultiplier={fontCap.chrome}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable style={[s.plus, { bottom }]} accessibilityRole="button" accessibilityLabel={t.a11y.plus} onPress={onAdd}>
        <Icon name="plus" size={size.iconPlus - 2} tint={c.ink} stroke={2.4} />
      </Pressable>
    </>
  );
}

/** Bottom padding every scrolling list needs so its last row clears the floating bar. */
export const useListBottom = (): number => useSafeAreaInsets().bottom + size.barReserve + size.barGap;
