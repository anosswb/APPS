import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '../config/app';
import { bookSpec } from '../game/book';
import { rankOf, runShown, totalSolved } from '../game/career';
import { dailyPuzzle, keyToDate, weekOf } from '../game/daily';
import { nextChallenge } from '../game/next';
import { cardAt, cardProgress, LAYERS } from '../game/postcards';
import { clock, t } from '../i18n/en';
import { useStore } from '../store/Store';
import { useTheme } from '../theme/ThemeContext';
import { hairline, space } from '../theme/tokens';
import { Btn } from '../ui/Btn';
import { Desk } from '../ui/Desk';
import { Drop, Stopwatch, Token } from '../ui/Glyphs';
import { LevelStrip } from '../ui/LevelStrip';
import { MiniGrid } from '../ui/MiniGrid';
import { Postcard } from '../ui/Postcard';
import { Rule } from '../ui/Rule';
import { Stamp } from '../ui/Stamp';
import { Type } from '../ui/Type';

interface Props {
  today: string;
  onDaily: () => void;
  onBook: () => void;
  onChallenge: (kind: 'race' | 'ink') => void;
  onRules: () => void;
  onArchive: () => void;
  onAlbum: () => void;
  onSettings: () => void;
  /** shown only when the full edition can really be bought and is not owned yet */
  onFullEdition?: () => void;
  bookIsLocked?: boolean;
  /** Android: watch a video for one ink bottle */
  onBottleVideo: () => void;
}

