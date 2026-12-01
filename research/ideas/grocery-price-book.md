# Score: Grocery price book (IDEAS #22) — checked 1 Dec 2026
Labels: seen / source says / guess. Tools: Firecrawl Alexandria (Google Play, Apple), Firecrawl scrape and search. Credits: 30 (2 earlier for the Kroger API search).

## Verdict: TWIST, then build. Score 28/40 (70/100), was 29.
The pure "price book" has almost no users on the stores (best iPhone app: 19 ratings, seen). The demand is in **grocery list apps with prices** (Enchlist 100K+, Flipp 539,599 Apple ratings, list apps 10M+, seen). So the twist: **a grocery list that remembers what each item cost at each store** and tells you the cheapest store for today's list. List first, price book inside.

| Criterion | Score | Why |
|---|---|---|
| Demand | 3 P | Price-book apps tiny; Enchlist 100K+ and Flipp show people want to save on groceries. |
| Money fit | 3 P | Enchlist sells IAP $1.99-39.99, a user praises its "lifetime subscription for a small sum". Android = ads. |
| Cheap to build | 4 G | List + local database + on-phone receipt and barcode scan. |
| Gap | 4 P | No list app compares stores or shows price per unit (Enchlist description, seen); price-book apps stale (2023) or 0-19 ratings. |
| Edge | 2 G | |
| Reach | 4 G | |
| Low risk | 4 G | No money claims; prices come from the user. |
| Habit | 4 G | Every grocery trip. |
| **Total** | **28** | 3 P cells. |

## Enchlist (main rival), seen
com.vladlee.shoppinglist, 100K+, 4.36★ (2,646), updated 29 Nov 2026, free, IAP $1.99-39.99, no ads in free tier. List + budget + receipt/barcode scan; no per-store compare, no price per unit. Reviews: "does not have a sales tax field" (3★), "Bar code not working" (3★), "Use coupons" (4★). Rules for us: sales tax field, one-tap price entry, barcode that works, coupon/sale price.

## Apple "grocery price tracker", seen
Price Book (Zinitt) 2.89★ / 19, last update Jan 2023 · Grocery Budget 4.24 / 17 · Pantry 3.0 / 3 · Grocery Price Tracker & Check 5.0 / 3 · Aisle 1.0 / 1 ($0.99).

## Kroger API, seen (docs + terms of 9 Apr 2019)
- 10,000 product calls per day. Secret key → needs a small server.
- Terms forbid building databases or keeping copies longer than the cache header allows → **no price history from Kroger data**. Comparative analysis clause is a grey area. Kroger can end access any time.
- **Decision (Claude): not in v1.** Maybe v2: show today's live Kroger price, never store it. https://developer.kroger.com/terms

## Open Food Facts (barcode → product name), source says
ODbL: attribution (visible in the app, links to OFF and ODbL) and share-alike if we publish a combined database. Lookup on the phone is fine. Full guide not read yet: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/

## Raw notes
# Proof: grocery price book app (checked 1 Dec 2026)
Credits used: 30 of 35.

## 1. Enchlist (Google Play, US) - SEEN via Alexandria
- Package com.vladlee.shoppinglist, "Enchlist: Grocery Budget", dev Enchan Li. https://play.google.com/store/apps/details?id=com.vladlee.shoppinglist
- 100,000+ installs (est. ~266k), 4.36 stars, 2,646 ratings (1 star 43, 2 star 86, 3 star 303). Updated 29 Nov 2026 (v4.6.2). Free, IAP $1.99-$39.99, free tier has no ads (reviews).
- Does: grocery list with prices and running total, budget limits, receipt/shelf-tag/photo scan, barcode lookup, voice input, shared lists. It is a list + budget app. Description shows NO per-store comparison and NO price per unit.
- Reviews (verbatim, seen):
  - 3 stars: "Your app does not have a sales tax field. I had to use my old app to calculate tax on non food items..."
  - 3 stars: "There also no feature to add price only by single clicking item... Total price should be shown next to folders for items inside"
  - 3 stars: "Why to totalize every item, I may need a small portion only. Budget is exceeded .2nd issue Bar code not working."
  - 4 stars: "Use coupons." (wish list)
  - 5 stars: "Able to auto tally the shopping expenses by scanning... lifetime subscription for a small sum!"
- None of the 20 reviews asked for cheapest store or per-store prices (seen).

## 2. Apple "grocery price tracker" (US, top 10) - SEEN via Alexandria
On-topic price apps, by rating count:
| App | Rating (count) | Price | Last version |
|---|---|---|---|
| Price Book-Track Grocery Price (Zinitt) | 2.89 (19) | Free | 9 Jan 2023 (stale) |
| Grocery Budget: Shopping List | 4.24 (17) | Free | 8 Nov 2026 |
| Pantry: Grocery Price Tracker | 3.0 (3) | Free | 13 Oct 2026 |
| Grocery Price Tracker & Check | 5.0 (3) | Free | 29 Nov 2026 |
| Grocery Price Tracker: Aisle | 1.0 (1) | $0.99 | 31 Oct 2026 |
Also in results, list/deals apps (not price books): Flipp 4.77 (539,599), Grocery - Smart Shopping List 4.51 (4,763), Pantry Check 4.51 (1,581).
- Real price-book apps on iOS have almost no ratings (19 max). Demand proof is weak; the field is also empty of a strong winner.
- Per-store tracking: the search gave no descriptions, so I did not verify it. Titles suggest "Price Book" and "Pantry"/"Aisle" track prices (my guess).

## 3. Kroger API - SEEN (pages) 
- Rate limit: "The Public Products API has a 10,000 call per day rate limit." https://developer.kroger.com/documentation/api-products/public/products/overview
- Terms (last modified 9 Apr 2019) https://developer.kroger.com/terms :
  - 5e(1): may not "Scrape, build databases, or otherwise create permanent copies of such content, or keep cached copies longer than permitted by the cache header". Conflicts with a price history built from Kroger prices.
  - 4a(10): no use "to perform competitive, comparative or any other type of analysis to develop marketing or business strategies... targeting Kroger customers". Cross-store price comparison is a grey area.
  - 2d: limits set by Kroger "in our sole discretion"; Kroger may end access any time (8a).
  - 4b(1): credentials must be kept secret (so a server is needed, not a key in the app).
  - 4a(1): no re-offering an API-like service to third parties.
- Not found: whether it is free (not stated in the terms I read; docs suggest free, unverified), and whether public/commercial apps need approval. The home page query returned "not on the page".
- Verdict (my reading, not legal advice): live prices may be shown, but not stored as history. Do not build v1 on it.

## 4. Open Food Facts - SOURCE SAYS
- Licence: ODbL (database), reuse needs attribution and share-alike. Forum: "The two conditions are attribution and share-alike. If you combine data from Open Food Facts with other databases, then the ODbL requires that..." https://forum.openfoodfacts.org/t/conditions-to-use-the-open-food-facts-api/443
- https://world.openfoodfacts.org/data : prominent in-app attribution with clickable links to Open Food Facts and the ODbL (product pages, search, About/Settings).
- Barcode lookup only (name, size) is fine; do not merge it into a database we publish. Details of the share-alike scope: read https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/ (not opened).
