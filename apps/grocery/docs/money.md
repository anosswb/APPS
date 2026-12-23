# Money — Snag

Recommendation, 23 Dec 2026. **Anass decides.** No ads and no purchases are built yet.
Rails: playbook/07 and root CLAUDE.md (Android in Morocco = ads only; iPhone = purchases allowed). Re-check before building.

**The short truth:** expect very little money from Snag. It should not be built for money before `docs/data-sources.md` is decided.

## The protected moment (no ad may ever show)
**"I am finding the cheapest."** From the moment the user searches until they finish reading the answer:
search and results, All prices, the price details sheet, the item screen, and the list (Compare tab, used in the store aisle).
Also never: first run, Settings, Store check, and the Verify page (it shows another company's website).

## Android (ads)
| | |
|---|---|
| Format | One banner. No full-screen ads, no app-open ads, no video offers. |
| Where | The Deals tab only (browsing), above the tab bar, with space around it. Not between price rows. |
| Caps | One on screen. None in the first session. Hidden while the keyboard is open or a search is typed. |
| Consent | Google's consent form for Europe and the UK, a "Privacy options" row in Settings, "Contains ads" and advertising ID declared. |
| Test IDs | Google's test unit IDs in every build except the store build. |

Why no video offer: there is nothing honest to unlock in a price app without blocking the main loop.

## iPhone (purchases)
**Recommendation: launch free, with no paywall and no ads.** Today there is no extra to sell that does not block the main loop, and a paywall may only list things that exist.

Later, if people come back (see the verdict rule): **one purchase, "Snag Plus", price to test $4.99**, no subscription.
| | |
|---|---|
| Plus adds (to build first) | Price history for your list items, and one weekly "your deals are ready" reminder (local, with an off switch) |
| Free forever | Search, every price and its details, the list, up to 5 stores, weekly deals |
| When offered | After day 3, from the item screen, when the user taps price history. Never in first run. |
| Paywall shows | Price, the two things above, Restore Purchases, Terms, Privacy |
| Android | The same two extras, free (no purchases on Android) |

Affiliate links: not in v1. Grocery pays 0 or near 0 at the big programs, and whether Morocco is accepted is not confirmed (research/2026-12-02-grocery-affiliate.md).

## Numbers
`tools/roi.py`, 95% of users in the US. The month figure is after about a year of steady installs. Planning numbers from rough public ranges, **not promises**. The install and retention inputs are my guesses.

| Case | Installs a day, day 1, day 30 | Daily users | Android, banner | iPhone, $4.99 once |
|---|---|---|---|---|
| Careful | 20, 20%, 3% (1% of installs buy) | 136 | **$3 a month** | **$25 a month** |
| Good | 100, 30%, 8% (2% of installs buy) | 1,877 | **$88 a month** | **$253 a month** |

The two stores' installs are counted separately: these are not the same 20 or 100 people.

Lines: Android `--banner 1.5` (careful) and `--banner 3` (good), `--rew 0 --inter 0`; iPhone `--iap 0.0062` and `--iap 0.0045` (= installs × share who buy × $4.99 × 0.85, divided by daily users).

## Costs
| | |
|---|---|
| Apple Developer | $99 a year (about $8 a month, shared by all apps on the account) |
| Google Play | $25 once |
| Server | $0 (the phone reads the prices) |
| Domain for the privacy page | $0 to $15 a year |
| Hidden cost | Time: store pages change, and each change breaks a reader that someone must fix |

In the careful case the iPhone money barely covers Apple's fee. To make $1,000 a month from Android ads alone it would take about 1,100 to 6,000 new installs every day.

## Checked against the rules
- playbook/08: banner only, away from buttons; no ad that blocks or surprises; consent form before ads in Europe.
- **Not checked:** whether AdMob accepts ads in an app that shows other companies' prices and photos. Read its publisher policy before building ads.
- No review research exists yet for this app (`docs/brief.md` is a template).

## 30-day verdict rule
- **Grow:** day 1 over 35% and day 7 over 12%. Then build Plus.
- **Fix once:** day 1 between 25% and 35%. One round, two weeks, measure again.
- **Park:** below that after the fix, or if the price sources stop working.
