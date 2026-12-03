# PROGRESS.md — Snag (grocery deals at your 5 stores)

## Download the test app
APK 6 (3 Dec 2026, Verify button for blocked stores, full ALDI lists): https://github.com/anosswb/APPS/actions/runs/47029556208 → Artifacts → **snag-test-apk**. Launch test passed.
APK 5 (2 Dec 2026, honey is honey: head-noun search rule, Other products, Walmart sponsored items skipped): https://github.com/anosswb/APPS/actions/runs/46866768504 → Artifacts → **snag-test-apk**.
APK 4 (2 Dec 2026, look C, all prices + details, faster search, search logic from the 300-search audit): https://github.com/anosswb/APPS/actions/runs/46824600283 → Artifacts → **snag-test-apk**. Launch test passed (PR #82).
APK 3 (2 Dec 2026, Search tab, store pages read by the phone, Store check): https://github.com/anosswb/APPS/actions/runs/46817490568 → Artifacts → **snag-test-apk**.
APK 2 (2 Dec 2026, fixes from the first phone test: keyboard, store chips, offer sheets, smarter coffee): https://github.com/anosswb/APPS/actions/runs/46794126266 → Artifacts → **snag-test-apk**. Launch test passed.
First APK (2 Dec 2026): https://github.com/anosswb/APPS/actions/runs/46783999755 → Artifacts → **snag-test-apk**. Emulator launch test passed before merge (guide shown, no crash): https://github.com/anosswb/APPS/actions/runs/46782648117

## Where it stands (2 Dec 2026)
- Look C v2 approved by Anass ("Ok its good"): dark green, serif names, lime only for the best price, bordered cards, real product photos.
- v1 built: guide → ZIP → pick up to 5 stores (from weekly ads near the ZIP, Walmart as an experimental extra) → your list (best store, deals per item) → item compare (cheapest per unit when sizes are known) → deals (search, tap to add) → stores → settings (Auto/Dark/Light, Walmart status).
- Data: Flipp weekly ads straight from the phone (no server, no key, free). Walmart page read by the phone (not tested on a real phone yet).
- 81 tests (logic on real ZIP 45202 data + storage). Screens: `docs/screens/` (web preview with fixture data).

## Next for Anass
1. Install the first test APK (steps in `docs/builds.md`) and type your own ZIP, or a US ZIP like 45202.
2. Look at: does Walmart say "working" in Settings? Are the deals right? What looks wrong or slow?

## Not checked
- A live Flipp call from a phone, the Walmart fetch from a phone, haptics, gestures, the keyboard, Reduce Motion.
- Photos are flyer clippings (price text inside); not cropped to the product yet.
- No icon yet (default). No ads, no purchases yet (money plan comes after the phone test).
- Name "Snag" not checked (stores, trademark).
