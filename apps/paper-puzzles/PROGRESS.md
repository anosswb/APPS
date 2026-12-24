# PROGRESS.md — Paper Pines

Path: `CHEATSHEET.md` at the repo root. Anass said "choose the best app and start", so steps 1–9 were done in one go on 13 Nov 2026 and his stop points are collected under "Waiting for Anass".

## Done (13 Nov 2026)
- **Step 2, proof:** market report and 565 real reviews read by helper agents (`research/ideas/daily-paper-puzzles-*.md` at the repo root). Limits: store pages could not be opened directly; numbers are rough.
- **Step 4, name:** working title "Paper Pines" (web search only; stores and trademarks not checked).
- **Steps 5–8, docs:** `docs/brief.md`, `world.md`, `retention.md`, `money.md`, `store.md`.
- **Step 7, engine:** generator, logic solver with 11 techniques in 3 tiers, hints, daily puzzle, the Book with difficulty waves and relief, save system with migration. 25 tests green, including a brute-force proof of one answer on 170 puzzles. A puzzle is made in under 40 ms on this machine.
- **Step 9, first screens:** front page, puzzle screen (tap, drag, undo, hints, mistakes shown, SOLVED stamp), rules page. Light and dark. Seen working in a phone-sized browser (web build), including solving a puzzle with hints and real taps.
- App text proofread for American English by a helper agent; fixes applied.

## Done (14 Nov 2026)
- **Past puzzles:** a month calendar. Solved days are inked red, a started day has a red dot, future days are greyed out. Any day back to 1 Nov 2026 can be played.
- **Settings:** look (Auto / Day / Night), sound, vibration, how to play, privacy line, credits, version.
- **Sound:** pencil tick (grass), a firmer tap (tent), a stamp thud (solved). Made by our own script (`scripts/gen-sounds.py`), measured for level and length. They stay quiet when the phone is on silent and do not stop the player's music.
- **Puzzle screen:** Undo and Hint moved to a bar at the bottom (thumb zone); a "Tents 3 of 13" counter.
- Save format version 2 (adds the sound switch), with a test that an old save keeps everything.
- 31 tests green. Seen working in a phone-sized browser: solve, calendar, a past day, settings, and everything still there after a reload.

## Done (14 Nov 2026, later)
- **Icon and opening screen** in the newspaper look, drawn by `scripts/make-icons.js`. App IDs set.
- **Test build on GitHub** (`docs/builds.md`) and automatic checks on pull requests. The Android project generates cleanly; the full build has not run yet.
- **Money:** tested rules (`src/money/rules.ts`), Android ads with consent and test ads, the full-edition page, locked older days with a video (Android) or the full edition (iPhone). Buying is switched off, so nothing is locked on iPhone yet. Seen working in three web previews. Save format version 3.

- **Anonymous numbers:** a closed, tested event list and a tiny sender. Off until a PostHog key exists (`docs/numbers.md`). Save format version 4.
- **Store page drafts** in `store/`: listing text, privacy policy, terms.

- **Two modes, made obvious** (Anass, 14 Nov): the front page shows "Today's puzzle" (one per day, same for everyone) and "The puzzle book · level by level" with a strip of five level boxes: solved ones in red, the current one outlined, the big fifth one with a heavy border. After the daily puzzle, a button leads straight to the next level ("Keep going: Puzzle No. 13"), so nobody hits a dead end.
- **New icon** (Anass asked for something about paper): a corner of the puzzle page with a masthead rule, a small grid, one tree and one tent. Picked from three options.

- **Daily reminder** ("you can wait a whole day but you come back"): one note a day, only if the player says yes. Asked once, under a solved daily puzzle. 8 AM, Noon or 7 PM, or Off, in Settings. No note for a solved day; the notes stop after a week of silence; a tap on the note opens today's puzzle. Made on the phone, no server. Save format version 5. 65 tests green. Seen working in a browser with pretend notes (`EXPO_PUBLIC_REMINDER_PREVIEW=1`).
- **Screen readers:** with VoiceOver or TalkBack on, every square is read aloud ("Row 2, column 3, grass") and changed with a double tap; the row and column numbers say how many tents are wanted and placed. Tested in a browser with a pretend screen reader (`EXPO_PUBLIC_READER_PREVIEW=1`), not with a real one.
- **Small phones:** home, calendar, a 10 × 10 Sunday puzzle with a hint open, and Settings all fit at 360 wide with nothing cut off. On that size the squares of a 10 × 10 are 30 points, under the 44-point comfort size; 6 × 6 to 8 × 8 are fine.
- **Open-source licenses page** in Settings: 57 shipped packages with copyright lines and the licence texts, made by `scripts/make-licences.js` and guarded by a test. 69 tests green.
- The Android and iPhone JavaScript bundles both build (seen while making the licence list). The native Android build has still not run.

