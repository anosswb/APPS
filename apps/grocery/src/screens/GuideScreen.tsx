import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, motion, radius, size, space, type } from '../theme/tokens';
import { Button, Card, StoreBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { useReduceMotion } from '../ui/useReduceMotion';

const useS = themed((c) => ({
  root: { flex: 1, backgroundColor: c.bg, paddingHorizontal: space.screen },
  top: { flexDirection: 'row', justifyContent: 'flex-end', minHeight: size.tap, alignItems: 'center' },
  skip: { minHeight: size.tap, minWidth: size.tap, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.m },
  skipText: { fontFamily: font.bold, fontSize: type.body, color: c.mute },
  flex: { flex: 1 },
  grow: { flexGrow: 1, justifyContent: 'center', paddingVertical: space.m },
  page: { gap: space.xxl },
  art: { padding: space.l, gap: space.m, minHeight: 190, justifyContent: 'center' },
  title: { fontFamily: font.title, fontSize: type.h1, color: c.ink, letterSpacing: -0.3, paddingBottom: space.m, borderBottomWidth: size.border, borderBottomColor: c.line },
  body: { fontFamily: font.text, fontSize: type.itemName, lineHeight: 25, color: c.mute },
  dots: { flexDirection: 'row', gap: space.s, justifyContent: 'center', marginVertical: space.m },
  dot: { width: size.dot, height: size.dot, borderRadius: radius.pill, backgroundColor: c.line },
  dotOn: { backgroundColor: c.accent, width: size.dot * 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.tap },
  rowText: { fontFamily: font.title, fontSize: type.itemName, color: c.ink, flex: 1 },
  tick: { width: 26, height: 26, borderRadius: 13, borderWidth: size.border, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: c.lime, borderColor: c.lime },
  chips: { flexDirection: 'row', gap: space.s, justifyContent: 'center' },
  big: { fontFamily: font.black, fontSize: type.priceBig, color: c.accent },
  line: { fontFamily: font.bold, fontSize: type.body, color: c.ink },
  mute: { fontFamily: font.text, fontSize: type.small, color: c.mute },
}));

function Art({ page }: { page: number }) {
  const s = useS();
  const c = useTheme();
  if (page === 0) {
    return (
      <Card style={s.art}>
        {['Eggs', 'Milk', 'Bread'].map((x, i) => (
          <View key={x} style={s.row}>
            <View style={[s.tick, i < 2 && s.tickOn]}>{i < 2 ? <Icon name="check" size={16} tint={c.limeInk} stroke={2.6} /> : null}</View>
            <Text style={s.rowText}>{x}</Text>
          </View>
        ))}
      </Card>
    );
  }
  if (page === 1) {
    return (
      <Card style={s.art}>
        <View style={s.chips}>
          {['K', 'M', 'T', 'A', 'P'].map((x, i) => (
            <StoreBadge key={x} name={x} dia={size.circle + 8} on={i === 0} fontSize={type.body} />
          ))}
        </View>
        <Text style={[s.mute, { textAlign: 'center' }]}>{t.guide.pages[1].title}</Text>
      </Card>
    );
  }
  return (
    <Card style={s.art} hot>
      <Text style={s.mute}>{t.item.cheapest(t.item.perEgg)}</Text>
      <Text style={s.big} maxFontSizeMultiplier={fontCap.big}>$0.10</Text>
      <Text style={s.line}>18 ct · $1.77</Text>
    </Card>
  );
}

export function GuideScreen({ onDone }: { onDone: () => void }) {
  const s = useS();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [page, setPage] = useState(0);
  const a = useRef(new Animated.Value(1)).current;
  const last = page === t.guide.pages.length - 1;

  useEffect(() => {
    if (reduce) {
      a.setValue(1);
      return;
    }
    a.setValue(0);
    Animated.timing(a, { toValue: 1, duration: motion.page, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [page, reduce, a]);

  const p = t.guide.pages[page];
  return (
    <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom + space.l }]}>
      <View style={s.top}>
        {!last ? (
          <Pressable style={s.skip} accessibilityRole="button" accessibilityLabel={t.common.skip} onPress={onDone}>
            <Text style={s.skipText}>{t.common.skip}</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView style={s.flex} contentContainerStyle={s.grow} showsVerticalScrollIndicator={false}>
      <Animated.View
        style={[s.page, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [motion.slide, 0] }) }] }]}
        accessibilityLabel={t.guide.pageOf(page + 1, t.guide.pages.length)}
      >
        <Art page={page} />
        <View style={{ gap: space.m }}>
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={fontCap.big}>{p.title}</Text>
          <Text style={s.body}>{p.body}</Text>
        </View>
      </Animated.View>
      </ScrollView>
      <View style={s.dots}>
        {t.guide.pages.map((_, i) => (
          <View key={i} style={[s.dot, i === page && s.dotOn]} />
        ))}
      </View>
      <Button label={last ? t.common.start : t.common.next} onPress={() => (last ? onDone() : setPage(page + 1))} />
    </View>
  );
}
