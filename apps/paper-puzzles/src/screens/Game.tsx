import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOTTLE_DROPS, BOTTLE_MS } from '../config/money';
import { HINT_COST, ROOM_COST, ROOM_DROPS, ROOM_MS } from '../game/career';
import { INK_EXTRA, MAX_CONTINUES, raceExtraMs } from '../game/challenge';
import { getHint, Hint, isSolved, tentHint, visibleProblems } from '../game/hints';
import { pick, praiseFor } from '../game/praise';
import { bestNews } from '../game/records';
import { GRASS, Puzzle, TENT, UNKNOWN } from '../game/types';
import { clock, t } from '../i18n/en';
import { GameSave } from '../store/save';
import { useTheme } from '../theme/ThemeContext';
import { hairline, space, tapMin } from '../theme/tokens';
import { Board } from '../ui/Board';
import { Btn } from '../ui/Btn';
import { ClockGauge, InkGauge } from '../ui/Gauge';
import { Chevron } from '../ui/Glyphs';
import { haptic } from '../ui/haptics';
import { sound } from '../ui/sound';
import { Rule } from '../ui/Rule';
import { Stamp } from '../ui/Stamp';
import { MAX_TEXT_GROWTH, Type } from '../ui/Type';

/** A pause this long with no mark means the player is stuck. A guess; tune it from the numbers. */
const STUCK_MS = 45 * 1000;

interface Props {
  puzzle: Puzzle;
  title: string;
  initial?: GameSave;
  /** opened to look at a puzzle that was already solved */
  alreadySolved?: boolean;
  /** show the short "how to mark" line */
  showLegend?: boolean;
  nextLabel?: string;
  /** a quiet line above the buttons once the puzzle is solved */
  afterLine?: string;
  /** what the win earned, shown right under the praise (a postcard layer) */
  reward?: React.ReactNode;
  /** a small notice under that line (the daily-reminder question) */
  afterExtra?: React.ReactNode;
  /** the player's best clean time for this grid size, before this puzzle */
  bestBefore?: number;
  /** a challenge: this puzzle can be lost. `room` is the clock in ms (race) or the drops of ink (ink) */
  challenge?: { kind: 'race' | 'ink'; room: number };
  /** can a video give more time or ink? */
  canContinue?: boolean;
  /** shows the video; true when the player may keep going */
  onContinue?: () => Promise<boolean>;
  onRetry?: () => void;
  /** the attempt ended without a win. right/total = tents in the right place */
  onLost?: (right: number, total: number, ms: number) => void;
  /** ink bottles the player holds; one gives a lost challenge more room without a video */
  bottles?: number;
  onBottle?: () => void;
  /** tokens the player holds, spent on help inside a challenge */
  tokens?: number;
  onSpend?: (cost: number, what: 'hint' | 'room') => void;
  /** opens the bottle shop (iPhone, when buying works). The attempt waits, nothing is counted as lost */
  onShop?: () => void;
  /** a challenge attempt saved earlier: the ink used, the extra room, a lost state. Marks and time come in `initial` */
  resume?: { used: number; extra: number; continues: number; failed: boolean; lossCounted: boolean; tools?: number };
  /** keeps the challenge attempt on the phone at every change; null = nothing to keep (won, or started again) */
  onKeepRun?: (run: { marks: number[]; ms: number; used: number; extra: number; continues: number; failed: boolean; lossCounted: boolean; tools: number } | null) => void;
  onKeep: (game: GameSave) => void;
  /** helped = solved only after extra time or ink (challenges) */
  onSolved: (ms: number, hints: number, helped: boolean) => void;
  /** called once when the player has been stuck long enough for the Hint button to light up */
  onStuck?: () => void;
  /** for the anonymous numbers: which kind of hint was shown */
  onHint?: (kind: string, what?: string) => void;
  onNext?: () => void;
  /** "Back to the front page" under a solved puzzle (defaults to onExit) */
  onDone?: () => void;
  onExit: () => void;
  onRules: () => void;
}

