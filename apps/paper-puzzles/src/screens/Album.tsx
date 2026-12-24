import React from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_COUNT, cardAt, cardProgress, LAYERS } from '../game/postcards';
import { t } from '../i18n/en';
import { useStore } from '../store/Store';
import { useTheme } from '../theme/ThemeContext';
import { space, tapMin } from '../theme/tokens';
import { Chevron } from '../ui/Glyphs';
import { Postcard } from '../ui/Postcard';
import { Rule } from '../ui/Rule';
import { Type } from '../ui/Type';

/** Every postcard won so far, the one being drawn, and the ones still to come as pencil sketches. */
export function Album({ onExit }: { onExit: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { save } = useStore();
  const now = cardProgress(save.challenge.ink.level);
  const width = Math.min(window.width - space.l * 2, 520);
  const half = Math.floor((width - space.m) / 2);
  const total = Math.max(CARD_COUNT, now.index + 1);
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.xxl }]}>
      <View style={{ width }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.game.back} onPress={onExit} hitSlop={8} style={styles.back}>
          <Chevron size={20} color={c.text} />
          <Type variant="label">{t.game.back}</Type>
        </Pressable>
        <Rule strong />
        <Type variant="title" accessibilityRole="header" style={styles.title}>
          {t.cards.title}
        </Type>
        <Type tone="muted" style={styles.blurb}>
          {t.cards.blurb}
        </Type>
        <View style={styles.grid}>
          {Array.from({ length: total }, (_, i) => {
            const layers = i < now.index ? LAYERS : i === now.index ? now.layers : 0;
            const name = t.cards.names[cardAt(i).name];
            return (
              <View key={i} style={{ width: half }}>
                <Postcard index={i} layers={layers} width={half} label={t.cards.spoken(name, layers, LAYERS)} />
                <Type variant="number" style={styles.name}>
                  {name}
                </Type>
                <Type variant="label" tone={layers === LAYERS ? 'accent' : 'muted'}>
                  {i > now.index ? t.cards.next : t.cards.progress(layers, LAYERS)}
                </Type>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: tapMin, alignSelf: 'flex-start', paddingEnd: space.m },
  title: { marginTop: space.l },
  blurb: { marginTop: space.xs, marginBottom: space.l },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l },
  name: { marginTop: space.s },
});
