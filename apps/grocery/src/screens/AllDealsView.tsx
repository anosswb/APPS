// Search → tap the big "cheapest" tile: every price found for the query at the user's stores, in one grouped list.
// Sort per unit (default), by price, or weekly sales only; filter by product type when there are several ("Fresh", "Juice").
// Tap a row → DealSheet with the details.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text, useLargeText } from '../ui/Text';
import { t } from '../i18n/en';
import type { Deal } from '../logic/compare';
import { storeKey } from '../logic/flipp';
import { isAdDeal, SearchResult } from '../logic/search';
import { displayItem } from '../state/storage';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { IconButton, Photo, StoreBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { dealName, niceUnit, priceText, sizeText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { useListBottom } from '../ui/TabBar';

type Sort = 'unit' | 'price' | 'sale';

const useS = themed((c) => ({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginStart: -space.s },
  title: { fontFamily: font.title, fontSize: type.h1, color: c.ink, letterSpacing: -0.8, marginTop: space.xs, marginHorizontal: space.xs },
  sub: { fontFamily: font.text, fontSize: type.body + 1, color: c.mute, marginTop: 2, marginHorizontal: space.xs },
  seg: { flexDirection: 'row', backgroundColor: c.badge, borderRadius: radius.chip - 3, padding: 2, marginTop: space.m },
  segItem: { flex: 1, minHeight: size.tap - 10, alignItems: 'center', justifyContent: 'center', borderRadius: radius.chip - 5 },
  segOn: { backgroundColor: c.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontFamily: font.medium, fontSize: type.small + 1, color: c.mute },
  segTextOn: { fontFamily: font.bold, color: c.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.m },
  chip: { minHeight: size.tap - 8, paddingHorizontal: space.l, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: size.hair, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: c.lime, borderColor: c.lime },
  chipText: { fontFamily: font.medium, fontSize: type.body, color: c.ink },
  chipTextOn: { color: c.limeInk, fontFamily: font.bold },
  group: { backgroundColor: c.card, borderRadius: radius.card, borderWidth: size.hair, borderColor: c.line, overflow: 'hidden', marginTop: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: 10, paddingHorizontal: space.m, minHeight: size.rowMin },
  rowLine: { borderTopWidth: size.hair, borderTopColor: c.line },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.medium, fontSize: type.itemName - 1, color: c.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  metaText: { fontFamily: font.text, fontSize: type.small, color: c.mute, flexShrink: 1 },
  right: { alignItems: 'flex-end', gap: 3 },
  price: { fontFamily: font.bold, fontSize: type.itemName, color: c.ink },
  priceWin: { color: c.accent },
  tag: { borderRadius: radius.pill, paddingVertical: 2, paddingHorizontal: 7 },
  tagText: { fontFamily: font.bold, fontSize: type.tag },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.m, marginHorizontal: space.xs },
  statusText: { fontFamily: font.text, fontSize: type.small, color: c.mute },
  empty: { fontFamily: font.text, fontSize: type.body, color: c.mute, marginTop: space.l, marginHorizontal: space.xs },
}));

export interface AllDealsProps {
  result: SearchResult;
  checking: string[];
  onBack: () => void;
  onOpen: (d: Deal) => void;
}

const priceOf = (d: Deal): number => d.price.perUnit ?? d.price.price ?? Number.POSITIVE_INFINITY;

