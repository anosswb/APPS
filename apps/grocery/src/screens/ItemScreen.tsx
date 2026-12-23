import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, useLargeText } from '../ui/Text';
import { t } from '../i18n/en';
import type { Deal, ItemResult } from '../logic/compare';
import { storeKey } from '../logic/flipp';
import { comparable } from '../logic/unit';
import { displayItem, Saved } from '../state/storage';
import type { DealsData } from '../state/useDeals';
import { themed } from '../theme/theme';
import { font, fontCap, radius, size, space, type } from '../theme/tokens';
import { Card, IconButton, Photo, ScreenHeader, StateCard, StoreBadge, ZipPill, Button } from '../ui/Bits';
import { countWordFor, endDay, priceText, sizeText, unitText, whereText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { OfferSheet } from '../ui/OfferSheet';
import { Skeleton } from '../ui/Skeleton';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: space.s },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  photo: { borderWidth: size.border, borderColor: c.line, borderRadius: radius.photo, overflow: 'hidden' },
  win: { marginTop: space.m, paddingVertical: space.m + 2, paddingHorizontal: space.l, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.m },
  k: { fontFamily: font.bold, fontSize: type.kicker, letterSpacing: 1.6, color: c.mute, textTransform: 'uppercase' },
  big: { fontFamily: font.black, fontSize: type.priceBig, color: c.accent },
  bigNote: { fontFamily: font.black, fontSize: type.price, color: c.accent },
  u: { alignItems: 'flex-end', flexShrink: 1 },
  winStack: { flexDirection: 'column', alignItems: 'flex-start' },
  left: { textAlign: 'left' },
  uTop: { fontFamily: font.bold, fontSize: 16, color: c.ink },
  uMute: { fontFamily: font.text, fontSize: type.small, color: c.mute, textAlign: 'right' },
  cmp: { marginTop: space.m - 2, paddingHorizontal: space.l - 2, paddingVertical: space.xs },
  cr: { flexDirection: 'row', alignItems: 'center', gap: space.m - 2, minHeight: size.tap + 14, paddingVertical: space.m - 1 },
  crLine: { borderBottomWidth: size.border, borderBottomColor: c.line },
  mid: { flex: 1, minWidth: 0 },
  store: { fontFamily: font.bold, fontSize: type.rowName, color: c.ink },
  det: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 1 },
  v: { alignItems: 'flex-end', flexShrink: 0, maxWidth: '45%' },
  vMain: { fontFamily: font.black, fontSize: 17, color: c.ink, textAlign: 'right' },
  vBest: { color: c.accent },
  vSub: { fontFamily: font.text, fontSize: type.small, color: c.mute, textAlign: 'right' },
  vNone: { fontFamily: font.text, fontSize: type.small, color: c.dim, textAlign: 'right' },
  note: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.m },
}));

function rank(r: ItemResult): { deal: Deal; key: number }[] {
  const have = r.perStore.filter((x) => x.deal).map((x) => x.deal!);
  const key = (d: Deal): number => {
    if (d.price.perUnit === null) return Infinity;
    if (r.comparedBy === 'unit' && d.unit) return comparable(d.unit).value;
    return d.price.perUnit;
  };
  return have.map((deal) => ({ deal, key: key(deal) })).sort((a, b) => a.key - b.key);
}

function perWord(d: Deal, q: string): string {
  if (!d.unit) return t.item.byPrice;
  return d.unit.per === 'oz' ? t.item.perOunce : d.unit.per === 'lb' ? t.item.perPound : countWordFor(q) === t.item.perUnitWord.egg ? t.item.perEgg : t.item.perItem;
}

export interface ItemProps {
  query: string;
  saved: Saved;
  result: ItemResult | undefined;
  deals: DealsData;
  offsetMin: number;
  onBack: () => void;
  onRemoveAsk: () => void;
  onZip: () => void;
}

