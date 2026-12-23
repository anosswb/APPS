import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { t } from './src/i18n/en';
import { compareList } from './src/logic/compare';
import { deviceOffset } from './src/logic/price';
import { appNow } from './src/state/sim';
import { DealsScreen } from './src/screens/DealsScreen';
import { GuideScreen } from './src/screens/GuideScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { ItemScreen } from './src/screens/ItemScreen';
import { SetupScreen } from './src/screens/SetupScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { StoresScreen } from './src/screens/StoresScreen';
import { addItem, displayItem, removeItem, SavedStore } from './src/state/storage';
import { useDeals } from './src/state/useDeals';
import { useSearch } from './src/state/useSearch';
import { PageReaderHost } from './src/data/pageReader';
import { readerPlan } from './src/logic/pages';
import { StoreCheckScreen } from './src/screens/StoreCheckScreen';
import { useSaved } from './src/state/useSaved';
import { resolvePalette, ThemeProvider } from './src/theme/theme';
import { dark, light } from './src/theme/tokens';
import { AddSheet } from './src/ui/AddSheet';
import { ConfirmSheet } from './src/ui/ConfirmSheet';
import { soft } from './src/ui/haptics';
import { Tab, TabBar } from './src/ui/TabBar';
import { useKeyboardOpen } from './src/ui/useKeyboard';

SplashScreen.preventAutoHideAsync().catch((e) => console.warn(`[splash] ${String(e)}`));

