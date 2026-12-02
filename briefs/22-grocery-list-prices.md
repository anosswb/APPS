# 22 — Grocery list that remembers store prices (plan, waiting for Anass's yes)
Written 1 Dec 2026. Proof: `research/ideas/grocery-price-book.md` (28/40, 70/100). Working title only; the name is checked at step 4.

## In one line
A grocery list for US shoppers that remembers what each item cost at each store, and tells you which store is cheapest for today's list.

## The person
An American who shops at 2–4 stores (Walmart, Aldi, Kroger, Costco, Target) and feels prices going up. Today they use a notes app, a spreadsheet or their memory (Reddit r/Frugal, seen). Enchlist users ask for a sales tax field, a barcode that works and coupons (reviews, seen).

## Version 1 does 3 things
1. **The list.** Add items fast (type, voice or barcode). Check them off in the store. Big, one-hand, works offline.
2. **Price memory.** Each item remembers its last price at each store, the price per unit (per oz, per lb, per count) and the sale price with an end date. One tap to update a price while you shop.
3. **The cheapest store.** At the top of the list: "Aldi: $41.20 · Walmart: $46.85 · Kroger: $52.10". Tap a store to see which items are cheaper elsewhere.

Also in v1: sales tax per store (Enchlist users asked for it), the total of the cart while you shop, barcode scan → product name from Open Food Facts (credit shown in the app, ODbL).

## Version 1 does NOT do
No accounts. No live store prices (Kroger terms forbid storing them, seen). No coupons database. No meal planner, no recipes, no AI. No sharing with a partner (v2, small server). No money advice and no "you will save $X" promises.

## Version 1.1 (if v1 is used)
Receipt scan: photo of the receipt, text read on the phone (free), each line matched to an item, the user confirms. This is the hardest part (receipts say "GV WHL MLK GAL"), so it comes after the core works.

## Screens
1. List (home): items, checkboxes, cheapest-store bar on top.
2. Item: price per store, per-unit, sale price + end date, small price history.
3. Stores: your stores, tax rate, order.
4. Shopping mode: one store chosen, big rows, running total with tax.
5. Settings: privacy, Open Food Facts credit, unlock, export (CSV).

## How it earns (playbook/07: ads on tools earn little, tools earn on iPhone)
- **iPhone (the main money):** free app; one-time **Pro unlock** (guess **$5.99**): unlimited stores (free = 3), price history, receipt scan (1.1), export, home-screen widget. No subscription, no ads.
- **Android:** ads only (Morocco rail). One small banner on the Stores and History screens, never on the list in the store. Honest: this will earn little.
- The number that says it works: **% of new users who save prices at 2+ stores in their first 14 days**, and day-7 return.

## Tech (Expo, one person)
Expo + dev build (EAS). SQLite on the phone. expo-camera for barcodes. On-phone text reading for receipts (ML Kit) in 1.1. RevenueCat for the iPhone unlock. AdMob with TEST ids until release. No server in v1.

## Build plan (CHEATSHEET steps, ⏸ = Anass decides)
| Week | Work | Anass sees |
|---|---|---|
| 0 | ⏸ This plan → yes. Step 3 reviews of Enchlist, AnyList, OurGroceries, Out of Milk (Sonnet helper, ~40 credits). Step 4 ⏸ name. Step 5 brief. | 5 rules from reviews, 3 name choices |
| 1 | Step 6 ⏸ 3 looks of the home screen. Step 7 grey box: list + prices + cheapest store, with tests. | 3 pictures, then a test APK |
| 2 | ⏸ "Useful?" on his phone. Step 8 money plan. Step 9 the home screen finished, light and dark, slop check. | Screenshots, then APK |
| 3–4 | Step 10: item, stores, shopping mode, settings, barcode, unlock and ads with test IDs. Android closed test starts (12 testers, 14 days). | One APK per block |
| 5 | Fixes from testers. Step 12 ⏸ listing. Step 13 ⏸ release check, then submit. | Listing pictures, pass list |
| 6+ | Receipt scan (1.1). Day 30 verdict. | Numbers |

## Biggest risks
1. People must type prices at first; if that feels like work, they stop. Fix: one-tap price update in shopping mode, barcode, then receipt scan.
2. Grocery list apps are many; our list must be as fast as the best, or the price part never matters.
3. Android ads earn little; iPhone must carry the money.

## Update 2 Dec 2026 (after Anass: "make it", 5 stores, no typing)
- Prices come automatically: Flipp weekly ads straight from the phone (keyless, tested free from a server: works), for the stores near the user's ZIP (ALDI, Costco, Kroger, Target, Publix, Meijer, H-E-B, Albertsons... seen in 45202 and 75201). User picks up to 5 stores. Walmart regular prices fetched by the phone itself (server IPs are blocked; phone not tested yet).
- No server needed in v1 (Flipp needs no key).
- Flipp search returns noise (water under "bread", liqueur under "coffee") and odd prices (BOGO with no price, "2/$9", per lb): a matching + price parser with tests is the core logic.
- 3 looks with real data: `research/2026-12-02-grocery-three-looks.png` (A Receipt, B Shelf Tag, C Market Ledger). Working title "Snag" in look A, not checked.
- Own world: Dinkline's lessons (readability, edges, line under titles, designed dark mode, no alpha gradients on Android, + menu, guide, motion) are used; its black athletic look is not.

## Lessons from Dinkline to apply (from the parent session, 2 Dec 2026)
- One job per screen; few colours, numbers and words per tab. Alive, modern, a special font; never a plain "paper/2014" grey look.
- Sound soft and musical (taps about -20 dB, a win tune about -13 dB). Praise adult and calm, no "!".
- Android release: expo-build-properties with minify and shrink-resources off (R8 broke Google Mobile Ads). Emulator launch test in CI (45 s, print the tombstone). Never merge a test-only PR before the fix. Log an "Ads status" line, retry loading 60 s × 5. Test ad IDs only.
- Cloud: give the GitHub run page + artifact name for APKs; REST only for gh; EXPO_OFFLINE=1 npx expo install.

- 2 Dec 2026: Anass likes C and asked for photos and bordered cards "like top tier iOS apps". C v2: `research/2026-12-02-grocery-look-c2.png` (real Flipp product photos, cropped; cards with 1px borders; lime only for the best price; item screen compares 5 stores by unit price). Flipp photos are flyer clippings (price text inside), so the app crops them to the product.
