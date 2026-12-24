/**
 * Shift app. World "Daybreak" (docs/world.md): the sky for Today, the ring on My day. One job per tab.
 * The rules live in src/core (tested). Everything is saved on the phone only.
 */
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { todayKey } from './src/core/dates';
import { t } from './src/i18n/en';
import { Calendar } from './src/screens/Calendar';
import { MyDay } from './src/screens/MyDay';
import { Pay } from './src/screens/Pay';
import { Settings } from './src/screens/Settings';
import { Today } from './src/screens/Today';
import { DaySheet } from './src/sheets/DaySheet';
import { PatternSheet } from './src/sheets/PatternSheet';
import { tick } from './src/feel';
import { Rise } from './src/ui/Motion';
import { Toast } from './src/ui/Toast';
import { Quiz, Result } from './src/screens/Onboarding';
import { Paywall } from './src/screens/Paywall';
import { Welcome } from './src/screens/Welcome';
import { PURCHASES_LIVE, SHOWS_PLUS } from './src/money/plus';
import { entitled } from './src/money/purchases';
import { schedule } from './src/notify';
import { load, save, Saved } from './src/store';
import { updateWidget } from './src/widget/sync';
import { font, size, space, themes, type, fontLimit } from './src/theme/tokens';
import { ThemeProvider } from './src/theme/useTheme';
import { Icon, IconName } from './src/ui/Icon';
import { Text } from './src/ui/Text';

type Tab = 'today' | 'calendar' | 'myDay' | 'pay';
const TABS: [Tab, IconName][] = [['today', 'home'], ['calendar', 'calendar'], ['myDay', 'day'], ['pay', 'pay']];