export function AllDealsView({ result, checking, onBack, onOpen }: AllDealsProps) {
  const s = useS();
  const c = useTheme();
  const large = useLargeText();
  const bottom = useListBottom();
  const [sort, setSort] = useState<Sort>('unit');
  const [kind, setKind] = useState<string | null>(null);
  const best = result.top[0] ?? null;

  // The chip for the product itself carries the query ("Honey") when other products share the list; "Other products" is always last.
  const mainLabel = displayItem(result.query);
  const kinds = useMemo(() => {
    const seen: string[] = [];
    let bare = false;
    let other: string | null = null;
    for (const d of result.ranked) {
      const l = d.kind?.label;
      if (d.kind?.id === 'other') other = l ?? null;
      else if (!l) bare = true;
      else if (!seen.includes(l)) seen.push(l);
    }
    if (other && bare) seen.unshift(mainLabel);
    if (other) seen.push(other);
    return seen.length >= 2 ? seen : [];
  }, [result.ranked, mainLabel]);

  const list = useMemo(() => {
    let l = result.ranked.filter((d) => !kind || (kind === mainLabel && !kinds.includes(kind) ? true : kind === mainLabel ? !d.kind?.label : d.kind?.label === kind));
    if (sort === 'sale') l = l.filter(isAdDeal);
    // Other products stay behind the product itself, whatever the sort.
    if (sort === 'price') l = [...l].sort((a, b) => Number(a.kind?.id === 'other') - Number(b.kind?.id === 'other') || priceOf(a) - priceOf(b));
    return l;
  }, [result.ranked, sort, kind, kinds, mainLabel]);
  const stores = new Set(result.ranked.map((d) => storeKey(d.item.merchant))).size;

  const sorts: [Sort, string][] = [
    ['unit', t.search.sortUnit],
    ['price', t.search.sortPrice],
    ['sale', t.search.sortSale],
  ];

  return (
    <Screen>
      <View style={s.top}>
        <IconButton icon="back" label={t.a11y.back} onPress={onBack} />
      </View>
      <Text style={s.title} accessibilityRole="header">{displayItem(result.query)}</Text>
      <Text style={s.sub}>{t.search.allSub(result.ranked.length, stores)}</Text>
      <ScrollView contentContainerStyle={{ paddingBottom: bottom }} showsVerticalScrollIndicator={false}>
        <View style={s.seg} accessibilityRole="tablist">
          {sorts.map(([id, label]) => {
            const on = sort === id;
            return (
              <Pressable key={id} style={[s.segItem, on && s.segOn]} onPress={() => setSort(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}>
                <Text style={[s.segText, on && s.segTextOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {kinds.length > 0 ? (
          <View style={s.chips}>
            {[null, ...kinds].map((k) => {
              const on = kind === k;
              const label = k ?? t.search.allKinds;
              return (
                <Pressable key={label} style={[s.chip, on && s.chipOn]} onPress={() => setKind(k)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}>
                  <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {checking.length > 0 ? (
          <View style={s.status}>
            <ActivityIndicator size="small" color={c.mute} />
            <Text style={s.statusText}>{t.search.checking(checking)}</Text>
          </View>
        ) : null}
        {list.length === 0 ? (
          <Text style={s.empty}>{sort === 'sale' ? t.search.noSales : t.search.emptyTitle(result.query)}</Text>
        ) : (
          <View style={s.group}>
            {list.map((d, i) => {
              const p = priceText(d);
              const store = d.item.merchant.trim();
              const name = dealName(d) || displayItem(result.query);
              const win = d === best;
              const ad = isAdDeal(d);
              const meta = [store, niceUnit(d, result.query) ?? sizeText(d)].filter(Boolean).join(' · ');
              return (
                <Pressable
                  key={`${store}-${d.item.id}-${i}`}
                  style={[s.row, i > 0 && s.rowLine]}
                  onPress={() => onOpen(d)}
                  accessibilityRole="button"
                  accessibilityLabel={t.search.rowOpen(name, store, p.main)}
                >
                  {large ? null : <Photo uri={d.item.imageUrl} width={size.rowThumb} height={size.rowThumb} round={radius.tile} />}
                  <View style={s.mid}>
                    <Text style={s.name} numberOfLines={large ? 4 : 2}>{name}</Text>
                    <View style={s.meta}>
                      <StoreBadge name={store} dia={size.metaLogo} fontSize={type.tag} />
                      <Text style={s.metaText} numberOfLines={large ? 3 : 1}>{meta}</Text>
                    </View>
                  </View>
                  <View style={s.right}>
                    <Text style={[s.price, win && s.priceWin]}>{p.main}</Text>
                    {win ? (
                      <View style={[s.tag, { backgroundColor: c.win }]}><Text style={[s.tagText, { color: c.winInk }]}>{t.search.cheapest}</Text></View>
                    ) : ad ? (
                      <View style={[s.tag, { backgroundColor: c.sale }]}><Text style={[s.tagText, { color: c.saleInk }]}>{t.search.sale}</Text></View>
                    ) : p.sub ? (
                      <Text style={s.metaText}>{p.sub}</Text>
                    ) : null}
                  </View>
                  <Icon name="chevron" size={size.iconSmall - 2} tint={c.dim} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