## Done (14 Nov 2026, after Anass's first phone test)
- **The app runs on his phone.** The first build closed at opening (code shrinking removed a part the ads library needs); shrinking is off, and GitHub now opens every changed build on an emulator ("launch test").
- **His verdict:** "it's good honestly". Sounds: too loud, cheap, noisy. No ad seen by puzzle 8.
- **New sounds** (second set): four soft notes for marks, two notes for a tent, a five-second winning tune. All quieter. Made by `scripts/gen-sounds.py`. Waiting for his ears.
- **Ads:** a status block at the bottom of Settings in test builds (consent, library started, ad loaded or the error, minutes since first opening). A failed load is retried. The cause of "no ad at puzzle 8" is not known yet: it is either the 10-minute quiet start or a load problem; the status block will say.
- **Difficulty adapts both ways** in the puzzle book: kinder after many hints, harder after two fast clean solves, back toward normal after a hint or a slow solve. Save format version 6. 74 tests green. The time thresholds are a guess; nobody has played with it yet.
- **Second phone test (Anass):** "a good game, I love it", the new sounds are good, ads are working, the app never closed.
- **Stuck help:** the Hint button lights up after 45 seconds with no mark. Seen working in the browser. The Candy Crush system from Anass's video is written up in `playbook/06` (A3b).
- **Two challenge modes** on the front page: "Beat the clock" and "One pot of ink". Both can be lost; the algorithm sets each player's time and ink. Lose screen with a video for more (Android), try again, closeness line. Save format version 7. 84 tests green. Played in the browser with pretend ads: lose, video, second video, try again with more room, win, next level. Not yet played on a phone, and the starting numbers (time × 3, N = 4) are guesses.
- **Personal bests:** best time per grid size with no hints, and win runs in the two challenges. Shown on the solved screen and in a "Your bests" block on the front page. Save format version 8. 88 tests green. Seen working in the browser.
- **Praise:** one headline after each solve that names what the player did, in a puzzle editor's voice (ten kinds, two to four wordings each). 97 tests green. Seen in the browser.
- **Latest test build (14 Nov 2026, evening):** GitHub run 43624193586 on `main`, with everything above. Anass has not reported on this one yet. Not yet tried on his phone: the two challenge modes, personal bests, compliments, the stuck help, the reminder.

## Done (15 Nov 2026, Anass's feedback on run 43624193586: "all good")
- **Ink is the main game:** the front page leads with "One pot of ink" (big headline, ink pot drawing, the pot as drops, win run). "Beat the clock" second, with a stopwatch drawing. Then today's puzzle. The book is now **Free play** (no clock, no ink limit).
- **In a challenge:** the pot is a row of drops that empty, the last two in red; the clock is a bar that empties. Seen in the browser, light and dark.
- **Ads** come after a won ink or clock puzzle too (they only came in the book before). 98 tests green.
- **Real ads:** waiting for Anass's AdMob IDs (steps in `docs/money.md`).

## Done (16 Nov 2026)
- **Ads only at a good moment** (Anass got an ad on his first win after opening): a full-screen ad needs 3 games since opening or since the last ad, and the last 2 won. Never after a loss. Tested (101 tests); not yet seen on a phone. The Settings status block shows the count.
- Test build run 43775764360 (ink as the main game) built fine.

## Done (17 Nov 2026)
- **No more free refill by quitting** (Anass found it): a challenge in progress is saved (board, ink, clock time, lost state). Leaving and coming back, even after closing the app, gives the same pot. Save format version 9. 104 tests green. Seen in the browser: 6 of 9 drops stayed 6 after leaving and after a reload; an empty pot came back as "The ink ran dry". The race clock was not checked by hand.

## Done (21 Nov 2026)
- **Foldables and tablets:** store rules checked (`research/2026-11-21-foldables-large-screens.md`). The board now fits the height, so an open foldable or tablet on its side shows the whole puzzle. Seen in the browser at cover screen (344 wide), open portrait (712 x 830), open landscape (830 x 712), tablet landscape (1180 x 820). Not tried on a real foldable.
- Still to do for the stores: 3 foldable screenshots + 1 phone screenshot on Google Play (games, from Apr 2027); a 13-inch iPad screenshot on the App Store (we say we support iPad); build the iPhone app with the iOS 27 SDK so it fills the iPhone Duo screen.

