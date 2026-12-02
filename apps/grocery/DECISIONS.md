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
