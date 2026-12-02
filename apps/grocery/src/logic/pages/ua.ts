// A normal mobile browser identity. iOS: the WebView adds this to the phone's own user agent, which makes it read
// "... Mobile/15E148 Safari/604.1" like Safari. Android: the phone's own Android version and model, as Chrome writes it.
export const IOS_APP_NAME = 'Version/18.0 Mobile/15E148 Safari/604.1';
export const CHROME_VERSION = '130.0.0.0';

export function androidUserAgent(release: string | number | undefined, model: string | undefined): string {
  const rel = String(release ?? '14').replace(/[^0-9.]/g, '') || '14';
  const mod = (model ?? 'K').replace(/[;()]/g, '').trim() || 'K';
  return `Mozilla/5.0 (Linux; Android ${rel}; ${mod}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Mobile Safari/537.36`;
}
