# PROGRESS.md — Shift app (working title)

Path: `CHEATSHEET.md` at the repo root. Second app of the factory, picked by Anass on 14 Nov 2026.

## Done (14 Nov 2026)
- **Step 1–2, picked and checked:** score 31/40 (`research/ideas/shift-app.md`). Limits: the store pages and Reddit were blocked, so prices, ratings and blue-collar forum needs are not confirmed.
- **Step 3, reviews:** 546 reviews of three shift apps read by a helper (`research/ideas/shift-app-reviews.md`).
- **Step 4, folder:** `apps/shift-app/` created from the starter. **No name yet** (working title only; no name check done).
- **Step 5, brief:** `docs/brief.md` (draft; three open questions for Anass).
- **Step 7, grey box:** the rules (`src/core/`: dates, rotation, 13 ready rotations, pay period, simple overtime) with 15 passing tests, and one plain screen (`App.tsx`): pick a rotation, say where you are today, see today, the pay period, payday, a month; tap a day to change it; saved on the phone. Seen working in a phone-sized browser. No design on purpose.

## Anass's answer (14 Nov 2026)
He saw the grey box. The plain look shocked him until he understood it was a test with no design. His real requirements are in `docs/brief.md` ("What Anass said"): irregular work and rest days with no pattern, his own overtime percentages, daily reminder and motivation, a wake-up alarm button, day and food planning, help with what blue-collar workers suffer from, and a lively modern look.

## Done (14 Nov 2026, second session)
- **"Version 1 does / does NOT do" rewritten** in `docs/brief.md` from his requirements: the rest-day calendar with no pattern, pay with his own overtime rules, the morning of a shift (alarm button, day line, one evening note).
- **Step 6, three looks drawn:** `docs/looks/three-looks.png` (A Daybreak, B The Board, C The Dial), details in `docs/looks/README.md`. Recommendation was B.
- **His answer:** he loves A and C, but too much on one tab; wants each thing in its place and a special font. **Round 2 drawn:** `docs/looks/r2-calmer.png` (sky look for Today, the ring on a My day tab, four tabs) and `docs/looks/r2-fonts.png` (four fonts). **Waiting for his yes on the mix and a font number.** ⏸

## Done (14 Nov 2026, third block: the rules his requirements need, no screen yet)
- **The calendar with no pattern** (`src/core/days.ts`): mark a day Work (start, end, break), Rest, or leave it "not known yet". Works out: the next rest day, how many rest days in a row, days worked in a row, days since the last rest. When a day in between is not known, the answer says it is **not sure** (the screen must show that, not hide it). A ready rotation only fills days he has not marked.
- **Pay with his own rules** (`src/core/payrules.ts`): the hourly rate and any number of rules, each with a name, an extra percentage and one condition (hours over N in a day · over N in a week · a weekday · a day he marks by hand). One day can be set by hand. Shows hours by percentage, the estimate, and how many days of the period are still open. The fixed federal rule in `pay.ts` (`periodPay`) is now only the old grey box's; `periodOf` and `nextPayday` stay in use.
- **The day around a shift** (`src/core/dayline.ts`): sleep by, wake, leave, eat, clock out, home, from three numbers.
- 30 tests pass (15 new). **The grey-box screen still uses the old rotation setup; these rules get their screen after the look is picked.**
- **Guesses in the pay rules, to check with US workers:** two rules on the same hour → the higher percentage wins (adding is an option) · every worked hour counts toward the daily and weekly limits · a shift belongs to the day it starts on.

## Done (14 Nov 2026, evening)
- **His pick:** screens 1 + 2 together (sky for Today, ring on My day), font 1. Written in `docs/world.md`; tokens in `src/theme/tokens.ts`; contrast passes; row added to `WORLDS.md`.
- **Real screens built** (the grey box is gone from `App.tsx`): Today (rest count, week strip, alarm button that opens the Android clock), Calendar (month, tap to mark), My day (ring, day line, "My numbers"), Pay (a note only). Saved on the phone with a schema version (`src/store.ts`). Seen working in a phone-sized browser (`npx expo export --platform web`). 30 tests pass.
- **Android test build workflow:** `.github/workflows/shift-app-test-build.yml`, how to use it in `docs/builds.md`.

