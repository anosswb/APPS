# PROGRESS.md — Dinkline (pickleball open play)

Updated 24 Dec 2026: old "Next" lists removed. Older history is in git and in `DECISIONS.md`.

## Waiting for Anass
The pull request **"saved groups, why you sat, small phones, large fonts and sun"** (branch `pickleball/court-ready`) is open. It changes what you see, so it waits for your OK. It holds the screenshots, and the store screenshots in `docs/store-shots/`. It also fixes a bug that is still on `main`: on Android the keyboard covers the add-player bar.

## What the app does today (on `main`)
- The waiting line, fair rotation onto 1–8 courts (all four off / winners stay / winners split), sit out and back in, 30-step Undo.
- Big scorer (side-out and rally, game to 11/15/21), Start game button, live clock, the board, voice call-out.
- History and stats, session posts with a group photo (shared as a 9:16 picture), 20 host awards, goals.
- First-run guide, Look setting (Auto / Dark / Light), licenses page.
- Android: one test video ad after a game of 3+ minutes, at most one every 10 minutes. No banner. Release build is shrunk (R8): 9.1 MB of code, was 28.7 MB.
- iPhone: purchase code for "Dinkline Full" is written and switched off (`src/money/config.ts`). Nothing is locked.
- The rules for saved groups and "why you sat" are in `src/logic/`; their screens are in the open pull request.
- Store listing (`store/listing.md`), privacy and terms pages (`store/`).
- 108 tests pass (24 Dec 2026). The emulator launch test passes: guide, four players, one game, ads library starts.

## Test app
Build it from the "Dinkline (pickleball) test build" workflow (`docs/builds.md`). GitHub deletes the download after 14 days.

## Next
1. Anass: try the APK and answer the open pull request.
2. After the merge: only the accounts are left (AdMob, Apple developer, Google Play; steps in `docs/money.md`), then: a public web address for the privacy and terms pages, a contact email in them, real ad ids, `UNLOCK_ON`, a signed store build.

## Before any store release
- Buy app licences for the Presicav and Neumatic Compressed fonts, or swap them (`RIGHTS.md`). The repo is public and holds the font files.
- Trademark check for the name "Dinkline".

## Not checked on a real phone
Camera, photo picker, share sheet, voice, haptics, keep-awake, keyboard, readability in real sun, the largest font size (imitated in the web preview only). Camera, share and voice have also not been tried since the build was shrunk. iPhone: never built (no Mac, no Apple account).

## Ideas seen on the way (not done, not asked)
- The Android build asks for `SYSTEM_ALERT_WINDOW` (from the project template, unused). Block it in `app.json` before the store.
- Some older buttons are 44 points high (Sit out, Remove, the top chips); the app rule says 56.
- `CLAUDE.md` of this app does not yet mention the unlock code, `src/ui/Text.tsx` or `Sheet.tsx`.
- Run an iPhone simulator build on a GitHub Mac runner to check the purchase code compiles.
