// Getting names in fast: a pasted list becomes names, and people who came before are offered as you type.
import { cleanName, findByName, Session } from './session';
import type { SessionRecord } from './history';

/** "1. Dana\n2) Marcus, Priya; Ted" → four names. One name stays one name. */
export function parseNames(raw: string): string[] {
  const seen = new Set<string>();
  return raw
    .split(/[\n\r\t,;]+/)
    .map((x) => cleanName(x.replace(/^\s*(?:\d{1,3}\s*[.):-]|[-–•*✅☑✔️]+)\s*/u, '')))
    .filter((n) => {
      const k = n.toLowerCase();
      if (!n || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

/**
 * People to offer in the add bar: those sitting out first, then regulars from past sessions (most sessions first, then
 * most recent). Typing narrows it to names with a word that starts that way. Nobody already in line or on court.
 */
export function suggest(s: Session, past: SessionRecord[], draft: string, max = 12): string[] {
  const q = cleanName(draft).toLowerCase();
  const fits = (n: string) => !q || n.toLowerCase().split(' ').some((w, i) => w.startsWith(q) || (i === 0 && n.toLowerCase().startsWith(q)));
  const resting = Object.values(s.players).filter((p) => p.status === 'resting').map((p) => p.name).sort((a, b) => a.localeCompare(b));
  const seen = new Map<string, { name: string; times: number; last: number }>();
  for (const r of past) {
    for (const name of r.players) {
      const k = name.toLowerCase();
      const old = seen.get(k);
      seen.set(k, { name, times: (old?.times ?? 0) + 1, last: Math.max(old?.last ?? 0, r.startedAt) });
    }
  }
  const regulars = [...seen.values()].filter((x) => !findByName(s, x.name)).sort((a, b) => b.times - a.times || b.last - a.last || a.name.localeCompare(b.name)).map((x) => x.name);
  return [...resting, ...regulars].filter(fits).slice(0, max);
}