## Done (15 Nov 2026) — after he tried the first APK
He said: write the tap rule; My numbers did not change the app; "just a calendar that looks like shit"; add real help from what blue-collar workers suffer from; premium, manly look with light and dark mode.
- Tap rule on Today and Calendar. Shift-change bug fixed (`MyDay.tsx`).
- Look pass two: themes `dark` and `light` in `src/theme/tokens.ts`, `useTheme`, follows the phone or his choice (My day → Look). Solid day blocks, panels, small capital labels.
- Today got a "now" line (clock in / time left with a bar / shift done, sleep by). Pay is a real tab (rate, three overtime numbers, week and month estimate, "estimate" label).
- Pains research saved: `research/ideas/shift-app-pains.md` (thin: Reddit blocked).
- Seen working in a phone-sized browser in both modes (`docs/looks/real-screens.png`). 30 tests pass. Second APK built from `main`.

## Done (15 Nov 2026, later) — after he tried the second APK
- Look, third pass (calm blue/black/green, glass panels, dot calendar): `docs/world.md`, `src/theme/tokens.ts`, `src/ui/Bits.tsx`. `/slop-check` and `/dataviz` were run.
- "My day stays constant" fixed for good (`planOf`).
- Pay = daily clock-in/clock-out log with each day's pay, week on top, month under, a small hours chart, week arrows (`src/screens/Pay.tsx`, `payPlan` in `src/store.ts`).
- Welcome page (`src/screens/Welcome.tsx`).
- Feature research by a helper: `research/ideas/shift-app-pains.md` (second table). Its top three: extra pay rules for nights and holidays, a paycheck check against the pay stub, a home-screen widget. **Anass has not chosen yet.**
- Seen working in a phone-sized browser, both modes (`docs/looks/real-screens.png`). 30 tests pass. No tests yet for `src/store.ts` (`planOf`, `payPlan`).

## Done (15 Nov 2026, evening) — his list after the third APK
- Clock in now, or type the time (pencil button). Past days: typed In/Out with AM/PM, holiday switch.
- All numbers typed with the keyboard (`Field`, `TimeField` in `src/ui/Bits.tsx`).
- Notes on work days: lunch and 2 hours to go (`src/notify.ts`), switches in My day, offer on Today.
- Extra pay: night window, Saturday, Sunday, holiday (engine rule type `clock` in `src/core/payrules.ts`, tested).
- Pay stub check with weekly or 2-week periods (`periodAround` in `src/store.ts`, tested).
- Android home-screen widget "Next rest" (`src/widget/`), refreshed by the app and about every 30 minutes.
- Liquid-glass buttons and a floating glass tab bar, light and dark.
- 39 tests pass (new: store helpers, night hours, pay periods). Seen in a phone-sized browser in both modes.
- **Not checked:** the widget and the notes on a real phone (they cannot run in a browser); the APK build with the widget library is the first one.

## Done (15 Nov 2026, night) — first-open flow and money
- Welcome → quiz (`src/screens/Onboarding.tsx`) → results → Plus page (`src/screens/Paywall.tsx`, iPhone and web preview only).
- Plus locks on Pay for night/weekend/holiday pay and the stub check (`src/money/plus.ts`). Test unlock only.
- Android test banner ads (`src/money/AdSlot.android.tsx`, AdMob test IDs, code shrinking off as in Paper Pines).
- Sun/moon light-dark button on Today.
- **Next:** his feedback on the phone; backup button (biggest review complaint); prices (his decision); real purchases need the Apple account ($99/yr) and RevenueCat or StoreKit; ad consent (UMP) before live ads; Terms and Privacy pages (free page, no domain needed: research/2026-11-15-free-stores.md).

