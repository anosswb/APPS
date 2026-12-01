# US grocery price sources for app 22 (checked 1 Dec 2026)
Asked by Anass: prices must come in automatically, users type nothing. Firecrawl + GitHub search, 19 credits.

## Verdict (Claude)
No free, legal feed of per-store US prices exists. Legal + free: Kroger API (Kroger stores only, live, no storing). Everything cross-chain is either scraping (Flipp unofficial, Aldi/Costco scrapers: high risk) or paid scraping vendors (SerpApi $10-15 per 1,000 calls). Recommended: receipt photo for all stores (on the phone, free, legal) + Kroger live prices and promos via a small server. Flipp only with Anass's explicit yes to the risk.

# US grocery price/promo sources (checked 2026-12-01)
Labels: SEEN = I opened it; SAYS = a search snippet/source says; GUESS = mine.

| Source | Type | Prices / promos / per store | US coverage | Cost | GitHub (stars, last push) | Licence | ToS risk | Label |
|---|---|---|---|---|---|---|---|---|
| Open Prices (OFF) | Official, crowd | price + discount flag, per OSM store | Tiny: 413 US stores (all with few prices; first one has 1 price); 352,418 prices worldwide | Free | openfoodfacts/open-prices (not readable here) | Data ODbL (GUESS, verify) | Low, open data. Useless for v1 | SEEN |
| Kroger Public API | Official | regular + promo, per store | Kroger family banners only | Free, 10,000 calls/day | CupOfOwls/kroger-api 29*, 2026-10-24; kroger-mcp 85*, 2026-10-23 | MIT | Med: your note says terms forbid storing/DB; cache = grey | SEEN (rate limit), rest = your note |
| Walmart.io affiliate | Official, approval | price+availability per store/zip (realtime endpoint) | Walmart | Free; 5,000 calls/day | none useful (3-star profile repos) | Walmart ToS | HIGH: SEEN in terms: only for advertising Walmart.com products; no redistribution; no scraping; needs approval; non-competitors only; may not combine with "sale/coupons" wording | SEEN |
| Flipp (backflipp.wishabi.com) | Unofficial, no auth | sale price, dates, per ZIP flyer. No regular price/pack size | 2,000+ retailers (SAYS) | Free | thomas-chong/flipp-cli 4*, 2026-05-24, MIT; ashwnn/flipp-mcp (stars not seen); ArpitGandhi1934/flipp-weekly-flyer-api 0*, MIT | MIT wrappers | HIGH: undocumented, no agreement; one repo says "demo use only". Official FlyerKit API is for retailers, token by contact | SAYS (README snippets) |
| Target via RedCircle | Paid | prices per store/zip | Target | $66/mo 10k req ($6.6/1k); $300/mo 250k ($1.2/1k); $800/mo 1M | none | n/a | Med: vendor scrapes Target | SEEN (price page) |
| SerpApi Walmart + Target + Trader Joe's engines | Paid | search/product prices | Walmart, Target, Trader Joe's (also Amazon Fresh, Home Depot) | $25/1k searches; $75/5k ($15/1k); $150/15k ($10/1k); $725/100k ($7.25/1k); 250 free | n/a | n/a | Med: scraping, but "U.S. Legal Shield" offered | SEEN |
| Apify actors / vendor APIs (Actowiz, Foodspark, etc.) | Paid | per store, promos varies | Many chains | Apify $19/mo + per-result (Store prices vary by actor, not checked) | n/a | n/a | Med-High: scraping, quality unknown | SAYS |
| Costco | Unofficial | online prices, no store-level | Costco | ScrapingBee: paid | ScrapingBee/costco-scraper 205*, 2026-03-12; ScraperHub 8* | none stated | High: scraping, ads for paid API | SEEN (search) |
| Aldi | Unofficial | national web prices, weak per store | Aldi US | Free code | omkarcloud/aldi-scraper 1*, MIT, 2026-11-17; lidl US: 2scraper/lidl-scraper 10*, MIT, 2026-12-01 | MIT | High: scraping | SEEN (search) |
| Instacart | Unofficial wrappers | prices vary per user (AI pricing study in news) | Many | n/a | kleinjm/instacart_api 27*, MIT, 2026-07-16 | MIT | High; prices unreliable | SEEN (repo), SAYS (news) |
| Albertsons / Safeway | No official or real scraper found | - | - | - | api-evangelist/albertsons 0* (profile only) | - | - | SEEN (search) |

