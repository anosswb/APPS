import { ScrollView, Pressable, RefreshControl, View } from 'react-native';
import { Text, useLargeText } from '../ui/Text';
import { t } from '../i18n/en';
import type { Deal, ListComparison } from '../logic/compare';
import { ageLabel, walmartNotRead } from '../logic/cacheRules';
import { formatMoney } from '../logic/price';
import { displayItem, Saved } from '../state/storage';
import type { DealsData } from '../state/useDeals';
import { themed } from '../theme/theme';
import { font, fontCap, radius, size, space, type } from '../theme/tokens';
import { Button, Card, Photo, Pill, ScreenHeader, SectionHeader, StateCard, StoreBadge, ZipPill } from '../ui/Bits';
import { endDay, priceText, whereText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  hero: { marginTop: space.m + 2, padding: space.xl, backgroundColor: c.win, borderWidth: 0, borderRadius: radius.widget },
  k: { fontFamily: font.bold, fontSize: type.body, color: c.winSub },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  big: { fontFamily: font.title, fontSize: type.hero + 6, color: c.winInk, flexShrink: 1, letterSpacing: -0.8 },
  cnt: { fontFamily: font.black, fontSize: type.count + 6, color: c.winInk, textAlign: 'right', letterSpacing: -1 },
  cntSub: { fontFamily: font.medium, fontSize: type.small, color: c.winSub, textAlign: 'right' },
  heroStack: { flexDirection: 'column', alignItems: 'flex-start' },
  left: { textAlign: 'left' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2, marginTop: space.m + 2 },
  chip: {
    flexGrow: 1, paddingHorizontal: space.xs, borderWidth: size.border, borderColor: c.card, borderRadius: radius.card - 8, paddingTop: space.s, paddingBottom: 7,
    alignItems: 'center', backgroundColor: c.card, minHeight: size.tap,
  },
  chipOn: { borderColor: c.ink },
  chipName: { fontFamily: font.bold, fontSize: type.small, color: c.ink, marginTop: 5 },
  chipSub: { fontFamily: font.text, fontSize: type.small, color: c.mute },
  filterRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, minHeight: size.tap,
    marginTop: space.s, borderTopWidth: size.border, borderTopColor: c.line,
  },
  filterText: { fontFamily: font.bold, fontSize: type.body, color: c.ink, flexShrink: 1 },
  filterClear: { fontFamily: font.bold, fontSize: type.body, color: c.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: 10, marginBottom: space.s },
  stack: { flexDirection: 'column', alignItems: 'flex-start', gap: space.s, padding: space.l },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.title, fontSize: type.itemName, color: c.ink },
  where: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
  pr: { alignItems: 'flex-end' },
  price: { fontFamily: font.black, fontSize: type.price, color: c.ink },
  old: { fontFamily: font.text, fontSize: type.small, color: c.dim, textDecorationLine: 'line-through' },
  sub: { fontFamily: font.text, fontSize: type.small, color: c.dim },
  none: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.m, paddingHorizontal: space.l, minHeight: size.tap + 8, marginBottom: space.s },
  noneName: { fontFamily: font.title, fontSize: type.itemName, color: c.ink },
  noneText: { fontFamily: font.text, fontSize: type.small, color: c.dim },
  note: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.s },
}));

export interface HomeProps {
  saved: Saved;
  deals: DealsData;
  comparison: ListComparison;
  now: Date;
  offsetMin: number;
  onOpenItem: (q: string) => void;
  onRemoveAsk: (q: string) => void;
  onAdd: () => void;
  onZip: () => void;
  /** Store key the list is filtered to; null = all stores. */
  storeFilter: string | null;
  onStoreFilter: (key: string | null) => void;
}

