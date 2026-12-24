/** Something to save for, counted in shifts. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { done } from '../feel';
import { t } from '../i18n/en';
import { Saved } from '../store';
import { font, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Field, GlassPill, Link } from '../ui/Bits';
import { Sheet } from '../ui/Sheet';
import { Change } from '../ui/ShiftCard';
import { Text, TextInput } from '../ui/Text';

export function GoalSheet({ data, today, onChange, onClose }: { data: Saved; today: string; onChange: Change; onClose: () => void }) {
  const c = useTheme();
  const g = data.goal;
  const [name, setName] = useState(g?.name ?? '');
  const [amount, setAmount] = useState(g?.amount ?? 0);
  const [share, setShare] = useState(g?.share ?? 20);
  const save = () => { done(); onChange({ ...data, goal: { name: name.trim() || t.goal.nameHint, amount, share, from: g?.from ?? today } }); onClose(); };
  return (
    <Sheet title={t.goal.title} sub={t.goal.startSub} onClose={onClose} foot={amount > 0 && share > 0 ? <GlassPill solid icon="check" label={t.goal.save} onPress={save} /> : undefined}>
      <TextInput value={name} onChangeText={setName} placeholder={t.goal.nameHint} placeholderTextColor={c.muted} accessibilityLabel={t.goal.name} maxLength={30} style={[st.name, { color: c.text, backgroundColor: c.glass.fill, borderColor: c.glass.edge }]} />
      <View>
        <Field label={t.goal.amount} value={amount} onChange={setAmount} prefix="$" max={999999} />
        <Field label={t.goal.share} value={share} onChange={setShare} suffix="%" decimals={false} max={100} />
        <Text style={[st.sub, { color: c.muted }]}>{t.goal.shareSub}</Text>
      </View>
      {g && <Link label={t.goal.remove} muted onPress={() => { onChange({ ...data, goal: null }, t.goal.remove); onClose(); }} />}
    </Sheet>
  );
}

const st = StyleSheet.create({
  name: { minHeight: size.tap + 4, borderRadius: radius.inner, borderWidth: 1, paddingHorizontal: space.m, fontFamily: font.textBold, fontSize: type.body.size + 1 },
  sub: { fontFamily: font.text, fontSize: type.small.size, lineHeight: type.small.line },
});
