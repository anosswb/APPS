/** The worker's own pay numbers. The app fixes none of them. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays } from '../core/dates';
import { t } from '../i18n/en';
import { hasPlus } from '../money/plus';
import { PayNumbers, periodAround, Saved } from '../store';
import { font, space, type } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Caps, Field, Link, Segment, TimeField } from '../ui/Bits';
import { Sheet } from '../ui/Sheet';
import { Change } from '../ui/ShiftCard';
import { Text } from '../ui/Text';

export function NumbersSheet({ data, today, onChange, onClose, onPlus }: { data: Saved; today: string; onChange: Change; onClose: () => void; onPlus: () => void }) {
  const c = useTheme();
  const p = data.pay;
  const set = (patch: Partial<PayNumbers>) => onChange({ ...data, pay: { ...p, ...patch } });
  const small = (text: string) => <Text style={[st.small, { color: c.textSoft }]}>{text}</Text>;
  const per = periodAround(p, today);
  const mon = (key: string) => `${t.monthsShort[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8))}`;
  return (
    <Sheet title={t.pay.mine.charAt(0) + t.pay.mine.slice(1).toLowerCase()} onClose={onClose}>
      <View>
        <Caps>{t.pay.base}</Caps>
        <Field label={t.pay.rate} value={p.rate} onChange={(v) => set({ rate: v })} prefix="$" max={1000} />
        <Field label={t.pay.lunch} value={p.lunch} onChange={(v) => set({ lunch: v })} suffix="min" decimals={false} max={120} />
        {small(t.pay.lunchSub)}
      </View>
      <View>
        <Caps>{t.pay.otCaps}</Caps>
        <Field label={t.pay.fixed} value={p.dayHours} onChange={(v) => set({ dayHours: v })} suffix="h" max={24} />
        <Field label={t.pay.otExtra} value={p.dayPercent} onChange={(v) => set({ dayPercent: v })} suffix="%" max={500} />
        <Field label={t.pay.weekHours} value={p.weekHours} onChange={(v) => set({ weekHours: v })} suffix="h" max={168} />
        <Field label={t.pay.weekPercent} value={p.weekPercent} onChange={(v) => set({ weekPercent: v })} suffix="%" max={500} />
      </View>
      {hasPlus(data) ? (
        <View>
          <Caps>{t.pay.rules}</Caps>
          <Field label={t.pay.nightPct} value={p.nightPercent} onChange={(v) => set({ nightPercent: v })} suffix="%" max={500} />
          <TimeField label={t.pay.nightFrom} value={p.nightFrom} onChange={(v) => set({ nightFrom: v })} />
          <TimeField label={t.pay.nightTo} value={p.nightTo} onChange={(v) => set({ nightTo: v })} />
          <Field label={t.pay.saturday} value={p.saturdayPercent} onChange={(v) => set({ saturdayPercent: v })} suffix="%" max={500} />
          <Field label={t.pay.sunday} value={p.sundayPercent} onChange={(v) => set({ sundayPercent: v })} suffix="%" max={500} />
          <Field label={t.pay.holidayPct} value={p.holidayPercent} onChange={(v) => set({ holidayPercent: v })} suffix="%" max={500} />
          {small(t.pay.highest)}
        </View>
      ) : <Link label={t.plus.see} onPress={onPlus} />}
      <View style={{ gap: space.s }}>
        <Caps>{t.pay.period.toUpperCase()}</Caps>
        <Segment options={[[1, t.pay.weekly], [2, t.pay.biweekly]]} value={p.periodWeeks} onChange={(v) => set({ periodWeeks: v as 1 | 2 })} />
        {small(t.pay.weekOf(mon(per.start), mon(per.end)))}
        {p.periodWeeks === 2 && <Link label={t.pay.movePeriod} onPress={() => set({ periodStart: addDays(p.periodStart, 7) })} />}
        <Field label={t.pay.paydayAfter} value={p.paydayAfter} onChange={(v) => set({ paydayAfter: v })} suffix="days" decimals={false} max={31} />
        {small(t.pay.paydayHelp)}
      </View>
      <Text style={[st.small, { color: c.muted }]}>{t.pay.note}</Text>
    </Sheet>
  );
}

const st = StyleSheet.create({ small: { fontFamily: font.text, fontSize: type.small.size + 1, lineHeight: type.body.line - 2 } });