function Shell() {
  const insets = useSafeAreaInsets();
  const phone = useColorScheme();
  const [data, setData] = useState<Saved | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [stage, setStage] = useState<'welcome' | 'quiz' | 'result' | 'paywall'>('welcome');
  const [showPlus, setShowPlus] = useState(false);
  const [settings, setSettings] = useState(false);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [pattern, setPattern] = useState(false);
  const [toast, setToast] = useState<{ say: string; before: Saved } | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => { load().then(setData); }, []);
  // The sky and "today" follow the clock: refresh every minute and when the app comes back to the front.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setNow(new Date()); });
    return () => { clearInterval(id); sub.remove(); };
  }, []);

  // A subscription can start or end outside the app: ask the store at start and once a day.
  const loaded = data !== null;
  const day = todayKey(now);
  useEffect(() => {
    if (!PURCHASES_LIVE || !loaded) return;
    entitled().then((on) => {
      if (on === null) return;
      setData((d) => {
        if (!d || d.plus === on) return d;
        const next = { ...d, plus: on };
        save(next);
        return next;
      });
    });
  }, [loaded, day]);

  // The phone's back button closes what is open, then goes to Today, then leaves the app. (Sheets close themselves.)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (settings) { setSettings(false); return true; }
      if (showPlus) { setShowPlus(false); return true; }
      if (tab !== 'today') { setTab('today'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [settings, showPlus, tab]);

  // Notes and the home-screen widget follow the data, a moment after the last change.
  useEffect(() => {
    if (!data) return;
    const id = setTimeout(() => { schedule(data); updateWidget(data); }, 800);
    return () => clearTimeout(id);
  }, [data]);

  const c = themes[(data?.look ?? 'auto') === 'auto' ? (phone === 'light' ? 'light' : 'dark') : data!.look === 'light' ? 'light' : 'dark'];
  if (!data) return <View style={[st.fill, { backgroundColor: c.bg }]} />;
  const today = todayKey(now);
  // `say` shows a short line with Undo: anything done with one tap can be taken back with one tap.
  // Any later change drops the old Undo, so it can never take back more than it says.
  const change = (next: Saved, say?: string) => { setToast(say ? { say, before: data } : null); setData(next); save(next); };
  // First open: welcome, four questions, "here is your setup", then Plus when it is on sale (with "Continue free"). Otherwise straight in.
  if (!data.welcomed || showPlus) {
    const done = (next: Saved) => { setStage('welcome'); change({ ...next, welcomed: true }); };
    let page: React.ReactNode;
    if (showPlus) page = <Paywall top={insets.top} bottom={insets.bottom} onBuy={() => { change({ ...data, plus: true }); setShowPlus(false); }} onLater={() => setShowPlus(false)} laterLabel={t.plus.close} />;
    else if (stage === 'welcome') page = <Welcome top={insets.top} bottom={insets.bottom} onStart={() => setStage('quiz')} />;
    else if (stage === 'quiz') page = <Quiz data={data} top={insets.top} bottom={insets.bottom} onDone={(next) => { change(next); setStage('result'); if (next.profile.notice === 'fixed') setPattern(true); }} />;
    else if (stage === 'result') page = <Result data={data} top={insets.top} bottom={insets.bottom} onNext={() => (SHOWS_PLUS ? setStage('paywall') : done(data))} />;
    else page = <Paywall top={insets.top} bottom={insets.bottom} onBuy={() => done({ ...data, plus: true })} onLater={() => done(data)} />;
    return (
      <ThemeProvider theme={c}>
        <View style={[st.fill, { backgroundColor: c.bg }]}>
          <StatusBar style="light" />
          {page}
          {pattern && stage === 'result' && <PatternSheet data={data} today={today} onChange={change} onClose={() => setPattern(false)} />}
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={c}>
      <View style={[st.fill, { backgroundColor: c.bg }]}>
        <LinearGradient colors={[c.backdrop[0], c.backdrop[1], c.backdrop[2]]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        <StatusBar style={tab === 'today' || c.dark ? 'light' : 'dark'} />
        <View style={st.fill}>
          {tab === 'today' && <Today data={data} today={today} now={now} top={insets.top} onChange={change} onDay={setOpenDay} onSettings={() => setSettings(true)} onTab={setTab} />}
          {tab === 'calendar' && <Calendar data={data} today={today} top={insets.top} onChange={change} onDay={setOpenDay} onPattern={() => setPattern(true)} />}
          {tab === 'myDay' && <MyDay data={data} today={today} now={now} top={insets.top} onChange={change} />}
          {tab === 'pay' && <Pay data={data} today={today} now={now} top={insets.top} onChange={change} onDay={setOpenDay} onPlus={() => setShowPlus(true)} />}
        </View>
        <View style={[st.navWrap, { bottom: Math.max(insets.bottom, space.s) + 4 }]} pointerEvents="box-none">
          <View style={[st.nav, { backgroundColor: c.navFill, borderColor: c.glass.edge }]}>
            {TABS.map(([id, icon]) => (
              <Pressable key={id} onPress={() => { tick(); setTab(id); }} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} accessibilityLabel={t.tabs[id]}
                style={[st.tab, tab === id && { backgroundColor: c.navOn }]}>
                <Icon name={icon} color={tab === id ? c.blue : c.muted} />
                <Text maxFontSizeMultiplier={fontLimit.tight} numberOfLines={1} style={[st.tabText, { color: tab === id ? c.text : c.muted }]}>{t.tabs[id]}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {settings && <View style={StyleSheet.absoluteFill}><StatusBar style={c.dark ? 'light' : 'dark'} /><Rise style={st.fill}><Settings data={data} today={today} top={insets.top} onChange={change} onClose={() => setSettings(false)} onPlus={() => { setSettings(false); setShowPlus(true); }} /></Rise></View>}
        {openDay && <DaySheet key={openDay} data={data} day={openDay} today={today} now={now} onChange={change} onClose={() => setOpenDay(null)} />}
        {pattern && <PatternSheet data={data} today={today} onChange={change} onClose={() => setPattern(false)} />}
        {toast && <Toast key={toast.say + data.v} say={toast.say} bottom={Math.max(insets.bottom, space.s) + size.nav + space.l} onUndo={() => { change(toast.before); setToast(null); }} onGone={() => setToast(null)} />}
      </View>
    </ThemeProvider>
  );
}

export default function App() {
  const [ready] = useFonts({ BricolageGrotesque_600SemiBold, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold });
  return <SafeAreaProvider>{ready ? <Shell /> : <View style={[st.fill, { backgroundColor: themes.dark.bg }]} />}</SafeAreaProvider>;
}

const st = StyleSheet.create({
  fill: { flex: 1 },
  navWrap: { position: 'absolute', left: space.m, right: space.m, alignItems: 'center' },
  nav: { width: '100%', maxWidth: size.maxNav, flexDirection: 'row', height: size.nav + 8, borderRadius: (size.nav + 8) / 2, borderWidth: 1, padding: 4, overflow: 'hidden' },
  tab: { flex: 1, borderRadius: size.nav / 2, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabText: { fontFamily: font.textBold, fontSize: type.caps.size },
});
