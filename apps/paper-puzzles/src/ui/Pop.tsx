import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

/** A tent lands on the page with a small press, like a stamp. A fifth of a second, on the tapped square only. */
export function Pop({ children }: { children: React.ReactNode }) {
  const scale = useRef(new Animated.Value(1.35)).current;
  useEffect(() => {
    Animated.timing(scale, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
