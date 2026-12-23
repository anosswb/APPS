# PROGRESS.md — Dinkline (pickleball open play)

Cleaned 23 Dec 2026: old "Next" lists removed. Older history is in git and in `DECISIONS.md`.

## What the app does today (on `main`)
- The waiting line, fair rotation onto 1–8 courts (all four off / winners stay / winners split), sit out and back in, 30-step Undo.
- Big scorer (side-out and rally, game to 11/15/21), Start game button, live clock, the board, voice call-out.
- History and stats, session posts with a group photo (shared as a 9:16 picture), 20 host awards, goals.
- First-run guide, Look setting (Auto / Dark / Light), licenses page.
- Android: one test video ad after a game of 3+ minutes, at most one every 10 minutes. No banner.
- iPhone: the unlock rules are written and tested but switched off. Nothing is locked.
- 88 tests pass (23 Dec 2026).

## Test app
The last test build was 23 Nov 2026. GitHub has since deleted its download file, so it needs a new build (`docs/builds.md`).

## Next
1. Saved groups and a "why you sat" line per player.
2. 360 wide, largest font size and light mode on every screen.
3. iPhone purchase code, switched off.
4. Store listing, screenshots, privacy and terms pages.
5. Then only the accounts are left: AdMob, Apple developer, Google Play (steps in `docs/money.md`).

## Before any store release
- Buy app licences for the Presicav and Neumatic Compressed fonts, or swap them (`RIGHTS.md`). The repo is public and holds the font files.
- Trademark check for the name "Dinkline".

## Not checked on a real phone
Camera, photo picker, share sheet, voice, haptics, keep-awake, keyboard, readability in real sun, the ad on screen. iPhone: never built (no Mac, no Apple account).
