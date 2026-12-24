import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n/en';
import type { Deal } from '../logic/compare';
import { formatMoney } from '../logic/price';
import { themed } from '../theme/theme';
import { font, fontCap, radius, ratio, size, space, type } from '../theme/tokens';
import { Card, IconButton, Photo, Pill } from './Bits';
import { conditionText, kindText, priceText, sizeText, unitText, validRange } from './format';

const useS = themed((c) => ({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: {
    backgroundColor: c.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
    borderWidth: size.border, borderColor: c.line, paddingTop: space.xl, paddingHorizontal: space.xl,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: space.s, borderBottomWidth: size.border, borderBottomColor: c.line },
  title: { fontFamily: font.title, fontSize: type.h2 + 3, color: c.ink, flexShrink: 1 },
  photo: { marginTop: space.m, borderWidth: size.border, borderColor: c.line, borderRadius: radius.photo, overflow: 'hidden' },
  name: { fontFamily: font.title, fontSize: type.h2, color: c.ink, marginTop: space.m },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginTop: space.s, flexWrap: 'wrap' },
  price: { fontFamily: font.black, fontSize: type.priceBig, color: c.accent },
  old: { fontFamily: font.text, fontSize: type.body, color: c.dim, textDecorationLine: 'line-through' },
  sub: { fontFamily: font.text, fontSize: type.body, color: c.mute },
  pill: { alignSelf: 'flex-start', marginTop: space.s },
  facts: { marginTop: space.m, paddingHorizontal: space.l, paddingVertical: space.xs },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: space.l, paddingVertical: space.m - 2 },
  factLine: { borderBottomWidth: size.border, borderBottomColor: c.line },
  k: { fontFamily: font.bold, fontSize: type.kicker, letterSpacing: 1.6, color: c.mute, textTransform: 'uppercase' },
  v: { fontFamily: font.bold, fontSize: type.body, color: c.ink, flexShrink: 1, textAlign: 'right' },
  more: { marginTop: space.l, marginBottom: space.s },
  other: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: 10, marginBottom: space.s, minHeight: size.tap },
  otherOn: { borderColor: c.accent },
  mid: { flex: 1, minWidth: 0 },
  otherName: { fontFamily: font.bold, fontSize: type.body, color: c.ink },
  otherSub: { fontFamily: font.text, fontSize: type.small, color: c.mute },
  otherPrice: { fontFamily: font.black, fontSize: type.itemName, color: c.ink },
  empty: { fontFamily: font.text, fontSize: type.body, color: c.mute, marginTop: space.l },
}));

export interface OfferSheetProps {
  /** Store name; null = closed. */
  store: string | null;
  /** That store's matching deals, best first. Empty = no deal this week. */
  deals: Deal[];
  query: string;
  offsetMin: number;
  /** The store could not be read, so an empty list does not mean "no deal". */
  notRead?: boolean;
  onClose: () => void;
}

/** One store's offer on the Item screen: photo, full name, price, conditions, dates. Other matching offers are listed to pick from. */
export function OfferSheet({ store, deals, query, offsetMin, notRead, onClose }: OfferSheetProps) {
  const s = useS();
  const bottom = useSafeAreaInsets().bottom;
  const height = useWindowDimensions().height;
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [store]);
  const d = deals[Math.min(idx, deals.length - 1)] ?? null;

  const rows: [string, string][] = [];
  if (d) {
    const kind = kindText(d) ?? d.kind?.label ?? null;
    const unit = unitText(d, query);
    const range = validRange(d.item.validFrom, d.item.validTo, offsetMin);
    if (kind) rows.push([t.item.kind, kind]);
    if (sizeText(d)) rows.push([t.item.size, sizeText(d)!]);
    if (unit) rows.push([t.item.unitPrice, unit]);
    if (d.price.note && d.price.kind !== 'single') rows.push([t.item.details, d.price.note]);
    if (d.price.conditions.length) rows.push([t.item.conditions, d.price.conditions.map(conditionText).join(', ')]);
    if (range) rows.push([t.item.valid, range]);
  }
  const p = d ? priceText(d) : null;
  const old = d && d.price.original !== null && d.price.price !== null && d.price.original > d.price.price ? d.price.original : null;

  return (
    <Modal visible={store !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.wrap}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.common.close} />
        <View style={[s.sheet, { maxHeight: height * ratio.sheetMax }]}>
          <View style={s.head}>
            <Text style={s.title} numberOfLines={1} accessibilityRole="header">{store ?? ''}</Text>
            <IconButton icon="close" label={t.common.close} onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: space.xl + bottom }} showsVerticalScrollIndicator={false}>
            {d && p ? (
              <>
                <View style={s.photo}>
                  <Photo uri={d.item.imageUrl} width="100%" height={size.photoBig} round={0} />
                </View>
                <Text style={s.name}>{d.item.name.replace(/\s+/g, ' ').trim()}</Text>
                <View style={s.priceRow}>
                  <Text style={s.price} maxFontSizeMultiplier={fontCap.big}>{p.main}</Text>
                  {old !== null ? <Text style={s.old}>{formatMoney(old)}</Text> : null}
                  {p.sub ? <Text style={s.sub}>{p.sub}</Text> : null}
                </View>
                <View style={s.pill}>
                  <Pill label={d.ends.label.toUpperCase()} hot={d.ends.today} />
                </View>
                {rows.length > 0 ? (
                  <Card style={s.facts}>
                    {rows.map(([k, v], i) => (
                      <View key={k} style={[s.fact, i < rows.length - 1 && s.factLine]}>
                        <Text style={s.k}>{k}</Text>
                        <Text style={s.v}>{v}</Text>
                      </View>
                    ))}
                  </Card>
                ) : null}
                {deals.length > 1 ? (
                  <>
                    <Text style={[s.k, s.more]}>{t.item.offerOthers(deals.length)}</Text>
                    {deals.map((x, i) => {
                      const xp = priceText(x);
                      const on = i === idx;
                      return (
                        <Pressable
                          key={x.item.id ?? `${x.item.name}-${i}`}
                          onPress={() => setIdx(i)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={t.item.offerPick(x.item.name, xp.main)}
                        >
                          <Card style={[s.other, on && s.otherOn]}>
                            <Photo uri={x.item.imageUrl} width={size.tileMid} height={size.tileMid} round={radius.tile} />
                            <View style={s.mid}>
                              <Text style={s.otherName} numberOfLines={2}>{x.item.name.replace(/\s+/g, ' ').trim()}</Text>
                              <Text style={s.otherSub} numberOfLines={1}>{[kindText(x), sizeText(x), t.item.offerOf(i + 1, deals.length)].filter(Boolean).join(' · ')}</Text>
                            </View>
                            <Text style={s.otherPrice}>{xp.main}</Text>
                          </Card>
                        </Pressable>
                      );
                    })}
                  </>
                ) : null}
              </>
            ) : (
              <Text style={s.empty}>{notRead ? t.item.offerNotRead(store ?? '') : t.item.noOffer(store ?? '')}</Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
