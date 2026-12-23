// Store check → "Verify": opens the store's search page visibly so the user can pass its robot check themselves, like any
// visitor. The cookie the store sets is shared with the hidden reader (same app, same browser identity), so the next
// background read can go through. Nothing is filled in or clicked for the user.
import { Modal, Platform, View } from 'react-native';
import { Text } from './Text';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { readerUserAgent } from '../data/pageReader';
import { t } from '../i18n/en';
import type { PageStore } from '../logic/pages';
import { IOS_APP_NAME } from '../logic/pages/ua';
import { themed } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button } from './Bits';

const useS = themed((c) => ({
  wrap: { flex: 1, backgroundColor: c.bg },
  head: { paddingHorizontal: space.l, paddingBottom: space.s, gap: space.xs },
  title: { fontFamily: font.title, fontSize: type.h2 + 3, color: c.ink },
  help: { fontFamily: font.text, fontSize: type.body, color: c.mute },
  web: { flex: 1, marginHorizontal: space.s, borderRadius: radius.card, overflow: 'hidden', borderWidth: size.hair, borderColor: c.line },
  foot: { padding: space.l },
}));

export function VerifySheet({ store, query, onDone }: { store: PageStore | null; query: string; onDone: () => void }) {
  const s = useS();
  const i = useSafeAreaInsets();
  return (
    <Modal visible={store !== null} animationType="slide" onRequestClose={onDone} statusBarTranslucent>
      <View style={[s.wrap, { paddingTop: i.top + space.s }]}>
        {store ? (
          <>
            <View style={s.head}>
              <Text style={s.title} accessibilityRole="header">{t.storeCheck.verifyTitle(store.name)}</Text>
              <Text style={s.help}>{t.storeCheck.verifyHelp}</Text>
            </View>
            <View style={s.web}>
              {Platform.OS === 'web' ? null : (
                <WebView
                  source={{ uri: store.url(query) }}
                  userAgent={readerUserAgent()}
                  applicationNameForUserAgent={IOS_APP_NAME}
                  javaScriptEnabled
                  domStorageEnabled
                  sharedCookiesEnabled
                  thirdPartyCookiesEnabled
                  setSupportMultipleWindows={false}
                  onShouldStartLoadWithRequest={(r) => /^https?:/i.test(r.url) || r.url === 'about:blank'}
                />
              )}
            </View>
            <View style={[s.foot, { paddingBottom: i.bottom + space.l }]}>
              <Button label={t.storeCheck.verifyDone} onPress={onDone} />
            </View>
          </>
        ) : null}
      </View>
    </Modal>
  );
}
