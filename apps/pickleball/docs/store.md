# Store facts — Dinkline
- Package / bundle id: `com.anosswb.dinkline`. Name "Dinkline" is a working title: a web search on 21 Nov 2026 and a US App Store search on 23 Dec 2026 showed no app with this name in the first results, but no trademark, domain or handle check was done. Names already used by others: PaddleStack, Paddle Stacker, NextUp Pickleball, CourtCall, PB Queue.
- Data: names, games and photos stay on the phone. No account, no analytics of ours. Android shows a Google AdMob full-screen ad after a game (test ads now). iPhone: no ads.
- **Google Play data safety form** (source: https://developers.google.com/admob/android/privacy/play-data-disclosure, read 23 Dec 2026): collected and shared by AdMob = IP address (approximate location), app interactions, diagnostics, device or other IDs; purposes advertising, analytics, fraud prevention; encrypted in transit.
- **Apple privacy label:** "Data not collected" (no ads, no analytics; purchases are Apple's).
- Permissions in the Android build (from a local prebuild, 23 Dec): internet, vibrate, camera (from the photo picker), old storage access (Android 12 and lower), and `SYSTEM_ALERT_WINDOW` (from the project template, not used by the app: remove before release). The ad software adds its own network and advertising ID permissions.
- Not for children. No health, money or legal claims. No "official" or league/brand names.
- Listing: `store/listing.md`. Privacy and terms: `store/privacy.md`, `store/terms.md` (contact email still a placeholder; they need a public web address).
