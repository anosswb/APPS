import { ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { t } from '../i18n/en';
import { ageLabel } from '../logic/cacheRules';
import { Deal } from '../logic/compare';
import { buildSearch, isAdDeal } from '../logic/search';
import { PAGE_STORES } from '../logic/pages';
import { displayItem, Saved } from '../state/storage';
import type { SearchState } from '../state/useSearch';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Card, IconButton, Photo, SalePill, ScreenHeader, SectionHeader, StateCard, StoreBadge, ZipPill, Button } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { priceText, shortName, sizeText, unitText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  field: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.field, marginTop: space.m, paddingStart: space.l,
    borderRadius: radius.chip, borderWidth: size.border, borderColor: c.line, backgroundColor: c.chip,
  },
  fieldOn: { borderColor: c.accent },
  input: { flex: 1, minHeight: size.field, fontFamily: font.text, fontSize: type.itemName + 2, color: c.ink },
  k: { fontFamily: font.bold, fontSize: type.kicker, letterSpacing: 1.6, color: c.mute, textTransform: 'uppercase', marginTop: space.xl, marginBottom: space.s, marginHorizontal: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: size.tap, paddingHorizontal: space.l, borderRadius: radius.pill, borderWidth: size.border, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: font.bold, fontSize: type.body, color: c.ink },
  hero: { marginTop: space.m, padding: space.l },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, marginTop: space.s },
  heroStore: { flexDirection: 'row', alignItems: 'center', gap: space.m, flexShrink: 1 },
  heroName: { fontFamily: font.title, fontSize: type.hero, color: c.ink, flexShrink: 1 },
  heroPrice: { fontFamily: font.black, fontSize: type.priceBig, color: c.accent },
  heroSub: { fontFamily: font.text, fontSize: type.body, color: c.mute, marginTop: 4 },
  row: { marginBottom: space.s, overflow: 'hidden' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: 10 },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.title, fontSize: type.rowName + 1, color: c.ink },
  unit: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 3 },
  pr: { alignItems: 'flex-end' },
  price: { fontFamily: font.black, fontSize: type.price, color: c.ink },
  old: { fontFamily: font.text, fontSize: type.small, color: c.dim, textDecorationLine: 'line-through' },
  rowBottom: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s, paddingStart: 10, paddingEnd: 6,
    borderTopWidth: size.border, borderTopColor: c.line,
  },
  where: { flexDirection: 'row', alignItems: 'center', gap: space.s, flex: 1, minWidth: 0 },
  whereText: { fontFamily: font.bold, fontSize: type.small, color: c.mute, flexShrink: 1 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: size.tap, paddingHorizontal: space.m },
  addText: { fontFamily: font.bold, fontSize: type.body, color: c.accent },
  group: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginTop: space.l, marginBottom: space.s, marginHorizontal: space.xs },
  groupName: { fontFamily: font.title, fontSize: type.rowName + 2, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.s },
}));

export interface SearchProps {
  saved: Saved;
  search: SearchState;
  now: Date;
  offsetMin: number;
  /** Changes when the + button is pressed: focus the field. */
  focusKey: number;
  onAddQuery: (q: string) => void;
  /** Demo screenshots only: tell the screen the sample Walmart rows are not real. */
  demo?: boolean;
}

