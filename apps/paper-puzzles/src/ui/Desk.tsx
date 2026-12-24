import React from 'react';
import { StyleSheet, View } from 'react-native';

import { rankOf, tasksFor, totalSolved } from '../game/career';
import { MONEY_MODE } from '../config/money';
import { t } from '../i18n/en';
import { bottleVideoOpen } from '../money/rules';
import { useStore } from '../store/Store';
import { useTheme } from '../theme/ThemeContext';
import { hairline, space } from '../theme/tokens';
import { Btn } from './Btn';
import { Type } from './Type';

/** "Your desk" on the front page: today's three assignments and the ink bottles. */
export function Desk({ day, onVideo }: { day: string; onVideo: () => void }) {
  const { c } = useTheme();
  const { save } = useStore();
  const desk = save.desk.day === day ? save.desk : null;
  const rank = rankOf(totalSolved(save));
  return (
    <View style={[styles.box, { borderColor: c.text, backgroundColor: c.surface }]}>
      <Type variant="label" tone="accent">
        {t.career.assignments}
      </Type>
      {tasksFor(day).map((task) => {
        const have = Math.min(task.want, desk?.done[task.kind] ?? 0);
        const done = have >= task.want;
        return (
          <View key={task.kind} style={styles.task} accessible accessibilityLabel={t.career.taskLabel(t.career.tasks[task.kind](task.want), have, task.want)}>
            <View style={[styles.tick, { borderColor: done ? c.accent : c.text }, done && { backgroundColor: c.accent }]} />
            <Type tone={done ? 'muted' : 'text'} style={styles.flex}>
              {t.career.tasks[task.kind](task.want)}
            </Type>
            <Type variant="label" tone="muted">{`${have}/${task.want}`}</Type>
          </View>
        );
      })}
      <Type tone="muted" style={styles.note}>
        {desk?.paid ? t.career.allDone : t.career.pay}
      </Type>
      {rank.needed !== null ? (
        <View style={styles.rank}>
          <View style={[styles.track, { borderColor: c.text }]}>
            <View style={{ width: `${Math.round((rank.into / rank.needed) * 100)}%`, height: '100%', backgroundColor: c.text }} />
          </View>
          <Type variant="label" tone="muted">
            {t.career.toNext(rank.needed - rank.into, t.career.ranks[rank.index + 1])}
          </Type>
        </View>
      ) : null}
      {bottleVideoOpen(MONEY_MODE, save.bottles, desk?.videos ?? 0) ? <Btn label={t.career.videoBottle} kind="outline" onPress={onVideo} style={styles.video} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: hairline, padding: space.l, marginTop: space.l },
  video: { marginTop: space.m },
  task: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginTop: space.m },
  tick: { width: 16, height: 16, borderWidth: 1.5 },
  flex: { flex: 1 },
  note: { marginTop: space.m },
  rank: { marginTop: space.m, gap: space.xs },
  track: { height: 8, borderWidth: hairline },
});
