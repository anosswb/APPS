/** Movement: slow and soft, nothing bounces. All of it stands still when the phone asks for reduced motion. */
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleProp, ViewStyle } from 'react-native';
import { motion } from '../theme/tokens';

export const NATIVE = Platform.OS !== 'web';

export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch((e) => console.warn('Reduce motion unknown', e));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);
  return still;
}

/** Comes in from a few points below. `delay` lets the pieces of a screen arrive one after the other. */
export function Rise({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const still = useStill();
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: motion.soft, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, [v, delay]);
  return <Animated.View style={[style, { opacity: v, transform: still ? [] : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

/** 0 → 1 → 0 forever. Still at 1 when motion is off. */
export function usePulse(duration: number, still: boolean, delay = 0): Animated.Value {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (still) { v.setValue(1); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0, duration, delay, easing: ease, useNativeDriver: NATIVE }),
      Animated.timing(v, { toValue: 1, duration, easing: ease, useNativeDriver: NATIVE }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, duration, still, delay]);
  return v;
}

/** 0 → 1, then again from 0, for things that drift by. */
export function useDrift(duration: number, still: boolean): Animated.Value {
  const v = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    if (still) { v.setValue(0.4); return; }
    v.setValue(0);
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [v, duration, still]);
  return v;
}

/** A bar that slides to its new length. */
export function Bar({ part, color, track, height }: { part: number; color: string; track: string; height: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: Math.max(0, Math.min(1, part)), duration: motion.soft, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v, part]);
  return (
    <Animated.View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={{ height, borderRadius: height / 2, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </Animated.View>
  );
}
