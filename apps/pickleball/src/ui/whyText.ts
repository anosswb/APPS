// The words for why a player is sitting (logic/why.ts decides; this only says it).
import { t } from '../i18n/en';
import { Why } from '../logic/why';

export function whyText(why: Why, now: number): string {
  const { cause, wait } = why;
  const first =
    cause.kind === 'played'
      ? t.why.played(cause.won, cause.court)
      : cause.kind === 'back'
        ? t.why.back
        : t.why.joined(Math.max(0, Math.floor((now - cause.at) / 60000)));
  const then = wait.kind === 'next' ? t.why.next : wait.kind === 'short' ? t.why.short(wait.needs) : t.why.ahead(wait.ahead);
  return t.why.line(first, then);
}
