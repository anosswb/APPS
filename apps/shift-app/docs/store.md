# Store — Shift app (working title)

The full rules are in `playbook/08-store-policies.md` at the repo root. This file holds what is specific to this app. Checked against the code on 23 Dec 2026; **not** checked against today's console forms.

- Category: Productivity (second: Business). Age rating: answer "no" to every content question; Android has ads. Not made for children.
- **Data collected**

| Who | Data | Android | iPhone |
|---|---|---|---|
| Us | Nothing. Shifts, log, pay stay on the phone | — | — |
| Google AdMob | Device IDs (advertising ID), IP / approximate location, ad interactions, diagnostics. For ads and measurement | Yes | Not in the app |
| RevenueCat (when purchases are on) | Purchase history, random app ID. For app functionality | No | Yes, not linked to identity |

  - Apple privacy labels: "Purchases" and "Identifiers", used for app functionality, not linked to you, no tracking.
  - Google data safety: the AdMob row, plus "data is encrypted in transit". Read Google's current AdMob disclosure page before filling it.
- **Permissions:** notifications (the two work-day notes, asked only when turned on) · set alarm (opens the clock) · internet and advertising ID (ads).
- Privacy policy URL · Terms URL: not published yet (`site/`, then `src/links.ts`) · Support email: [CONTACT EMAIL]
- Review notes for Apple: no login. Calendar, rest days, clock in and pay are free. Plus is on the last first-open page ("Continue free" is under it) and on the Pay tab. Restore is on the Plus page.
- Before the Android store build: ad consent screen (UMP) and real ad IDs.
- Android closed test (new personal accounts: 12 testers for 14 days, see research/2026-11-15-free-stores.md): start date, testers, day-14 date: not started.