function ResultRow({ deal, query, onList, onAdd, showStore = true }: { deal: Deal; query: string; onList: boolean; onAdd: () => void; showStore?: boolean }) {
  const s = useS();
  const c = useTheme();
  const p = priceText(deal);
  const store = deal.item.merchant.trim();
  const unit = unitText(deal, query);
  const size1 = sizeText(deal);
  const old = deal.price.original !== null && deal.price.price !== null && deal.price.original > deal.price.price ? deal.price.original : null;
  const ad = isAdDeal(deal);
  const name = shortName(deal.item.name) || displayItem(query);
  return (
    <Card style={s.row}>
      <View style={s.rowTop} accessible accessibilityLabel={t.search.rowLabel(name, store, p.main)}>
        <Photo uri={deal.item.imageUrl} width={size.tileSmall} height={size.tileSmall} round={radius.tile} />
        <View style={s.mid}>
          <Text style={s.name} numberOfLines={2}>{name}</Text>
          {unit ? <Text style={s.unit} numberOfLines={1}>{unit}</Text> : null}
        </View>
        <View style={s.pr}>
          <Text style={s.price}>{p.main}</Text>
          {old !== null ? <Text style={s.old}>{`$${old.toFixed(2)}`}</Text> : p.sub ? <Text style={s.unit}>{p.sub}</Text> : null}
          {ad ? <SalePill label={deal.ends.label ? t.search.saleEnds(deal.ends.label) : t.search.sale} /> : null}
        </View>
      </View>
      <View style={s.rowBottom}>
        <View style={s.where}>
          {showStore ? <StoreBadge name={store} dia={size.badgeSmall} fontSize={type.small} /> : null}
          <Text style={s.whereText} numberOfLines={1}>{[showStore ? store : null, size1].filter(Boolean).join(' · ')}</Text>
        </View>
        <Pressable
          style={s.add}
          onPress={onList ? undefined : onAdd}
          disabled={onList}
          accessibilityRole="button"
          accessibilityLabel={onList ? t.search.onList : t.search.addLabel(displayItem(query), store)}
        >
          <Icon name={onList ? 'check' : 'plus'} size={size.iconSmall} tint={c.accent} stroke={2.4} />
          <Text style={s.addText}>{onList ? t.search.onList : t.search.addToList}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

export function SearchScreen({ saved, search, now, offsetMin, focusKey, onAddQuery, demo }: SearchProps) {
  const s = useS();
  const c = useTheme();
  const bottom = useListBottom();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  // Walmart and Target are always searched, so they always count (plus the pages of the stores the user picked).
  const storeNames = [...saved.stores.map((x) => x.name), ...search.stores.map((x) => x.merchant)];

  useEffect(() => {
    if (focusKey === 0) return;
    const id = setTimeout(() => ref.current?.focus(), 150);
    return () => clearTimeout(id);
  }, [focusKey]);
  // When a search comes from elsewhere (demo link, a chip), show its words in the field.
  useEffect(() => {
    if (search.query) setText(search.query);
  }, [search.query]);

  const go = (raw: string) => {
    setText(raw);
    search.submit(raw);
    ref.current?.blur();
  };

  const result = search.status === 'done' ? buildSearch({ query: search.query, items: search.items, storeNames, now, offsetMin }) : null;
  const ads = saved.stores.filter((x) => !PAGE_STORES.some((p) => p.aliases.includes(x.key))).length;
  const wm = search.walmart;
  const nowMs = Date.now();
  const both = !!search.flipp.error && search.pending === 0 && search.stores.every((x) => x.items.length === 0);
  const missing = search.stores.filter((x) => x.items.length === 0 && x.status !== 'ok').map((x) => x.merchant);
  const olds = search.stores.filter((x) => x.stale && x.at && x.id !== 'walmart');

  let body;
  if (search.status === 'loading') {
    body = (
      <View style={{ marginTop: space.m }}>
        <Skeleton height={104} />
        <View style={{ height: space.m }} />
        <Skeleton height={118} />
        <Skeleton height={118} />
        <Skeleton height={118} />
      </View>
    );
  } else if (search.status === 'idle' || !result) {
    const quick = t.search.quickItems;
    body = (
      <>
        {search.recents.length > 0 ? (
          <>
            <Text style={s.k}>{t.search.recent}</Text>
            <View style={s.chips}>
              {search.recents.map((q) => (
                <Pressable key={q} style={s.chip} accessibilityRole="button" accessibilityLabel={`${t.search.go} ${q}`} onPress={() => go(q)}>
                  <Text style={s.chipText}>{q}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <Text style={s.k}>{t.search.quick}</Text>
        <View style={s.chips}>
          {quick.map((q) => (
            <Pressable key={q} style={s.chip} accessibilityRole="button" accessibilityLabel={`${t.search.go} ${q}`} onPress={() => go(q)}>
              <Text style={s.chipText}>{q}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[s.note, { fontSize: type.body, marginTop: space.xl }]}>{t.search.idleBody}</Text>
      </>
    );
  } else if (both) {
    body = (
      <View style={{ marginTop: space.m }}>
        <StateCard
          icon="alert"
          title={t.search.errorTitle}
          body={t.search.errorBody}
          action={
            <View style={{ alignSelf: 'stretch' }}>
              <Button label={t.common.retry} onPress={() => search.submit(search.query, { force: true })} />
            </View>
          }
        />
      </View>
    );
  } else if (result.top.length === 0) {
    body = (
      <View style={{ marginTop: space.m }}>
        <StateCard
          icon="search"
          title={t.search.emptyTitle(search.query)}
          body={t.search.searched(t.search.walmartState(wm ? wm.status : null, wm && wm.status !== 'ok' ? ageLabel(wm.checkedAt, nowMs) : null), ads)}
        />
      </View>
    );
  } else {
    const hero = result.top[0];
    const hp = priceText(hero);
    const hs = hero.item.merchant.trim();
    const onList = saved.items.includes(search.query);
    const addQ = () => onAddQuery(search.query);
    body = (
      <>
        <Card style={s.hero} hot>
          <Text style={[s.k, { marginTop: 0, marginHorizontal: 0, marginBottom: 0 }]}>{t.search.cheapest}</Text>
          <View style={s.heroRow} accessible accessibilityLabel={t.search.cheapestLabel(hs, hp.main)}>
            <View style={s.heroStore}>
              <StoreBadge name={hs} dia={size.badgeRow + 8} fontSize={type.body} />
              <Text style={s.heroName} numberOfLines={1}>{hs}</Text>
            </View>
            <Text style={s.heroPrice}>{hp.main}</Text>
          </View>
          {unitText(hero, search.query) ? <Text style={s.heroSub}>{unitText(hero, search.query)}</Text> : null}
        </Card>
        {demo && wm ? <Text style={s.note}>{t.search.demoNote}</Text> : null}
        {wm?.stale && wm.at ? <Text style={s.note}>{t.search.walmartOld(ageLabel(wm.at, nowMs))}</Text> : null}
        {olds.map((x) => (x.at ? <Text key={x.id} style={s.note}>{t.search.storeOld(x.merchant, ageLabel(x.at, nowMs))}</Text> : null))}
        {missing.length > 0 ? <Text style={s.note}>{t.search.storesMissing(missing)}</Text> : null}
        {search.pending > 0 ? <Text style={s.note}>{t.search.stillChecking(search.pending)}</Text> : null}
        {search.flipp.stale && search.flipp.at ? <Text style={s.note}>{t.search.adsOld(ageLabel(search.flipp.at, nowMs))}</Text> : null}
        <SectionHeader title={t.search.top} right={t.search.topSub(result.comparedBy)} />
        {result.top.map((d, i) => (
          <ResultRow key={`${d.item.merchant}-${d.item.id ?? i}-${i}`} deal={d} query={search.query} onList={onList} onAdd={addQ} />
        ))}
        {result.more.length > 0 ? (
          <>
            <SectionHeader title={t.search.more} />
            {result.more.map((g) => (
              <View key={g.store}>
                <View style={s.group}>
                  <StoreBadge name={g.store} dia={size.badgeRow} fontSize={type.small} />
                  <Text style={s.groupName}>{g.store}</Text>
                </View>
                {g.deals.map((d, i) => (
                  <ResultRow key={`${g.store}-${d.item.id ?? i}-${i}`} deal={d} query={search.query} onList={onList} onAdd={addQ} showStore={false} />
                ))}
              </View>
            ))}
          </>
        ) : null}
      </>
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScreenHeader title={t.search.title} sub={t.search.sub} right={<ZipPill zip={saved.zip ?? ''} label={t.a11y.zip(saved.zip ?? '')} />} />
        <View style={[s.field, focused && s.fieldOn]}>
          <Icon name="search" size={size.icon} tint={c.mute} />
          <TextInput
            ref={ref}
            style={s.input}
            value={text}
            onChangeText={setText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t.search.hint}
            placeholderTextColor={c.dim}
            accessibilityLabel={t.search.label}
            returnKeyType="search"
            onSubmitEditing={() => go(text)}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={40}
          />
          {text ? (
            <IconButton
              icon="close"
              label={t.search.clear}
              onPress={() => {
                setText('');
                search.clear();
                ref.current?.focus();
              }}
            />
          ) : null}
        </View>
        <ScrollView
          contentContainerStyle={{ paddingBottom: bottom }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          refreshControl={search.status === 'done' ? <RefreshControl refreshing={false} onRefresh={() => search.submit(search.query, { force: true })} /> : undefined}
        >
          {body}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
