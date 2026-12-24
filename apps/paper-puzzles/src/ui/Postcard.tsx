import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { cardAt, Land } from '../game/postcards';
import { hashString, mulberry32, Rng } from '../game/rng';
import { useTheme } from '../theme/ThemeContext';
import { cardInks, cardPaper, cardPencil } from '../theme/tokens';

const W = 320;
const H = 200;
const HORIZON = 128;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** A line of land from the left edge to the right, closed down to `base`. */
function ridge(rng: Rng, land: Land, y: number, tall: number, base: number): string {
  let d = `M0 ${base}L0 ${r1(y - tall * 0.3)}`;
  if (land === 'peaks') {
    let x = 0;
    while (x < W) {
      const half = 26 + rng() * 34;
      const top = y - tall * (0.55 + rng() * 0.45);
      d += `L${r1(x + half)} ${r1(top)}L${r1(x + half * 1.35)} ${r1(top + tall * 0.22)}L${r1(x + half * 1.55)} ${r1(top + tall * 0.18)}L${r1(x + half * 2)} ${r1(y - tall * 0.2 * rng())}`;
      x += half * 2;
    }
  } else if (land === 'mesas') {
    let x = 0;
    while (x < W) {
      const gap = 14 + rng() * 34;
      const flat = 34 + rng() * 48;
      const top = y - tall * (0.5 + rng() * 0.5);
      d += `L${r1(x + gap)} ${r1(y)}L${r1(x + gap + 7)} ${r1(top + 7)}L${r1(x + gap + 11)} ${r1(top)}L${r1(x + gap + flat)} ${r1(top)}L${r1(x + gap + flat + 5)} ${r1(top + 8)}L${r1(x + gap + flat + 12)} ${r1(y)}`;
      x += gap + flat + 12;
    }
  } else {
    let x = 0;
    while (x < W) {
      const wide = 80 + rng() * 70;
      d += `Q${r1(x + wide / 2)} ${r1(y - tall * (0.8 + rng() * 0.7))} ${r1(x + wide)} ${r1(y - tall * 0.25)}`;
      x += wide;
    }
  }
  return `${d}L${W + 200} ${base}Z`;
}

function pine(x: number, base: number, h: number): string {
  const w = h * 0.3;
  const at = (dx: number, up: number) => `${r1(x + dx * w)} ${r1(base - up * h)}`;
  return `M${at(0, 1)}L${at(0.5, 0.68)}L${at(0.25, 0.68)}L${at(0.78, 0.38)}L${at(0.4, 0.38)}L${at(1, 0.08)}L${at(0.12, 0.08)}L${at(0.12, 0)}L${at(-0.12, 0)}L${at(-0.12, 0.08)}L${at(-1, 0.08)}L${at(-0.4, 0.38)}L${at(-0.78, 0.38)}L${at(-0.25, 0.68)}L${at(-0.5, 0.68)}Z`;
}

function cactus(x: number, base: number, h: number): string {
  const w = Math.max(2.5, h * 0.09);
  const bar = (cx: number, from: number, to: number) => `M${r1(cx - w)} ${r1(base - from * h)}L${r1(cx - w)} ${r1(base - to * h + w)}Q${r1(cx)} ${r1(base - to * h - w)} ${r1(cx + w)} ${r1(base - to * h + w)}L${r1(cx + w)} ${r1(base - from * h)}Z`;
  const arm = h * 0.26;
  return `${bar(x, 0, 1)}${bar(x - arm, 0.4, 0.74)}M${r1(x - arm - w)} ${r1(base - 0.4 * h)}h${r1(arm + w)}v${r1(-w * 1.6)}h${r1(-arm)}Z${bar(x + arm, 0.52, 0.86)}M${r1(x + arm + w)} ${r1(base - 0.52 * h)}h${r1(-arm - w)}v${r1(-w * 1.6)}h${r1(arm)}Z`;
}

interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
}

