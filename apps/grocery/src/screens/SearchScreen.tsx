import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text, TextInput, TextInputRef, useLargeText } from '../ui/Text';
import { t } from '../i18n/en';
import { ageLabel } from '../logic/cacheRules';
import { Deal } from '../logic/compare';
import { buildSearch } from '../logic/search';
import { storeKey } from '../logic/flipp';
import { displayItem, Saved } from '../state/storage';
import type { SearchState } from '../state/useSearch';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, radius, size, space, type } from '../theme/tokens';
import { IconButton, Photo, ScreenHeader, StateCard, StoreBadge, ZipPill, Button } from '../ui/Bits';
import { DealSheet } from '../ui/DealSheet';
import { AllDealsView } from './AllDealsView';
import { Icon } from '../ui/Icon';
import { countWordFor, dealName, niceUnit, priceText, sizeText } from '../ui/format';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  field: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.field, marginTop: space.s, paddingStart: space.m,
    borderRadius: radius.chip, borderWidth: size.hair, borderColor: c.line, backgroundColor: c.chip,
  },
  fieldOn: { borderColor: c.ink },
  input: { flex: 1, minHeight: size.field, fontFamily: font.text, fontSize: type.itemName, color: c.ink },
  k: { fontFamily: font.bold, fontSize: type.h2, letterSpacing: -0.3, color: c.ink, marginTop: space.xxl, marginBottom: space.m, marginHorizontal: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: size.tap - 4, paddingHorizontal: space.l, borderRadius: radius.pill, borderWidth: size.hair, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: font.medium, fontSize: type.body + 1, color: c.ink },
  win: { marginTop: space.m, borderRadius: radius.widget, backgroundColor: c.win, padding: space.xl, minHeight: size.winH, overflow: 'hidden' },
  winText: { width: '50%' },
  winK: { fontFamily: font.bold, fontSize: type.body, color: c.winSub },
  winPrice: { fontFamily: font.black, fontSize: type.winPrice, color: c.winInk, letterSpacing: -2, marginTop: space.s },
  winUnit: { fontFamily: font.bold, fontSize: type.itemName - 1, color: c.winSub, marginTop: 2 },
  winStore: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.l },
  winStoreText: { fontFamily: font.medium, fontSize: type.body + 1, color: c.winInk, flexShrink: 1 },
  winPhoto: {
    position: 'absolute', end: -6, top: space.xxl, width: size.winPhoto + 18, height: size.winPhoto, borderRadius: radius.photo,
    backgroundColor: c.photo, overflow: 'hidden', transform: [{ rotate: '4deg' }],
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s + 2, marginTop: space.s + 2 },
  tile: { width: '48.4%', minHeight: size.tileH, borderRadius: radius.photo, padding: space.m + 2, justifyContent: 'space-between' },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tileRank: { fontFamily: font.bold, fontSize: type.small, opacity: 0.6 },
  tilePrice: { fontFamily: font.black, fontSize: type.tilePrice, letterSpacing: -0.8, marginTop: space.m },
  tileSub: { fontFamily: font.medium, fontSize: type.small, opacity: 0.8, marginTop: 2 },
  actions: { flexDirection: 'row', gap: space.s + 2, marginTop: space.s + 2 },
  action: {
    flex: 1, minHeight: size.tap + 6, borderRadius: radius.button, backgroundColor: c.card, borderWidth: size.hair, borderColor: c.line,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space.m,
  },
  actionText: { fontFamily: font.bold, fontSize: type.body + 1, color: c.ink },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.m, marginHorizontal: space.xs },
  note: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginHorizontal: space.xs, marginTop: space.s, flexShrink: 1 },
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

