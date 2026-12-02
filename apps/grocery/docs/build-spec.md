# Build spec — Snag (working title), grocery deals compared at your 5 stores
Approved by Anass on 2 Dec 2026: look C v2 (`docs/look-c2.html`, picture `research/2026-12-02-grocery-look-c2.png`). Background: `briefs/22-grocery-list-prices.md`, `research/2026-12-01-grocery-price-sources.md`.

## What v1 does
1. **Setup (first run):** ZIP code → the app lists grocery stores that publish a weekly ad near that ZIP (Flipp flyers, category contains "Groceries") → the user picks up to **5 stores** (Walmart is offered as a 6th choice inside the 5, see below). A short animated guide (3 pages) before setup.
2. **The list (home):** user adds items by name ("eggs", "milk") with the + button. No prices typed, ever. For each item the app finds this week's deals at the chosen stores. Home shows: best store this week (most items on sale), the 5 store chips with deal counts, then one card per item (photo, store, price, old price if any, "ends Tue" pill; lime pill when it ends today). Items with no deal show "No deal this week" at the bottom.
3. **Item screen:** big photo, the item at each chosen store (price, details, unit price when the size is known), cheapest **per unit** highlighted in lime. BOGO and "2 for $X" shown as text when no single price exists.
4. **Deals tab:** every food deal this week at the chosen stores, grouped by store, searchable. Tap one to add it to the list.
5. **Stores tab:** chosen stores (change ZIP, add/remove, max 5), when each weekly ad ends.
6. Settings inside Stores tab (gear): look Auto/Dark/Light, data source note, licences, privacy.

## Data
- Flipp (keyless, from the phone): `https://backflipp.wishabi.com/flipp/items/search?locale=en-us&postal_code=<ZIP>&q=<query>` and flyers list `https://backflipp.wishabi.com/flipp/flyers?locale=en-us&postal_code=<ZIP>`. Photos: `clean_image_url` (f.wishabi.net). Cache answers on the phone for 12 hours per ZIP+query. Real samples in `src/logic/fixtures/`.
- Walmart (experimental): the phone fetches `https://www.walmart.com/search?q=<query>` and reads prices from the `__NEXT_DATA__` JSON. Servers are blocked; phones not tested. Show a status line in Settings: "Walmart: working / blocked". If blocked, Walmart is simply missing; nothing breaks.
- Flipp returns noise: "Deer Park water" for bread, "Kahlua" for coffee, marshmallows for milk. Keep an item only if its name contains the query word (or a known synonym/plural) as a whole word, `_L2` is a food category, and it is not alcohol/pet/non-food.
- Prices: `current_price` may be null (BOGO: use `pre_price_text`/`sale_story`); `pre_price_text` "2/" or "2 FOR" means current_price is for 2; `post_price_text` "lb" / "Per Lb." = per pound; "with digital coupon" / "with card" = a condition to show. `original_price` = old price when present. Dates: `valid_to` → "ends today" / "ends Tue".
- Unit price: parse counts and sizes from the name and texts ("18 ct", "12 ct", "dozen", "10 oz", "1 gal", "half gallon", "per lb"). If the size is unknown, compare by price only and say so.

## Code (same proven stack as apps/pickleball: Expo SDK 58, RN 0.88, React 19, TS strict, no Expo Router, AsyncStorage with SCHEMA)
- `src/logic/` pure functions with jest tests using the fixtures: `flipp.ts` (types + parse), `match.ts` (noise filter), `price.ts` (price parse, conditions, dates), `unit.ts` (unit price), `compare.ts` (best per item, best store, counts), `walmart.ts` (parse __NEXT_DATA__ from HTML, tested with a small hand-made HTML sample).
- `src/data/` fetchers (Flipp, Walmart) + cache; `src/state/` storage with SCHEMA.
- `src/theme/tokens.ts` only place for colours/sizes (C v2: bg #0C1712, card #14231C, line #2B4037, ink #F1EBDD, mute #A9B3A8, dim #7C877E, lime #C9F25B; light mode designed on its own: warm off-white bg, white cards, deep green ink, lime darkened for contrast). Fonts: Fraunces 600 (titles, item names), Archivo 400/700/900 (text and numbers) via @expo-google-fonts, both SIL OFL.
- `src/i18n/en.ts` all words; `APP_NAME = 'Snag'`.

## Lessons from Dinkline (must follow)
- No SVG gradients with see-through colours (black blobs on Android). Borders and fills are plain colours.
- Buttons and cards have visible edges (3:1 on the background). A line under every screen and section title. One job per screen; few colours.
- expo-build-properties: minify and shrink resources off. Emulator launch test in CI.
- Calm words, no "!". Soft haptics only.
- Checks: `npx tsc --noEmit`, `npx jest`, `npx expo export --platform web` and a 390×844 screenshot of each screen (web uses fixture data because the browser cannot call Flipp).
