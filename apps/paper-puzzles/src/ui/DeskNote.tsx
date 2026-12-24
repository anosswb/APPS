import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { rankOf, tasksFor, today, totalSolved } from '../game/career';
import { t } from '../i18n/en';
import { useStore } from '../store/Store';
import { space } from '../theme/tokens';
import { Btn } from './Btn';
import { Rule } from './Rule';
import { Type } from './Type';

/** Under a solved puzzle: what it counted toward. Offers the one video that doubles the day's pay. */
export function DeskNote({ fresh, onVideo }: { fresh: boolean; onVideo?: () => Promise<boolean> }) {
  const { save, videoBottle } = useStore();
  const [busy, setBusy] = useState(false);
  const day = today();
  const tasks = tasksFor(day);
  const done = save.desk.day === day ? save.desk : null;
  const finished = tasks.filter((task) => (done?.done[task.kind] ?? 0) >= task.want).length;

  const double = async () => {
    if (!onVideo) return;
    setBusy(true);
    const ok = await onVideo().catch(() => false);
    if (ok) videoBottle('double');
    setBusy(false);
  };

  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <Rule />
      {fresh && save.desk.last?.promoted ? (
        <Type variant="title" tone="accent" style={styles.line}>
          {t.career.promoted(t.career.ranks[rankOf(totalSolved(save)).index])}
        </Type>
      ) : null}
      {fresh && save.desk.last ? <Type style={styles.line}>{t.career.tokensWon(save.desk.last.tokens, save.tokens)}</Type> : null}
      <Type variant="label" tone="muted" style={styles.line}>
        {done?.paid ? t.career.allDone : t.career.progress(finished, tasks.length)}
      </Type>
      {done?.paid && !done.doubled && onVideo ? <Btn label={t.career.double} kind="outline" onPress={() => void double()} disabled={busy} style={styles.btn} /> : null}
      <Rule />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: space.l },
  line: { textAlign: 'center', marginVertical: space.s },
  btn: { marginBottom: space.s },
});
