// The hidden WebView that reads public store search pages for the user (Anass's decision, 2 Dec 2026: the user's own
// phone opens the page a visitor would open, reads the names and prices once per search, and caches them).
// The host is mounted once in App.tsx. Each WebView is 1x1 px, invisible and off screen; a queue (logic/pages/queue.ts)
// gives out two store pages at a time with a 12 s limit each. No login, no key, no hidden API: just the public page.
import { useSyncExternalStore } from 'react';
import { Platform, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import type { PageOutcome, PageStore } from '../logic/pages';
import { createQueue, Job } from '../logic/pages/queue';
import { androidUserAgent, IOS_APP_NAME } from '../logic/pages/ua';

const queue = createQueue({ slots: 2 });

/** Read one store page. Resolves with products, or why not. Never rejects. Web builds cannot run a WebView. */
export function readPage(store: PageStore, query: string): Promise<PageOutcome> {
  if (Platform.OS === 'web') return Promise.resolve({ status: 'error', reason: 'the web preview cannot read store pages' });
  return queue.read(store, query);
}

const HIDDEN = { position: 'absolute', start: -10, top: -10, width: 1, height: 1, overflow: 'hidden', opacity: 0 } as const;
// The page lays out at a normal phone size inside the 1x1 clip, so responsive pages show their product lists.
const INNER = { width: 390, height: 844 } as const;

const hostOf = (u: string): string => u.replace(/^https?:\/\//, '').split(/[/?#]/)[0].replace(/^www\./, '');

/** The browser identity the hidden reader uses (also used by the visible Verify page, so its cookies match). */
export function readerUserAgent(): string | undefined {
  if (Platform.OS !== 'android') return undefined;
  const k = Platform.constants as { Release?: string; Model?: string };
  return androidUserAgent(k.Release, k.Model);
}

export function PageReaderHost() {
  const jobs = useSyncExternalStore(queue.subscribe, queue.jobs);
  if (Platform.OS === 'web' || jobs.length === 0) return null;
  return (
    <>
      {jobs.map((job) => (
        <Reader key={job.id} job={job} />
      ))}
    </>
  );
}

function Reader({ job }: { job: Job }) {
  const id = job.id;
  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { type?: string; html?: string; url?: string; message?: string };
      if (m.type === 'page' && typeof m.html === 'string') queue.onPage(id, m.html, m.url ?? null);
      else if (m.type === 'error') queue.onFail(id, 'error', m.message ?? 'page script failed');
    } catch (err) {
      queue.onFail(id, 'error', `unreadable message (${String(err)})`);
    }
  };
  return (
    <View style={HIDDEN} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <WebView
        style={INNER}
        source={{ uri: job.url }}
        injectedJavaScript={job.snippet}
        onMessage={onMessage}
        onError={(e) => queue.onFail(id, 'error', `load failed: ${e.nativeEvent.description}`)}
        onHttpError={(e) => {
          const { statusCode, url } = e.nativeEvent;
          // Only the page itself counts, not an image or script that failed.
          if (hostOf(url) !== hostOf(job.url)) return;
          if ([403, 412, 429, 503].includes(statusCode)) queue.onFail(id, 'blocked', `HTTP ${statusCode}`);
          else if (statusCode >= 400 && url.split('#')[0] === job.url) queue.onFail(id, 'error', `HTTP ${statusCode}`);
        }}
        onShouldStartLoadWithRequest={(r) => /^https?:/i.test(r.url) || r.url === 'about:blank'}
        userAgent={readerUserAgent()}
        applicationNameForUserAgent={IOS_APP_NAME}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        setSupportMultipleWindows={false}
        mediaPlaybackRequiresUserAction
        allowsInlineMediaPlayback
      />
    </View>
  );
}
