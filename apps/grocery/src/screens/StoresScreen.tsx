import { Pressable, ScrollView, Text, View } from 'react-native';
import { WALMART_NAME } from '../data/walmart';
import { t } from '../i18n/en';
import { groceryStores } from '../logic/flipp';
import { endsInfo } from '../logic/price';
import { MAX_STORES, Saved } from '../state/storage';
import type { DealsData } from '../state/useDeals';
import { themed, useTheme } from '../theme/theme';
import { font, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, ScreenHeader, StoreBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { endDay } from '../ui/format';
import { Screen } from '../ui/Screen';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m - 2, paddingStart: space.m, paddingEnd: space.xs, marginBottom: space.s, minHeight: size.tap + 24 },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.title, fontSize: type.itemName, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
  muted: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.s },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.m, paddingHorizontal: space.l, minHeight: size.tap + 12 },
  linkText: { fontFamily: font.bold, fontSize: type.rowName, color: c.ink },
  linkSub: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
}));

export interface StoresProps {
  saved: Saved;
  deals: DealsData;
  now: Date;
  offsetMin: number;
  onRemoveStore: (key: string) => void;
  onAddStore: () => void;
  onChangeZip: () => void;
  onGear: () => void;
}

export function StoresScreen({ saved, deals, now, offsetMin, onRemoveStore, onAddStore, onChangeZip, onGear }: StoresProps) {
  const s = useS();
  const c = useTheme();
  const bottom = useListBottom();
  const ads = groceryStores(deals.flyers);
  const full = saved.stores.length >= MAX_STORES;
  const only = saved.stores.length <= 1;

  return (
    <Screen>
      <ScreenHeader
        title={t.stores.title}
        sub={t.stores.sub(saved.zip ?? '', saved.stores.length, MAX_STORES)}
        right={<IconButton icon="gear" label={t.stores.settingsLabel} onPress={onGear} />}
      />
      <ScrollView contentContainerStyle={{ paddingTop: space.m, paddingBottom: bottom }} showsVerticalScrollIndicator={false}>
        {saved.stores.map((st) => {
          const ad = ads.find((a) => a.key === st.key);
          const info = ad ? endsInfo(ad.validTo, now, offsetMin) : null;
          const day = ad ? endDay(ad.validTo, offsetMin) : null;
          const line = st.key === 'walmart' ? t.setup.walmartNote : info && info.label && !info.ended ? t.stores.adEnds(day ? `ends ${day}` : info.label) : t.stores.adUnknown;
          return (
            <Card key={st.key} style={s.row}>
              <StoreBadge name={st.name} dia={size.badgeRow + 4} fontSize={type.small} />
              <View style={s.mid}>
                <Text style={s.name} numberOfLines={1}>{st.name}</Text>
                <Text style={s.note} numberOfLines={1}>{line}</Text>
              </View>
              {!only ? (
                <Pressable
                  style={{ minWidth: size.tap, minHeight: size.tap, alignItems: 'center', justifyContent: 'center' }}
                  accessibilityRole="button"
                  accessibilityLabel={t.stores.removeLabel(st.name)}
                  onPress={() => onRemoveStore(st.key)}
                >
                  <Icon name="close" size={size.icon} tint={c.mute} stroke={2} />
                </Pressable>
              ) : null}
            </Card>
          );
        })}
        {only ? <Text style={s.muted}>{t.stores.keepOne}</Text> : null}
        <View style={{ marginTop: space.m, gap: space.s }}>
          <Button label={t.stores.add} onPress={onAddStore} secondary={false} icon="plus" disabled={full} />
          {full ? <Text style={s.muted}>{t.stores.addMax(MAX_STORES)}</Text> : null}
        </View>
        <Pressable onPress={onChangeZip} accessibilityRole="button" accessibilityLabel={t.stores.changeZip} style={{ marginTop: space.l }}>
          <Card style={s.link}>
            <View>
              <Text style={s.linkText}>{t.stores.changeZip}</Text>
              <Text style={s.linkSub}>{t.stores.zipNow(saved.zip ?? '')}</Text>
            </View>
            <Icon name="chevron" size={size.icon} tint={c.mute} />
          </Card>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

export { WALMART_NAME };