- **Ink bottles** built: 3 free, used on the lost screen, a shop page with 10 for $1.99 and 30 for $4.99 (iPhone, switched off until the Apple account). Save format version 10. 107 tests green. Seen in the browser with the pretend shop: lose, use 3 bottles, run out, "Get ink bottles", buy 30, back to the same board with 30 bottles.

## Phone tests so far (Anass, Android)
Seen working on his phone: the app opens and does not close, touch and play ("I love it"), the new sounds, the ads (test ads). After the 14, 15, 16 and 17 Nov builds he reported what to change, and it was changed. On 15 Nov 2026: "all good". He has not tried the 23 Dec build yet.

## Done (23 Dec 2026): ready for the store accounts
- **Small phones and large text:** every screen checked at 360 wide with 1.4x text in the web preview, and fixed. Sunday stays 10 x 10 (32-point squares).
- **Store:** listing (`store/listing.md`), pictures (`docs/store-shots/`), help, privacy and terms pages (`store/web/`).
- **iPhone purchases:** written (`src/money/purchases.ios.ts`), tested with a pretend library, switched off without a key.
- **Release check:** microphone, overlay and storage permissions removed; ads capped at G; store builds hide the ad test panel; a store build workflow that makes the `.aab`. 111 tests green.
- **Test APK:** https://github.com/anosswb/APPS/actions/runs/51458204303 (artifact `paper-pines-test-apk`, kept 14 days). Launch test on the emulator passed (run 51458211320).
- **Store build:** ran with a throwaway key (run 51458208056). No microphone, overlay or storage permission in it. Unshrunk code is about 35 MB.


## Done (24 Dec 2026): the big upgrade
- Hidden algorithm (`src/game/flow.ts`), postcards and album, tokens, three assignments a day, job titles, days in a row.
- New front page: one picture, one Play button. "Next" always on screen after a win. Tap a finished number to fill its line. Tents land with a small press.
- Ads: none before 20 levels, then one per 5 games; two new optional videos for a bottle. Continue-by-video on an empty pot is the main button on Android when the player has no bottle.
- Save format 11. 126 tests green. Seen in a browser at 360 and 390 wide, day and night, normal and large text. Store pictures and text redone.
- **Test APK:** https://github.com/anosswb/APPS/actions/runs/51583487387 (artifact `paper-pines-test-apk`, until 7 Jan 2027). Launch test passed (run 51583490583).

## Not checked
- **Everything from 24 Dec on a real phone:** speed of the postcard drawing, the tent animation, token prices (too cheap? too dear?), how it feels to lose twice.
- **On a real phone:** the daily reminder (does the note come, how late, does a tap open today's puzzle; steps in `docs/builds.md`) · the ink bottles and the foldable layout · TalkBack · large text (only imitated in a browser) · a real small phone · a real foldable or tablet.
- **Signed store build:** the workflow has only run with a throwaway key. Play Console has never seen a file from it.
- **On iPhone:** nothing has run. No iPhone build exists, and there is no iPhone build workflow yet (needs the Apple account).
- **Name:** stores and US trademarks not checked.
- **Store text:** not read by an American.
- **Numbers:** the difficulty time limits and the challenge starting numbers are guesses until real players exist.

## Decided by Anass
- 13 Nov 2026: the newspaper look is approved (from screenshots).
- 13 Nov to 21 Nov 2026: the rest of his calls are in `DECISIONS.md`.

## Waiting for Anass
1. **Google Play account** ($25 once). It starts the closed test: 12 testers for 14 days in a row. Who are the 12?
2. Is "Paper Pines" the final name?
3. A new support email (not your private one) and the developer name to show on the pages.
4. AdMob account and three IDs (`docs/money.md`). Test ads until then.
5. Optional: a free PostHog key (`docs/numbers.md`).
6. Later, for iPhone: Apple account ($99 a year) and RevenueCat.

## Next (in order, after the Play account)
1. Put the developer name and email in the three pages, put `store/web/` online, add the links to `LEGAL` in `src/config/money.ts`.
2. Upload key, store build (`docs/builds.md`), Play Console forms (`docs/store.md`), closed test. **Create it as a Game, not an App:** Google's new code-size limit from 15 Feb 2027 is 10 MB for apps and 50 MB for games (`research/2026-12-23-play-product-requirements.md`), and ours is about 35 MB.
3. Name check in the stores and the US trademark database.
4. Real AdMob IDs before production.

## Ideas, not started
- Turn code shrinking (R8) back on with keep rules, tested by the launch test. It is off because it once crashed the app.
- An iPhone build workflow.
- Ink bottles: if the app is killed between Apple's charge and the save, the bottles are lost.

## Blocked
- Paid store accounts (Anass decides when).
- Expo's online service is blocked in cloud sessions: use `EXPO_OFFLINE=1 npx expo install`.
