// Details of one price (Search → tap a tile or a row): photo, store, price, savings, unit price, size, conditions,
// dates, how it compares with the cheapest, where the price comes from. Add to My List and open the store website.
import { Linking, Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import type { Deal } from '../logic/compare';
import { storeKey } from '../logic/flipp';
import { PAGE_STORES } from '../logic/pages';
import { formatMoney } from '../logic/price';
import { isAdDeal } from '../logic/search';
import { displayItem } from '../state/storage';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, radius, ratio, size, space, type } from '../theme/tokens';
import { Button, IconButton, Photo, StoreBadge } from './Bits';
import { conditionText, dealName, endDay, kindText, niceUnit, percentMore, priceText, sizeText, validRange } from './format';

const useS = themed((c) => ({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: { backgroundColor: c.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: space.l },
  grab: { alignSelf: 'center', width: size.grabber, height: 5, borderRadius: 3, backgroundColor: c.line, marginTop: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.xs },
  store: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  storeName: { fontFamily: font.bold, fontSize: type.itemName, color: c.ink },
  storeSub: { fontFamily: font.text, fontSize: type.small, color: c.mute },
  photo: { marginTop: space.s, borderRadius: radius.widget, overflow: 'hidden', backgroundColor: c.photo },
  name: { fontFamily: font.bold, fontSize: type.h2 + 1, color: c.ink, marginTop: space.l, letterSpacing: -0.3 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginTop: space.s, flexWrap: 'wrap' },
  price: { fontFamily: font.black, fontSize: type.priceBig + 4, color: c.ink, letterSpacing: -1 },
  old: { fontFamily: font.text, fontSize: type.itemName, color: c.dim, textDecorationLine: 'line-through' },
  sub: { fontFamily: font.medium, fontSize: type.body, color: c.mute },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s },
  pill: { borderRadius: radius.pill, paddingVertical: 5, paddingHorizontal: 10 },
  pillText: { fontFamily: font.bold, fontSize: type.small },
  facts: { marginTop: space.l, backgroundColor: c.card, borderRadius: radius.card, borderWidth: size.hair, borderColor: c.line, paddingHorizontal: space.l },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: space.l, paddingVertical: space.m },
  factLine: { borderBottomWidth: size.hair, borderBottomColor: c.line },
  k: { fontFamily: font.text, fontSize: type.body + 1, color: c.mute },
  v: { fontFamily: font.bold, fontSize: type.body + 1, color: c.ink, flexShrink: 1, textAlign: 'right' },
  buttons: { gap: space.s, marginTop: space.l },
}));

export interface DealSheetProps {
  deal: Deal | null;
  /** The cheapest result of the same search, to say how this one compares. */
  best: Deal | null;
  query: string;
  offsetMin: number;
  onList: boolean;
  onAdd: () => void;
  onClose: () => void;
}

