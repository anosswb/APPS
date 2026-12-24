import { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, View } from 'react-native';
import { Text, TextInput, useLargeText } from '../ui/Text';
import { t } from '../i18n/en';
import { ageLabel } from '../logic/cacheRules';
import { Deal, dealsFor } from '../logic/compare';
import type { FetchFail } from '../data/types';
import { FlippItem, storeKey } from '../logic/flipp';
import { formatMoney } from '../logic/price';
import { displayItem, Saved } from '../state/storage';
import type { DealsData } from '../state/useDeals';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, Photo, Pill, ScreenHeader, SectionHeader, StateCard } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { dealName, priceText, shortCondition } from '../ui/format';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';
import { useListBottom } from '../ui/TabBar';

const useS = themed((c) => ({
  search: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 52, marginTop: space.m, paddingStart: space.m,
    borderRadius: radius.chip, borderWidth: size.border, borderColor: c.line, backgroundColor: c.chip,
  },
  input: { flex: 1, minHeight: 52, fontFamily: font.text, fontSize: type.itemName, color: c.ink },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: 10, marginBottom: space.s },
  itemStack: { flexDirection: 'column', alignItems: 'flex-start', gap: space.s, padding: space.l },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.title, fontSize: type.rowName + 1, color: c.ink },
  where: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
  pr: { alignItems: 'flex-end' },
  price: { fontFamily: font.black, fontSize: type.price, color: c.ink },
  old: { fontFamily: font.text, fontSize: type.small, color: c.dim, textDecorationLine: 'line-through' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  tagText: { fontFamily: font.bold, fontSize: type.small, color: c.accent },
  note: { fontFamily: font.text, fontSize: type.small, color: c.dim, marginHorizontal: space.xs, marginTop: space.s },
}));

export interface DealRow {
  kind: 'sec' | 'deal';
  id: string;
  store: string;
  ends?: string;
  query?: string;
  deal?: Deal;
}

const PER_QUERY_STORE = 3;

/** Food deals at the chosen stores for some queries, grouped by store (stores in the order the user picked them). */
export function buildDealRows(queries: string[], results: Record<string, FlippItem[]>, storeNames: string[], now: Date, offsetMin: number): DealRow[] {
  const byStore = new Map<string, { query: string; deal: Deal }[]>();
  for (const name of storeNames) byStore.set(storeKey(name), []);
  for (const q of queries) {
    const all = dealsFor(results[q] ?? [], q, now, offsetMin);
    const used = new Map<string, number>();
    const sorted = [...all].sort((a, b) => (a.price.perUnit ?? Infinity) - (b.price.perUnit ?? Infinity));
    for (const d of sorted) {
      const k = storeKey(d.item.merchant);
      const list = byStore.get(k);
      if (!list) continue;
      const n = used.get(k) ?? 0;
      if (n >= PER_QUERY_STORE) continue;
      used.set(k, n + 1);
      list.push({ query: q, deal: d });
    }
  }
  const rows: DealRow[] = [];
  for (const name of storeNames) {
    const list = byStore.get(storeKey(name)) ?? [];
    if (list.length === 0) continue;
    const ends = list.map((x) => x.deal.ends.label).find(Boolean);
    rows.push({ kind: 'sec', id: `s-${name}`, store: name, ends });
    list.forEach((x, i) => rows.push({ kind: 'deal', id: `${name}-${x.query}-${x.deal.item.id ?? i}`, store: name, query: x.query, deal: x.deal }));
  }
  return rows;
}

export interface DealsProps {
  saved: Saved;
  deals: DealsData;
  now: Date;
  offsetMin: number;
  onAddQuery: (q: string) => void;
  onOpenItem: (q: string) => void;
  onGear: () => void;
}

