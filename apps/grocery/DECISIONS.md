# DECISIONS.md — Snag (grocery deals)

| Date | Decision | Why | Who |
|---|---|---|---|
| 2026-12-01 | Prices come automatically; users never type prices. Sources: Flipp weekly ads (keyless JSON) and Walmart's own page, read by the phone. Terms risk accepted (Apple 5.2.2). | "People add nothing." "I don't have a problem to risk it." | Anass |
| 2026-12-02 | No server in v1: Flipp needs no key, the phone asks it directly; 12 h cache per ZIP + item on the phone. | Free at any number of users; Walmart and Trader Joe's block server IPs anyway. | Claude |
| 2026-12-02 | Up to 5 stores, picked from the grocery weekly ads near the ZIP. Walmart is an extra choice, marked experimental. | "Make 5 stores possible to look up." | Anass |
| 2026-12-02 | Look C v2 (Market Ledger with photos and bordered cards), dark and light, Auto by default. Fraunces + Archivo (SIL OFL). | Anass: "I like C… border cards… top tier iOS apps", then "Ok its good". | Anass |
| 2026-12-02 | Store names (Kroger, Walmart…) appear in the app because they are the data; the starter rule "no brand names" is read as "no brand names in our own marketing claims or the listing". | The app compares named stores. | Claude |
| 2026-12-02 | Cheapest by unit price only when every compared deal has a size; otherwise by price, and the screen says so. | A wrong "per egg" winner would mislead. | Claude |
| 2026-12-02 | Duplicate deals (same store, name, price from two flyers) are shown once. | Seen in the first screenshots. | Claude |

## 2 Dec 2026 - first phone fixes (branch grocery/v1-fixes)
- **Keyboard:** the add sheet, ZIP field and Deals search sit in a KeyboardAvoidingView with `padding` on both iOS and Android (Expo docs: with edge-to-edge or `resize`, use KeyboardAvoidingView). `softwareKeyboardLayoutMode: resize` set explicitly. Not seen on a real phone yet.
- **Store chips on Home** are buttons: tap = show that store's deals for the list, tap again or "All stores" = clear. The filter is kept in the app shell so it survives opening an item.
- **Item screen:** every store row (and the cheapest card) opens a sheet with that store's offers (photo, full name, price, type, size, conditions, dates). The tab bar now stays visible on the Item screen so the user can always leave.
- **Matching:** product types per family (coffee, milk, eggs, bread, chicken breast) in `match.ts`. A plain word skips "only" types (ready-to-drink and mushroom coffee, plant and flavored milk, egg whites, garlic and sweet bread, cooked chicken). The query can ask for them ("iced coffee", "oat milk"). "coffee powder" = ground or instant coffee. Instant coffee is kept but never wins "best" over ground, whole bean or pods (rank). No brand names in the cue lists.
- **Setup:** real grocery stores first, then others, then dollar stores, pharmacies and Restaurant Depot. Walmart sits in the same list.

## 2 Dec 2026 - v2 part A (branch grocery/v2-search)
- Tabs: Search (default) / Deals / Compare (the old list, unchanged) / Stores. The lime + opens Search with the field focused.
- Search runs on submit only. Walmart (from the phone) and Flipp items are fetched in parallel for the chosen stores. Top 5 cheapest across stores (unit price when all sizes are known, else price), then more per store. The lime "Sale" pill shows only for weekly-ad items; regular prices show nothing.
- Cache rules (logic/cacheRules.ts, tested): a good answer is never overwritten by a failure; Walmart 24 h, Flipp 12 h; failed refresh shows the last good answer with its age; one retry after 2 s; bot page = URL has /blocked or "Robot or human". Entries are kept 7 days for this.
- Deals tab no longer asks Walmart while typing.
- Logos: Flipp `merchant_logo` (flyers and items), loaded at run time, letter monogram as fallback. Flipp has no Walmart merchant in the samples, so Walmart shows the monogram.

## 2 Dec 2026 - background store page reader (branch grocery/v2-search)
- **Decision (Anass, risk accepted):** the user's own phone opens the public search page of big US stores in a hidden WebView and reads names and prices that any visitor sees. No server, no keys, no logins, no hidden API. One read per search, cached 24 h per store + query; a blocked or failed read never replaces good results.
- **Stores:** Walmart and Target always; Kroger, ALDI, CVS and Walgreens when the user picked them. ALDI's search is `aldi.us/store/aldi/s?k=` (the `/results?q=` address is a 404). Walmart uses the reader first, the old plain fetch is the fallback.
- **Seen in saved pages (2 Dec 2026, via Firecrawl, 10 credits):** Target and CVS DOM cards, Kroger embedded `__INITIAL_STATE__`, ALDI DOM cards: all four showed prices with no store chosen (each page picked a default store). Walgreens: the page had no products at all (also after an 8 s wait), so its extractor is a guess.
- **Price ranges** ("$1.19 - $4.39", Target variants) are skipped: the low end would be a fake cheapest.
- **Blocked** = robot-check page, HTTP 403/412/429/503, or a page with no products and no "no results" text. A robot check is not retried; a load failure is retried once after 2 s.
- **Store check** (Settings) runs "eggs" on each store and shows ok (count, cheapest) / blocked / error with the time, so Anass can tell us which stores work on his phone.
- **Risk:** store terms and Apple 5.2.2 (accepted by Anass). Pages change: extractors return [] instead of crashing, and the app leaves that store out.

## 2026-12-02 — Look C "Widgets" and the search flow (Anass: "C go build it")
- **Look:** iOS-style large titles, white cards with hairline edges on warm off-white (#F6F5F2), true black in dark mode. The cheapest result is one big mint tile; results #2-#5 are soft color tiles. Font Geist (SIL OFL) replaces Fraunces + Archivo, which read like a newspaper. Picture: research/2026-12-02-grocery-look-c-built.png.
- **Edges:** hairline (0.5 px) borders instead of the Dinkline 3:1 rule, because Anass asked for an iOS look; tiles and buttons stay clearly separated by fill color.
- **Flow (Anass):** search → big box with the lowest price → tap = every price (sort per unit / price / sales only, type chips when there are several types) → tap any price = details (savings, unit price, size, type, condition, dates, % more than the cheapest, source, store website link, add to list).
- **Speed (Anass: "10 to 20 seconds"):** cause = Search waited for the first store page read by the hidden WebView. Now results show when the weekly ads answer (1-2 s); store pages join after with a "Checking Walmart, Target…" line. Two WebViews read at once; limit 12 s per page (was one at a time, 15 s).
- **Logic:** two helper runs. Shopper needs: research/2026-12-02-grocery-human-needs.md. Audit of 300 real searches: research/2026-12-02-grocery-search-audit.md (17-18% wrong #1 before the fixes).

## 23 Dec 2026 - improvement pass
- **Icon:** price tag with an S, green on mint (Claude's pick; Anass may change it). Drawn by `scripts/make-icon.js`; options B and C kept.
- **Large text:** all text goes through `src/ui/Text.tsx` (cap 2x for reading text, less for already-big text and the tab bar). Above 1.3x, side-by-side rows stack and photos in rows are hidden.
- **Unreadable sources:** the app names the store it could not read and never shows that as "no deal".
- **Money (proposal, not decided):** Android one banner on the Deals tab only; iPhone free at launch, a one-time $4.99 unlock only when there is a real extra. No ad while the user is finding the cheapest (`docs/money.md`).
- **Sources (open):** no store submission until Anass picks a choice in `docs/data-sources.md`. No source was added or changed in this pass.

