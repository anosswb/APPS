/**
 * The signature: a plant on the horizon under a sky that follows the clock. By day the sun crosses on its arc, by night
 * the moon does, the stars come out and the windows light up. The near buildings have the page's own colour, so the
 * page seems to rise into a skyline. Drawn in code, by us (RIGHTS.md).
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { motion, onSky, size, skyAt } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { useDrift, usePulse, useStill } from './Motion';

/** The skyline is drawn on a 400 wide strip, 120 high, ground at 120. */
const FAR = 'M0 120V92h26V78h10v14h30V70l14-10 14 10v22h34V84h48v8h16V64h7v28h9V58h7v34h40V80l18-12 18 12v12h30V74h12v18h44V86H400V120Z';
const NEAR = 'M0 120V104h18V88h34v-8h6v8h10v16h14V50h9v54h7V42h9v62h12V84c0-9 34-9 34 0v20h10V84c0-9 34-9 34 0v20h16V82l16-11v11l16-11v11l16-11v11l16-11v33h12V96h22V30h-34v-4h34v-8h4v8h38v3l-38 4v63h26v8H400V120Z';
/** crane cable and hook, light poles, water tower legs */
const LINES = 'M299 30v22M296 52h6M331 18l-28 8M335 18l34 9M379 104V86M375 86h8M21 88V74M17 74h8';
const WINDOWS: [number, number][] = [[24, 94], [32, 94], [40, 94], [205, 90], [213, 90], [221, 90], [229, 97], [237, 90], [245, 97], [253, 90], [133, 96], [176, 96], [86, 60], [104, 52]];

/** The same stars every night: a fixed list, not random at each open. */
const STARS = Array.from({ length: 46 }, (_, i) => { const a = Math.sin(i * 127.1) * 43758.5453, b = Math.sin(i * 311.7) * 12543.123; return { x: a - Math.floor(a), y: (b - Math.floor(b)) * 0.62, r: 0.6 + (i % 5) * 0.22, g: i % 3 }; });

export function Scene({ width, height, minutes }: { width: number; height: number; minutes: number }) {
  const c = useTheme();
  const still = useStill();
  const h = minutes / 60;
  const colors = useMemo(() => skyAt(c, minutes), [c, minutes]);
  const night = h < 5 || h >= 20.5 ? 1 : h < 6.5 ? (6.5 - h) / 1.5 : h >= 19 ? (h - 19) / 1.5 : 0;
  const sunUp = h >= 6 && h < 20;
  const part = sunUp ? (h - 6) / 14 : (h >= 20 ? h - 20 : h + 4) / 10;
  const k = width / 400, ground = 120 * Math.min(k, 1.5);
  const top = height - ground;
  // The arc goes from one end of the horizon to the other, above the buildings.
  const rise = height * 0.17, x = width * (0.06 + 0.88 * part), y = top + ground * 0.55 - Math.sin(part * Math.PI) * rise;
  const one = usePulse(motion.twinkle, still), two = usePulse(motion.twinkle * 1.4, still, 500), three = usePulse(motion.twinkle * 1.9, still, 900);
  const glow = usePulse(motion.twinkle * 1.6, still);
  const steam = useDrift(motion.steam, still);
  const puff = (left: number, up: number, late: number) => {
    const v = Animated.modulo(Animated.add(steam, late), 1);
    return (
      <Animated.View key={`${left}-${late}`} style={{ position: 'absolute', left: left * k, top: top + up * (ground / 120) - 14, width: 16, height: 16, borderRadius: 8, backgroundColor: c.scene.steam,
        opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
        transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 46] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -44] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.6] }) }] }} />
    );
  };
  return (
    <View pointerEvents="none" style={{ width, height, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={[colors[0], colors[1], colors[2], colors[3]]} locations={[0, 0.38, 0.76, 1]} style={StyleSheet.absoluteFill} />
      {night > 0 && [one, two, three].map((v, g) => (
        <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), night) }]}>
          <Svg width={width} height={height}>{STARS.filter((s) => s.g === g).map((s, i) => <Circle key={i} cx={s.x * width} cy={s.y * height} r={s.r} fill={onSky.text} />)}</Svg>
        </Animated.View>
      ))}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path d={Array.from({ length: 33 }, (_, i) => { const p = i / 32; return `${i ? 'L' : 'M'}${width * (0.06 + 0.88 * p)} ${top + ground * 0.55 - Math.sin(p * Math.PI) * rise}`; }).join('')} stroke={onSky.arc} strokeWidth={1.5} strokeDasharray="1 7" strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={{ position: 'absolute', left: x - size.sun2 * 2.5, top: y - size.sun2 * 2.5, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }}>
        <Svg width={size.sun2 * 5} height={size.sun2 * 5}>
          <Defs><RadialGradient id="halo" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={onSky.disc} stopOpacity={0.42} /><Stop offset="1" stopColor={onSky.disc} stopOpacity={0} /></RadialGradient></Defs>
          <Circle cx={size.sun2 * 2.5} cy={size.sun2 * 2.5} r={size.sun2 * 2.5} fill="url(#halo)" />
        </Svg>
      </Animated.View>
      <Svg width={size.sun2} height={size.sun2} viewBox="0 0 30 30" style={{ position: 'absolute', left: x - size.sun2 / 2, top: y - size.sun2 / 2 }}>
        {sunUp ? <Circle cx="15" cy="15" r="12" fill={onSky.disc} /> : <Path d="M19 3.5a12 12 0 1 0 8 15.6A10 10 0 0 1 19 3.500Z" fill={onSky.disc} />}
      </Svg>
      {puff(86, 50, 0)}{puff(86, 50, 0.5)}{puff(102, 42, 0.25)}{puff(102, 42, 0.75)}
      <Svg width={width} height={ground} viewBox="0 0 400 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top }}>
        <Path d={FAR} fill={c.scene.far} />
        <Path d={NEAR} fill={c.bg} />
        <Path d={LINES} stroke={c.bg} strokeWidth={2} fill="none" />
        <G opacity={0.25 + 0.75 * night}>{WINDOWS.map(([a, b], i) => <Rect key={i} x={a} y={b} width={4} height={3} rx={0.6} fill={c.scene.window} opacity={i % 4 === 1 ? 0.45 : 1} />)}</G>
      </Svg>
    </View>
  );
}
