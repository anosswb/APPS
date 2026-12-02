import { ScrollView, Text, View } from 'react-native';
import { t } from '../i18n/en';
import { PAGE_STORES } from '../logic/pages';
import { StoreCheckRow } from '../state/storage';
import { useStoreCheck } from '../state/useStoreCheck';
import { themed } from '../theme/theme';
import { font, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, ScreenHeader, StoreBadge } from '../ui/Bits';
import { Screen } from '../ui/Screen';

const useS = themed((c) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  note: { fontFamily: font.text, fontSize: type.body, color: c.mute, lineHeight: 20, marginTop: space.s, marginBottom: space.m },
  row: { padding: space.l, marginBottom: space.s },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.bold, fontSize: type.rowName, color: c.ink },
  line: { fontFamily: font.text, fontSize: type.body, color: c.mute, marginTop: 2 },
  good: { color: c.accent },
}));

const timeText = (at: number): string => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function describe(row: StoreCheckRow | undefined, state: 'running' | 'queued' | null): { main: string; sub: string | null; ok: boolean } {
  if (state === 'running') return { main: t.storeCheck.running, sub: null, ok: false };
  if (state === 'queued') return { main: t.storeCheck.waiting, sub: null, ok: false };
  if (!row) return { main: t.storeCheck.never, sub: null, ok: false };
  const sub = [t.storeCheck.at(timeText(row.at)), row.reason].filter(Boolean).join(' · ');
  if (row.status === 'ok') return { main: t.storeCheck.ok(row.count, `$${(row.cheapest ?? 0).toFixed(2)}`), sub, ok: true };
  return { main: row.status === 'blocked' ? t.storeCheck.blocked : t.storeCheck.error, sub, ok: false };
}

export function StoreCheckScreen({ onBack }: { onBack: () => void }) {
  const s = useS();
  const { rows, running, queued, run } = useStoreCheck();
  const busy = running !== null;
  return (
    <Screen>
      <View style={s.head}>
        <IconButton icon="back" label={t.a11y.back} onPress={onBack} />
        <View style={{ flex: 1 }}>
          <ScreenHeader title={t.storeCheck.title} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl * 2 }} showsVerticalScrollIndicator={false}>
        <Text style={s.note}>{t.storeCheck.note}</Text>
        <Button label={busy ? t.storeCheck.running : t.storeCheck.run} onPress={run} disabled={busy} />
        <View style={{ height: space.l }} />
        {PAGE_STORES.map((st) => {
          const d = describe(rows[st.id], running === st.id ? 'running' : queued.includes(st.id) ? 'queued' : null);
          return (
            <Card key={st.id} style={s.row}>
              <View style={s.inner} accessible accessibilityLabel={`${st.name}. ${d.main}${d.sub ? `. ${d.sub}` : ''}`}>
                <StoreBadge name={st.name} dia={size.badgeRow + 8} fontSize={type.body} />
                <View style={s.mid}>
                  <Text style={s.name}>{st.name}</Text>
                  <Text style={[s.line, d.ok && s.good]}>{d.main}</Text>
                  {d.sub ? <Text style={s.line}>{d.sub}</Text> : null}
                </View>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
