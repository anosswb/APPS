# Money — Shift app (working title)

`/money-plan`, 23 Dec 2026. Planning numbers, never a promise. Rails: `research/2026-11-13-market-facts.md` (Android = ads, iPhone = purchases), **not re-checked today**.

## iPhone (purchases) — the road to the first $1,000
- **Model:** free app + "Plus" subscription, monthly or yearly. No ads on iPhone.
- **Plus (built):** night, Saturday, Sunday and holiday extra pay · pay stub check · what an extra shift is worth · a savings goal in shifts · timesheet file.
- **Free forever:** calendar, patterns, shift types, year view, month picture, calendar file, My day, alarm, notes, clock in and out, live pay with overtime, pay period and payday, backup.
- **Where the offer shows:** last page of the first open ("Continue free" under it, Anass's choice 15 Nov) and the locked card on Pay.
- **State:** purchase code written, switched off. While off nothing is locked.

### What the leaders charge (US App Store, seen 23 Dec 2026)
| App | Ratings | Monthly | Yearly | Other |
|---|---|---|---|---|
| Supershift | 4.9 (6,152) | $3.99 | **$9.99** (7-day trial) | $39.99 once. Pro: calendar export and sync, PDF |
| Shift Work Calendar (Ebisu) | 4.7 (9,699) | $2.39 | $16.90 | No-ads plan $11 a year |
| Spoke | 4.7 (14,351) | $4.99 | $34.99 (offer $24.99) | $79.99 once |

### Recommendation: **$3.99 a month and $19.99 a year** (Anass decides)
- $3.99 a month is what Supershift asks. It is a normal price here.
- $24.99 a year (today's placeholder) is high for an app with no ratings. $19.99 stays above the cheap ones because pay features are about the worker's own money. That is my judgement, not a test.
- No free trial at first: the free app is the trial, and the Plus features are easy to understand. Revisit after 30 days.
- A one-time unlock (around $29.99) is what many users like more. Not built; consider it if monthly sales are weak.
- The code still shows $3.99 / $24.99. Once purchases are on, the app shows the store's own price.

### What $1,000 takes (after Apple's 15% Small Business Program, joining is a step you must do)
| Price | You get per sale | Sales for $1,000 | Installs needed if 1 in 100 buys | if 3 in 100 buy |
|---|---|---|---|---|
| $19.99 a year | $16.99 | 59 | 5,900 | 2,000 |
| $3.99, one month paid | $3.39 | 295 month-payments | — | — |

Add $99 for the Apple account: about 65 yearly sales to be $1,000 ahead. **1% and 3% are guesses**; we have no data for this app. A new app gets few installs from search alone, so plan on short videos and asking shift workers directly.

## Android (ads)
- **Format:** one banner at the end of Calendar and of Pay. No full-screen ads, no ads on Today or the first pages. No daily cap needed for a banner.
- **Before real ads:** AdMob account, real ad unit IDs, consent screen (UMP), "contains ads" and advertising ID declared.
- **Plus on Android:** not sold (Google cannot pay a developer in Morocco). Everything is free.

`tools/roi.py` (all users in the US, banner only):
- careful — 10 installs a day, day-1 30%, day-30 8%, 3 banner views: `DAU 188 · month $9`
- good — 30 installs a day, day-1 35%, day-30 12%, 4 banner views: `DAU 894 · month $58`

So Android pays little. Its value is feedback, ratings and proof that people come back.

## Costs
Apple Developer $99 a year · Google Play $25 once · privacy page free (no domain needed) · RevenueCat free at small size (check its page before signing up) · Anass's hours.
Installs a day to cover $99 a year on iPhone alone, at $19.99 yearly and 1 in 100 buying: about 2 a day.

## 30-day verdict rule
Grow / fix once / park (`playbook/07-monetization.md`): grow if day 1 over 35% and day 7 over 12%, or more than 2 in 100 buy.

## What Anass does by hand (when ready, costs money)
1. Join the Apple Developer Program ($99 a year), then accept the Paid Apps agreement and add bank and tax in App Store Connect › Business.
2. Enroll in the App Store Small Business Program.
3. Create the two subscriptions and a RevenueCat project: steps in `docs/purchases.md`.
