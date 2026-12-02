# Grocery app: search ranking audit on real Flipp data (2 Dec 2026)

What I did (seen by me): fetched the live Flipp search for 5 ZIPs x 60 queries = 300 answers (4,664 raw items), parsed them with `flipp.ts`, ran the real `buildSearch` (now = 2 Dec 2026 noon Eastern, offset -300) with `storeNames` = every merchant in the answer, and read every one of the 300 #1 results plus most top-5 lists. No source file was changed, nothing committed. The temporary jest file was deleted; raw JSON and outputs are in the scratchpad `.../scratchpad/audit/` (`raw/`, `out.json`, `out_tier01.json`, `verdicts.json`).

Judge: a shopper in the US who typed that word. "Wrong #1" = a different product, a price that is not the shelf price, or a price that belongs to a different product in a multi-product ad title. My verdicts are regex rules plus my own reading; treat the numbers as +-3 points. The Flipp data is one snapshot (Dec 2, winter: strawberries, lettuce, limes, corn are thin).

## Summary numbers

| | Run A: all merchants (as asked) | Run B: only stores the app itself ranks first (`storeTier` 0 and 1; no Restaurant Depot, Dollar General, Walgreens, CVS) |
|---|---|---|
| Clearly wrong #1 (wrong product, bad price, multi-product title) | **55 / 300 = 18%** | **50 / 300 = 17%** |
| #1 is a wholesale "case only" Restaurant Depot item | 18 (6%) | 0 |
| No priced result at all (empty top) | 15 (5%) | 20 (7%) |
| Wrong + wholesale | 73 = 24% | - |
| Wrong + wholesale + empty | 88 = 29% | 70 = 23% |
| Wrong items in the top-5 slots (1,210 slots) | 218 = 18% (181 wrong product, 23 bad price, 14 multi-title) + 50 wholesale | 208 of 1,146 = 18% |

