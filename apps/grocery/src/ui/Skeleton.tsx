import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { t } from '../i18n/en';
import { themed } from '../theme/theme';
import { motion, radius, space } from '../theme/tokens';
import { useReduceMotion } from './useReduceMotion';

const useS = themed((c) => ({
  box: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: radius.card, marginBottom: space.s },
}));

/** Loading placeholder: a plain card-coloured block. It breathes slowly unless Reduce Motion is on. */
export function Skeleton({ height }: { height: number }) {
  const s = useS();
  const reduce = useReduceMotion();
  const a = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) {
      a.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 0.55, duration: motion.page * 3, useNativeDriver: true }),
        Animated.timing(a, { toValue: 1, duration: motion.page * 3, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, a]);
  return <Animated.View accessibilityLabel={t.common.loading} style={[s.box, { height, opacity: a }]} />;
}
