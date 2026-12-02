import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchFlyers } from '../data/flipp';
import { WALMART_NAME } from '../data/walmart';
import { t } from '../i18n/en';
import { groceryStores, Store } from '../logic/flipp';
import { endsInfo } from '../logic/price';
import { makeStore, MAX_STORES, SavedStore, toggleStore, validZip } from '../state/storage';
import { themed, useTheme } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, ScreenHeader, StateCard, StoreBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';

const useS = themed((c) => ({
  flex: { flex: 1 },
  zipWrap: { flex: 1, gap: space.xxl, paddingTop: space.xxl },
  zipInput: {
    minHeight: 84, borderRadius: radius.card, borderWidth: size.border, borderColor: c.line, backgroundColor: c.card,
    textAlign: 'center', fontFamily: font.black, fontSize: type.input + 14, color: c.ink, letterSpacing: 8,
  },
  zipBad: { fontFamily: font.text, fontSize: type.body, color: c.mute, textAlign: 'center' },
  count: { fontFamily: font.bold, fontSize: type.small, color: c.mute },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m, marginBottom: space.s, minHeight: size.tap + 16 },
  rowOn: { borderColor: c.accent },
  mid: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.title, fontSize: type.itemName, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.small, color: c.mute, marginTop: 2 },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: size.border, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: c.lime, borderColor: c.lime },
  foot: { paddingTop: space.m, gap: space.s },
  max: { fontFamily: font.text, fontSize: type.small, color: c.mute, textAlign: 'center' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
}));

export interface SetupProps {
  /** first: new user. zip: changing the ZIP. stores: add or remove stores (ZIP stays). */
  mode: 'first' | 'zip' | 'stores';
  initialZip: string | null;
  initialStores: SavedStore[];
  onFinish: (zip: string, stores: SavedStore[]) => void;
  onCancel?: () => void;
}

