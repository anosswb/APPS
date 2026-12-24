// Paste the group chat's list (or type one name per line): everyone goes in line at once.
import { useEffect, useState } from 'react';
import { t } from '../i18n/en';
import { missingFrom } from '../logic/groups';
import { parseNames } from '../logic/names';
import type { Session } from '../logic/session';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space } from '../theme/tokens';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Text, TextInput } from './Text';

export function AddList({ visible, session, onClose, onAdd }: { visible: boolean; session: Session; onClose: () => void; onAdd: (names: string[]) => void }) {
  const s = useS();
  const c = useTheme();
  const [text, setText] = useState('');
  useEffect(() => {
    if (visible) setText('');
  }, [visible]);
  const names = missingFrom(session, parseNames(text));
  return (
    <Sheet visible={visible} onClose={onClose} title={t.addList.title}>
      <Text style={s.help}>{t.addList.help}</Text>
      <TextInput value={text} onChangeText={setText} multiline autoFocus autoCapitalize="words" autoCorrect={false} placeholder={t.addList.hint} placeholderTextColor={c.mute} style={s.input} accessibilityLabel={t.addList.title} textAlignVertical="top" />
      <Button label={t.addList.add(names.length)} kind="go" disabled={!names.length} onPress={() => onAdd(names)} />
    </Sheet>
  );
}

const useS = themed((c) => ({
  help: { fontFamily: font.body, fontSize: size.body, lineHeight: 22, color: c.textSoft },
  input: { minHeight: 170, maxHeight: 260, borderRadius: radius.chip, borderWidth: 1.5, borderColor: c.controlEdge, padding: space.l, fontFamily: font.bodyBold, fontSize: size.body + 1, lineHeight: 26, color: c.text },
}));
