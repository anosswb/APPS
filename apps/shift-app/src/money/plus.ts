/**
 * Plus. Only iPhone can sell it (Google cannot pay a developer in Morocco: research/2026-11-13-market-facts.md).
 * The switch is on only on iPhone with the key and both product IDs filled in (src/money/config.ts).
 * While it is off, NOTHING is locked, on any phone.
 */
import { Platform } from 'react-native';
import { Saved } from '../store';
import { PRODUCT_IDS, RC_IOS_KEY } from './config';

export const PURCHASES_LIVE = Platform.OS === 'ios' && RC_IOS_KEY !== '' && PRODUCT_IDS.monthly !== '' && PRODUCT_IDS.yearly !== '';

/**
 * Test builds only (set in the APK workflow): show the Plus page so Anass can judge it (his call, 21 Nov 2026).
 * It charges nothing and locks nothing. A store build never sets this.
 */
export const PLUS_PREVIEW = !PURCHASES_LIVE && process.env.EXPO_PUBLIC_PLUS_PREVIEW === '1';

export const SHOWS_PLUS = PURCHASES_LIVE || PLUS_PREVIEW;

export const hasPlus = (d: Saved) => !PURCHASES_LIVE || d.plus;
