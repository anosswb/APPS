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
