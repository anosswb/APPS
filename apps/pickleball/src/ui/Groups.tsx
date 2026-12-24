// Saved groups on the Players tab: put a whole group in line at once (untick who is not here tonight),
// or save tonight's players under a name.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { t } from '../i18n/en';
import { addNames, findGroup, Group, MAX_GROUP_NAME, MAX_GROUPS, missingFrom, removeGroup, saveGroup, sessionNames } from '../logic/groups';
import { fillCourts, Session } from '../logic/session';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, textCap, touch } from '../theme/tokens';
import { Heading } from './Bits';
import { Button } from './Button';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Text, TextInput } from './Text';
import { useGate } from './UnlockGate';

interface Props {
  session: Session;
  act: (change: (s: Session, now: number) => Session) => void;
  groups: Group[];
  setGroups: (change: (g: Group[]) => Group[]) => void;
}

export function Groups({ session, act, groups, setGroups }: Props) {
  const s = useS();
  const c = useTheme();
  const gate = useGate();
  const [openId, setOpenId] = useState<string | null>(null);
  const [left, setLeft] = useState<string[]>([]);
  const [sure, setSure] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState('');

  const group = groups.find((g) => g.id === openId) ?? null;
  const missing = group ? missingFrom(session, group.names) : [];
  const picked = missing.filter((n) => !left.includes(n));
  const tonight = sessionNames(session);
  const same = findGroup(groups, draft);
  const full = !same && groups.length >= MAX_GROUPS;

  const open = (id: string) => {
    setLeft([]);
    setSure(false);
    setOpenId(id);
  };
  const add = () => {
    act((s2, at) => fillCourts(addNames(s2, picked, at), at));
    setOpenId(null);
  };
  const startSaving = () => {
    setDraft('');
    setSaving(true);
  };
  const save = () => {
    if (!draft.trim() || full) return;
    // Replacing a group is free; a second one is part of the iPhone unlock.
    if (!same && gate.group(groups.length)) {
      setSaving(false);
      gate.openOffer();
      return;
    }
    setGroups((g) => saveGroup(g, draft, tonight, Date.now()));
    setSaving(false);
  };

  return (
    <>
      <Heading title={t.groups.title} />
      {groups.length === 0 ? <Text style={s.help}>{t.groups.empty}</Text> : null}
      {groups.length ? (
        <Glass style={s.list}>
          {groups.map((g, i) => (
            <Pressable key={g.id} onPress={() => open(g.id)} style={[s.row, i > 0 && s.rowBorder]} accessibilityRole="button" accessibilityLabel={t.groups.open(g.name)}>
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>{g.name.toUpperCase()}</Text>
                <Text style={s.meta} numberOfLines={1}>{t.groups.players(g.names.length)}</Text>
              </View>
              <Icon name="plus" size={22} />
            </Pressable>
          ))}
        </Glass>
      ) : null}
      {tonight.length ? <Button label={t.groups.saveOpen} onPress={startSaving} style={s.saveBtn} /> : null}

      <Sheet visible={group !== null} onClose={() => setOpenId(null)} title={group?.name}>
        {missing.length ? <Text style={s.help}>{t.groups.pickHint}</Text> : <Text style={s.help}>{t.groups.allHere}</Text>}
        <View style={s.chips}>
          {missing.map((n) => {
            const on = !left.includes(n);
            return (
              <Pressable key={n} onPress={() => setLeft(on ? [...left, n] : left.filter((x) => x !== n))} style={[s.chip, on && s.chipOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                {on ? <Icon name="check" size={16} tint={c.solidText} /> : null}
                <Text style={[s.chipText, on && s.chipTextOn]} maxFontSizeMultiplier={textCap.title}>{n.toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </View>
        {missing.length ? <Button label={t.groups.add(picked.length)} kind="go" onPress={add} disabled={!picked.length} /> : null}
        <Button
          label={sure ? t.groups.removeSure : t.groups.remove}
          kind={sure ? 'stop' : 'glass'}
          onPress={() => {
            if (!sure) return setSure(true);
            setGroups((g) => removeGroup(g, openId!));
            setOpenId(null);
          }}
        />
      </Sheet>

      <Sheet visible={saving} onClose={() => setSaving(false)} title={t.groups.saveTitle}>
        <Text style={s.help}>{t.groups.players(tonight.length)}</Text>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={save} placeholder={t.groups.nameHint} placeholderTextColor={c.mute} style={s.input} maxLength={MAX_GROUP_NAME} autoFocus autoCapitalize="words" returnKeyType="done" accessibilityLabel={t.groups.saveTitle} />
        {full ? <Text style={s.help}>{t.groups.full(MAX_GROUPS)}</Text> : null}
        <Button label={same ? t.groups.replace : t.groups.save} kind="go" onPress={save} disabled={!draft.trim() || full} />
      </Sheet>
    </>
  );
}

const useS = themed((c) => ({
  help: { fontFamily: font.body, fontSize: size.body, lineHeight: 22, color: c.textSoft, marginLeft: 4 },
  list: { paddingHorizontal: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 66, paddingVertical: space.s },
  rowBorder: { borderTopWidth: 1, borderColor: c.hair },
  name: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: size.name, color: c.text },
  meta: { fontFamily: font.body, fontSize: size.small, color: c.mute },
  saveBtn: { marginTop: space.m },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: touch.min, paddingHorizontal: space.l, borderRadius: radius.pill, borderWidth: 1.5, borderColor: c.controlEdge },
  chipOn: { backgroundColor: c.solid, borderColor: c.solid },
  chipText: { fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: size.nameSmall, color: c.text },
  chipTextOn: { color: c.solidText },
  input: { minHeight: touch.min, borderRadius: radius.chip, borderWidth: 1.5, borderColor: c.controlEdge, paddingHorizontal: space.l, fontFamily: font.bodyBold, fontSize: size.body + 2, color: c.text },
}));
