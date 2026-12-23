// Saved groups: the regulars of a morning or a club night, kept by name so they can all be put in line at once.
// Pure functions only. A group holds names, not player ids: ids only live as long as one session.
import { addPlayer, cleanName, findByName, Session } from './session';

export interface Group {
  id: string;
  name: string;
  names: string[];
}

export const MAX_GROUPS = 12;
export const MAX_GROUP_NAME = 24;
export const MAX_GROUP_PLAYERS = 100;

export function cleanGroupName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_GROUP_NAME);
}

export function findGroup(groups: Group[], name: string): Group | undefined {
  const n = cleanGroupName(name).toLowerCase();
  return groups.find((g) => g.name.toLowerCase() === n);
}

/** Cleaned names, without blanks or repeats (ignoring capitals), in the order given. */
function tidy(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const n = cleanName(raw);
    if (!n || seen.has(n.toLowerCase())) continue;
    seen.add(n.toLowerCase());
    out.push(n);
  }
  return out.slice(0, MAX_GROUP_PLAYERS);
}

/** Everyone in tonight's session: on court first, then the line, then sitting out. */
export function sessionNames(s: Session): string[] {
  const ids = [...s.courts.flatMap((g) => (g ? [...g.teamA, ...g.teamB] : [])), ...s.queue];
  const resting = Object.values(s.players).filter((p) => p.status === 'resting').map((p) => p.id);
  return [...ids, ...resting].map((id) => s.players[id]?.name).filter((n): n is string => !!n);
}

/**
 * Save names under a group name, newest first. The same name (ignoring capitals) replaces the old group.
 * Nothing changes when the name or the list is empty, or when there is no room for a new group.
 */
export function saveGroup(groups: Group[], rawName: string, names: string[], now: number): Group[] {
  const name = cleanGroupName(rawName);
  const list = tidy(names);
  if (!name || !list.length) return groups;
  const old = findGroup(groups, name);
  if (!old && groups.length >= MAX_GROUPS) return groups;
  const group: Group = { id: old?.id ?? `g${now.toString(36)}`, name, names: list };
  return [group, ...groups.filter((g) => g.id !== group.id)];
}

export function removeGroup(groups: Group[], id: string): Group[] {
  return groups.filter((g) => g.id !== id);
}

/** Which of these names are not already on court or in line (new people, and people sitting out). */
export function missingFrom(s: Session, names: string[]): string[] {
  return tidy(names).filter((n) => {
    const p = findByName(s, n);
    return !p || p.status === 'resting';
  });
}

/** Put these people in line in the order given. Anyone already playing or waiting keeps their place. */
export function addNames(s: Session, names: string[], now: number): Session {
  return tidy(names).reduce((next, n) => addPlayer(next, n, now), s);
}
