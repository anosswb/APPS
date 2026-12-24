/**
 * The postcards: every ink level won draws one more layer of a camping picture, ten wins finish it.
 * This file knows which card and how far; `ui/Postcard.tsx` draws it.
 */
import type { CardInk } from '../theme/tokens';

export const LAYERS = 10;
/** Tokens for a finished card. */
export const CARD_TOKENS = 5;

export type Land = 'peaks' | 'hills' | 'mesas';
export interface Card {
  /** index into the names in en.ts */
  name: number;
  ink: CardInk;
  land: Land;
  water: boolean;
}

const CARDS: Omit<Card, 'name'>[] = [
  { ink: 'dawn', land: 'peaks', water: true },
  { ink: 'day', land: 'hills', water: false },
  { ink: 'desert', land: 'mesas', water: false },
  { ink: 'night', land: 'peaks', water: true },
  { ink: 'autumn', land: 'hills', water: true },
  { ink: 'winter', land: 'peaks', water: false },
  { ink: 'dusk', land: 'hills', water: true },
  { ink: 'day', land: 'peaks', water: true },
  { ink: 'dusk', land: 'mesas', water: false },
  { ink: 'autumn', land: 'peaks', water: false },
  { ink: 'night', land: 'hills', water: false },
  { ink: 'dawn', land: 'hills', water: true },
];
export const CARD_COUNT = CARDS.length;

/** After the last card the set starts again with new drawings. */
export function cardAt(index: number): Card {
  const name = index % CARD_COUNT;
  return { name, ...CARDS[name] };
}

/** Where a player on ink level `level` stands: the card being drawn, and how many layers it has. */
export function cardProgress(level: number): { index: number; layers: number } {
  const won = Math.max(0, level - 1);
  return { index: Math.floor(won / LAYERS), layers: won % LAYERS };
}

/** Did winning `level` finish a card? */
export const finishesCard = (level: number): boolean => level % LAYERS === 0;