export function SetupScreen({ mode, initialZip, initialStores, onFinish, onCancel }: SetupProps) {
  const s = useS();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [zip, setZip] = useState(initialZip ?? '');
  const [step, setStep] = useState<'zip' | 'stores'>(mode === 'stores' && initialZip ? 'stores' : 'zip');
  const [picked, setPicked] = useState<SavedStore[]>(initialStores);
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; stores: Store[] }>({ status: 'loading', stores: [] });
  const [full, setFull] = useState(false);
  const [tried, setTried] = useState(false);
  const now = useMemo(() => new Date(), []);

  const load = useCallback(
    (force?: boolean) => {
      setState({ status: 'loading', stores: [] });
      fetchFlyers(zip, { force }).then((r) => {
        if (!r.ok) return setState({ status: 'error', stores: [] });
        const live = groceryStores(r.data).filter((st) => !endsInfo(st.validTo, now).ended);
        setState({ status: 'ready', stores: live });
        // Changing the ZIP keeps the stores that also exist at the new ZIP.
        if (mode === 'zip') setPicked((p) => p.filter((x) => x.key === 'walmart' || live.some((st) => st.key === x.key)));
      });
    },
    [zip, mode, now],
  );

  useEffect(() => {
    if (step === 'stores') load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const ok = validZip(zip);
  const toggle = (name: string) => {
    const next = toggleStore(picked, makeStore(name));
    setFull(next === picked && !picked.some((x) => x.key === makeStore(name).key));
    setPicked(next);
  };

  if (step === 'zip') {
    return (
      <Screen bottom>
        <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.headRow}>
            {onCancel ? <IconButton icon="back" label={t.a11y.back} onPress={onCancel} /> : null}
            <View style={s.flex}>
              <ScreenHeader title={t.setup.zipTitle} />
            </View>
          </View>
          <View style={s.zipWrap}>
            <Text style={s.note}>{t.setup.zipBody}</Text>
            <TextInput
              style={s.zipInput}
              value={zip}
              onChangeText={(v) => {
                setZip(v.replace(/\D/g, '').slice(0, 5));
                setTried(false);
              }}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={5}
              placeholder="00000"
              placeholderTextColor={c.dim}
              accessibilityLabel={t.setup.zipHint}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={() => (ok ? setStep('stores') : setTried(true))}
            />
            {tried && !ok ? <Text style={s.zipBad}>{t.setup.zipBad}</Text> : null}
            <View style={{ flex: 1 }} />
            <Button label={t.setup.zipButton} onPress={() => (ok ? setStep('stores') : setTried(true))} disabled={!ok} />
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  const hasWalmart = picked.some((x) => x.key === 'walmart');
  return (
    <Screen bottom>
      <View style={s.headRow}>
        <IconButton icon="back" label={t.a11y.back} onPress={() => (mode === 'stores' && onCancel ? onCancel() : setStep('zip'))} />
        <View style={s.flex}>
          <ScreenHeader title={t.setup.storesTitle} sub={`${t.common.zipLabel(zip)} · ${t.setup.storesCount(picked.length, MAX_STORES)}`} />
        </View>
      </View>
      <ScrollView style={s.flex} contentContainerStyle={{ paddingTop: space.m, paddingBottom: space.l }} showsVerticalScrollIndicator={false}>
        <Text style={[s.note, { marginBottom: space.m, marginTop: 0 }]}>{t.setup.storesBody(MAX_STORES)}</Text>
        {state.status === 'loading' ? (
          <>
            <Skeleton height={72} />
            <Skeleton height={72} />
            <Skeleton height={72} />
            <Text style={[s.note, { textAlign: 'center' }]}>{t.setup.storesLoading}</Text>
          </>
        ) : state.status === 'error' ? (
          <StateCard icon="alert" title={t.fail.offline} body={t.setup.storesError} action={<Button label={t.common.retry} onPress={() => load(true)} />} />
        ) : (
          <>
            {state.stores.length === 0 ? <StateCard icon="alert" title={t.setup.storesNone} body="" /> : null}
            {state.stores.map((st) => {
              const on = picked.some((x) => x.key === st.key);
              const ends = endsInfo(st.validTo, now).label;
              return (
                <Pressable
                  key={st.key}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={t.a11y.storePicked(st.name, on)}
                  onPress={() => toggle(st.name)}
                >
                  <Card style={[s.row, on && s.rowOn]}>
                    <StoreBadge name={st.name} dia={size.badgeRow} on={on} fontSize={type.small} />
                    <View style={s.mid}>
                      <Text style={s.name} numberOfLines={1}>{st.name}</Text>
                      <Text style={s.note}>{ends ? t.setup.adNote(ends) : t.setup.adNoAd}</Text>
                    </View>
                    <View style={[s.tick, on && s.tickOn]}>{on ? <Icon name="check" size={18} tint={c.limeInk} stroke={2.6} /> : null}</View>
                  </Card>
                </Pressable>
              );
            })}
            {state.stores.some((x) => x.key === 'walmart') ? null : (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: hasWalmart }}
                accessibilityLabel={t.a11y.storePicked(WALMART_NAME, hasWalmart)}
                onPress={() => toggle(WALMART_NAME)}
              >
                <Card style={[s.row, hasWalmart && s.rowOn]}>
                  <StoreBadge name={WALMART_NAME} dia={size.badgeRow} on={hasWalmart} fontSize={type.small} />
                  <View style={s.mid}>
                    <Text style={s.name}>{t.setup.walmartName}</Text>
                    <Text style={s.note}>{t.setup.walmartNote}</Text>
                  </View>
                  <View style={[s.tick, hasWalmart && s.tickOn]}>{hasWalmart ? <Icon name="check" size={18} tint={c.limeInk} stroke={2.6} /> : null}</View>
                </Card>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom ? 0 : space.m }]}>
        {full ? <Text style={s.max}>{t.setup.storesMax(MAX_STORES)}</Text> : null}
        <Button label={mode === 'first' ? t.setup.start : t.setup.finish} onPress={() => onFinish(zip, picked)} disabled={picked.length === 0 || state.status !== 'ready'} />
      </View>
    </Screen>
  );
}
