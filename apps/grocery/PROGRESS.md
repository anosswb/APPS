# PROGRESS.md — Snag (grocery deals at your 5 stores)

Launch order: **last** (its price sources carry a store-terms risk, DECISIONS.md 1 and 2 Dec 2026).

## Test app
No APK is downloadable right now: GitHub keeps them 14 days, and the builds of 2 and 3 Dec 2026 are gone. How to get a new one: `docs/builds.md`.

## Where it stands (23 Dec 2026)
- Look C "Widgets" (Anass, 2 Dec 2026): large titles, white cards on warm off-white, true black in dark, mint tile for the cheapest, Geist font.
- Built: guide → ZIP → pick up to 5 stores → tabs Search (default), Deals, Compare (your list), Stores → Settings (Auto/Dark/Light, Walmart status, Store check with a Verify button).
- Prices: Flipp weekly ads straight from the phone (no server, no key) and public store search pages read by the phone in a hidden page (Walmart and Target always; Kroger, ALDI, CVS, Walgreens when picked). The last good answer is kept and shown with its age.
- 360 tests pass (23 Dec 2026). Type check passes.
- No app icon yet (default). No ads and no purchases. `docs/money.md`, `brief.md`, `world.md`, `retention.md` and `store.md` are still templates.

## Not checked
- Which store pages a phone in the US can really read. Walgreens' reader is a guess (no products seen in the saved page).
- The app on a real phone since the builds of 2-3 Dec: haptics, gestures, keyboard, Reduce Motion, TalkBack.
- iPhone: never built or run.
- Product photos are flyer clippings (price text inside), not cropped.
- The name "Snag" (stores, trademark).
- No US native has read the words.