export function ItemScreen({ query, saved, result, deals, offsetMin, onBack, onRemoveAsk, onZip }: ItemProps) {
  const s = useS();
  const bottom = useListBottom();
  const large = useLargeText();
  const [sheet, setSheet] = useState<string | null>(null);
  const ranked = result ? rank(result) : [];
  const best = result?.best ?? null;
  const photoUri = best?.item.imageUrl ?? ranked.find((r) => r.deal.item.imageUrl)?.deal.item.imageUrl ?? null;
  const noDeal = result ? result.perStore.filter((x) => !x.deal) : [];
  const notRead = (store: string): boolean => storeKey(store) === 'walmart' && (deals.walmart === 'blocked' || deals.walmart === 'error');
  const loading = deals.status === 'loading' || (!result && deals.status !== 'error');
  const bp = best ? priceText(best) : null;
  const kicker = best ? (result!.comparedBy === 'unit' ? t.item.cheapest(perWord(best, query)) : t.item.cheapest(t.item.byPrice)) : '';

  return (
    <Screen>
      <View style={s.top}>
        <IconButton icon="back" label={t.a11y.back} onPress={onBack} />
        <View style={s.topRight}>
          <IconButton icon="trash" label={t.a11y.removeItem(displayItem(query))} onPress={onRemoveAsk} />
          <ZipPill zip={saved.zip ?? ''} label={t.a11y.zip(saved.zip ?? '')} onPress={onZip} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: bottom }} showsVerticalScrollIndicator={false}>
        <View style={s.photo}>
          <Photo uri={photoUri} width="100%" height={size.photoBig} round={0} />
        </View>
        <View style={{ marginTop: space.m }}>
          <ScreenHeader title={displayItem(query)} sub={t.item.compared(saved.stores.length)} />
        </View>
        {loading ? (
          <View style={{ marginTop: space.m }}>
            <Skeleton height={76} />
            <Skeleton height={260} />
          </View>
        ) : deals.status === 'error' ? (
          <StateCard icon="alert" title={deals.error === 'offline' ? t.fail.offline : t.home.errorTitle} body={deals.error === 'offline' ? t.home.errorBody : t.home.errorDownBody} action={<Button label={t.common.retry} onPress={deals.refresh} />} />
        ) : (
          <>
            {best && bp ? (
              <Pressable
                onPress={() => setSheet(best.item.merchant.trim())}
                accessibilityRole="button"
                accessibilityLabel={t.item.openStore(best.item.merchant.trim(), bp.main)}
              >
              <Card hot style={[s.win, large && s.winStack]}>
                <View style={{ flexShrink: 1 }}>
                  <Text style={s.k}>{kicker}</Text>
                  <Text style={best.price.price !== null ? s.big : s.bigNote} numberOfLines={2} maxFontSizeMultiplier={fontCap.big}>{bp.main}</Text>
                </View>
                <View style={large ? undefined : s.u}>
                  <Text style={s.uTop} numberOfLines={large ? 3 : 1}>{[best.item.merchant.trim(), sizeText(best)].filter(Boolean).join(' · ')}</Text>
                  {unitText(best, query) && result!.comparedBy === 'unit' ? <Text style={[s.uMute, large && s.left]}>{unitText(best, query)}</Text> : null}
                  {best.ends.label ? <Text style={[s.uMute, large && s.left]}>{endDay(best.item.validTo, offsetMin) ? `ends ${endDay(best.item.validTo, offsetMin)}` : best.ends.label}</Text> : null}
                </View>
              </Card>
              </Pressable>
            ) : (
              <Card style={s.win}>
                <Text style={[s.uTop, { fontSize: type.itemName }]}>{t.item.noDealAny}</Text>
              </Card>
            )}
            {ranked.length + noDeal.length > 0 ? (
              <Card style={s.cmp}>
                {ranked.map(({ deal }, i) => {
                  const best1 = deal === best;
                  const p = priceText(deal);
                  const u = unitText(deal, query);
                  const last = i === ranked.length - 1 && noDeal.length === 0;
                  return (
                    <Pressable
                      key={deal.item.id ?? `${deal.item.merchant}-${i}`}
                      style={[s.cr, !last && s.crLine]}
                      onPress={() => setSheet(deal.item.merchant.trim())}
                      accessibilityRole="button"
                      accessibilityLabel={t.item.openStore(deal.item.merchant.trim(), p.main)}
                    >
                      <StoreBadge name={deal.item.merchant} dia={size.badgeRow} on={best1} fontSize={type.small} />
                      <View style={s.mid}>
                        <Text style={s.store} numberOfLines={large ? 2 : 1}>{deal.item.merchant.trim()}</Text>
                        <Text style={s.det} numberOfLines={large ? 3 : 1}>{whereText(deal, false)}</Text>
                      </View>
                      <View style={s.v}>
                        <Text style={[s.vMain, best1 && s.vBest]} numberOfLines={2}>{p.main}</Text>
                        <Text style={s.vSub} numberOfLines={1}>{u ?? p.sub ?? (deal.price.kind === 'single' ? t.item.sale : '')}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {noDeal.map((x, i) => (
                  <Pressable
                    key={x.store}
                    style={[s.cr, i < noDeal.length - 1 && s.crLine]}
                    onPress={() => setSheet(x.store)}
                    accessibilityRole="button"
                    accessibilityLabel={notRead(x.store) ? t.item.openStoreNotRead(x.store) : t.item.openStoreNone(x.store)}
                  >
                    <StoreBadge name={x.store} dia={size.badgeRow} fontSize={type.small} />
                    <View style={s.mid}>
                      <Text style={s.store} numberOfLines={1}>{x.store}</Text>
                      <Text style={s.det}>{notRead(x.store) ? t.item.notReadStore : t.item.noDealStore}</Text>
                    </View>
                    <Text style={s.vNone}>{'—'}</Text>
                  </Pressable>
                ))}
              </Card>
            ) : null}
            {result?.sizeUnknown ? <Text style={s.note}>{t.item.sizeUnknown}</Text> : null}
            <Text style={s.note}>{t.settings.dataNote}</Text>
          </>
        )}
      </ScrollView>
      <OfferSheet
        store={sheet}
        deals={result?.perStore.find((x) => x.store.trim().toLowerCase() === sheet?.trim().toLowerCase())?.deals ?? []}
        query={query}
        notRead={sheet !== null && notRead(sheet)}
        offsetMin={offsetMin}
        onClose={() => setSheet(null)}
      />
    </Screen>
  );
}
