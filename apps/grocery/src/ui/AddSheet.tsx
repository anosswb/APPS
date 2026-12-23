import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, View } from 'react-native';
import { Text, TextInput, TextInputRef } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { normalizeItem } from '../state/storage';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button, IconButton } from './Bits';
import { useKeyboardOpen } from './useKeyboard';

const useS = themed((c) => ({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: {
    backgroundColor: c.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
    borderWidth: size.border, borderColor: c.line, padding: space.xl, gap: space.l,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: space.s, borderBottomWidth: size.border, borderBottomColor: c.line },
  title: { fontFamily: font.title, fontSize: type.h2 + 3, color: c.ink },
  row: { flexDirection: 'row', gap: space.s, alignItems: 'center' },
  input: {
    flex: 1, minWidth: 0, minHeight: 56, borderRadius: radius.chip, borderWidth: size.border, borderColor: c.line, backgroundColor: c.chip,
    paddingHorizontal: space.l, fontFamily: font.text, fontSize: type.itemName + 1, color: c.ink,
  },
  addBtn: { minWidth: 88 },
  k: { fontFamily: font.bold, fontSize: type.kicker, letterSpacing: 1.6, color: c.mute, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minHeight: size.tap, paddingHorizontal: space.l, borderRadius: radius.pill, borderWidth: size.border, borderColor: c.line,
    backgroundColor: c.card, alignItems: 'center', justifyContent: 'center',
  },
  chipText: { fontFamily: font.bold, fontSize: type.body, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.small, color: c.mute },
}));

/** Add sheet: a text field and quick chips. Stays open so several items can be added in a row. */
export function AddSheet({ visible, items, onAdd, onClose }: { visible: boolean; items: string[]; onAdd: (q: string) => void; onClose: () => void }) {
  const s = useS();
  const c = useTheme();
  const inset = useSafeAreaInsets().bottom;
  const bottom = useKeyboardOpen() ? 0 : inset;
  const [text, setText] = useState('');
  const [dupe, setDupe] = useState(false);
  const ref = useRef<TextInputRef>(null);
  useEffect(() => {
    if (visible) {
      setText('');
      setDupe(false);
      const id = setTimeout(() => ref.current?.focus(), 250);
      return () => clearTimeout(id);
    }
  }, [visible]);

  const submit = () => {
    const q = normalizeItem(text);
    if (!q) return;
    if (items.includes(q)) {
      setDupe(true);
      return;
    }
    onAdd(q);
    setText('');
    setDupe(false);
  };
  const quick = t.add.quickItems.filter((q) => !items.includes(q));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={s.wrap}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t.common.close} accessibilityRole="button" />
          <View style={[s.sheet, { paddingBottom: space.xl + bottom }]}>
            <View style={s.head}>
              <Text style={s.title} accessibilityRole="header">{t.add.title}</Text>
              <IconButton icon="close" label={t.common.close} onPress={onClose} />
            </View>
            <View style={s.row}>
              <TextInput
                ref={ref}
                style={s.input}
                value={text}
                onChangeText={(v) => {
                  setText(v);
                  setDupe(false);
                }}
                placeholder={t.add.hint}
                placeholderTextColor={c.dim}
                accessibilityLabel={t.add.hint}
                returnKeyType="done"
                onSubmitEditing={submit}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={40}
              />
              <View style={s.addBtn}>
                <Button label={t.add.button} onPress={submit} disabled={!normalizeItem(text)} />
              </View>
            </View>
            {dupe ? <Text style={s.note}>{t.add.onList}</Text> : null}
            {quick.length > 0 ? (
              <>
                <Text style={s.k}>{t.add.quick}</Text>
                <View style={s.chips}>
                  {quick.map((q) => (
                    <Pressable key={q} style={s.chip} accessibilityRole="button" accessibilityLabel={`${t.add.button} ${q}`} onPress={() => onAdd(q)}>
                      <Text style={s.chipText}>{q}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
