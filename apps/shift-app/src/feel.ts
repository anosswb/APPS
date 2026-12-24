/** How the app feels under the thumb. A light tick for a mark, a firmer one for clocking in and out. Silent in the browser. */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const run = (f: () => Promise<void>) => { if (Platform.OS !== 'web') f().catch((e) => console.warn('No vibration', e)); };
export const tick = () => run(() => Haptics.selectionAsync());
export const thud = () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const done = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
