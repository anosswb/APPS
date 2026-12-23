// A sheet that slides up from the bottom. It scrolls, so nothing is cut off on a small phone or with a large
// font. Tapping outside closes it.
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { t } from '../i18n/en';
import { themed } from '../theme/theme';
import { radius, space } from '../theme/tokens';
import { Text } from './Text';
import { font, size } from '../theme/tokens';

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const s = useS();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.sheet.close} />
        <View style={s.sheet}>
          <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
            {title ? <Text style={s.title} accessibilityRole="header">{title}</Text> : null}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useS = themed((c) => ({
  scrim: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', backgroundColor: c.sheet, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  body: { padding: space.l, paddingBottom: space.xxl + space.l, gap: space.s },
  title: { fontFamily: font.heading, fontSize: size.title, color: c.text, marginBottom: space.xs },
}));
