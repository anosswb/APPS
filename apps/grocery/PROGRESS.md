# PROGRESS.md — Snag (grocery deals at your 5 stores)

Launch order: **last** (its price sources carry a store-terms risk, DECISIONS.md 1 and 2 Dec 2026).

## Test app
APK of 23 Dec 2026: https://github.com/anosswb/APPS/actions/runs/51456031986 → Artifacts → **snag-test-apk** (GitHub deletes it on 6 Jan 2027). Emulator launch test passed on the same code: https://github.com/anosswb/APPS/actions/runs/51456036672. How to make a new one: `docs/builds.md`.

## Where it stands (23 Dec 2026)
- Look C "Widgets" (Anass, 2 Dec 2026): large titles, white cards on warm off-white, true black in dark, mint tile for the cheapest, Geist font.
- Built: guide → ZIP → pick up to 5 stores → tabs Search (default), Deals, Compare (your list), Stores → Settings (Auto/Dark/Light, Walmart status, Store check with a Verify button).
- Prices: Flipp weekly ads straight from the phone (no server, no key) and public store search pages read by the phone in a hidden page (Walmart and Target always; Kroger, ALDI, CVS, Walgreens when picked). The last good answer is kept and shown with its age.
- 362 tests pass (23 Dec 2026). Type check passes.
- New icon and opening screen (price tag with an S; two other options in `docs/icon-options/`).
- Screens checked in the web preview at 360 wide, normal and largest text, light and dark, with empty, loading, error, offline and blocked states. A store or weekly ad that cannot be read is said in words.
- No ads and no purchases. `docs/money.md` has a recommendation. `brief.md`, `world.md`, `retention.md` and `store.md` are still templates.

## Waiting for Anass
1. `docs/data-sources.md`: pick A, B, C or D before any store submission.
2. `docs/money.md`: accept or change the money plan.
3. Icon: keep the price tag, or pick another.

## Not checked
- The largest text size and the states on a real phone (checked only in the web preview).
- The icon and opening screen on a real phone; the emulator screenshot could not be downloaded.
- Which store pages a phone in the US can really read. Walgreens' reader is a guess (no products seen in the saved page).
- The app on a real phone since the builds of 2-3 Dec: haptics, gestures, keyboard, Reduce Motion, TalkBack.
- iPhone: never built or run.
- Product photos are flyer clippings (price text inside), not cropped.
- The name "Snag" (stores, trademark).
- No US native has read the words.

## Ideas, not done
- The Compare tab waits for Walmart before it shows weekly-ad results; show the ads first, as Search does.
- Fill `brief.md` from real reviews (`/mine-reviews`) before more features.
- A privacy page and `store.md` are needed before any submission.
- Crop the flyer photos to the product.