## Done (16–17 Nov 2026) — night work
- Night shifts across midnight (Today, Pay clock-out, widget): `src/core/now.ts`, tested. PR #33.
- Backup to a file and restore on a new phone (My day → Backup): `src/backup.ts`, tested. PR #33.
- Light-mode sky darker at the top so white text reads (measured). PR #33.
- Draft privacy policy and terms: `site/privacy.html`, `site/terms.html` (need Anass's email and a US native read). PR #33.
- First-open pages after a slop check: solid main buttons, "Get Plus", clear AM/PM. PR #34.
- Work-day notes planned by a tested pure function; a night shift's note survives opening the app after midnight. PR #35.
- 52 tests pass.

## Done (21 Nov 2026)
- Plus page shows on Android test builds; "Erase everything and start over" in My day shows the first pages again.
- Folding phones and tablets: any orientation, readable width in the middle (checked in a browser at 840×700 and 900×420, not on a real fold). Facts: `research/2026-11-21-foldables.md`.
- App icon: logo A, the day ring (`docs/logo/logo-options.png` shows A, B, C). **Waiting for his pick; A is in the app now.**
- 52 tests pass.

## Done (23 Dec 2026) — up to "only the store accounts are missing"
- Small phones (360 wide) and the largest text size: fixed cut buttons, broken tab bar, split words and numbers. Text grows up to 1.4x (1.15x in tabs, day grids, big numbers) through `src/ui/Text.tsx`.
- Pay tab: this pay period and a payday countdown (he types the days after the period ends). "h overtime" on Sunday or night hours now reads "h with extra pay".
- iPhone screens no longer mention the Android widget. Tests for loading, saving, old data and payday.
- Privacy policy and terms match the app (email and owner name are placeholders). Links live in `src/links.ts`, empty until published.
- Name check: `docs/names.md` (recommendation Lunchpail). Nothing renamed.
- Store listing: `store/listing.md`; 5 screenshots per store in `docs/store-shots/`.
- Money plan: `docs/money.md` (recommendation $3.99 a month, $19.99 a year).
- iPhone purchase code (RevenueCat), switched off: `docs/purchases.md`. While off nothing is locked; test builds show the Plus page as a preview.
- Emulator launch test (`shift-app-launch-test.yml`): passed, including 360 wide with the largest text. Its screenshots could not be opened from the cloud session (download host blocked), so only the words on screen were checked.
- 65 tests pass.
- **Google Play code rule (from 15 Feb 2027, `research/2026-12-23-play-product-requirements.md`):** code was 31.39 MB with shrinking off; R8 on with keep rules gives 9.82 MB. Emulator test passed: the app opens, the ads library starts, the work-day notes get scheduled. Not checked with shrinking on: the widget drawing on a home screen, backup and restore, the alarm button. Check these on the phone. Measure again after adding any library (the margin under 10 MB is small).
- **Pay bug fixed:** pay was worked out from rounded hours, so the week and the pay period could show different "still planned" amounts (35 cents in the store screenshot). Now from real minutes, rounded only when shown. Test: `payrounding.test.ts`. 69 tests pass.

## Done (24 Dec 2026) — the big upgrade
Anass: "I told you to enhance it: design, mechanism, features… ignore my favourites, ignore my rules, take the app as far as possible."
- **Design:** a plant skyline under a sky that follows the clock (`src/ui/Scene.tsx`), flat solid buttons, real switches, green bands for runs of rest days, soft motion (`src/ui/Motion.tsx`), vibration (`src/feel.ts`).
- **Mechanics:** tap a day to open it (`src/sheets/DaySheet.tsx`), drag to mark many, Undo after one-tap changes, the back button closes what is open. The "1 tap, 2 taps, 3 taps" rule is gone.
- **Calendar:** 13 ready patterns and a builder, several shift types, own times and a note per day, vacation / sick / holiday, year view, month as a picture.
- **Pay:** clock-in on Today and Pay with the money counting live (`src/earn.ts`), week / pay period / month, what an extra shift is worth, a goal counted in shifts, unpaid lunch, timesheet file (CSV), calendar file (ICS).
- **Also:** settings page, evening-before and payday notes, hourly rate asked in the first questions, new widget drawing with 7 days.
- **Bug fixed:** "Save a backup" could share the file before it was fully written.
- 90 tests, and 15 real-use checks in the browser. The launch test uses the new features on an emulator.
- **Newest APK:** https://github.com/anosswb/APPS/actions/runs/51585595694 (artifact `shift-app-test-apk`, kept 14 days).
- Not checked: a real phone (drag, vibration, sharing into WhatsApp, the new widget drawing), any iPhone build.

## Next (in order)
1. Anass's notes from the phone on the newest APK.
2. His picks: name, price.
3. Contact email → publish `site/` on a free page → fill `src/links.ts`.
4. Apple account → `docs/purchases.md` → TestFlight build, sandbox purchase test, real iPhone screenshots.
5. Before Android goes public: ad consent screen (UMP), AdMob account and real ad IDs, a 1024x500 feature graphic, the 12-tester closed test.
6. A US native reads the listing, screenshots and first pages. Trademark search for the chosen name.

## Not done in the app
iPhone alarm is only a message · no iPhone widget · pay numbers not checked with US workers.

## Not checked
A real phone (haptics, widget, notes) · any iPhone build · a real purchase · the ready rotations against real rosters · time zones while travelling.

## Blocked (only Anass can do these)
Name · price · contact email · Apple Developer account ($99 a year) · Google Play account ($25).

## Ideas seen on the way (not built)
- A "Manage subscription" link on the Pay tab once purchases are on.
- Set `ios.config.usesNonExemptEncryption` in `app.json` to skip Apple's export question on each upload.
- Payday as a date picker ("my next payday") in place of "days after the period ends".
- A one-time unlock next to the subscription.
- Several jobs with their own rate · two shifts on one day · take-home % from his own pay stub.
