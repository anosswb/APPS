/** A short line after a one-tap change, with Undo. It leaves by itself after five seconds. */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n/en';
import { font, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Icon } from './Icon';
import { Rise } from './Motion';
import { Pressable } from 'react-native';
import { Text } from './Text';

export function Toast({ say, bottom, onUndo, onGone }: { say: string; bottom: number; onUndo: () => void; onGone: () => void }) {
  const c = useTheme();
  useEffect(() => { const id = setTimeout(onGone, 5000); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[st.wrap, { bottom }]} pointerEvents="box-none">
      <Rise>
        <View style={[st.box, { backgroundColor: c.primary }]} accessibilityLiveRegion="polite">
          <Text style={[st.text, { color: c.onPrimary }]}>{say}</Text>
          <Pressable onPress={onUndo} accessibilityRole="button" accessibilityLabel={t.undo} style={st.undo}>
            <Icon name="undo" color={c.onPrimary} s={size.icon - 5} />
            <Text style={[st.text, { color: c.onPrimary, fontFamily: font.textHeavy }]}>{t.undo}</Text>
          </Pressable>
        </View>
      </Rise>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: space.m, right: space.m, alignItems: 'center' },
  box: { flexDirection: 'row', alignItems: 'center', gap: space.l, minHeight: size.tap, borderRadius: radius.pill, paddingStart: space.l, paddingEnd: space.s },
  text: { fontFamily: font.textBold, fontSize: type.body.size - 1 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: size.tap, paddingHorizontal: space.s },
});
