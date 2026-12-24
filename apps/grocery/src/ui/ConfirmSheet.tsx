import { Modal, Pressable, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import { themed } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button } from './Bits';

const useS = themed((c) => ({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: {
    backgroundColor: c.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
    borderWidth: size.border, borderColor: c.line, padding: space.xl, gap: space.m,
  },
  title: { fontFamily: font.title, fontSize: type.h2 + 3, color: c.ink, paddingBottom: space.s, borderBottomWidth: size.border, borderBottomColor: c.line },
  body: { fontFamily: font.text, fontSize: type.body, color: c.mute },
}));

/** Long press on an item: Remove or Cancel. */
export function ConfirmSheet({ title, body, onConfirm, onCancel }: { title: string | null; body: string; onConfirm: () => void; onCancel: () => void }) {
  const s = useS();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal visible={title !== null} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.wrap}>
        <Pressable style={{ flex: 1 }} onPress={onCancel} accessibilityRole="button" accessibilityLabel={t.common.cancel} />
        <View style={[s.sheet, { paddingBottom: space.xl + bottom }]}>
          <Text style={s.title} accessibilityRole="header">{title}</Text>
          <Text style={s.body}>{body}</Text>
          <Button label={t.common.remove} onPress={onConfirm} icon="trash" />
          <Button label={t.common.cancel} onPress={onCancel} secondary />
        </View>
      </View>
    </Modal>
  );
}
