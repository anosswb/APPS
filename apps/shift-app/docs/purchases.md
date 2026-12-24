# Switching on iPhone purchases

The code is written (`src/money/`). It is **off** until three values are filled in. While off, nothing is locked and no Plus page shows in a store build. **It has never run against Apple or RevenueCat**: the tests use a stand-in.

## What Anass does (needs the $99 Apple account)
1. appstoreconnect.apple.com → **Business** → accept the **Paid Apps Agreement**, add bank and tax.
2. **Apps** → **+** → New App (bundle ID `com.anosswb.shiftapp`, or the final one).
3. In the app → **Subscriptions** → create a group named `Plus` → add two subscriptions: one **1 Month**, one **1 Year**. Give each a Product ID, for example `plus_monthly` and `plus_yearly`, and a price.
4. **Users and Access** → **Integrations** → **In-App Purchase** → make a key and download the file.
5. app.revenuecat.com → new project → add an **App Store** app, upload that key.
6. In RevenueCat: **Products** → import both; **Entitlements** → new one named `plus` → attach both.
7. RevenueCat → **API keys** → copy the **public** iOS key (starts with `appl_`).
8. Send Claude three things: that key and the two Product IDs. (Not the secret key, not the key file.)

## What Claude then does
1. Fills `src/money/config.ts`.
2. Publishes the privacy and terms pages and fills `src/links.ts` (Apple needs both links on the Plus page).
3. Makes the iPhone test build (TestFlight) and, with a sandbox account: buy, delete the app, reinstall, **Restore purchases**, cancel.

Button names on Apple's and RevenueCat's sites change; if one is different, send a screenshot.
