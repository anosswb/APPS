// Web only (screenshots and checks): the browser cannot call Flipp, so the real samples from 1 Dec 2026 stand in.
import type { FlippItem, Flyer } from '../logic/flipp';
import { fixtureFlyers, fixtureItems } from '../logic/testdata';

export const webFlyers = (): Flyer[] => fixtureFlyers();
export const webItems = (query: string): FlippItem[] => fixtureItems(query.trim().toLowerCase());
