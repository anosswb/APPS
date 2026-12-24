/** The first open: the sky, one promise, three short lines, one button. */
import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { t } from '../i18n/en';
import { font, fontLimit, onSky, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { GlassPill } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Rise } from '../ui/Motion';
import { Scene } from '../ui/Scene';
import { Text } from '../ui/Text';

export function Welcome({ top, bottom, onStart }: { top: number; bottom: number; onStart: () => void }) {
  const c = useTheme();
  const { width, height } = useWindowDimensions();
  const h = Math.max(380, Math.round(height * 0.56));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ height: h }}>
          <Scene width={width} height={h} minutes={5 * 60 + 40} />
          <Rise style={[st.hero, { paddingTop: top + space.xl }]}>
            <Text maxFontSizeMultiplier={fontLimit.display} style={st.title} accessibilityRole="header">{t.welcome.title}</Text>
            <Text style={st.sub}>{t.welcome.sub}</Text>
          </Rise>
        </View>
        <View style={st.points}>
          {t.welcome.points.map(([icon, head, body], i) => (
            <Rise key={head} delay={160 + i * 90} style={st.point}>
              <Icon name={icon} color={c.blue} s={size.iconBig} />
              <View style={{ flex: 1 }}>
                <Text style={[st.head, { color: c.text }]}>{head}</Text>
                <Text style={[st.body, { color: c.textSoft }]}>{body}</Text>
              </View>
            </Rise>
          ))}
        </View>
      </ScrollView>
      <View style={[st.foot, { paddingBottom: Math.max(bottom, space.m) }]}><GlassPill solid icon="right" label={t.welcome.start} onPress={onStart} /></View>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { position: 'absolute', top: 0, width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.l, gap: space.s },
  title: { fontFamily: font.display, fontSize: type.giant.size - 12, lineHeight: type.giant.line - 8, letterSpacing: type.giant.tracking, color: onSky.text },
  sub: { fontFamily: font.textBold, fontSize: type.body.size, lineHeight: type.body.line, color: onSky.text },
  points: { width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.m, gap: space.l },
  point: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
  head: { fontFamily: font.textHeavy, fontSize: type.body.size + 1, lineHeight: type.body.line },
  body: { fontFamily: font.text, fontSize: type.label.size + 1, lineHeight: type.body.line },
  foot: { width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.m, paddingTop: space.s },
});
