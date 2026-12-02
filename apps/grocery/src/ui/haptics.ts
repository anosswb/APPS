import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** One soft tap. Only on add and remove. */
export function soft(): void {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch((e) => console.warn(`[haptics] ${String(e)}`));
}
