# PROGRESS.md — Dinkline (pickleball open play)

Updated 24 Dec 2026: old "Next" lists removed. Older history is in git and in `DECISIONS.md`.

## New on 24 Dec 2026 (v6, Painted Courts)
- **New look:** every court has its own colour, jersey lettering in a free font, yellow only for actions (`docs/world.md`).
- **Scorer:** who serves, from which side, who returns, where all four stand; swap partners before the start; the story of the rallies; says the score out loud (switch).
- **Waiting time in minutes** for everyone in line (`src/logic/wait.ts`).
- **Timed games** (10, 12, 15, 20 minutes): countdown on the court, the phone calls time, the team ahead wins.
- **Even sides:** the app learns who wins and splits each four so games stay close (`src/logic/ratings.ts`; never shown).
- **Fast names:** regulars offered as you type, paste a whole list from the group chat.
- **Player card:** tap any name: why they wait, their day, partners, skip a turn, to the front, sit out, rename.
- **Sideways board** for the fence, with live scores and court colours.
- **Recap of the day**, one moment per page, after End session and from History; the last page shares the picture.
- Saved groups and "why you sat". Android keyboard no longer covers the add bar.

## What the app does today
- The waiting line, fair rotation onto 1–8 courts (all four off / winners stay / winners split), sit out and back in, 30-step Undo.
- Big scorer (side-out and rally, game to 11/15/21), Start game button, live clock, the board, voice call-out.
- History and stats, session posts with a group photo (shared as a 9:16 picture), 20 host awards, goals.
- First-run guide, Look setting (Auto / Dark / Light), licenses page.
- Android: one test video ad after a game of 3+ minutes, at most one every 10 minutes. No banner. Release build is shrunk (R8): 9.1 MB of code, was 28.7 MB.
- iPhone: purchase code for "Dinkline Full" is written and switched off (`src/money/config.ts`). Nothing is locked.
- Store listing (`store/listing.md`), privacy and terms pages (`store/`).
- 135 tests pass (24 Dec 2026). The emulator launch test passes: guide, four players, one game, ads library starts.

## Test app
Build it from the "Dinkline (pickleball) test build" workflow (`docs/builds.md`). GitHub deletes the download after 14 days.

## Next
1. Anass: try the APK at a real court.
2. Only the accounts are left (AdMob, Apple developer, Google Play; steps in `docs/money.md`), then: a public web address for the privacy and terms pages, a contact email in them, real ad ids, `UNLOCK_ON`, a signed store build.

## Before any store release
- The old test fonts (Presicav, Neumatic) are out of the app, but their files are still in the public repo's history.
- Trademark check for the name "Dinkline".

## Not checked on a real phone
The new screens (web preview only, plus an emulator start), the spoken score, the time call, camera, photo picker, share sheet, voice, haptics, keep-awake, keyboard, readability in real sun, the largest font size (imitated in the web preview only). Camera, share and voice have also not been tried since the build was shrunk. iPhone: never built (no Mac, no Apple account).

## Ideas seen on the way (not done, not asked)
- A few small chips (Clear, Show the board) are under 56 points high.
- `CLAUDE.md` of this app still describes the old look and does not mention the unlock code, `src/ui/Text.tsx` or `Sheet.tsx`.
- Run an iPhone simulator build on a GitHub Mac runner to check the purchase code compiles.
