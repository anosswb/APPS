import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, type } from '../theme/tokens';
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
    borderRadius: radius.bar, backgroundColor: c.bar, borderWidth: size.border, borderColor: c.line,
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
  },
  tab: { flex: 1, minHeight: size.tap, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontFamily: font.bold, fontSize: type.small, color: c.dim },
  labelOn: { color: c.accent },
  plus: {
    position: 'absolute', right: size.barSide, width: size.plus, height: size.plus, borderRadius: radius.bar,
    backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center',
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
              style={s.tab}
              accessibilityRole="tab"
              accessibilityLabel={t.a11y.tab(x.label)}
              accessibilityState={{ selected: on }}
              onPress={() => onTab(x.id)}
            >
              <Icon name={x.icon} size={size.icon} tint={on ? c.accent : c.dim} />
              <Text style={[s.label, on && s.labelOn]}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable style={[s.plus, { bottom }]} accessibilityRole="button" accessibilityLabel={t.a11y.plus} onPress={onAdd}>
        <Icon name="plus" size={size.iconPlus} tint={c.limeInk} stroke={2.6} />
      </Pressable>
    </>
  );
}

/** Bottom padding every scrolling list needs so its last row clears the floating bar. */
export const useListBottom = (): number => useSafeAreaInsets().bottom + size.barReserve + size.barGap;
