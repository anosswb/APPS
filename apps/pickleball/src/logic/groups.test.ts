import { addNames, Group, MAX_GROUPS, missingFrom, removeGroup, saveGroup, sessionNames } from './groups';
import { addPlayer, checkOut, fillCourts, newSession, Session } from './session';

const names = (s: Session) => s.queue.map((id) => s.players[id].name);
function withNames(...list: string[]) {
  let s = newSession();
  for (const n of list) s = addPlayer(s, n, 0);
  return s;
}

describe('saved groups', () => {
  it('saves cleaned names once each, newest group first', () => {
    let g = saveGroup([], '  Tuesday   crew ', [' Ana ', 'ana', '', 'Ben'], 1);
    g = saveGroup(g, 'Sunday', ['Cy'], 2);
    expect(g.map((x) => x.name)).toEqual(['Sunday', 'Tuesday crew']);
    expect(g[1].names).toEqual(['Ana', 'Ben']);
  });
  it('the same name replaces the group and keeps its id', () => {
    const first = saveGroup([], 'Club', ['Ana'], 1);
    const again = saveGroup(first, 'club', ['Ben'], 2);
    expect(again).toHaveLength(1);
    expect(again[0]).toEqual({ id: first[0].id, name: 'club', names: ['Ben'] });
  });
  it('ignores an empty name or list, and stops at the limit', () => {
    expect(saveGroup([], ' ', ['Ana'], 1)).toEqual([]);
    expect(saveGroup([], 'x', ['  '], 1)).toEqual([]);
    let g: Group[] = [];
    for (let i = 0; i < MAX_GROUPS + 2; i++) g = saveGroup(g, `G${i}`, ['Ana'], i);
    expect(g).toHaveLength(MAX_GROUPS);
    expect(saveGroup(g, 'G0', ['Ben'], 99)[0].names).toEqual(['Ben']);
    expect(removeGroup(g, g[0].id)).toHaveLength(MAX_GROUPS - 1);
  });
  it("lists tonight's people: on court, in line, then sitting out", () => {
    let s = fillCourts(withNames('A', 'B', 'C', 'D', 'E', 'F'), 0);
    s = checkOut(s, 'p6');
    expect(sessionNames(s).slice(-2)).toEqual(['E', 'F']);
    expect(sessionNames(s)).toHaveLength(6);
  });
  it('adding a group only adds who is missing and brings back who sat out', () => {
    let s = checkOut(withNames('Ana', 'Ben'), 'p2');
    expect(missingFrom(s, ['ana', 'ben', 'Cy'])).toEqual(['ben', 'Cy']);
    s = addNames(s, ['ana', 'ben', 'Cy'], 5);
    expect(names(s)).toEqual(['Ana', 'Ben', 'Cy']);
    expect(Object.keys(s.players)).toHaveLength(3);
  });
});
