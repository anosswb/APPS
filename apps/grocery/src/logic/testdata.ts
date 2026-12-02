// Test helper: the real Flipp samples (ZIP 45202, captured 1 Dec 2026).
import { parseFlyers, parseItems } from './flipp';

/* eslint-disable @typescript-eslint/no-require-imports */
const raw: Record<string, unknown> = {
  bananas: require('./fixtures/flipp-45202-bananas.json'),
  bread: require('./fixtures/flipp-45202-bread.json'),
  butter: require('./fixtures/flipp-45202-butter.json'),
  cereal: require('./fixtures/flipp-45202-cereal.json'),
  'chicken breast': require('./fixtures/flipp-45202-chicken_breast.json'),
  coffee: require('./fixtures/flipp-45202-coffee.json'),
  eggs: require('./fixtures/flipp-45202-eggs.json'),
  milk: require('./fixtures/flipp-45202-milk.json'),
};

export const fixtureItems = (q: string) => parseItems(raw[q]);
export const fixtureResults = () => Object.fromEntries(Object.keys(raw).map((q) => [q, parseItems(raw[q])]));
export const fixtureFlyers = () => parseFlyers(require('./fixtures/flipp-flyers-45202.json'));

/** Wednesday 2 Dec 2026, 9 am US Eastern (UTC-5). */
export const NOW = new Date('2026-12-02T14:00:00Z');
export const EASTERN = -300;
/** Tuesday 1 Dec 2026, 9 am Eastern: the day the samples were taken. */
export const NOW_DEC1 = new Date('2026-12-01T14:00:00Z');
