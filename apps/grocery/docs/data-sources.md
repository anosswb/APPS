# Where Snag's prices come from, and the risk (for Anass's decision)

Written 23 Dec 2026. Facts read on that day, with links. This is not legal advice.
**My recommendation: do not send today's Snag to Google Play or the App Store from the account that holds your other apps.**

## The sources today
| Source | How Snag uses it | What its terms say (read 23 Dec) |
|---|---|---|
| Flipp weekly ads (`backflipp.wishabi.com`) | Phone calls an undocumented address. All weekly deals, photos, store logos | No permission found. Only search excerpts of the [terms](https://corp.flipp.com/terms-of-use/) were readable (the page errors); they are a licence for Flipp's own app. **Full terms not checked.** |
| Walmart.com | Hidden page read on every search | [Terms](https://www.walmart.com/help/article/walmart-com-terms-of-use/3b75080af40340d6bbd596f116fae5a0) (26 Oct 2026): no "robot, spider... or other manual or automatic device" to "scrape" or "gather any Materials"; no framing or putting the site inside another product without written consent. **Forbidden.** |
| Target.com | Hidden page read on every search | **Not checked** ([terms page](https://www.target.com/c/terms-conditions/-/N-4sr7l) did not load). |
| Kroger.com | Hidden page read, if picked | **Not checked** (website terms did not load). |
| ALDI (aldi.us) | Hidden page read, if picked | [Terms](https://www.aldi.us/terms-of-use/) (24 Oct 2023): no "spider, web crawler or robot" to "extract information"; no circumventing security technology; no framing. **Forbidden.** |
| CVS.com | Hidden page read, if picked | [Terms](https://www.cvs.com/help/terms_of_use.jsp) (4 Sep 2026): "personal, non-commercial use" only. **Not allowed in an app that earns.** |
| Walgreens.com | Hidden page read, if picked | [Terms](https://www.walgreens.com/topic/help/generalhelp/termsofuse.jsp) (21 May 2024): no "automated method of collecting content... such as robots, crawlers, and scraping". **Forbidden.** |

Also: **Store check > Verify** opens a store page so the user can pass its robot check, and the hidden reader then uses that session. A store or a reviewer could see this as getting around a block. Store names, logos and ad photos belong to their owners.

## What the two app stores say
- Apple, [rule 5.2.2](https://developer.apple.com/app-store/review/guidelines/): if your app uses or displays content from a third-party service, "ensure that you are specifically permitted to do so under the service's terms of use. Authorization must be provided upon request."
- Google, [Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/9888379): not allowed are "Apps that access or use a service or API in a manner that violates its terms of service."

## What could happen to your developer account
- **Google** ([enforcement process](https://support.google.com/googleplay/android-developer/answer/9899234)): rejection, removal or suspension of the app; suspensions are strikes. If the account is terminated, **all apps in it are removed**, related accounts are suspended too, and new accounts are terminated.
- **Apple** ([guidelines 5.6](https://developer.apple.com/app-store/review/guidelines/), [license 11.2](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)): an app can be rejected or removed; serious or repeated breaks of the rules can end the account, with every app in it.
- How likely: **not known.** My guess: a rejection or a takedown after a store complains is more likely than losing the account at once. The loss, if it happens, is Paper Pines and your other apps too.
- A test APK you install yourself does not go through either store.

## Choices
| Choice | What Snag becomes | Risk | Work |
|---|---|---|---|
| **A. Only your own prices** | You add prices you see (or from your receipts); Snag compares per egg, ounce, pound | Lowest: no outside data | Big change. You said "People add nothing" (1 Dec) |
| **B. Kroger's official API + your own prices** (my pick if Snag ships) | Live Kroger-family prices with permission; other stores typed by you | Low, if its [terms](https://developer.kroger.com/terms) are followed | Free key (you open the account), a small server to hide the secret |
| C. Flipp only, remove the page reading | Weekly ads, no store websites | Medium to high: still no permission | Small |
| D. As it is today | Everything | High | None |

For B, the Kroger API terms (9 Apr 2019) forbid scraping, building databases, and caching longer than their cache header allows, and forbid using the API for strategies targeting Kroger customers. **Not checked:** whether they are fine with showing Kroger next to other stores, or with ads. Ask Kroger in writing first. Walmart's official affiliate API only allows advertising Walmart products and needs approval (research/2026-12-01-grocery-price-sources.md), so it does not fit.

## Your decision
Before any store submission, pick A, B, C or D. Nothing was changed in the app's sources for this note.