/** The ten layers of one card, in the order they are drawn. The same card number is always the same picture. */
function layersOf(index: number): Shape[][] {
  const card = cardAt(index);
  const ink = cardInks[card.ink];
  const rng = mulberry32(hashString(`postcard-${index}`));
  const dark = card.ink === 'night' || card.ink === 'dusk';
  const plant = card.land === 'mesas' ? cactus : pine;
  const circle = (x: number, y: number, r: number) => `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

  const sunX = 70 + rng() * 180;
  const sunY = card.ink === 'dusk' || card.ink === 'dawn' ? 78 + rng() * 14 : 40 + rng() * 16;
  const shore = card.water ? 156 : HORIZON;

  const farTrees: string[] = [];
  for (let x = 4; x < W; x += 9 + rng() * 15) if (card.land !== 'mesas' || rng() < 0.3) farTrees.push(plant(x, HORIZON + 6 + rng() * 3, 15 + rng() * 14));

  // big plants frame the picture on both sides and leave the middle for the camp
  const bigTrees: string[] = [];
  const sizes = card.land === 'mesas' ? [58, 40] : [132, 104, 74];
  sizes.forEach((h, i) => {
    bigTrees.push(plant(16 + i * 25 + rng() * 6, 188 + rng() * 6, h + rng() * 14));
    if (i < sizes.length - 1) bigTrees.push(plant(W - 14 - i * 27 - rng() * 6, 190 + rng() * 6, h * 0.86 + rng() * 14));
  });

  const campX = 158 + rng() * 20;
  const campY = 182;
  const fireX = campX + 52;

  let water = '';
  if (card.water) for (let i = 0; i < 9; i++) water += `M${r1(sunX - 34 + rng() * 60)} ${r1(134 + i * 2.3)}h${r1(8 + rng() * 26)}`;

  let last = '';
  if (dark) for (let i = 0; i < 34; i++) last += circle(rng() * W, rng() * 74, rng() < 0.2 ? 1.3 : 0.7);
  else for (let i = 0; i < 5; i++) {
    const x = 120 + i * 13 + rng() * 9;
    const y = 30 + Math.abs(i - 2) * 6 + rng() * 6;
    last += `M${r1(x - 6)} ${r1(y - 2)}Q${r1(x - 3)} ${r1(y - 5)} ${r1(x)} ${r1(y)}Q${r1(x + 3)} ${r1(y - 5)} ${r1(x + 6)} ${r1(y - 2)}`;
  }

  return [
    [
      { d: `M0 0H${W}V${HORIZON + 4}H0Z`, fill: ink.sky[2] },
      { d: `M0 0H${W}V76Q240 88 160 78T0 82Z`, fill: ink.sky[1] },
      { d: `M0 0H${W}V38Q250 50 150 40T0 46Z`, fill: ink.sky[0] },
    ],
    [{ d: circle(sunX, sunY, card.ink === 'night' ? 13 : 19), fill: ink.sun }],
    [{ d: ridge(rng, card.land, HORIZON, 66, HORIZON + 4), fill: ink.far }],
    [{ d: ridge(rng, card.land === 'peaks' ? 'hills' : card.land, HORIZON + 2, 30, HORIZON + 14), fill: ink.near }],
    card.water
      ? [
          { d: `M0 ${HORIZON + 2}H${W}V${H}H0Z`, fill: ink.sky[1] },
          { d: water, stroke: ink.sun, width: 1.4 },
          { d: `M0 ${shore + 6}Q80 ${shore - 6} 170 ${shore + 2}T${W} ${shore - 2}V${H}H0Z`, fill: ink.ground },
        ]
      : [{ d: `M0 ${shore + 2}Q90 ${shore - 6} 180 ${shore + 4}T${W} ${shore}V${H}H0Z`, fill: ink.ground }],
    [{ d: farTrees.join(''), fill: ink.near }],
    [{ d: bigTrees.join(''), fill: ink.tree }],
    [
      { d: `M${r1(campX)} ${campY - 40}L${r1(campX + 31)} ${campY}H${r1(campX - 31)}Z`, fill: ink.tent },
      { d: `M${r1(campX)} ${campY - 28}L${r1(campX + 11)} ${campY}H${r1(campX - 11)}Z`, fill: dark ? ink.light : ink.tree },
      { d: `M${r1(campX)} ${campY - 38}V${campY - 47}`, stroke: ink.tent, width: 2 },
    ],
    [
      { d: `M${r1(fireX - 9)} ${campY + 3}l18 -4M${r1(fireX - 9)} ${campY - 1}l18 4`, stroke: ink.tree, width: 3 },
      { d: `M${r1(fireX)} ${campY - 19}q8 8 6 13q-2 6 -6 6q-5 0 -6 -6q0 -5 6 -13Z`, fill: ink.light },
      { d: `M${r1(fireX + 1)} ${campY - 24}q-7 -9 0 -17t0 -17`, stroke: dark ? ink.sky[2] : ink.near, width: 1.5 },
    ],
    [dark ? { d: last, fill: ink.sun } : { d: last, stroke: ink.tree, width: 1.5 }],
  ];
}

/**
 * One postcard, `layers` of ten inked in. What is still to come shows as a faint pencil sketch.
 * `fresh` = the last layer was just won, and is inked in while you watch.
 */
export function Postcard({ index, layers, width, fresh, label }: { index: number; layers: number; width: number; fresh?: boolean; label: string }) {
  const { c } = useTheme();
  const all = useMemo(() => layersOf(index), [index]);
  const height = Math.round((width * H) / W);
  const steady = fresh ? layers - 1 : layers;
  const ink = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  useEffect(() => {
    if (fresh) Animated.timing(ink, { toValue: 1, duration: 900, delay: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
  }, [fresh, ink]);

  const inked = (shapes: Shape[], key: number) => (
    <G key={key}>
      {shapes.map((s, i) => (
        <Path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.width} strokeLinecap="round" />
      ))}
    </G>
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.frame, { width, height, borderColor: c.text, backgroundColor: cardPaper }]}>
      <Svg width={width - 2} height={height - 2} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Rect x={0} y={0} width={W} height={H} fill={cardPaper} />
        {all.slice(0, steady).map(inked)}
        {all.slice(steady).map((shapes, i) => (
          <G key={`sketch${i}`} opacity={0.4}>
            {shapes.slice(0, 1).map((s, k) => (
              <Path key={k} d={s.d} fill="none" stroke={cardPencil} strokeWidth={0.9} />
            ))}
          </G>
        ))}
      </Svg>
      {fresh && layers > 0 ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: ink }]}>
          <Svg width={width - 2} height={height - 2} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
            {inked(all[layers - 1], 0)}
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ frame: { borderWidth: 1, overflow: 'hidden' } });