function ItemCard({ q, deal, onOpen, onRemoveAsk }: { q: string; deal: Deal; onOpen: () => void; onRemoveAsk: () => void }) {
  const s = useS();
  const large = useLargeText();
  const p = priceText(deal);
  const old = deal.price.original !== null && deal.price.price !== null && deal.price.original > deal.price.price ? deal.price.original : null;
  return (
    <Pressable
      onPress={onOpen}
      onLongPress={onRemoveAsk}
      delayLongPress={450}
      accessibilityRole="button"
      accessibilityLabel={`${displayItem(q)}, ${deal.item.merchant.trim()}, ${p.main}`}
      accessibilityHint={t.a11y.openItem(displayItem(q))}
      accessibilityActions={[{ name: 'delete', label: t.common.remove }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && onRemoveAsk()}
    >
      <Card style={[s.item, large && s.stack]}>
        {large ? null : <Photo uri={deal.item.imageUrl} width={size.tileSmall} height={size.tileSmall} round={radius.tile} />}
        <View style={large ? undefined : s.mid}>
          <Text style={s.name} numberOfLines={2}>{displayItem(q)}</Text>
          <Text style={s.where} numberOfLines={large ? 3 : 1}>{whereText(deal, true)}</Text>
        </View>
        <View style={large ? undefined : s.pr}>
          <Text style={s.price}>{p.main}</Text>
          {old !== null ? <Text style={s.old}>{formatMoney(old)}</Text> : p.sub ? <Text style={s.sub}>{p.sub}</Text> : null}
          <Pill label={deal.ends.label.toUpperCase()} hot={deal.ends.today} />
        </View>
      </Card>
    </Pressable>
  );
}

export function HomeScreen({ saved, deals, comparison, now, offsetMin, onOpenItem, onRemoveAsk, onAdd, onZip, storeFilter, onStoreFilter }: HomeProps) {
  const s = useS();
  const bottom = useListBottom();
  const large = useLargeText();
  const n = saved.items.length;
  const filterStore = storeFilter ? saved.stores.find((x) => x.key === storeFilter) ?? null : null;
  // With a store picked, each item shows that store's own best deal (and "no deal" when it has none).
  const view = comparison.items.map((i) => ({
    query: i.query,
    deal: filterStore ? i.perStore.find((x) => x.store === filterStore.name)?.deal ?? null : i.best,
  }));
  const withDeal = view.filter((i) => i.deal);
  const without = view.filter((i) => !i.deal);
  const best = comparison.bestStore;
  // Walmart is read from its website: when that fails, say it, never "no deal".
  const walmartDown = walmartNotRead(saved.stores, deals.walmart, comparison.counts);

  const ends = withDeal.map((i) => i.deal!.item.validTo).filter((x): x is string => !!x).sort();
  const until = ends.length ? endDay(ends[ends.length - 1], offsetMin) : null;
  const sub = until ? `${t.home.items(n)} · ${t.home.until(until)}` : t.home.items(n);

  const chips = [...saved.stores].sort((a, b) => (comparison.counts[b.name] ?? 0) - (comparison.counts[a.name] ?? 0) || a.name.localeCompare(b.name));

  const head = (
    <ScreenHeader title={t.home.title} sub={n ? sub : undefined} right={<ZipPill zip={saved.zip ?? ''} label={t.a11y.zip(saved.zip ?? '')} onPress={onZip} />} />
  );

  let body;
  if (n === 0) {
    body = (
      <StateCard
        icon="list"
        title={t.home.emptyTitle}
        body={t.home.emptyBody}
        action={
          <View style={{ alignSelf: 'stretch' }}>
            <Button label={t.home.emptyButton} onPress={onAdd} icon="plus" />
          </View>
        }
      />
    );
  } else if (deals.status === 'loading') {
    body = (
      <>
        <Skeleton height={150} />
        <View style={{ height: space.m }} />
        <Skeleton height={78} />
        <Skeleton height={78} />
        <Skeleton height={78} />
      </>
    );
  } else if (deals.status === 'error') {
    body = (
      <StateCard
        icon="alert"
        title={deals.error === 'offline' ? t.fail.offline : t.home.errorTitle}
        body={deals.error === 'offline' ? t.home.errorBody : t.home.errorDownBody}
        action={
          <View style={{ alignSelf: 'stretch' }}>
            <Button label={t.common.retry} onPress={deals.refresh} />
          </View>
        }
      />
    );
  } else {
    body = (
      <>
        <Card style={s.hero}>
          <Text style={s.k}>{t.home.bestKicker}</Text>
          <View style={[s.heroRow, large && s.heroStack]}>
            <Text style={s.big} numberOfLines={large ? 2 : 1} maxFontSizeMultiplier={fontCap.big}>{best ? best.store : t.home.noBest}</Text>
            <View>
              <Text style={[s.cnt, large && s.left]} maxFontSizeMultiplier={fontCap.big}>{best ? best.count : 0}</Text>
              <Text style={[s.cntSub, large && s.left]}>{t.home.onSaleOf(best ? best.count : 0, n)}</Text>
            </View>
          </View>
          <View style={s.chips}>
            {chips.map((st) => {
              const cnt = comparison.counts[st.name] ?? 0;
              const on = storeFilter === st.key;
              const star = !storeFilter && best?.store === st.name;
              const walmartOff = st.key === 'walmart' && walmartDown;
              const subText = walmartOff ? t.home.notRead : t.home.chipDeals(cnt);
              return (
                <Pressable
                  key={st.key}
                  style={[s.chip, on && s.chipOn]}
                  onPress={() => onStoreFilter(on ? null : st.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={t.home.chipLabel(st.name, subText, on)}
                >
                  <StoreBadge name={st.name} dia={size.badgeStore} on={on || star} fontSize={type.small} />
                  <Text style={s.chipName} numberOfLines={1}>{st.name}</Text>
                  <Text style={s.chipSub} numberOfLines={1}>{subText}</Text>
                </Pressable>
              );
            })}
          </View>
          {filterStore ? (
            <Pressable style={s.filterRow} onPress={() => onStoreFilter(null)} accessibilityRole="button" accessibilityLabel={t.home.allStores}>
              <Text style={s.filterText} numberOfLines={1}>{t.home.showing(filterStore.name)}</Text>
              <Text style={s.filterClear}>{t.home.allStores}</Text>
            </Pressable>
          ) : null}
        </Card>
        {withDeal.length > 0 ? (
          <>
            <SectionHeader title={t.home.sale} right={t.home.saleCount(withDeal.length)} />
            {withDeal.map((i) => (
              <ItemCard key={i.query} q={i.query} deal={i.deal!} onOpen={() => onOpenItem(i.query)} onRemoveAsk={() => onRemoveAsk(i.query)} />
            ))}
          </>
        ) : (
          <Text style={[s.note, { fontSize: type.body, marginTop: space.l }]}>{filterStore ? t.home.noneAtStoreBody(filterStore.name) : t.home.allDone}</Text>
        )}
        {without.length > 0 ? (
          <>
            <SectionHeader title={filterStore ? t.home.noneAtStore(filterStore.name) : t.home.noDealTitle} right={t.home.saleCount(without.length)} />
            {without.map((i) => (
              <Pressable
                key={i.query}
                onPress={() => onOpenItem(i.query)}
                onLongPress={() => onRemoveAsk(i.query)}
                delayLongPress={450}
                accessibilityRole="button"
                accessibilityLabel={`${displayItem(i.query)}, ${t.common.noDeal}`}
                accessibilityActions={[{ name: 'delete', label: t.common.remove }]}
                onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && onRemoveAsk(i.query)}
              >
                <Card style={[s.none, large && s.stack]}>
                  <Text style={s.noneName}>{displayItem(i.query)}</Text>
                  <Text style={s.noneText}>{t.common.noDeal}</Text>
                </Card>
              </Pressable>
            ))}
          </>
        ) : null}
        {walmartDown ? <Text style={s.note}>{t.home.walmartDown}</Text> : null}
        {deals.staleAt ? <Text style={s.note}>{t.search.adsOld(ageLabel(deals.staleAt, Date.now()))}</Text> : null}
        {deals.failed.length > 0 ? (
          <View style={{ marginTop: space.m, gap: space.s }}>
            <Text style={s.note}>{t.home.partial}</Text>
            <Button label={t.common.retry} onPress={deals.refresh} secondary />
          </View>
        ) : null}
      </>
    );
  }

  return (
    <Screen>
      {head}
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={n > 0 ? <RefreshControl refreshing={false} onRefresh={deals.refresh} /> : undefined}
      >
        {body}
      </ScrollView>
    </Screen>
  );
}