export function Game({ puzzle, title, initial, alreadySolved, showLegend, nextLabel, afterLine, reward, afterExtra, bestBefore, challenge, canContinue, onContinue, onRetry, onLost, bottles = 0, onBottle, tokens = 0, onSpend, onShop, resume, onKeepRun, onKeep, onSolved, onHint: reportHint, onStuck, onNext, onDone, onExit, onRules }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const size = puzzle.n * puzzle.n;

  const [marks, setMarks] = useState<number[]>(() =>
    initial && initial.marks.length === size ? initial.marks.slice() : new Array(size).fill(UNKNOWN),
  );
  const [undo, setUndo] = useState<number[][]>([]);
  const [hints, setHints] = useState(initial?.hints ?? 0);
  const [hint, setHint] = useState<Hint | null>(null);
  const [solved, setSolved] = useState(() => !!alreadySolved || (!!initial && isSolved(puzzle, initial.marks)));
  const [finalMs, setFinalMs] = useState(initial?.ms ?? 0);
  const freshWin = useRef(false);
  // Saves the challenge attempt; filled in below, called from the effects that need it.
  const keepRun = useRef<() => void>(() => {});

  // Time on the puzzle, counted only while the app is open. Kept for the solved line, never shown as pressure.
  const banked = useRef(initial?.ms ?? 0);
  const since = useRef(Date.now());
  const elapsed = useCallback(() => banked.current + (Date.now() - since.current), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') since.current = Date.now();
      else {
        banked.current += Date.now() - since.current;
        since.current = Date.now();
        keepRun.current();
      }
    });
    return () => sub.remove();
  }, []);

  // Falling behind: after a long pause with no mark, the Hint button lights up. Help comes to the player
  // before they give up (playbook/06, A3b). Any mark or hint puts it out again.
  const [stuck, setStuck] = useState(false);
  const stuckTold = useRef(false);
  useEffect(() => {
    setStuck(false);
    if (solved || hint || challenge) return;
    const timer = setTimeout(() => {
      setStuck(true);
      if (!stuckTold.current) {
        stuckTold.current = true;
        onStuck?.();
      }
    }, STUCK_MS);
    return () => clearTimeout(timer);
  }, [marks, hint, solved]); // eslint-disable-line react-hooks/exhaustive-deps

  // Leaving the puzzle stops the winning tune.
  useEffect(() => () => sound.hush(), []);

  // ---- Challenges: a clock or a pot of ink, and a way to lose ----
  const [failed, setFailed] = useState(resume?.failed ?? false);
  const [extra, setExtra] = useState(resume?.extra ?? 0); // ms or drops added by "keep playing"
  const [continues, setContinues] = useState(resume?.continues ?? 0);
  const [tools, setTools] = useState(resume?.tools ?? 0); // times tokens were spent
  const helped = continues > 0 || tools > 0;
  const [used, setUsed] = useState(resume?.used ?? 0); // drops of ink used
  const [leftMs, setLeftMs] = useState(challenge?.kind === 'race' ? challenge.room : 0);
  const [busy, setBusy] = useState(false);
  const room = (challenge?.room ?? 0) + extra;
  const inkLeft = Math.max(0, room - used);

  // The race clock. It only runs while the puzzle is open and still being played.
  useEffect(() => {
    if (challenge?.kind !== 'race' || solved || failed) return;
    const tick = () => {
      const left = room - elapsed();
      setLeftMs(Math.max(0, left));
      if (left <= 0) setFailed(true);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [challenge?.kind, room, solved, failed, elapsed]);

  // A lost attempt is reported once, when the player leaves it or starts again.
  const lostRef = useRef<(() => void) | null>(null);
  lostRef.current =
    failed && !solved && onLost
      ? () => {
          let right = 0;
          for (let i = 0; i < size; i++) if (puzzle.solution[i] && marks[i] === TENT) right++;
          onLost(right, tentsWanted, elapsed());
        }
      : null;
  const lostTold = useRef(resume?.lossCounted ?? false);
  const startedAgain = useRef(false);
  const reportLost = useCallback(() => {
    if (lostTold.current) return;
    lostTold.current = true;
    lostRef.current?.();
  }, []);
  // Leaving and coming back must not refill the pot or reset the clock: the attempt is kept at every change.
  keepRun.current = () => {
    if (!challenge || !onKeepRun) return;
    if (solved || startedAgain.current) onKeepRun(null);
    else onKeepRun({ marks, ms: elapsed(), used, extra, continues, failed, lossCounted: lostTold.current, tools });
  };
  useEffect(() => keepRun.current(), [marks, used, extra, continues, failed, solved, tools]);
  // Going to the shop is not giving up: the attempt waits there, and nothing is counted as lost.
  const toShop = useRef(false);
  useEffect(
    () => () => {
      if (!toShop.current) reportLost();
      keepRun.current();
    },
    [reportLost],
  );
  // "Try again" reports the loss first, so the next attempt already has the extra room the algorithm gives.
  const tryAgain = useCallback(() => {
    reportLost();
    startedAgain.current = true;
    keepRun.current();
    onRetry?.();
  }, [onRetry, reportLost]);

  const keepPlaying = useCallback(async () => {
    if (!challenge || !onContinue || busy) return;
    setBusy(true);
    const ok = await onContinue().catch(() => false);
    setBusy(false);
    if (!ok) return;
    giveMore(challenge.kind === 'race' ? raceExtraMs(challenge.room) : INK_EXTRA);
  }, [busy, challenge, onContinue]); // eslint-disable-line react-hooks/exhaustive-deps

  /** More room after a loss (a video or a bottle). The board stays as it is. */
  function giveMore(amount: number) {
    if (challenge?.kind === 'race') {
      // The old time is spent; the clock starts again with exactly the extra time.
      banked.current = room;
      since.current = Date.now();
    }
    setExtra((e) => e + amount);
    setContinues((n) => n + 1);
    setFailed(false);
  }
  const spendBottle = () => {
    if (!challenge || !onBottle || bottles < 1) return;
    onBottle();
    giveMore(challenge.kind === 'race' ? BOTTLE_MS : BOTTLE_DROPS);
  };
  const goShop = () => {
    toShop.current = true;
    onShop?.();
  };

  // Personal best: compared with the best time the player had when this puzzle was opened.
  const bestAtStart = useRef(bestBefore);
  const news = freshWin.current && challenge?.kind !== 'ink' && !(challenge && helped) ? bestNews(bestAtStart.current, finalMs, hints) : null;
  const bestLine =
    news === 'first'
      ? t.records.first(puzzle.n, clock(finalMs))
      : news === 'new'
        ? t.records.fresh(puzzle.n, clock(finalMs), clock(bestAtStart.current ?? 0))
        : news === 'keep'
          ? t.records.keep(puzzle.n, clock(bestAtStart.current ?? 0))
          : null;

  // The compliment for a puzzle just solved (not for one that is only being looked at again).
  let praise: string | null = null;
  if (solved && freshWin.current) {
    const p = praiseFor({
      n: puzzle.n,
      grade: puzzle.grade,
      ms: finalMs,
      hints,
      bestBefore: bestAtStart.current,
      challenge: challenge
        ? { kind: challenge.kind, room, left: challenge.kind === 'ink' ? inkLeft : Math.max(0, room - finalMs), helped }
        : undefined,
    });
    const line = pick<string | ((mark: string) => string)>(t.praise.lines[p.kind], puzzle.id);
    praise = typeof line === 'function' ? line(t.praise.mark(p.mark ?? 60)) : line;
  }

  // What a drag is painting: the mark, and the mark it replaces.
  const stroke = useRef<{ to: number; from: number } | null>(null);

  const commit = useCallback(
    (next: number[], hintCount: number) => {
      setMarks(next);
      const won = isSolved(puzzle, next);
      const ms = elapsed();
      onKeep({ marks: next, ms, hints: hintCount });
      if (won && !solved) {
        freshWin.current = true;
        setSolved(true);
        setFinalMs(ms);
        setHint(null);
        haptic.stamp();
        sound.win();
        onSolved(ms, hintCount, helped);
      }
    },
    [elapsed, helped, onKeep, onSolved, puzzle, solved],
  );

  const onStrokeStart = useCallback(
    (i: number) => {
      if (solved || failed || puzzle.trees[i]) {
        stroke.current = null;
        return;
      }
      const from = marks[i];
      const to = (from + 1) % 3;
      stroke.current = { to, from };
      setUndo((u) => [...u.slice(-199), marks]);
      setHint(null);
      const next = marks.slice();
      next[i] = to;
      if (to === TENT) {
        haptic.tent();
        sound.tent();
        if (challenge?.kind === 'ink') {
          // One drop of ink per tent. The pot is empty and the puzzle is not solved: lost.
          setUsed(used + 1);
          if (used + 1 >= room && !isSolved(puzzle, next)) setFailed(true);
        }
      } else {
        haptic.mark();
        sound.tick();
      }
      commit(next, hints);
    },
    [challenge?.kind, commit, failed, hints, marks, puzzle, room, solved, used],
  );

  const onStrokeMove = useCallback(
    (i: number) => {
      const s = stroke.current;
      // Dragging paints grass or clears. Tents are placed one deliberate tap at a time.
      if (!s || s.to === TENT || solved || failed || puzzle.trees[i] || marks[i] !== s.from) return;
      const next = marks.slice();
      next[i] = s.to;
      haptic.mark();
      sound.tick();
      commit(next, hints);
    },
    [commit, hints, marks, puzzle.trees, solved],
  );

  const onUndo = useCallback(() => {
    if (!undo.length || solved || failed) return;
    const previous = undo[undo.length - 1];
    setUndo((u) => u.slice(0, -1));
    setHint(null);
    commit(previous, hints);
  }, [commit, hints, solved, undo]);

  const onHint = useCallback(() => {
    if (solved) return;
    const h = getHint(puzzle, marks);
    setHint(h);
    reportHint?.(h.kind, h.kind === 'step' ? h.step.technique : h.kind === 'mistake' ? h.reason : undefined);
    const count = hints + 1;
    setHints(count);
    onKeep({ marks, ms: elapsed(), hints: count });
  }, [elapsed, hints, marks, onKeep, puzzle, reportHint, solved]);

  const applyHint = useCallback(() => {
    if (!hint) return;
    const next = marks.slice();
    if (hint.kind === 'step') for (const i of hint.step.cells) next[i] = hint.step.mark;
    else if (hint.kind === 'reveal') for (const i of hint.cells) next[i] = hint.mark;
    else if (hint.kind === 'mistake') for (const i of hint.cells) next[i] = UNKNOWN;
    setUndo((u) => [...u.slice(-199), marks]);
    setHint(null);
    sound.tick();
    if (challenge?.kind === 'ink') {
      // A tent pitched by a hint uses a drop, like any other tent.
      const drops = next.filter((m, i) => m === TENT && marks[i] !== TENT).length;
      setUsed(used + drops);
      if (drops && used + drops >= room && !isSolved(puzzle, next)) setFailed(true);
    }
    commit(next, hints);
  }, [challenge?.kind, commit, hint, hints, marks, puzzle, room, used]);

  // Help paid with tokens, in the challenges only (hints stay free everywhere else).
  const buyHint = () => {
    if (!onSpend || tokens < HINT_COST || hint) return;
    onSpend(HINT_COST, 'hint');
    setTools((n) => n + 1);
    const h = tentHint(puzzle, marks);
    setHint(h);
    reportHint?.(h.kind, h.kind === 'mistake' ? h.reason : undefined);
  };
  const buyRoom = () => {
    if (!onSpend || !challenge || tokens < ROOM_COST) return;
    onSpend(ROOM_COST, 'room');
    setTools((n) => n + 1);
    setExtra((e) => e + (challenge.kind === 'race' ? ROOM_MS : ROOM_DROPS));
  };

  // A tap on a number whose line already has all its tents fills the rest of that line with grass.
  const onLine = useCallback(
    (kind: 'row' | 'col', index: number) => {
      if (solved || failed) return;
      const cells = Array.from({ length: puzzle.n }, (_, k) => (kind === 'row' ? index * puzzle.n + k : k * puzzle.n + index));
      const have = cells.filter((i) => marks[i] === TENT).length;
      const open = cells.filter((i) => !puzzle.trees[i] && marks[i] === UNKNOWN);
      if (have !== (kind === 'row' ? puzzle.rows[index] : puzzle.cols[index]) || !open.length) return;
      const next = marks.slice();
      for (const i of open) next[i] = GRASS;
      setUndo((u) => [...u.slice(-199), marks]);
      setHint(null);
      haptic.mark();
      sound.tick();
      commit(next, hints);
    },
    [commit, failed, hints, marks, puzzle, solved],
  );

  const problems = useMemo(() => visibleProblems(puzzle, marks), [puzzle, marks]);
  const focus = hint?.kind === 'step' ? hint.step.cells : hint?.kind === 'reveal' || hint?.kind === 'mistake' ? hint.cells : undefined;
  const because = hint?.kind === 'step' ? hint.step.because : undefined;
  const line = hint?.kind === 'step' ? hint.step.line : hint?.kind === 'mistake' ? hint.line : undefined;

  // The board is square, so on a short screen (a phone or an open foldable on its side, a tablet in landscape)
  // its height decides: everything above and below it must still fit, because the page does not scroll in play.
  // Large text makes the lines around the board taller, so the board gives up that room.
  const textScale = Math.max(1, Math.min(window.fontScale, MAX_TEXT_GROWTH));
  const chrome = (CHROME_HEIGHT + (challenge ? GAUGE_HEIGHT : 0)) * (1 + (textScale - 1) * CHROME_TEXT_SHARE) + insets.top + insets.bottom;
  // A 10 x 10 on a narrow phone uses the side margins too, so its squares stay as large as they can.
  const margin = puzzle.n >= 10 && window.width < NARROW ? space.s : space.l;
  const boardWidth = Math.floor(Math.max(BOARD_MIN, Math.min(window.width - margin * 2, 520, window.height - chrome)));
  // When the words under the board do not fit (large text, a short or split screen), the page scrolls.
  const [viewHeight, setViewHeight] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const overflows = pageHeight > viewHeight + 1;
  // After a win the page moves, so the reward is on screen when it happens.
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!solved || !freshWin.current || !reward) return;
    const timer = setTimeout(() => page.current?.scrollToEnd({ animated: true }), 800);
    return () => clearTimeout(timer);
  }, [solved]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = !marks.some((m) => m === GRASS || m === TENT);

  const tentsWanted = useMemo(() => puzzle.solution.filter(Boolean).length, [puzzle]);
  const tentsPlaced = marks.filter((m) => m === TENT).length;

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScrollView
        ref={page}
        style={styles.screen}
        contentContainerStyle={[styles.page, { paddingHorizontal: margin, paddingTop: insets.top + space.s, paddingBottom: space.xl + (failed ? insets.bottom : 0) }]}
        scrollEnabled={solved || failed || !!hint || overflows}
        onLayout={(e) => setViewHeight(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, height) => setPageHeight(height - space.xl)}
      >
        <View style={[styles.column, { width: boardWidth }]}>
          <View style={styles.bar}>
            <Pressable accessibilityRole="button" accessibilityLabel={t.game.back} onPress={solved ? (onDone ?? onExit) : onExit} hitSlop={8} style={styles.back}>
              <Chevron size={20} color={c.text} />
              <Type variant="label">{t.game.back}</Type>
            </Pressable>
            <Btn label={t.game.rules} kind="quiet" onPress={onRules} />
          </View>
          <Rule strong />
          <Type variant="title" accessibilityRole="header" style={styles.title}>
            {title}
          </Type>
          <View style={styles.metaRow}>
            <Type variant="label" tone="muted">
              {t.sizeLine(puzzle.n, puzzle.grade)}
            </Type>
            <Type variant="label" tone={tentsPlaced > tentsWanted ? 'accent' : 'muted'}>
              {t.game.tents(tentsPlaced, tentsWanted)}
            </Type>
          </View>
          {challenge && !solved ? (
            <View style={styles.gauge}>
              {challenge.kind === 'ink' ? (
                <InkGauge total={room} left={inkLeft} width={boardWidth} />
              ) : (
                <ClockGauge totalMs={room} leftMs={leftMs} width={boardWidth} />
              )}
            </View>
          ) : null}

          <View>
            <Board
              puzzle={puzzle}
              marks={marks}
              width={boardWidth}
              locked={solved || failed}
              focus={focus}
              because={because}
              line={line}
              problems={problems.touching}
              overLines={problems.over}
              onStrokeStart={onStrokeStart}
              onStrokeMove={onStrokeMove}
              onLine={onLine}
            />
            {solved ? (
              <View style={styles.stampOver} pointerEvents="none">
                <Stamp word={t.game.solvedStamp} animate={freshWin.current} />
              </View>
            ) : null}
          </View>

          {solved ? (
            <View style={styles.after}>
              {praise ? (
                <Type variant="title" accessibilityRole="header" style={[styles.center, styles.praise]}>
                  {praise}
                </Type>
              ) : null}
              <Type variant="bodyItalic" tone="muted" style={styles.center}>
                {challenge?.kind === 'race'
                  ? t.challenge.won.race(clock(Math.max(0, room - finalMs)))
                  : challenge?.kind === 'ink'
                    ? t.challenge.won.ink(inkLeft)
                    : t.game.solvedLine(clock(finalMs), hints)}
              </Type>
              {reward}
              {bestLine ? (
                <Type tone={news === 'new' ? 'accent' : 'muted'} style={[styles.center, styles.afterBtn]}>
                  {bestLine}
                </Type>
              ) : null}
              {afterLine ? (
                <Type tone="muted" style={[styles.center, styles.afterBtn]}>
                  {afterLine}
                </Type>
              ) : null}
              {afterExtra}
            </View>
          ) : failed && challenge ? (
            <View style={styles.after} accessibilityLiveRegion="polite">
              <Type variant="title" style={styles.center}>
                {t.challenge.lost[challenge.kind]}
              </Type>
              <Type tone="muted" style={[styles.center, styles.afterBtn]}>
                {t.challenge.closeness(
                  marks.filter((m, i) => m === TENT && puzzle.solution[i]).length,
                  tentsWanted,
                )}
              </Type>
              {bottles > 0 && onBottle ? <Btn label={t.challenge.bottle[challenge.kind](bottles)} onPress={spendBottle} style={styles.afterBtn} /> : null}
              {canContinue && onContinue && continues < MAX_CONTINUES ? (
                <Btn
                  kind={bottles > 0 && onBottle ? 'outline' : 'ink'}
                  label={challenge.kind === 'race' ? t.challenge.more.race(raceExtraMs(challenge.room) / 1000) : t.challenge.more.ink(INK_EXTRA)}
                  onPress={() => void keepPlaying()}
                  disabled={busy}
                  style={styles.afterBtn}
                />
              ) : null}
              {bottles < 1 && onShop ? <Btn label={t.challenge.getBottles} kind="outline" onPress={goShop} style={styles.afterBtn} /> : null}
              {onRetry ? <Btn label={t.challenge.again} kind={(canContinue && continues < MAX_CONTINUES) || (bottles > 0 && onBottle) ? 'outline' : 'ink'} onPress={tryAgain} style={styles.afterBtn} /> : null}
              <Btn label={t.game.home} kind="outline" onPress={onExit} style={styles.afterBtn} />
            </View>
          ) : hint ? (
            <View style={styles.note} accessibilityLiveRegion="polite">
              <Rule />
              <Type variant="bodyItalic" style={styles.noteText}>
                {t.hint(hint)}
              </Type>
              <View style={styles.noteActions}>
                {hint.kind !== 'solved' ? (
                  <Btn label={hint.kind === 'mistake' ? t.game.clearThem : t.game.markIt} kind="quiet" onPress={applyHint} />
                ) : null}
                <Btn label={t.game.gotIt} kind="quiet" onPress={() => setHint(null)} />
              </View>
              <Rule />
            </View>
          ) : challenge && empty ? (
            <Type tone="muted" style={[styles.center, styles.legend]}>
              {challenge.kind === 'race' ? t.challenge.intro.race(clock(challenge.room)) : t.challenge.intro.ink(challenge.room, tentsWanted)}
            </Type>
          ) : showLegend || empty ? (
            <Type tone="muted" style={[styles.center, styles.legend]}>
              {t.game.legend}
            </Type>
          ) : null}
        </View>
      </ScrollView>

      {solved ? (
        <View style={[styles.dock, { borderTopColor: c.rule, backgroundColor: c.bg, paddingBottom: insets.bottom + space.m }]}>
          <View style={[styles.tools, { width: boardWidth }]}>
            {onNext ? <Btn label={nextLabel ?? t.game.next} onPress={onNext} style={styles.tool} /> : <Btn label={t.game.home} onPress={onDone ?? onExit} style={styles.tool} />}
          </View>
        </View>
      ) : failed ? null : (
        <View style={[styles.dock, { borderTopColor: c.rule, backgroundColor: c.bg, paddingBottom: insets.bottom + space.m }]}>
          {challenge && onSpend ? (
            <Type variant="label" tone="muted" style={[styles.tokens, { width: boardWidth }]}>
              {t.career.tokens(tokens)}
            </Type>
          ) : null}
          <View style={[styles.tools, { width: boardWidth }]}>
            <Btn label={t.game.undo} kind="outline" onPress={onUndo} disabled={!undo.length} style={styles.tool} />
            {challenge ? null : <Btn label={stuck ? t.game.hintNudge : t.game.hint} kind={stuck ? 'ink' : 'outline'} onPress={onHint} style={styles.tool} />}
            {challenge && onSpend ? (
              <>
                <Btn label={t.game.hint} cost={HINT_COST} spoken={t.career.buyHint(HINT_COST)} kind="outline" onPress={buyHint} disabled={tokens < HINT_COST || !!hint} style={styles.tool} />
                <Btn
                  label={challenge.kind === 'race' ? t.career.time(ROOM_MS / 1000) : t.career.ink(ROOM_DROPS)}
                  cost={ROOM_COST}
                  spoken={challenge.kind === 'race' ? t.career.buyTime(ROOM_MS / 1000, ROOM_COST) : t.career.buyInk(ROOM_DROPS, ROOM_COST)}
                  kind="outline"
                  onPress={buyRoom}
                  disabled={tokens < ROOM_COST}
                  style={styles.tool}
                />
              </>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

/** Height of the back bar, title, size line and the Undo/Hint bar together (measured in the web build). */
const CHROME_HEIGHT = 236;
/** Height of the ink or clock gauge and the token line in a challenge. */
const GAUGE_HEIGHT = 96;
/** How much of that height is words, and so grows with the phone's text size. */
const CHROME_TEXT_SHARE = 0.6;
/** Phones narrower than this are "narrow". */
const NARROW = 400;
/** Never smaller than this, even on a very short window: below it the squares are too small to tap. */
const BOARD_MIN = 280;

const styles = StyleSheet.create({
  page: { alignItems: 'center' },
  column: { maxWidth: 520 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: tapMin },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: tapMin, paddingRight: space.m },
  title: { marginTop: space.l },
  gauge: { marginBottom: space.m },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.m, marginTop: space.xs, marginBottom: space.m },
  stampOver: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1 },
  dock: { alignItems: 'center', paddingTop: space.m, paddingHorizontal: space.l, borderTopWidth: hairline },
  tools: { flexDirection: 'row', gap: space.m, maxWidth: 520 },
  tool: { flex: 1, paddingHorizontal: space.xs },
  tokens: { marginBottom: space.s },
  note: { marginTop: space.l },
  noteText: { marginTop: space.m },
  noteActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.s, marginVertical: space.xs },
  legend: { marginTop: space.l },
  center: { textAlign: 'center' },
  after: { marginTop: space.l },
  afterBtn: { marginTop: space.m },
  praise: { marginBottom: space.s },
});