export function SearchScreen({ saved, search, now, offsetMin, focusKey, onAddQuery, demo }: SearchProps) {
  const s = useS();
  const c = useTheme();
  const large = useLargeText();
  const bottom = useListBottom();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const ref = useRef<TextInputRef>(null);
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<Deal | null>(null);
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

  // A new search goes back to the main view.
  useEffect(() => {
    setShowAll(false);
    setOpen(null);
  }, [search.query]);
  // Android back closes the all-prices view before the app handles it (the newest listener runs first).
  useEffect(() => {
    if (!showAll) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (setShowAll(false), true));
    return () => sub.remove();
  }, [showAll]);

  const go = (raw: string) => {
    setText(raw);
    search.submit(raw);
    ref.current?.blur();
  };

  const result = search.status === 'done' ? buildSearch({ query: search.query, items: search.items, storeNames, now, offsetMin }) : null;
  const wm = search.walmart;
  const nowMs = Date.now();
  const both = !!search.flipp.error && search.pending === 0 && search.stores.every((x) => x.items.length === 0);
  // Say plainly what could not be read: left out, shown from earlier, or the weekly ads themselves.
  const missing = search.pending === 0 ? search.stores.filter((x) => x.items.length === 0 && x.status !== 'ok').map((x) => x.merchant) : [];
  // A store whose website failed can still have weekly-ad prices on screen.
  const inAds = (name: string) => search.items.some((i) => storeKey(i.merchant) === storeKey(name));
  const adOnly = missing.filter(inAds);
  const gone = missing.filter((m) => !inAds(m));
  const notes = [
    ...(search.flipp.error && !both ? [t.search.adsFailed] : []),
    ...(search.flipp.stale && search.flipp.at ? [t.search.adsOld(ageLabel(search.flipp.at, nowMs))] : []),
    ...search.stores.filter((x) => x.stale && x.at).map((x) => t.search.storeOld(x.merchant, ageLabel(x.at as number, nowMs))),
    ...(gone.length > 0 ? [t.search.storesMissing(gone)] : []),
    ...(adOnly.length > 0 ? [t.search.websiteMissing(adOnly)] : []),
  ];
  const notRead = notes.map((n) => (
    <Text key={n} style={s.note}>{n}</Text>
  ));

  let body;
  if (search.status === 'loading') {
    body = (
      <View style={{ marginTop: space.m }}>
        <Skeleton height={size.winH} />
        <View style={s.tiles}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: '48.4%' }}>
              <Skeleton height={size.tileH} />
            </View>
          ))}
        </View>
        <View style={s.status}>
          <ActivityIndicator size="small" color={c.mute} />
          <Text style={s.note}>{t.search.loadingAds}</Text>
        </View>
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
    const offline = search.flipp.error === 'offline';
    body = (
      <View style={{ marginTop: space.m }}>
        <StateCard
          icon="alert"
          title={offline ? t.fail.offline : t.search.errorTitle}
          body={offline ? t.search.errorBody : t.search.errorDownBody}
          action={
            <View style={{ alignSelf: 'stretch' }}>
              <Button label={t.common.retry} onPress={() => search.submit(search.query, { force: true })} />
            </View>
          }
        />
      </View>
    );
  } else if (result.top.length === 0 && search.pending > 0) {
    // The ads had nothing; the store pages are still answering.
    body = (
      <View style={{ marginTop: space.m }}>
        <Skeleton height={size.winH} />
        <View style={s.status}>
          <ActivityIndicator size="small" color={c.mute} />
          <Text style={s.note}>{t.search.checking(search.checking)}</Text>
        </View>
      </View>
    );
  } else if (result.top.length === 0) {
    body = (
      <View style={{ marginTop: space.m }}>
        <StateCard
          icon="search"
          title={t.search.emptyTitle(search.query)}
          body={notes.length ? notes.join(' ') : t.search.nothingTryName}
          action={
            notes.length ? (
              <View style={{ alignSelf: 'stretch' }}>
                <Button label={t.common.retry} onPress={() => search.submit(search.query, { force: true })} />
              </View>
            ) : undefined
          }
        />
      </View>
    );
  } else {
    const hero = result.top[0];
    const hp = priceText(hero);
    const hs = hero.item.merchant.trim();
    const hName = dealName(hero) || displayItem(search.query);
    const hUnit = niceUnit(hero, search.query);
    const hSize = sizeText(hero);
    const hEnds = hero.ends.label && hero.item.merchantId !== null ? hero.ends.label : null;
    const onList = saved.items.includes(search.query);
    body = (
      <>
        <Pressable
          style={s.win}
          onPress={() => setShowAll(true)}
          accessibilityRole="button"
          accessibilityLabel={t.search.winLabel(hName, hs, hp.main, result.ranked.length)}
        >
          <View style={large ? undefined : s.winText}>
            <Text style={s.winK}>{result.comparedBy === 'unit' && hero.unit ? t.search.cheapestPer(hero.unit.per === 'ct' ? countWordFor(search.query) : hero.unit.per) : t.search.lowestPrice}</Text>
            <Text style={s.winPrice} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={fontCap.big}>{hp.main}</Text>
            <Text style={s.winUnit} numberOfLines={2}>{[hSize, hUnit ?? hp.sub].filter(Boolean).join(' · ')}</Text>
            <View style={s.winStore}>
              <StoreBadge name={hs} dia={size.winLogo} fontSize={type.small} />
              <Text style={s.winStoreText} numberOfLines={2}>{[hs, hEnds].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          {large ? null : (
            <View style={s.winPhoto} pointerEvents="none">
              <Photo uri={hero.item.imageUrl} width="100%" height={size.winPhoto} round={0} />
            </View>
          )}
        </Pressable>
        {result.top.length > 1 ? (
          <View style={s.tiles}>
            {result.top.slice(1, 5).map((d, i) => {
              const [bg, ink] = c.tiles[i % c.tiles.length];
              const p = priceText(d);
              const store = d.item.merchant.trim();
              const name = dealName(d) || displayItem(search.query);
              const sub = [sizeText(d), niceUnit(d, search.query) ?? p.sub].filter(Boolean).join(' · ');
              return (
                <Pressable
                  key={`${store}-${d.item.id}-${i}`}
                  style={[s.tile, { backgroundColor: bg }]}
                  onPress={() => setOpen(d)}
                  accessibilityRole="button"
                  accessibilityLabel={t.search.tileLabel(i + 2, name, store, p.main)}
                >
                  <View style={s.tileTop}>
                    <StoreBadge name={store} dia={size.tileLogo} fontSize={type.small} />
                    <Text style={[s.tileRank, { color: ink }]}>{`#${i + 2}`}</Text>
                  </View>
                  <View>
                    <Text style={[s.tilePrice, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={fontCap.big}>{p.main}</Text>
                    <Text style={[s.tileSub, { color: ink }]} numberOfLines={large ? 2 : 1}>{sub || store}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <View style={s.actions}>
          <Pressable style={s.action} onPress={() => setShowAll(true)} accessibilityRole="button" accessibilityLabel={t.search.seeAll(result.ranked.length)}>
            <Text style={s.actionText}>{t.search.seeAll(result.ranked.length)}</Text>
            <Icon name="chevron" size={size.iconSmall - 2} tint={c.ink} stroke={2.2} />
          </Pressable>
          <Pressable
            style={s.action}
            onPress={onList ? undefined : () => onAddQuery(search.query)}
            disabled={onList}
            accessibilityRole="button"
            accessibilityLabel={onList ? t.search.onList : t.search.addLabel(displayItem(search.query), hs)}
          >
            <Icon name={onList ? 'check' : 'plus'} size={size.iconSmall} tint={onList ? c.accent : c.ink} stroke={2.4} />
            <Text style={[s.actionText, onList && { color: c.accent }]}>{onList ? t.search.onList : t.search.addToList}</Text>
          </Pressable>
        </View>
        {search.checking.length > 0 ? (
          <View style={s.status}>
            <ActivityIndicator size="small" color={c.mute} />
            <Text style={s.note}>{t.search.checking(search.checking)}</Text>
          </View>
        ) : null}
        {demo && wm ? <Text style={s.note}>{t.search.demoNote}</Text> : null}
        {notRead}
      </>
    );
  }

  const sheet = result ? (
    <DealSheet
      deal={open}
      best={result.top[0] ?? null}
      query={search.query}
      offsetMin={offsetMin}
      onList={saved.items.includes(search.query)}
      onAdd={() => onAddQuery(search.query)}
      onClose={() => setOpen(null)}
    />
  ) : null;

  if (showAll && result && result.ranked.length > 0) {
    return (
      <>
        <AllDealsView result={result} checking={search.checking} onBack={() => setShowAll(false)} onOpen={setOpen} />
        {sheet}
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
      {sheet}
    </Screen>
  );
}
