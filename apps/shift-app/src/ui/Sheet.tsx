/** A sheet that slides up over the page. The shade, the X and the phone's back button all close it. */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { font, fontLimit, radius, size, space, type, motion } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { GlassButton } from './Bits';
import { NATIVE } from './Motion';
import { Text } from './Text';

export function Sheet({ title, sub, onClose, children, foot }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; foot?: React.ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: motion.sheet, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, [v]);
  const close = () => Animated.timing(v, { toValue: 0, duration: motion.quick, easing: Easing.in(Easing.cubic), useNativeDriver: NATIVE }).start(onClose);
  return (
    <Modal transparent visible animationType="none" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.shade, opacity: v }]}><Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel={t.close} /></Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={st.wrap} pointerEvents="box-none">
        <Animated.View style={[st.sheet, { maxHeight: height - insets.top - space.xl, backgroundColor: c.sheet, borderColor: c.cardLine, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] }) }] }]}>
          <View style={[st.grab, { backgroundColor: c.track }]} />
          <View style={st.head}>
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={fontLimit.display} style={[st.title, { color: c.text }]} accessibilityRole="header">{title}</Text>
              {sub !== undefined && sub !== '' && <Text style={[st.sub, { color: c.textSoft }]}>{sub}</Text>}
            </View>
            <GlassButton icon="close" label={t.close} onPress={close} s={size.glassIcon} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: foot ? space.m : Math.max(insets.bottom, space.l), gap: space.m }}>{children}</ScrollView>
          {foot && <View style={{ paddingHorizontal: space.l, paddingTop: space.s, paddingBottom: Math.max(insets.bottom, space.m) }}>{foot}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: size.maxContent, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, borderWidth: 1, borderBottomWidth: 0, overflow: 'hidden' },
  grab: { width: size.grab, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: space.s },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.m },
  title: { fontFamily: font.display, fontSize: type.title.size - 3, lineHeight: type.title.line, letterSpacing: type.title.tracking },
  sub: { fontFamily: font.text, fontSize: type.label.size + 1, lineHeight: type.body.line },
});
