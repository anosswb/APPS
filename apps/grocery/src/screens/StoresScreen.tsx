import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { WALMART_NAME } from '../data/walmart';
import { t } from '../i18n/en';
import { groceryStores, storeKey } from '../logic/flipp';
import type { Deal, ListComparison } from '../logic/compare';
import { endsInfo } from '../logic/price';
import { MAX_STORES, Saved } from '../state/storage';
import type { DealsData } from '../state/useDeals';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, radius, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, Photo, ScreenHeader, StoreBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { displayItem, endDay, priceText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  widget: { borderRadius: radius.photo, padding: space.m + 2, marginBottom: space.s + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.tap },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingVertical: 4, paddingHorizontal: 10, marginTop: 6 },
  badgeText: { fontFamily: font.bold, fontSize: type.small },
  strip: { flexDirection: 'row', gap: space.s, marginTop: space.m },
  mini: { flex: 1, maxWidth: '33%', borderRadius: radius.card - 8, backgroundColor: c.bg, padding: space.s, alignItems: 'center' },
  miniPrice: { fontFamily: font.black, fontSize: type.itemName, color: c.ink, marginTop: 6, letterSpacing: -0.3 },
  miniName: { fontFamily: font.text, fontSize: type.small - 1, color: c.mute },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.bold, fontSize: type.itemName + 1, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
  muted: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.s },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.m, paddingHorizontal: space.l, minHeight: size.tap + 12 },
  linkText: { fontFamily: font.bold, fontSize: type.rowName, color: c.ink },
  linkSub: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
}));

export interface StoresProps {
  saved: Saved;
  deals: DealsData;
  /** The list compared across the stores: each store shows the list items it is cheapest for. */
  comparison: ListComparison;
  now: Date;
  offsetMin: number;
  onRemoveStore: (key: string) => void;
  onAddStore: () => void;
  onChangeZip: () => void;
  onGear: () => void;
}

export function StoresScreen({ saved, deals, comparison, now, offsetMin, onRemoveStore, onAddStore, onChangeZip, onGear }: StoresProps) {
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
        {saved.stores.map((st, i) => {
          const ad = ads.find((a) => a.key === st.key);
          const info = ad ? endsInfo(ad.validTo, now, offsetMin) : null;
          const day = ad ? endDay(ad.validTo, offsetMin) : null;
          const line = st.key === 'walmart' ? (deals.walmart === 'blocked' || deals.walmart === 'error' ? t.stores.notRead : t.setup.walmartNote) : info && info.label && !info.ended ? t.stores.adEnds(day ? `ends ${day}` : info.label) : t.stores.adUnknown;
          const wins: { q: string; d: Deal }[] = comparison.items
            .filter((it) => it.best && it.bestStore && storeKey(it.bestStore) === st.key)
            .map((it) => ({ q: it.query, d: it.best as Deal }));
          const tint = wins.length > 0 && comparison.bestStore && storeKey(comparison.bestStore.store) === st.key ? [c.win, c.winInk] : c.tiles[i % c.tiles.length];
          return (
            <Card key={st.key} style={s.widget}>
              <View style={s.row}>
              <StoreBadge name={st.name} dia={size.badgeRow + 4} fontSize={type.small} />
              <View style={s.mid}>
                <Text style={s.name} numberOfLines={1}>{st.name}</Text>
                <Text style={s.note} numberOfLines={2}>{line}</Text>
                {wins.length > 0 ? (
                  <View style={[s.badge, { backgroundColor: tint[0] }]}>
                    <Text style={[s.badgeText, { color: tint[1] }]}>{t.stores.cheapestFor(wins.length)}</Text>
                  </View>
                ) : null}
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
              </View>
              {wins.length > 0 ? (
                <View style={s.strip}>
                  {wins.slice(0, 3).map(({ q, d }) => (
                    <View key={q} style={s.mini} accessible accessibilityLabel={`${displayItem(q)}, ${priceText(d).main}`}>
                      <Photo uri={d.item.imageUrl} width="100%" height={size.tileSmall} round={radius.tile} />
                      <Text style={s.miniPrice} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={fontCap.chrome}>{priceText(d).main}</Text>
                      <Text style={s.miniName} numberOfLines={1} maxFontSizeMultiplier={fontCap.chrome}>{displayItem(q)}</Text>
                    </View>
                  ))}
                </View>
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
