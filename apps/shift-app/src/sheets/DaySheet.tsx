/** One day, everything about it: what it is, its times, the hours worked, a note, and what a shift on it would pay. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { weekday } from '../core/dates';
import { clock } from '../core/dayline';
import { dayOn } from '../core/days';
import { grossOf, worthOf } from '../earn';
import { thud } from '../feel';
import { t } from '../i18n/en';
import { hasPlus } from '../money/plus';
import { Brush, brushOf, LogDay, markDays, payPlan, planOf, Saved, Tag, withoutExtras } from '../store';
import { font, radius, size, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Chip, GlassPill, Link, TimeField, Toggle } from '../ui/Bits';
import { Mark, Sign } from '../ui/DayCell';
import { money, r1 } from '../ui/money';
import { Sheet } from '../ui/Sheet';
import { Change } from '../ui/ShiftCard';
import { Text, TextInput } from '../ui/Text';
import { isNight } from '../core/days';

const TAGS: Tag[] = ['vacation', 'sick', 'holiday'];
const night = (start: number, end: number): Sign => (isNight({ kind: 'work', start, end }) ? 'night' : 'work');

export function DaySheet({ data, day: key, today, now, onChange, onClose }: { data: Saved; day: string; today: string; now: Date; onChange: Change; onClose: () => void }) {
  const c = useTheme();
  const day = dayOn(planOf(data), key);
  const brush = brushOf(data, key);
  const log = data.log[key];
  const plus = hasPlus(data);
  const paid = plus ? data : withoutExtras(data);
  const worth = plus ? worthOf(paid, today, key) : null;
  const [note, setNote] = useState(data.notes[key] ?? '');
  const set = (b: Brush) => onChange(markDays(data, [key], b));
  const own = (start: number, end: number) => onChange({ ...data, book: { ...data.book, [key]: { kind: 'work', start, end, own: true, type: day?.kind === 'work' ? day.type : undefined } } });
  const setLog = (v: LogDay | null) => { const next = { ...data.log }; if (v) next[key] = v; else delete next[key]; onChange({ ...data, log: next }); };
  const setTag = (tag: Tag) => {
    const tags = { ...data.tags };
    if (tags[key] === tag) delete tags[key]; else tags[key] = tag;
    // Vacation and sick days are days off. A holiday can be worked.
    const base = tags[key] && tag !== 'holiday' ? markDays(data, [key], 'rest') : data;
    onChange({ ...base, tags });
  };
  const saveNote = (v: string) => { setNote(v); const notes = { ...data.notes }; if (v.trim()) notes[key] = v.slice(0, 200); else delete notes[key]; onChange({ ...data, notes }); };
  const patterned = data.pattern !== null && key >= data.pattern.from;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const p = payPlan(paid, today, false);
  const worked = p.book[key];
  const hours = worked?.kind === 'work' ? ((worked.end > worked.start ? worked.end - worked.start : worked.end - worked.start + 1440) - (worked.breakMin ?? 0)) / 60 : 0;

  return (
    <Sheet onClose={onClose} title={t.days[weekday(key)]} sub={`${t.months[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8))}`}>
      <View style={st.block}>
        <Caps>{t.day.is}</Caps>
        <View style={st.chips}>
          <Chip label={t.day.usual} on={brush === 'usual'} mark={<Mark sign={night(data.shift.start, data.shift.end)} />} onPress={() => set('usual')} />
          {data.types.map((x) => <Chip key={x.id} label={x.name} on={brush === x.id} mark={<Mark sign={night(x.start, x.end)} />} onPress={() => set(x.id)} />)}
          <Chip label={t.day.rest} on={brush === 'rest'} mark={<Mark sign="rest" />} onPress={() => set('rest')} />
          {(data.book[key] !== undefined || !patterned) && <Chip label={patterned ? t.day.pattern : t.day.clear} on={brush === 'clear'} onPress={() => set('clear')} />}
        </View>
      </View>

      {worth && (
        <View style={[st.worth, { backgroundColor: c.greenWash }]}>
          <Text style={[st.worthBig, { color: c.text }]}>{t.day.worth(money(worth.money))}</Text>
          <Text style={[st.small, { color: c.textSoft }]}>{t.day.worthSub(t.pay.hours(r1(worth.weekHours)))}</Text>
          <GlassPill icon="plus" label={t.day.pick} onPress={() => { thud(); onChange(markDays(data, [key], 'usual'), t.day.added); }} />
        </View>
      )}

      {day?.kind === 'work' && !log && (
        <View>
          <Caps>{t.day.ownTimes.toUpperCase()}</Caps>
          <TimeField label={t.day.start} value={day.start} onChange={(v) => own(v, day.end)} />
          <TimeField label={t.day.end} value={day.end} onChange={(v) => own(day.start, v)} />
        </View>
      )}

      {day?.kind !== 'work' && (
        <View style={st.block}>
          <Caps>{t.day.why}</Caps>
          <View style={st.chips}>{TAGS.map((x) => <Chip key={x} label={t.day.tags[x]} on={data.tags[key] === x} onPress={() => setTag(x)} />)}</View>
        </View>
      )}

      {(log || key <= today) && (
        <View>
          <Caps>{t.day.worked}</Caps>
          {log ? (
            <>
              <TimeField label={t.pay.in} value={log.in} onChange={(v) => setLog({ ...log, in: v })} />
              {log.out !== null ? <TimeField label={t.pay.out} value={log.out} onChange={(v) => setLog({ ...log, out: v })} /> : <Link label={t.day.addOut} onPress={() => setLog({ ...log, out: key === today ? minutes : day?.kind === 'work' ? day.end : data.shift.end })} />}
              {data.pay.lunch > 0 && <Toggle label={t.day.lunch} sub={t.day.lunchSub(data.pay.lunch)} icon="utensils" on={!!log.noLunch} onChange={(on) => setLog({ ...log, noLunch: on })} />}
              <Toggle label={t.day.holidayPay} sub={t.day.holidayPaySub} icon="flag" on={!!log.holiday} onChange={(on) => setLog({ ...log, holiday: on })} />
              {log.out !== null && <Text style={[st.made, { color: c.green }]}>{`${t.pay.hours(r1(hours))}${data.pay.rate > 0 ? `  ·  ${t.day.made(money(grossOf(paid, p, key, key)))}` : ''}`}</Text>}
              <Link label={t.day.remove} muted onPress={() => setLog(null)} />
            </>
          ) : <Link label={t.day.addHours} onPress={() => setLog(day?.kind === 'work' ? { in: day.start, out: day.end } : { in: data.shift.start, out: data.shift.end })} />}
        </View>
      )}

      <View style={st.block}>
        <Caps>{t.day.note}</Caps>
        <TextInput value={note} onChangeText={saveNote} placeholder={t.day.noteHint} placeholderTextColor={c.muted} accessibilityLabel={t.day.note} multiline maxLength={200}
          style={[st.note, { color: c.text, backgroundColor: c.glass.fill, borderColor: c.glass.edge }]} />
      </View>
    </Sheet>
  );
}

/** The time a day runs, for a line of text. */
export const timesOf = (start: number, end: number) => `${clock(start).text} – ${clock(end).text}`;

const st = StyleSheet.create({
  block: { gap: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  worth: { borderRadius: radius.inner, padding: space.m, gap: space.s },
  worthBig: { fontFamily: font.display, fontSize: type.big.size, lineHeight: type.big.line, letterSpacing: type.big.tracking },
  small: { fontFamily: font.text, fontSize: type.small.size + 1, lineHeight: type.label.line },
  made: { fontFamily: font.textBold, fontSize: type.body.size, marginTop: space.s },
  note: { minHeight: size.tap + 20, borderRadius: radius.inner, borderWidth: 1, padding: space.m, fontFamily: font.text, fontSize: type.body.size, textAlignVertical: 'top' },
});