/* eslint-disable @typescript-eslint/no-require-imports */
const FONTS = {
  Geist_400Regular: require('@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf'),
  Geist_500Medium: require('@expo-google-fonts/geist/500Medium/Geist_500Medium.ttf'),
  Geist_600SemiBold: require('@expo-google-fonts/geist/600SemiBold/Geist_600SemiBold.ttf'),
  Geist_700Bold: require('@expo-google-fonts/geist/700Bold/Geist_700Bold.ttf'),
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONTS);
  const { saved, ready, update, demo } = useSaved();
  const system = useColorScheme();
  const palette = resolvePalette(saved.look, system, { dark, light });

  // The window behind the screens (seen while the keyboard or a sheet moves) follows light and dark too.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.bg).catch((e) => console.warn(`[system ui] ${String(e)}`));
  }, [palette.bg]);

  useEffect(() => {
    if (fontError) console.warn(`[fonts] ${String(fontError)}`);
  }, [fontError]);
  useEffect(() => {
    if ((fontsLoaded || fontError) && ready) SplashScreen.hideAsync().catch((e) => console.warn(`[splash] ${String(e)}`));
  }, [fontsLoaded, fontError, ready]);

  if (!(fontsLoaded || fontError) || !ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider palette={palette}>
        <StatusBar style={palette.mode === 'dark' ? 'light' : 'dark'} />
        <Shell saved={saved} update={update} demo={demo} />
        <PageReaderHost />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

type Overlay = { kind: 'item'; q: string } | { kind: 'settings' } | { kind: 'storecheck' } | { kind: 'setup'; mode: 'zip' | 'stores' } | null;

function Shell({ saved, update, demo }: { saved: ReturnType<typeof useSaved>['saved']; update: ReturnType<typeof useSaved>['update']; demo: ReturnType<typeof useSaved>['demo'] }) {
  const [tab, setTab] = useState<Tab>(demo ? (demo.screen === 'deals' || demo.screen === 'stores' || demo.screen === 'search' ? demo.screen : 'compare') : 'search');
  const [overlay, setOverlay] = useState<Overlay>(
    demo?.screen === 'item' ? { kind: 'item', q: demo.query ?? 'eggs' } : demo?.screen === 'settings' ? { kind: 'settings' } : demo?.screen === 'storecheck' ? { kind: 'storecheck' } : null,
  );
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const keyboardOpen = useKeyboardOpen();
  const [storeFilter, setStoreFilter] = useState<string | null>(null);
  const [searchFocus, setSearchFocus] = useState(0);

  const setupDone = saved.zip !== null && saved.stores.length > 0;
  const hasWalmart = saved.stores.some((s) => s.key === 'walmart');
  const deals = useDeals({ zip: saved.zip, queries: saved.items, hasWalmart, enabled: setupDone });
  // Search reads Walmart and Target always and the other store pages the user picked (Anass, 2 Dec 2026).
  const plan = useMemo(() => readerPlan(saved.stores), [saved.stores]);
  const search = useSearch({ zip: saved.zip, plan, demo: !!demo });
  const demoSearch = useRef(false);
  useEffect(() => {
    // Demo screenshots: `?demo&screen=search&q=eggs` runs the search once.
    if (demo?.screen === 'search' && setupDone && !demoSearch.current) {
      demoSearch.current = true;
      search.submit(demo.query ?? 'eggs');
    }
  }, [demo, setupDone, search]);
  const now = useMemo(() => appNow(), [deals.results]); // eslint-disable-line react-hooks/exhaustive-deps
  const offsetMin = deviceOffset(now);
  const comparison = useMemo(
    () => compareList({ queries: saved.items, results: deals.results, stores: saved.stores, now, offsetMin }),
    [saved.items, saved.stores, deals.results, now, offsetMin],
  );

  const addQuery = useCallback(
    (q: string) => {
      soft();
      update((s) => ({ ...s, items: addItem(s.items, q) }));
    },
    [update],
  );
  const removeQuery = useCallback(
    (q: string) => {
      soft();
      update((s) => ({ ...s, items: removeItem(s.items, q) }));
      setConfirm(null);
      setOverlay((o) => (o?.kind === 'item' && o.q === q ? null : o));
    },
    [update],
  );

  // Android back: close the top layer first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (adding) return setAdding(false), true;
      if (confirm) return setConfirm(null), true;
      if (overlay) return setOverlay(null), true;
      if (tab !== 'search') return setTab('search'), true;
      return false;
    });
    return () => sub.remove();
  }, [adding, confirm, overlay, tab]);

  if (!saved.guideSeen) return <GuideScreen onDone={() => update((s) => ({ ...s, guideSeen: true }))} />;

  const finishSetup = (zip: string, stores: SavedStore[]) => {
    update((s) => ({ ...s, zip, stores }));
    setOverlay(null);
  };

  if (!setupDone) return <SetupScreen mode="first" initialZip={saved.zip} initialStores={saved.stores} onFinish={finishSetup} />;
  if (overlay?.kind === 'setup') {
    return (
      <SetupScreen
        key={overlay.mode}
        mode={overlay.mode}
        initialZip={saved.zip}
        initialStores={saved.stores}
        onFinish={finishSetup}
        onCancel={() => setOverlay(null)}
      />
    );
  }

  const openItem = (q: string) => setOverlay({ kind: 'item', q });
  const openZip = () => {
    setOverlay(null);
    setTab('stores');
  };

  let screen;
  if (overlay?.kind === 'settings') {
    screen = <SettingsScreen look={saved.look} walmart={deals.walmart} onLook={(look) => update((s) => ({ ...s, look }))} onStoreCheck={() => setOverlay({ kind: 'storecheck' })} onBack={() => setOverlay(null)} />;
  } else if (overlay?.kind === 'storecheck') {
    screen = <StoreCheckScreen onBack={() => setOverlay({ kind: 'settings' })} />;
  } else if (overlay?.kind === 'item') {
    screen = (
      <ItemScreen
        query={overlay.q}
        saved={saved}
        result={comparison.items.find((i) => i.query === overlay.q)}
        deals={deals}
        offsetMin={offsetMin}
        onBack={() => setOverlay(null)}
        onRemoveAsk={() => setConfirm(overlay.q)}
        onZip={openZip}
      />
    );
  } else if (tab === 'search') {
    screen = <SearchScreen saved={saved} search={search} now={now} offsetMin={offsetMin} focusKey={searchFocus} onAddQuery={addQuery} demo={!!demo} />;
  } else if (tab === 'compare') {
    screen = (
      <HomeScreen
        saved={saved}
        deals={deals}
        comparison={comparison}
        now={now}
        offsetMin={offsetMin}
        onOpenItem={openItem}
        onRemoveAsk={setConfirm}
        onAdd={() => setAdding(true)}
        onZip={openZip}
        storeFilter={saved.stores.some((x) => x.key === storeFilter) ? storeFilter : null}
        onStoreFilter={setStoreFilter}
      />
    );
  } else if (tab === 'deals') {
    screen = <DealsScreen saved={saved} deals={deals} now={now} offsetMin={offsetMin} onAddQuery={addQuery} onOpenItem={openItem} onGear={() => setOverlay({ kind: 'settings' })} />;
  } else {
    screen = (
      <StoresScreen
        saved={saved}
        deals={deals}
        comparison={comparison}
        now={now}
        offsetMin={offsetMin}
        onRemoveStore={(key) => {
          soft();
          update((s) => ({ ...s, stores: s.stores.filter((x) => x.key !== key) }));
        }}
        onAddStore={() => setOverlay({ kind: 'setup', mode: 'stores' })}
        onChangeZip={() => setOverlay({ kind: 'setup', mode: 'zip' })}
        onGear={() => setOverlay({ kind: 'settings' })}
      />
    );
  }

  const full = overlay?.kind === 'settings' || overlay?.kind === 'storecheck';
  return (
    <>
      {screen}
      {full || keyboardOpen ? null : <TabBar
          tab={tab}
          onTab={(next) => {
            setOverlay(null);
            setTab(next);
          }}
          onAdd={() => {
            // The lime + opens Search with the field ready to type.
            setOverlay(null);
            setTab('search');
            setSearchFocus((n) => n + 1);
          }}
        />}
      <AddSheet visible={adding} items={saved.items} onAdd={addQuery} onClose={() => setAdding(false)} />
      <ConfirmSheet title={confirm ? displayItem(confirm) : null} body={t.home.removeAsk} onConfirm={() => confirm && removeQuery(confirm)} onCancel={() => setConfirm(null)} />
    </>
  );
}