*Stars from GitHub search results. Direct repo lookups were blocked in this session.
Not found: any free open feed of US per-store prices.

## Best v1 (solo dev, small server)
1. Server (~$5/mo, GUESS) caches by ZIP: Flipp weekly flyers for promos across chains (free but HIGH ToS risk; get Anass's OK; build so the source can be swapped).
2. Kroger API for exact per-store regular+promo price, cached short-term (check terms again before storing).
3. Add paid SerpApi (Walmart/Target) only for products a user actually views, cached 24h.

Cost for ~1,000 daily users (GUESS): server $5-10 + SerpApi $75-150 = about $80-160/mo. Kroger and Flipp $0. Without SerpApi, about $10/mo.

credits used: 19

## Live test through Firecrawl Alexandria (1 Dec 2026, 15 credits, seen)
Providers: walmart-com products/search (all prices; store chosen by Walmart from the proxy location, here Sacramento 95829), flipp-com deals/search_deals (weekly-ad sale prices by ZIP: Kroger, Publix, Meijer, Target, ALDI, Safeway...), traderjoes-com products/search (all prices per store code). Target-com provider has no prices.
Eggs: Walmart Great Value Large 12 ct $1.67 · Kroger 18 ct $1.77 with digital coupon (Dec 2-8, ZIP 45202) · Publix Vital Farms BOGO · Meijer Happy Egg organic $6.79 · Trader Joe's pasture-raised dozen $5.99 (store 701 LA). 5 credits per lookup.

## Anass's links, checked 1 Dec 2026 (Firecrawl scrape, 15 credits)
- github.com/ScrapingBee/grocery-data-api (seen): MIT, 0 stars, Oct 2026. Tesco, ALDI UK and Walmart US only. Needs a paid ScrapingBee key; Walmart = 10 ScrapingBee credits per search page. Not free.
- github.com/api-evangelist/walmart (seen): documentation only, no code. Lists Walmart Marketplace APIs (Prices, Promotions, Items...). Guess (my knowledge): these are seller APIs for setting your own prices, not for reading Walmart's shelf prices.
- github.com/openfoodfacts/open-prices (seen): code AGPL-3.0, crowd-sourced prices; US data almost empty (413 stores, seen earlier).
- reddit.com/r/SideProject/comments/1x3p1ho: Firecrawl cannot read Reddit ("not supported").
- Direct test from this cloud container to backflipp.wishabi.com, walmart.com and traderjoes.com: blocked by the environment network (code 000), so the free self-hosted path is NOT tested yet.
- Cost note (guess): Firecrawl at 10k daily users ≈ 30k lookups/day × 5 credits ≈ 4.5M credits/month: far too expensive. Own scraper on a small server is the way; Walmart likely needs paid proxies.

## Direct test, our own reader, no Firecrawl (1 Dec 2026, from a cloud server IP, seen)
- **Flipp** keyless JSON `backflipp.wishabi.com/flipp/items/search?locale=en-us&postal_code=45202&q=eggs`: **works, free**, 200 OK. Kroger 18 ct $1.77 (to Dec 9), Ruler Foods $2.59, Fresh Thyme $1.99, Meijer $6.79, Publix BOGO.
- **Walmart** search page: **blocked** (redirect to walmart.com/blocked, bot check).
- **Trader Joe's** /api/graphql: **blocked** (Akamai "Access Denied").
- Reading: server IPs get blocked by Walmart and Trader Joe's. Options: paid home proxies, or let each phone fetch its own prices (phone IP; guess, must be tested on a real phone).

## Free servers (checked 1 Dec 2026)
- GitHub Student Pack (needs proof of student status): Azure $100 credit; Heroku $13/month for 24 months (heroku.com/github-students). **DigitalOcean left the pack: credits expired 1 Aug 2026** (github.com/orgs/community/discussions/201240).
- Not checked today (my knowledge): Cloudflare Workers free tier, Oracle Cloud Always Free VM.
