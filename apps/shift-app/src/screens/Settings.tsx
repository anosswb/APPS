/** Everything that is set once: the worker's shifts, notes, look, backup, files. Opened from Today. */
import React, { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { canBackup, pickBackup, saveBackup } from '../backup';
import { addDays } from '../core/dates';
import { t } from '../i18n/en';
import { PRIVACY_URL, TERMS_URL } from '../links';
import { hasPlus } from '../money/plus';
import { ask } from '../notify';
import { canShare, sheetRows, shareCalendar, shareTimesheet } from '../share';
import { FRESH, periodAround, Saved, ShiftType, withoutExtras } from '../store';
import { font, fontLimit, size, space, type } from '../theme/tokens';
import { Look, useTheme } from '../theme/useTheme';
import { Caps, Glass, GlassButton, GlassPill, Link, Row, Segment, TimeField, Toggle } from '../ui/Bits';
import { Change } from '../ui/ShiftCard';
import { Text, TextInput } from '../ui/Text';

const LOOKS: Look[] = ['auto', 'light', 'dark'];

export function Settings({ data, today, top, onChange, onClose, onPlus }: { data: Saved; today: string; top: number; onChange: Change; onClose: () => void; onPlus: () => void }) {
  const c = useTheme();
  const [blocked, setBlocked] = useState(false);
  const [note, setNote] = useState('');
  const [fileNote, setFileNote] = useState('');
  const words = (text: string) => <Text style={[st.words, { color: c.textSoft }]}>{text}</Text>;

  const doSave = async () => {
    if (!canBackup) return setNote(t.myDay.noWeb);
    try { await saveBackup(data); setNote(''); } catch (e) { console.warn('Backup failed', e); setNote(t.myDay.failed); }
  };
  const doRestore = async () => {
    if (!canBackup) return setNote(t.myDay.noWeb);
    try {
      const b = await pickBackup();
      if (!b) return;
      const when = b.made ? new Date(b.made).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      Alert.alert(t.myDay.restoreTitle, t.myDay.restoreBody(when), [
        { text: t.myDay.cancel, style: 'cancel' },
        { text: t.myDay.restoreYes, style: 'destructive', onPress: () => { onChange({ ...b.data, plus: data.plus, welcomed: true }); setNote(t.myDay.restored); } },
      ]);
    } catch (e) {
      console.warn('Restore failed', e);
      setNote(e instanceof Error && e.message === 'not a backup' ? t.myDay.notBackup : t.myDay.failed);
    }
  };
  const remind = async (k: keyof Saved['remind'], on: boolean) => {
    if (on && !(await ask())) { setBlocked(Platform.OS !== 'web'); if (Platform.OS !== 'web') return; }
    setBlocked(false);
    onChange({ ...data, remind: { ...data.remind, [k]: on }, remindAsked: true });
  };
  const per = periodAround(data.pay, today), last = periodAround(data.pay, addDays(per.start, -1));
  const sheet = async (p: { start: string; end: string }) => {
    if (!hasPlus(data)) return onPlus();
    if (sheetRows(data, p.start, p.end).length === 0) return setFileNote(t.settings.empty);
    if (!canShare) return setFileNote(t.share.noWeb);
    try { await shareTimesheet(hasPlus(data) ? data : withoutExtras(data), p.start, p.end); setFileNote(''); } catch (e) { console.warn('Timesheet failed', e); setFileNote(t.myDay.failed); }
  };
  const ics = async () => {
    if (!canShare) return setFileNote(t.share.noWeb);
    try { await shareCalendar(data, today); setFileNote(''); } catch (e) { console.warn('Calendar file failed', e); setFileNote(t.myDay.failed); }
  };
  const setType = (x: ShiftType) => onChange({ ...data, types: data.types.map((y) => (y.id === x.id ? x : y)) });
  const dropType = (id: string) => {
    // Days marked with it become usual shifts, they are never lost.
    const book = Object.fromEntries(Object.entries(data.book).map(([k, v]) => [k, v.kind === 'work' && v.type === id ? { ...v, type: undefined } : v]));
    onChange({ ...data, book, types: data.types.filter((y) => y.id !== id) }, t.settings.removeShift);
  };
  const addType = () => {
    let n = 1;
    while (data.types.some((x) => x.id === `s${n}`)) n++;
    onChange({ ...data, types: [...data.types, { id: `s${n}`, name: t.settings.newShift, start: data.shift.start, end: (data.shift.start + 6 * 60) % 1440 }] });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingTop: top + space.m, paddingHorizontal: space.m, paddingBottom: space.xl * 2, gap: space.m }}>
      <View style={st.head}>
        <Text maxFontSizeMultiplier={fontLimit.display} style={[st.title, { color: c.text }]} accessibilityRole="header">{t.settings.title}</Text>
        <GlassButton icon="close" label={t.close} onPress={onClose} s={size.step} />
      </View>

      <Glass style={st.card}>
        <Caps>{t.settings.shifts}</Caps>
        <View>
          <Text style={[st.name, { color: c.text }]}>{t.settings.usual}</Text>
          <TimeField label={t.day.start} value={data.shift.start} onChange={(v) => onChange({ ...data, shift: { ...data.shift, start: v } })} />
          <TimeField label={t.day.end} value={data.shift.end} onChange={(v) => onChange({ ...data, shift: { ...data.shift, end: v } })} />
        </View>
        {data.types.map((x) => (
          <View key={x.id} style={{ marginTop: space.s }}>
            <View style={st.line}>
              <TextInput value={x.name} onChangeText={(v) => setType({ ...x, name: v })} accessibilityLabel={t.settings.shiftName} maxLength={16} style={[st.name, st.input, { color: c.text, borderColor: c.glass.edge, backgroundColor: c.glass.fill }]} />
              {!data.pattern?.cycle.some((y) => y === x.id) && <GlassButton icon="trash" label={t.settings.removeShift} onPress={() => dropType(x.id)} s={size.step} />}
            </View>
            <TimeField label={t.day.start} value={x.start} onChange={(v) => setType({ ...x, start: v })} />
            <TimeField label={t.day.end} value={x.end} onChange={(v) => setType({ ...x, end: v })} />
          </View>
        ))}
        {data.types.length < 8 && <Link label={t.settings.addShift} onPress={addType} />}
      </Glass>

      <Glass style={st.tight}>
        <Caps>{t.myDay.reminders}</Caps>
        <Toggle label={t.settings.evening} sub={t.settings.eveningSub} icon="moon" on={data.remind.evening} onChange={(on) => remind('evening', on)} />
        <Toggle label={t.myDay.lunch} sub={t.myDay.lunchSub} icon="utensils" on={data.remind.lunch} onChange={(on) => remind('lunch', on)} />
        <Toggle label={t.myDay.twoLeft} sub={t.myDay.twoLeftSub} icon="hourglass" on={data.remind.twoLeft} onChange={(on) => remind('twoLeft', on)} />
        <Toggle label={t.settings.payday} sub={t.settings.paydaySub} icon="pay" on={data.remind.payday} onChange={(on) => remind('payday', on)} />
        {blocked && words(t.myDay.blocked)}
      </Glass>

      <Glass style={st.card}>
        <Caps>{t.myDay.look}</Caps>
        <Segment options={LOOKS.map((l) => [l, t.myDay.looks[l]] as [Look, string])} value={data.look} onChange={(l) => onChange({ ...data, look: l })} />
      </Glass>

      <Glass style={st.card}>
        <Caps>{t.myDay.backup}</Caps>
        {words(t.myDay.backupWhy)}
        <GlassPill icon="share" tone="blue" label={t.myDay.save} onPress={doSave} />
        <Link label={t.myDay.restore} onPress={doRestore} />
        {note !== '' && words(note)}
      </Glass>

      <Glass style={st.tight}>
        <Caps>{t.settings.files}</Caps>
        <Row first icon="file" label={t.settings.sheet} sub={t.settings.sheetSub} onPress={() => sheet(per)} />
        <Row icon="file" label={t.settings.sheetLast} onPress={() => sheet(last)} />
        <Row icon="calendar" label={t.settings.ics} sub={t.settings.icsSub} onPress={ics} />
        {fileNote !== '' && words(fileNote)}
      </Glass>

      {Platform.OS === 'android' && <Glass style={st.card}><Caps>{t.myDay.widget}</Caps>{words(t.myDay.widgetHow)}</Glass>}

      <Glass style={st.tight}>
        <Caps>{t.settings.app}</Caps>
        <Link label={t.myDay.guide} onPress={() => onChange({ ...data, welcomed: false })} />
        {PRIVACY_URL !== '' && <Link label={t.plus.privacy} muted onPress={() => Linking.openURL(PRIVACY_URL)} />}
        {TERMS_URL !== '' && <Link label={t.plus.terms} muted onPress={() => Linking.openURL(TERMS_URL)} />}
        <Link label={t.myDay.erase} muted onPress={() => {
          const go = () => { onChange({ ...FRESH, look: data.look, plus: data.plus }); onClose(); };
          if (Platform.OS === 'web') return go();
          Alert.alert(t.myDay.eraseTitle, t.myDay.eraseBody, [{ text: t.myDay.cancel, style: 'cancel' }, { text: t.myDay.eraseYes, style: 'destructive', onPress: go }]);
        }} />
      </Glass>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.s },
  title: { fontFamily: font.display, fontSize: type.hero.size - 8, lineHeight: type.hero.line - 6, letterSpacing: type.hero.tracking },
  card: { gap: space.s, paddingVertical: space.m },
  tight: { paddingVertical: space.m },
  words: { fontFamily: font.text, fontSize: type.body.size - 1, lineHeight: type.body.line },
  name: { fontFamily: font.textHeavy, fontSize: type.body.size + 1, minHeight: size.step - 10, textAlignVertical: 'center' },
  input: { flex: 1, minWidth: 0, width: '100%', minHeight: size.step, borderWidth: 1, borderRadius: size.step / 2, paddingHorizontal: space.m },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.xs },
});