export function DealSheet({ deal, best, query, offsetMin, onList, onAdd, onClose }: DealSheetProps) {
  const s = useS();
  const c = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  const height = useWindowDimensions().height;
  const d = deal;
  const store = d ? d.item.merchant.trim() : '';
  const ad = d ? isAdDeal(d) : false;
  const page = d ? PAGE_STORES.find((p) => p.aliases.includes(storeKey(d.item.merchant))) : undefined;

  const rows: [string, string][] = [];
  let pills: { label: string; bg: string; ink: string }[] = [];
  let p = null as ReturnType<typeof priceText> | null;
  let old: number | null = null;
  if (d) {
    p = priceText(d);
    old = d.price.original !== null && d.price.price !== null && d.price.original > d.price.price ? d.price.original : null;
    const unit = niceUnit(d, query);
    const sz = sizeText(d);
    const kind = kindText(d) ?? d.kind?.label ?? null;
    const range = validRange(d.item.validFrom, d.item.validTo, offsetMin);
    if (unit) rows.push([t.deal.unitPrice, unit]);
    if (sz) rows.push([t.deal.size, sz]);
    if (kind) rows.push([t.deal.kind, kind]);
    if (d.price.conditions.length) rows.push([t.deal.needs, d.price.conditions.map(conditionText).join(', ')]);
    if (ad && range) rows.push([t.deal.valid, range]);
    if (best) {
      const pct = best === d ? 0 : percentMore(d, best);
      if (pct !== null) rows.push([t.deal.compare, best === d || pct <= 0 ? (best === d ? t.deal.cheapest : t.deal.sameAs) : t.deal.moreThan(pct)]);
    }
    if (d.alsoAt && d.alsoAt.length) rows.push([t.deal.alsoAt, d.alsoAt.join(', ')]);
    if (d.multi) rows.push([t.deal.adLists, t.deal.adListsBody]);
    rows.push([t.deal.source, ad ? t.deal.weeklyAd : t.deal.storeSite]);
    if (best === d) pills.push({ label: t.search.cheapest, bg: c.win, ink: c.winInk });
    if (old !== null && d.price.price !== null) pills.push({ label: t.deal.save(formatMoney(old - d.price.price)), bg: c.sale, ink: c.saleInk });
    const day = endDay(d.item.validTo, offsetMin);
    if (ad && day) pills.push({ label: t.deal.endsOn(day), bg: c.card, ink: c.ink });
    if (!ad) pills.push({ label: t.deal.regular, bg: c.card, ink: c.mute });
  } else {
    pills = [];
  }

  return (
    <Modal visible={d !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.wrap}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.common.close} />
        <View style={[s.sheet, { maxHeight: height * ratio.sheetMax }]}>
          <View style={s.grab} />
          <View style={s.head}>
            <View style={s.store}>
              <StoreBadge name={store} dia={size.badgeRow + 2} fontSize={type.body} />
              <View style={{ flexShrink: 1 }}>
                <Text style={s.storeName} numberOfLines={1} accessibilityRole="header">{store}</Text>
                <Text style={s.storeSub}>{ad ? t.deal.weeklyAd : t.deal.storeSite}</Text>
              </View>
            </View>
            <IconButton icon="close" label={t.common.close} onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: space.xl + bottom }} showsVerticalScrollIndicator={false}>
            {d && p ? (
              <>
                <View style={s.photo}>
                  <Photo uri={d.item.imageUrl} width="100%" height={size.photoBig} round={0} />
                </View>
                <Text style={s.name}>{dealName(d)}</Text>
                <View style={s.priceRow}>
                  <Text style={s.price} maxFontSizeMultiplier={fontCap.big}>{p.main}</Text>
                  {old !== null ? <Text style={s.old}>{formatMoney(old)}</Text> : null}
                  {p.sub ? <Text style={s.sub}>{p.sub}</Text> : null}
                </View>
                <View style={s.pills}>
                  {pills.map((x) => (
                    <View key={x.label} style={[s.pill, { backgroundColor: x.bg }]}>
                      <Text style={[s.pillText, { color: x.ink }]}>{x.label}</Text>
                    </View>
                  ))}
                </View>
                <View style={s.facts}>
                  {rows.map(([k, v], i) => (
                    <View key={k} style={[s.fact, i < rows.length - 1 && s.factLine]}>
                      <Text style={s.k}>{k}</Text>
                      <Text style={s.v}>{v}</Text>
                    </View>
                  ))}
                </View>
                <View style={s.buttons}>
                  <Button label={onList ? t.deal.onList : t.deal.addToList(displayItem(query))} icon={onList ? 'check' : 'plus'} onPress={onAdd} disabled={onList} />
                  {page ? (
                    <Button
                      secondary
                      label={t.deal.openStore(store)}
                      onPress={() => Linking.openURL(page.url(query)).catch((e) => console.warn(`[open store] ${String(e)}`))}
                    />
                  ) : null}
                </View>
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