/** The front page: the postcard being drawn and its Play button, then today's puzzle and the clock, then the rest. */
export function Home({ today, onDaily, onBook, onChallenge, onRules, onArchive, onAlbum, onSettings, onFullEdition, bookIsLocked, onBottleVideo }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { save } = useStore();
  const window = useWindowDimensions();
  const column = Math.min(window.width - space.l * 2, 520);
  const date = keyToDate(today);
  const daily = useMemo(() => dailyPuzzle(today), [today]);
  const done = save.daily[today];
  const started = !!save.games[daily.id]?.marks.some((m) => m !== 0);
  const spec = bookSpec(save.book.level, save.book.relief);
  const inkLevel = save.challenge.ink.level;
  const raceLevel = save.challenge.race.level;
  const ink = useMemo(() => nextChallenge(save, 'ink', today), [save.challenge, save.records, save.runs, save.run, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const race = useMemo(() => nextChallenge(save, 'race', today), [save.challenge, save.records, save.runs, save.run, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const card = cardProgress(inkLevel);
  const cardName = t.cards.names[cardAt(card.index).name];
  const rank = rankOf(totalSolved(save));
  const days = runShown(save.run, today);
  const bestSizes = Object.keys(save.records.best)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingTop: insets.top + space.m, paddingBottom: insets.bottom + space.xxl }]}>
      <View style={{ width: column }}>
        <Type variant="masthead" accessibilityRole="header" style={styles.center}>
          {APP_NAME}
        </Type>
        <Rule double />
        <View style={styles.status}>
          <Type variant="label">{t.career.ranks[rank.index]}</Type>
          <View style={styles.purse}>
            {days > 1 ? <Type variant="label">{t.career.days(days)}</Type> : null}
            <View style={styles.coin} accessible accessibilityLabel={t.career.bottles(save.bottles)}>
              <Drop size={10} color={c.text} full />
              <Type variant="label">{`${save.bottles}`}</Type>
            </View>
            <View style={styles.coin} accessible accessibilityLabel={t.career.tokens(save.tokens)}>
              <Token size={16} color={c.accent} paper={c.bg} />
              <Type variant="label">{`${save.tokens}`}</Type>
            </View>
          </View>
        </View>

        {/* The main game: win a pot of ink, draw one more piece of the picture. */}
        <Pressable accessibilityRole="button" accessibilityLabel={t.cards.spoken(cardName, card.layers, LAYERS)} onPress={onAlbum}>
          <Postcard index={card.index} layers={card.layers} width={column} label={t.cards.spoken(cardName, card.layers, LAYERS)} />
        </Pressable>
        <View style={styles.caption}>
          <Type variant="label" tone="muted" style={styles.flex}>
            {cardName}
          </Type>
          <Type variant="label" tone="accent">
            {t.cards.progress(card.layers, LAYERS)}
          </Type>
        </View>
        <View style={[styles.track, { borderColor: c.text }]}>
          <View style={{ width: `${(card.layers / LAYERS) * 100}%`, height: '100%', backgroundColor: c.accent }} />
        </View>
        <Type variant="headline" accessibilityRole="header" style={styles.lead}>
          {t.challenge.name.ink}
        </Type>
        <Type variant="label" tone="muted" style={styles.meta}>
          {`${t.sizeLine(ink.puzzle.n, ink.puzzle.grade)}${save.records.ink.streak > 1 ? ` · ${t.challenge.run(save.records.ink.streak, save.records.ink.best)}` : ''}`}
        </Type>
        {inkLevel <= 3 ? (
          <Type tone="muted" style={styles.meta}>
            {t.challenge.deck.ink(ink.puzzle.solution.filter(Boolean).length, ink.room)}
          </Type>
        ) : null}
        <Btn label={t.challenge.play(inkLevel)} onPress={() => onChallenge('ink')} style={styles.play} />

        <View style={styles.pair}>
          <Pressable accessibilityRole="button" onPress={onDaily} style={({ pressed }) => [styles.half, { borderColor: c.text, backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}>
            <Type variant="label" tone="accent">
              {t.home.today}
            </Type>
            <View style={styles.art}>
              <View>
                <MiniGrid puzzle={daily} width={84} />
              </View>
              {done ? (
                <View style={styles.stampOver} pointerEvents="none">
                  <Stamp word={t.home.solved} animate={false} small />
                </View>
              ) : null}
            </View>
            <Type variant="number">{t.home.dailyTitle(date)}</Type>
            <Type variant="label" tone="muted" style={styles.meta}>
              {done ? t.home.look : started ? t.home.resume : t.sizeLine(daily.n, daily.grade)}
            </Type>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => onChallenge('race')} style={({ pressed }) => [styles.half, { borderColor: c.text, backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}>
            <Type variant="label" tone="accent">
              {t.challenge.level(raceLevel)}
            </Type>
            <View style={styles.art}>
              <Stopwatch size={76} color={c.text} accent={c.accent} />
            </View>
            <Type variant="number">{t.challenge.name.race}</Type>
            <Type variant="label" tone="muted" style={styles.meta}>
              {`${race.puzzle.n} × ${race.puzzle.n} · ${clock(race.room)}`}
            </Type>
          </Pressable>
        </View>

        <Desk day={today} onVideo={onBottleVideo} />

        <View style={styles.weekHead}>
          <Type variant="label" tone="muted">
            {t.home.week}
          </Type>
          <Btn label={t.home.past} kind="quiet" onPress={onArchive} />
        </View>
        <View style={styles.week}>
          {weekOf(today).map((key) => {
            const solved = !!save.daily[key];
            const isToday = key === today;
            return (
              <View key={key} style={styles.day} accessible accessibilityLabel={`${t.days[keyToDate(key).getDay()]}${solved ? ', solved' : ''}`}>
                <View
                  style={[
                    styles.dayBox,
                    { borderColor: isToday ? c.text : c.rule, borderWidth: isToday ? 1.5 : hairline },
                    solved && { backgroundColor: c.accent, borderColor: c.accent },
                  ]}
                />
                <Type variant="label" tone={isToday ? 'text' : 'muted'}>
                  {t.dayShort(keyToDate(key))}
                </Type>
              </View>
            );
          })}
        </View>

        <View style={styles.gap} />
        <Rule />
        <Type variant="label" tone="muted" style={styles.kicker}>
          {t.home.book}
        </Type>
        {bookIsLocked ? <Type tone="muted">{t.full.bookEnd}</Type> : null}
        <LevelStrip level={save.book.level} relief={save.book.relief} />
        <Btn label={bookIsLocked ? t.archive.seeFull : `${t.home.play(save.book.level)} · ${spec.n} × ${spec.n}`} kind="outline" onPress={onBook} style={styles.play} />

        {bestSizes.length ? (
          <>
            <Type variant="label" tone="muted" style={styles.kicker}>
              {t.records.kicker}
            </Type>
            <Type variant="number">{bestSizes.map((n) => t.records.time(n, clock(save.records.best[String(n)]))).join('  ·  ')}</Type>
          </>
        ) : null}

        <View style={styles.gap} />
        <Rule />
        <View style={styles.footer}>
          <Btn label={t.cards.album} kind="quiet" onPress={onAlbum} />
          <Btn label={t.home.rules} kind="quiet" onPress={onRules} />
          <Btn label={t.home.settings} kind="quiet" onPress={onSettings} />
          {onFullEdition ? <Btn label={t.full.homeLink} kind="quiet" onPress={onFullEdition} /> : null}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { alignItems: 'center' },
  center: { textAlign: 'center', marginBottom: space.xs },
  flex: { flex: 1 },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.m, rowGap: space.xs, marginVertical: space.m },
  purse: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  coin: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  caption: { flexDirection: 'row', gap: space.m, marginTop: space.s },
  track: { height: 8, borderWidth: hairline, marginTop: space.xs },
  lead: { marginTop: space.m },
  meta: { marginTop: space.xs },
  play: { marginTop: space.m },
  pair: { flexDirection: 'row', gap: space.m, marginTop: space.l },
  half: { flex: 1, borderWidth: hairline, padding: space.m },
  art: { height: 92, alignItems: 'center', justifyContent: 'center', marginVertical: space.s },
  stampOver: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  weekHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.m, marginBottom: space.xs },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: space.xs },
  dayBox: { width: 30, height: 30 },
  gap: { height: space.xl },
  kicker: { marginTop: space.l },
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.s, marginTop: space.s },
});