export function DealsScreen({ saved, deals, now, offsetMin, onAddQuery, onOpenItem }: DealsProps) {
  const s = useS();
  const c = useTheme();
  const large = useLargeText();
  const bottom = useListBottom();
  const [text, setText] = useState('');
  const q = text.trim().toLowerCase();
  const [found, setFound] = useState<{ q: string; items: FlippItem[]; error: FetchFail | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const storeNames = saved.stores.map((x) => x.name);

  useEffect(() => {
    if (q.length < 2) {
      setFound(null);
      setBusy(false);
      return;
    }
    let alive = true;
    setBusy(true);
    const id = setTimeout(() => {
      deals.search(q).then((r) => {
        if (!alive) return;
        setFound({ q, items: r.items, error: r.error });
        setBusy(false);
      });
    }, 450);
    return () => {
      alive = false;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, deals.search, attempt]);

  const rows = useMemo(() => {
    if (q.length >= 2) return found && found.q === q ? buildDealRows([q], { [q]: found.items }, storeNames, now, offsetMin) : [];
    return buildDealRows(saved.items, deals.results, storeNames, now, offsetMin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, found, saved.items, deals.results, saved.stores, now, offsetMin]);
  const count = rows.filter((r) => r.kind === 'deal').length;

  const loading = q.length >= 2 ? busy || !found || found.q !== q : deals.status === 'loading';
  const listError = q.length >= 2 ? !!found && found.q === q && !!found.error && count === 0 : deals.status === 'error';
  const errorKind = q.length >= 2 ? found?.error : deals.error;

  const renderItem = ({ item }: { item: DealRow }) => {
    if (item.kind === 'sec') return <SectionHeader title={item.store} right={item.ends} />;
    const d = item.deal!;
    const query = item.query!;
    const onList = saved.items.includes(query);
    const p = priceText(d);
    const old = d.price.original !== null && d.price.price !== null && d.price.original > d.price.price ? d.price.original : null;
    return (
      <Pressable
        onPress={() => (onList ? onOpenItem(query) : onAddQuery(query))}
        accessibilityRole="button"
        accessibilityLabel={onList ? `${d.item.name || displayItem(query)}, ${p.main}, ${t.deals.onList}` : t.deals.addLabel(displayItem(query))}
      >
        <Card style={[s.item, large && s.itemStack]}>
          {large ? null : <Photo uri={d.item.imageUrl} width={size.tileSmall} height={size.tileSmall} round={radius.tile} />}
          <View style={large ? undefined : s.mid}>
            <Text style={s.name} numberOfLines={2}>{dealName(d) || displayItem(query)}</Text>
            <Text style={s.where} numberOfLines={large ? 3 : 1}>{[displayItem(query), ...d.price.conditions.map(shortCondition)].join(' · ')}</Text>
            {onList ? (
              <View style={s.tag}>
                <Icon name="check" size={14} tint={c.accent} stroke={2.4} />
                <Text style={s.tagText}>{t.deals.onList}</Text>
              </View>
            ) : (
              <View style={s.tag}>
                <Icon name="plus" size={14} tint={c.accent} stroke={2.4} />
                <Text style={s.tagText}>{t.common.add}</Text>
              </View>
            )}
          </View>
          <View style={large ? undefined : s.pr}>
            <Text style={s.price}>{p.main}</Text>
            {old !== null ? <Text style={s.old}>{formatMoney(old)}</Text> : null}
            <Pill label={d.ends.label.toUpperCase()} hot={d.ends.today} />
          </View>
        </Card>
      </Pressable>
    );
  };

  const empty = loading ? (
    <>
      <Skeleton height={78} />
      <Skeleton height={78} />
      <Skeleton height={78} />
    </>
  ) : listError ? (
    <StateCard
      icon="alert"
      title={errorKind === 'offline' ? t.fail.offline : t.home.errorTitle}
      body={errorKind === 'offline' ? t.home.errorBody : t.home.errorDownBody}
      action={
        <View style={{ alignSelf: 'stretch' }}>
          <Button label={t.common.retry} onPress={q.length >= 2 ? () => setAttempt((n) => n + 1) : deals.refresh} />
        </View>
      }
    />
  ) : (
    <StateCard icon="tag" title={t.deals.emptyTitle} body={q.length >= 2 ? t.deals.emptySearch(text.trim()) : t.deals.empty} />
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScreenHeader title={t.deals.title} sub={loading || listError ? undefined : t.deals.sub(count)} />
      <View style={s.search}>
        <Icon name="search" size={size.icon - 2} tint={c.mute} />
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          placeholder={t.deals.searchHint}
          placeholderTextColor={c.dim}
          accessibilityLabel={t.deals.searchLabel}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={40}
        />
        {text ? <IconButton icon="close" label={t.deals.clear} onPress={() => setText('')} /> : null}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        renderItem={renderItem}
        ListEmptyComponent={empty}
        ListFooterComponent={
          rows.length ? (
            <>
              <Text style={s.note}>{t.deals.tapToAdd}</Text>
              {q.length < 2 && deals.failed.length > 0 ? <Text style={s.note}>{t.home.partial}</Text> : null}
              {q.length < 2 && deals.staleAt ? <Text style={s.note}>{t.search.adsOld(ageLabel(deals.staleAt, Date.now()))}</Text> : null}
            </>
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: bottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
      />
      </KeyboardAvoidingView>
    </Screen>
  );
}