Other counts (seen by me, run A):
- Zip-queries where one query is bad in 4 or 5 of 5 ZIPs: oil 5/5, cookies 5/5, strawberries 5/5 (no data or Gansito), oatmeal 4/5, bacon, cheese, butter 4/5 (all Restaurant Depot).
- 24 of 300 zip-queries show the same deal twice in the top 5 (sister banners: Vons + Albertsons + Pavilions, Ralphs + Food 4 Less, Kroger + Mariano's).
- 44 top-5 slots (13 of them #1) are deals that have not started yet (`upcoming`); they rank by price like live ones.
- 16 #1 results need a "buy 3 / buy 4 / participating items" condition; 34 more need a card, member price or coupon.
- 123 of 300 #1 results have no unit price (size unknown).
- 0 expired deals leaked through (the `ended` filter works). 8 top-5 slots carry nonsense prices ($0.002/oz motor oil, $29.40/lb avocado pulp).

## Worst cases (run A unless noted)

| ZIP | Query | What was #1 | What a shopper expected |
|---|---|---|---|
| all 5 | oil | Castrol High Mileage Motor Oil, "$1.95" (Dollar General; $1.95 is the *saving*, pre text "INSTANTLY SAVE"), unit $0.002/oz. Run B: ULTA "Nemat Amber Fragrance Oil Roll-On" (45202) | Vegetable/canola/olive oil (Crisco $3.99, Wesson $3.29) |
| 45202, 30303, 77002 | cookies | Softsoap Body Wash "Sugar Cookie Cottage", $1.00 (saving again) | Oreo, Chips Ahoy |
| 90001 | cookies, cereal | Malt-o-Meal Cereal Bags 25-26 oz + Chips Ahoy + Oreo + Ritz ... $3.49 ("Pick 4" ad with 5 products in one title) | one product with its own price |
| 90001 | tuna | "Canada Dry, 7-Up or Dr Pepper 1.25 liter, The Greek Gods Yogurt 5 oz. Bumble Bee Tuna Pouches" $0.99 | a can or pouch of tuna |
| 90001 | pasta sauce | "Kraft Macaroni & Cheese 5-7.25 oz., shapes Hunt's Pasta Sauce 24 oz., ..." $1.49 | Ragu, Prego |
| 90001 | frozen pizza | "Michelina's Entrees or Pizza ... Green Giant ... Mentos ..." $0.99 | DiGiorno, Jack's |
| 90001 | apple | "Bettino Jasmine Rice 5 lb or Lombardi Organic Apple Cider Vinegar" $2.49, $0.031/oz | Gala apples $0.79/lb |
| 60601 | apples, apple | "Red Mangos, Washington Granny Smith Apples, D'Aligot Potatoes, Red Grapefruit ..." $0.99 shown as $0.062/oz | Granny Smith apples |
| 60601 | oranges | "Raspberries or Blackberries 6 oz. or Navel Oranges 1 lb." $0.69 | Navel oranges (ALDI 4 lb $2.69) |
| 60601 | onions | "Maradol Papaya lb., Jicama lb., Plantains lb., Jalapeno ..., Knob Onions Bunch" $0.79 | Yellow onions |
| 60601 | tomatoes | "Signature Select Tomatoes 10-15 oz. or Beans 15-15.5 oz." (canned) | fresh tomatoes |
| 45202, 90001 | tomatoes / 77002 | Rotel Diced Tomatoes (#1 in 90001; #3 in 45202); Hunt's Tomato Sauce (#1 in 77002) | Vine-ripe / Roma tomatoes |
| 45202 | potatoes | Meijer Instant Potatoes $1.79 | Russet potatoes $2.39 |
| 30303 | potatoes | Betty Crocker Potatoes (boxed mix) $0.84 | Russet |
| 30303, 77002 | grapes | CVS "Post ... or Grape-Nuts cereal" $1.99 | Seedless grapes |
| 45202, 30303 | lemons | RICOLA Lemon Mint Sugar Free Drops $2.59 (also Lysol Trigger Lemon, ReaLemon at #2-#3 in 45202) | Lemons |
| 77002 | avocado (#1) | "2 AVOCADO TOASTS WITH EGGS, POTATOES, BACON & A 16 OZ. CUP OF COFFEE" $8.99 (restaurant) | Avocados $0.97 |
| 77002 | avocado (#2), broccoli | Restaurant Depot "AVO-KING AVOCADO PULP" shown as **$29.40/lb** (case price read as per-lb; real text "cs only / $12.45 lb"); "BROCCOLI NORMANDY" $28.80/lb | - |
| 45202 | tuna | Beck's Smoked Tuna Dip $9 / 2 | canned tuna |
| 45202, 60601, 90001 | oatmeal | "Nature's Bakery Oatmeal or Fig Bars", "Quaker Cap'N Crunch's, Life, Oat Squares Cereals, Instant Oatmeal or Chewy Bars or Post or Chex Mix ..." | Quaker oats |
| 60601 | peanut butter | Peanut Butter & Choc Muddy Buddies 10/$10 (and ALDI "Peanut Butter Morsels", Reese's Christmas Trees in top 5 in 4 ZIPs) | Jif, Skippy |
| 60601 | pizza | Hy-Vee Refrigerated Pizza Crust $2.79 | pizza |
| 60601 | pasta | Deli Fresh Fettuccine Pasta Salad $5.99/lb | dry pasta |
| 77002 | rice | "Jambalaya, Dirty Rice, Gumbo or Red Beans & Rice Creole Dinner Mix" $1.66 | rice |
| 90001, 60601, 77002 | chips | "Guerrero Corn White 100 ct (tortillas) or SK Tortilla Chips"; "Mission Soft Taco 10 ct. Tortilla Chips" shown as $0.299/ct; "Botanas Cachitos ... Doritos ... El Ranchava" | potato/tortilla chips |
| 60601 | cream cheese | "Dutch Farms Bagels or English Muffins 5-6 Ct. - Cream Cheese 8 Oz. Bar" $1.49 (price of the bagels) | cream cheese |
| 60601, 77002 | bagels | "Pillsbury Toaster Strudels, Scrambles Mini Bagels or Cinnis"; "Mrs. Baird's Honey Wheat Bread 20 oz., Thomas Bagels, or English Muffins" | bagels |
| 30303 | steak | "Pork Steak or Boston Butt" $1.98/lb | beef steak |
| 45202, 60601, 90001 | milk (45202 #2: "Muscle Milk"; 90001 #2-#3: Lifeway Kefir Milk Smoothie; #5 Hot Pockets + O Organics Milk 64 oz) | | plain milk, gallon |
| 77002 | strawberries | "Gansito, Pingüinos, Choco Roles or Submarinos Strawberry" | strawberries (none in the ad) |
| 45202, 90001, 60601 (and more) | bacon, cheese, butter, salmon, shrimp | Restaurant Depot "CASE ONLY" lines (e.g. "Old World ... butter" $1.99/lb, "Coho Salmon 6oz" $7/lb, "16/20 Breaded Shrimp" $3.67/lb) | a store a normal shopper can use |

Other things seen:
- Non-food in "next 10": apple -> Bath & Body Works wallflowers, Ikea scented candles; orange -> Brooks running shoes (Cabela's); sugar -> Five Below "Sugar Swaps" toys and a onesie; cookies -> cookie sheets, waffle cones; potatoes -> Lay's potato chips.
- Same item twice, other price (6 cases): Kroger "Boneless Strip Steaks" $15.99/lb with card and $11.99 (no unit); Walgreens Pampers $22 and $18 with the same text; Fairplay Smithfield Thin Center Cut Pork Chops $2.19 and $2.39.
- "Oranges" vs "orange" at Flipp: `oranges` returns 2-8 raw items per ZIP, `orange` returns 10-28 (including 5+ mandarin/Cuties/Halos/Peelz items per ZIP). Typed plural, the shopper loses all mandarins.
- Milk: 45202 has 15 raw hits but only 2 survive (Simple Truth Organic, "Muscle Milk"); 30303 has 0 (all hits are evaporated, condensed, cocoa, Muscle Milk, or Walgreens "Fairlife Milk" with no category).
- Real misses by the null-category rule (`_L2` missing): Randalls "Fresh Boneless, Skinless Chicken Breasts" $1.67 (cheapest chicken breast in Houston, dropped), Walgreens "Fairlife Milk" 2/$10, Walgreens Gevalia, Seattle's Best, Maxwell House coffee.
- Misses by words: "Ground Chuck" ($8.99 Publix GreenWise, $4.99 Tony's "80% Lean Ground Chuck") for "ground beef"; "Romaine Hearts" for "lettuce".

## Root causes (grouped, biggest first)

**RC1. Multi-product ad titles take the price and size of another product.** (about 20 of the 55 wrong #1.) Albertsons/Vons "Pick 4" ads and Jewel/Strack/Tony's lists join 2 to 10 products in one `name`. The query word matches one segment, the single price belongs to the whole ad or to a different segment, and `parseSize` picks sizes from any segment ("Los Altos Cheese 16 oz., Chobani Yogurt 4 Pk." -> $0.998/ct; "Florida's Natural 100% Orange Juice 89 oz., Lavazza ... 4 pk" -> $1.75/ct). `productType` also reads the wrong segment ("San Pellegrino Fruit Drinks ... Cage Free Eggs" -> kind `cagefree`).

**RC2. "Is this a food query" is decided by a tiny word list** (`FAMILIES` + `LOOKALIKES` heads: milk, butter, egg, cereal, bread, coffee, breast, banana, cheese, juice, chicken). Any other word (oil, orange, apple, cookies, sugar, avocado, lemons, tomatoes) falls into the non-food branch of `matchesSearch`, which accepts any category (Vehicle Parts, Personal Care, Decor, Shoes, Toys, null). Opposite effect on the real foods: for the listed words, items with `_L2` = null are dropped (Fairlife, Randalls chicken breast).

**RC3. Same word, different product, no look-alike rule.** `match.ts` has no rules for: orange (juice, chicken, soda, blossom water, Crush), apple (juice, pie, cider vinegar), potato (instant, mix, chips, pancake mix), tomato (diced, paste, sauce, Rotel, Clamato), grapes (Grape-Nuts), tuna (dip, salad), oatmeal (bars), corn (husks), pizza (crust, rolls), lemon (drops, juice, cleaner, bars), pasta (salad, side), rice (mixes, Rice-A-Roni, pudding), peanut butter (morsels, candy), chips (chocolate chips), cream cheese (bagels), cookies (cookie sheets, fruit snacks), chicken wings/nuggets are in. Probe results (seen by me, real `matchesSearch`): all of "Orange Chicken Bowl"/"Orange Crush Soda"/"Tropicana Orange Juice" match "orange", "Apple Juice 64 oz"/"Apple Pie" match "apple", "Instant Potatoes" matches "potatoes", "Chocolate Chips" matches "chips", "Grape-Nuts cereal" matches "grapes", "Corn Husks" matches "corn", "Pillsbury Pizza Crust" matches "pizza".

**RC4. `parsePrice` misreads some price fields.**
- Dollar General `pre_price_text` "SAVE" / "INSTANTLY SAVE" with `current_price` = the *saving*. 11 items in this data; produce the $0.002/oz motor oil and the $1 body wash. Probe: `{cur:1.95, pre:'INSTANTLY SAVE'}` -> `single price=1.95`.
- Restaurant Depot "cs only / $12.45 lb": `perLb` regex matches "lb" in the post text, so the case price 29.40 is shown as $29.40/lb. Probe: `{cur:29.4, post:'cs only / $12.45 lb'}` -> `perLb=true perUnit=29.4`.
- Weight multi-buys not understood: "4 lbs for" $5 (Pavilions navel oranges), "3 lbs for" $5 (grapes), "2 LBS" $1 (Superior rice) all become a single price with no unit. Spanish "2 POR" $3, "3 POR" $10, "2x ... pzs." become single prices.
- Conditions are not shown: 139 of 2,538 distinct items say "WHEN YOU BUY 4 OR MORE PARTICIPATING ITEMS", "When you buy 3", "Must buy 2", "Member Price". `conditionsOf` only knows digital coupon and card. Stater Bros eggs "$0.75, When you buy 3" and Tony's "$0.88 EA WHEN YOU BUY 4 OR MORE" are #1 for eggs in 2 ZIPs.
- BOGO in `sale_story` with a price (Riceland rice $3.49, story "BUY 1 GET 1 FREE") is treated as a plain $3.49.

**RC5. `parseSize` edge cases.** "5W-20 ... 10W-40 qt." -> 1,280 oz (`40 qt`). "Tide Laundry Detergent 73-84 oz. or PODS 25, 42 ct." -> count 42, so the liquid is priced per "ct" ($0.19). Mixed bases then fall out of the ranking basis (all-ct wins, the liquid gallons go after).

**RC6. Ranking rule: any sized deal beats any unsized deal.** In 72 zip-queries a sized item sits above an unsized item that costs less than half the pack price (Zapp's 36-ct variety $13.69 and Boulder Canyon $15.49 above Pringles $1.75 and Kroger tortilla chips $2.00; Costco Folgers 43.5 oz $18.39 above Gevalia $6.99; "up&up 30-pk toilet paper" $20.99 above "Kroger Soft & Strong Double Roll" $5.99; eggs 90001: Vital Farms dozen $5.99 above Stater Bros $0.75). Also `upcoming` is only a tie-breaker: a deal starting 3 Dec ranks above live deals.

**RC7. Store and banner noise.** Restaurant Depot is 172 of 2,538 distinct items (case-only, flagged in `sale_story` "CASE ONLY" or post "cs"); it wins #1 in 18 zip-queries when all merchants are used (the app puts it in `storeTier` 2, so this depends on the user's store choice). Sister banners with identical ads fill 2 of the top 5 slots in 24 zip-queries. Costco items with pre text "Online Price" (10) are not weekly-ad prices (example: $64.99 Pecorino wheel in the cheese top 5 in 4 ZIPs).

**RC8. Recall.** Null `_L2` dropped (above), plural/singular and synonym gaps ("oranges" -> mandarins, clementines, Cuties, Halos; "ground beef" -> ground chuck; "lettuce" -> romaine), and 15 zip-queries have no priced result because the ad simply has nothing (strawberries 5/5, bananas 2 ZIPs, lettuce 3, limes 2, corn 1, bagels 1, soda 2, milk 1, butter 1, sour cream 1, tuna 1, oatmeal 1).

## Proposed rules and exact test cases

Test helper as in `search.test.ts`: `item({...})` with defaults category 'Food Items', merchant 'Kroger'.

**R1. Food guard by data, not by word list.** Treat the query as food when any name-matching item in the batch has category Food Items/Beverages, or the query is in a grocery word list (the 60 queries above). For a food query: reject any item whose category is non-null and not food. A null category is accepted only when the merchant has `storeTier(m) < 2`.
- `matchesSearch(item({name:'Castrol® High Mileage Motor Oil 5W-20 qt.', category:'Vehicle Parts & Accessories', merchant:'Dollar General'}), 'oil')` -> false
- `... item({name:'Nemat Amber Fragrance Oil Roll-On', category:null, merchant:'ULTA'}) , 'oil'` -> false
- `... item({name:'Winter Candy Apple Wallflowers Fragrance Refill', category:null, merchant:'Bath & Body Works'}), 'apple'` -> false
- `... item({name:'Brooks Adrenaline GTS 25 Running Shoes for Men - White/Orange', category:'Shoes', merchant:"Cabela's"}), 'orange'` -> false
- `... item({name:'Softsoap® Body Wash Candy Cane Lane or Sugar Cookie Cottage 20 oz.', category:'Personal Care', merchant:'Dollar General'}), 'cookies'` -> false
- keep: `item({name:'Organic Large Hass Avocados', category:null, merchant:'Sprouts Farmers Market'})`, 'avocado' -> true; `item({name:'Fairlife Milk', category:null, merchant:'Walgreens'})`, 'milk' -> true (Walgreens is tier 2: decide; I would accept null category for pharmacies only when the name has a food word); `item({name:'Fresh Boneless, Skinless Chicken Breasts', category:null, merchant:'Randalls'})`, 'chicken breast' -> true.

**R2. More product families with rank 1 (side type, shown but never the best deal) or `only` (shown only when typed).** Same mechanism as coffee/milk in `FAMILIES`.
- orange/oranges: `only`: juice, soda, crush, chicken, blossom, 'rose water'. Mandarins/clementines/Cuties/Halos/Peelz = main type (rank 0) for "oranges" and "orange"; 'Tropicana Orange Juice' for 'orange' -> not in top 5; for 'orange juice' -> kept.
- apple/apples: `only`: juice, pie, cider, vinegar, sauce, candle. 'Honeycrisp Apples or Bartlett Pears' stays.
- potato/potatoes: `only`: instant, 'pancake mix', chips, mashed, 'au gratin', boxed brands (Betty Crocker, 'Idahoan'). 'Kroger Russet Potatoes' $2.39 must rank above 'Meijer Instant Potatoes' $1.79 (45202).
- tomato/tomatoes: `only` (canned, rank 1): diced, paste, sauce, 'rotel', 'ro*tel', clamato, cocktail, crushed, 'canned'. 'Vine-Ripe Tomatoes' $2.49/lb beats 'Rotel Diced Tomatoes' 3/$4.
- grape/grapes: reject when name has 'nuts', 'cereal', 'jelly', 'soda'. tuna: reject 'dip', 'salad kit'. oatmeal: `only` bars, 'fig bars', 'cookie'. corn: `only` husk/husks/hoja/'corn dog'. pizza: `only` crust, dough, rolls, sauce, 'pizza rolls'. lemon/lemons: `only` drops, juice, 'trigger', cleaner, bars. rice: `only` mix, 'dinner mix', 'rice-a-roni', 'roni', pudding, 'taco shells', 'side'. pasta: rank 1 salad, side, 'pasta roni'. 'peanut butter': reject morsels, 'christmas trees', 'muddy buddies', 'reese'. chips: `only` 'chocolate chips', 'baking chips', 'morsels'. 'cream cheese': reject bagel, 'english muffin'. cookies: reject 'cookie sheet', 'waffle cones', 'fruit snacks', 'body wash'. milk: add 'muscle', 'protein', 'kefir', 'smoothie', 'ultrafiltered shake' to the look-alike list.
- Tests: `matchesSearch(item({name:'Orange Chicken Bowl'}), 'orange')` false; `'Orange Crush Soda'` false; `'Apple Juice 64 oz'` + 'apple' false but + 'apple juice' true; `'Chocolate Chips 12 oz'` + 'chips' rank >= 1 / only; `'Corn Husks'` + 'corn' false; `'Grape-Nuts cereal 20.5 oz.'` + 'grapes' false; `'Pizza Rolls'` + 'pizza' kind only.

**R3. Multi-product titles.** Split `name` on `/\s+or\s+|,\s+|\.\s+(?=[A-Z0-9])|;\s*/`. Find the segment(s) that contain the query words. If the title has 2 or more segments that look like separate products (each with its own size token or capitalised brand), set `multi = true`: (a) parse size only from the matching segment, (b) rank below every single-product deal of the same type (rank +1), (c) never use it as the hero (`top[0]`) while a single-product deal exists, (d) show the matching segment in the row title. Treat `post` text "WHEN YOU BUY N OR MORE PARTICIPATING ITEMS" or story "Pick 4" as multi-buy (R6) as well.
- `Bettino Jasmine Rice 5 lb or Lombardi Organic Apple Cider Vinegar 1 Ltr` + 'apple' -> reject (segment "Apple Cider Vinegar" is the look-alike) or multi, size.oz must not be 80.
- `Red Mangos, Washington Granny Smith Apples, D'Aligot Potatoes, Red Grapefruit, ...` $0.99 + 'apples' -> multi, `unit` null (today $0.062/oz).
- `Los Altos Cheese, 16 oz., Chobani Yogurt 4 Pk.` $3.99 + 'yogurt' -> `unit` null or per 4 ct only if the matched segment has it; never $0.998/ct as #1.
- `Maradol Papaya lb., Jicama lb., Plantains lb., Jalapeño Peppers lb., Cilantro Bunch, Aloe Vera Leaves ea. or Knob Onions Bunch` $0.79 + 'onions' -> multi, not #1.
- `Canada Dry, 7-Up or Dr Pepper 1.25 liter, The Greek Gods Yogurt 5 oz. Bumble Bee Tuna Pouches 2.5 oz.` $0.99 + 'tuna' -> multi, rank below `StarKist Tuna Pouch 6.4 oz.` $2.49.
- Keep legit variety lines as single: `Honeycrisp or Sugar Bee Apples` $1.77 lb -> multi false; `Fuji, Granny Smith or Gala Apples` -> multi false (all segments are apples); `Boneless Pork Chops or Half Cut Bone-In` -> multi false.

**R4. Price parse fixes (`price.ts`).**
- `parsePrice({currentPrice:1.95, prePriceText:'INSTANTLY SAVE', postPriceText:'*'})` -> `kind:'off'`, `price:null`, note "$1.95 off".
- Same for pre 'SAVE' with story 'DG DIGITAL COUPONS' (`{cur:4, pre:'SAVE'}` Purex) -> `kind:'off'`.
- `{currentPrice:29.4, postPriceText:'cs only / $12.45 lb'}` -> case price: `price:null` / excluded (`kind:'none'`), or `perUnit 12.45, perLb true`. Preferred: exclude when story has "CASE ONLY" or post matches `/\bcs\b|\/cs|case/i`.
- `{currentPrice:5, prePriceText:'4 lbs for', postPriceText:'Member Price'}` -> `perLb:true`, `perUnit:1.25`, conditions include member price.
- `{currentPrice:5, prePriceText:'3 lbs for'}` -> `perUnit:1.667`, `perLb:true`. `{currentPrice:1, prePriceText:'2 LBS'}` -> `perUnit:0.5`, `perLb:true`.
- `{currentPrice:3, prePriceText:'2 POR'}` -> `kind:'multi', qty:2, perUnit:1.5`. `{currentPrice:0.99, prePriceText:'2x', postPriceText:'pzs.'}` -> `qty:2`, `perUnit:0.495`.
- Conditions: add `'when you buy N'` to `Condition`. `conditionsOf({prePriceText:null, postPriceText:'ea WHEN YOU BUY 4 OR MORE PARTICIPATING ITEMS', saleStory:'Pick 4 any 4 or more to save!'})` -> contains 'when you buy 4'. `{saleStory:'When you buy 3'}` -> contains 'when you buy 3'. Ranking: unconditional deals first within a type; a conditional deal can never be #1 over an unconditional deal that is at most 2x its price.
- `{currentPrice:3.49, saleStory:'BUY 1 GET 1 FREE'}` -> keep price 3.49, add note "Buy 1 Get 1 Free" (do not halve silently).

**R5. Size parse fixes (`unit.ts`).**
- Viscosity grades are not sizes: `parseSize('Castrol High Mileage Motor Oil 5W-20, 5W-30, 10W-30 or 10W-40 qt.')` -> `{count:null, oz:32}`; `unitPrice(1.95, ...)` = $0.061/oz (or reject non-food).
- `parseSize('Tide Laundry Detergent 73-84 oz. or PODS 25, 42 ct.')` -> `{count:null, oz:null}` (two products; today count 42).
- `parseSize('Navel Oranges 8 lb. bag or Mandarins 3 lb. bag')` -> `{count:null, oz:null}` (already true; keep).
- `parseSize('Russet Potatoes 5 lb. bag')` -> `{oz:80}`; with price 2.99 -> $0.037/oz = $0.60/lb.
- `parseSize('Large Eggs 2 dozen')` -> count 24 (already true). `parseSize('40-Pack Kroger Purified Water')` -> count 40 (true), but label the unit "per bottle", not per oz.

**R6. Ranking (`rankDeals`).**
1. Current before upcoming within the same rank. Test: two deals, A `validFrom` tomorrow $0.50/lb, B live $0.69/lb -> B first. (`40-Pack Kroger Purified Water`, valid_from 2026-12-03, must not be the 2 Dec #1.)
2. Unsized deals: estimate a unit from a family default (eggs 12 ct, milk 128 oz, bread 20 oz, butter 16 oz, sour cream 16 oz, cream cheese 8 oz, bacon 12 oz, rice 32 oz, pasta 16 oz, flour 80 oz, sugar 64 oz) and label it "est."; ranking only by confirmed unit when at least two confirmed exist, else by estimate. Test (eggs 90001 data): `Vital Farms ... Eggs Dozen` $5.99 must rank below `Large Brown Eggs` $2.79 Ea. and `Kroger Cage Free Eggs` $1.77 when sizes are estimated at 12/18 ct.
3. Wholesale: drop items with story "CASE ONLY" or post matching `/\bcs\b|\/cs/i`, and drop merchant 'Restaurant Depot' from the default store pick (tier 2 already lists it last). Test: `Old World Salted or Unsalted Grade A butter`, merchant 'Restaurant Depot', post 'LB', story 'CASE ONLY' -> not in `ranked`.
4. Banner twins: dedupe across stores that share an ad: key = normalized name + price + validTo; keep one row and list the other banners ("Vons, Albertsons"). Test: `Fresh Bulk Boneless Skinless Chicken Breasts` $1.99 lb at Vons and Albertsons -> `top` has 1 entry, not 2.

**R7. Recall (match + search).**
- SYNONYMS: `oranges`/`orange` -> `mandarins`, `clementines`, `cuties`, `halos`, `tangerines`; `ground beef` -> `ground chuck`, `ground sirloin`, `ground round`; `lettuce` -> `romaine`, `iceberg`; `chicken breast` unchanged.
- Test: `matchesSearch(item({name:'Cuties California Seedless Mandarins', currentPrice:4.99, postPriceText:'With Card'}), 'oranges')` -> true, kind main (not pushed below juice); `Ground Chuck` $4.99 lb + 'ground beef' -> true; `Romaine Hearts` + 'lettuce' -> true.
- Fetch both forms at Flipp (singular and plural), merge by `flyer_item_id`. Evidence: `oranges` -> 2 items at 45202, `orange` -> 15 (5 are mandarins).

**R8. Expected result tests on this data (zip 45202 / 60601 raw fixtures to add).**
- 'oil' (90001) top[0] must be `Corn Oil` $2.99 (El Super), never Castrol.
- 'oranges' (60601) top[0] must be `California Navel Oranges` (ALDI, $0.042/oz) or `Kroger California Navel Oranges`, never the Raspberries/Blackberries line.
- 'tuna' (90001) top[0] must be `Tuny Tuna` $2.39 or `Sadat Tuna`, never the Canada Dry / Yogurt / Bumble Bee ad.
- 'potatoes' (45202) top[0] = `Kroger Russet Potatoes` $2.39.
- 'apples' (60601) top[0] = `Washington Granny Smith Apples` (ALDI $0.062/oz) or `Washington Apples Red Delicious, Gala ...` $1.79/lb, never the Mangos/Potatoes/Squash ad.
- 'cookies' (45202) top[0] must be a cookie (`12 OZ. DANISH STYLE BUTTER COOKIES` $2.50 is first by unit, `Nice! Butter Cookies`), never Softsoap.
- 'milk' (60601) top[0] = `Pleasant View Milk ... Gallon` $2.49 (0.019/oz) with "with 500 reward points" condition shown; `Muscle Milk` and Lifeway Kefir never in the list.
- Invariant for all 300: no item in `top` with category outside Food/Beverages/null for a food query; no `top[0]` with `multi` true when a non-multi priced item exists; no `perUnit` of $0.00x/oz or over $25/lb.

## Not checked (my limits)

- Walmart prices (`ecom_items` in the Flipp answer and the Walmart fetcher) were not run; only flyer items.
- I did not test the store picker or the UI strings, only the pure logic.
- One snapshot; Flipp changes daily. Fixtures should be added from `raw/` (the scratchpad copies) if the main session wants regression tests on this data.
- Judgement calls I did not count as wrong: pita bread for "bread", "Poppi Prebiotic Soda" for "soda", smoked salmon for "salmon", Chinese broccoli for "broccoli", "Yoo-hoo Drinks or Mott's Juices" for "juice".
