# Store — Paper Pines

Full rules: `playbook/08-store-policies.md` at the repo root. This file holds what is specific to this app.

- **Name:** "Paper Pines" is a working title. A web search found no app or brand with that name; the stores and the trademark databases have NOT been checked yet (they were not reachable from the cloud session). Check them by hand before the listing is made.
- **Category:** Games › Puzzle. Age rating: lowest (no violence, no chat, no user content).
- **Data forms.** **Android, ads (AdMob):** "Contains ads: yes", declare the advertising ID, and in Data safety declare what the AdMob library collects (device or other IDs, approximate location, app interactions, diagnostics; purpose: advertising). **If the build has the PostHog key** (both stores, `docs/numbers.md`): also app interactions and a random ID, for analytics, not linked to identity, optional. **iPhone:** no ads library and no tracking prompt; once purchases are on, also "Purchases" (RevenueCat). A build with no key and no purchases collects nothing on iPhone.
- **Permissions (Android):** internet, vibration, audio settings, notifications (asked only after the player says yes), and the advertising ID from the ads library. Microphone, overlay and storage permissions are blocked in `app.json`. The reminder needs no "exact alarm" permission. No push service (`enableRemoteNotifications: false`).
- **Ad content** is capped at G in code, to match the lowest age rating.
- **Notification rules (both stores):** opt-in only, one a day, about the puzzle itself, never an ad or a sale. Keep it that way: Apple rule 4.5.4 forbids promotional notes without a separate consent.
- **Look-alike risk (Apple, June 2026):** several Tents apps exist. Ours differs in look (newspaper), in promise (logic only, proven by tests), in hints (explained) and in money (pay once). Say this in the review notes and show it in the first screenshot.
- **Fonts and code we use:** see `THIRD_PARTY.md`. All drawings are our own (`RIGHTS.md`).
- **Store text** in `store/listing.md`, **pictures** in `docs/store-shots/`. **Web pages** (help, privacy, terms) in `store/web/`, made from the .md files. Still to do: developer name and support email in them, put them online, their links in `src/config/money.ts`.
- **Android closed test:** not started (needs the Play account). 12 testers for 14 days.
