# Gemini's answer on grocery matching, ranking and data (2 Dec 2026)

Source: Anass pasted Gemini's answer to the prompt in `2026-12-02-grocery-matching-prompt.md`. **What Gemini says is not checked.** Items marked [check] need a live test before we build on them.

## A. Matching: one pipeline, every query
1. **Clean up the query:** lowercase and normalize hyphens.
   - Typos: Damerau-Levenshtein against the dictionary. Allow distance 0 for words of 1-3 letters (so ham never becomes jam), 1 for 4-6 letters, 2 for 7 or more.
   - Make words singular, except words that are always plural (hummus, oats, asparagus, couscous).
   - Synonym groups: ground chuck, sirloin and round mean ground beef. Mandarin, clementine, tangerine, cuties and halos are variants of orange. Scallion means green onion.
2. **Non-food gate:** reject when the category is non-food AND the name has a non-food head noun (soap, detergent, shampoo, lotion, candle, spray, wipes, balm, wash, treats, dog/cat food, scent).
3. **Ads that list several products:**
   - It is a combo ad (never #1) when it has words like "pick 4", "mix and match", "selected/assorted varieties", or names 2+ different food head nouns ("Mangos, Apples, Potatoes or Onions").
   - It is one product when several varieties share one last word ("Fuji, Gala or Granny Smith Apples").
4. **Remove brand names that contain food words**, longest first, before finding the head noun:
   - Chicken of the Sea, Honey Maid, Applegate, Butterball, Pepperidge Farm, Eggland's Best, Land O'Lakes, Blue Diamond, Bumble Bee, Nature's Own, Sue Bee.
   - Honey Bunches of Oats and Honey Nut Cheerios become "cereal".
   - Milk-Bone, Banana Boat and Dr Pepper become their own tokens.
5. **Remove sizes, prices and packaging words.** Also remove trailing phrases after "with / made with / in water / in oil / in syrup / from concentrate / for baking / product of": "Cereal with Real Honey" becomes "Cereal".
6. **"X of Y":**
   - X is a container, amount or cut (bottle, jar, bag, bunch, dozen, loaf, head, breast, fillet...): keep Y. "Bottle of Raw Honey" is honey.
   - Otherwise keep X. "Cream of Chicken Soup" is soup.
7. **Join known compounds into one token** before finding the head noun: peanut_butter, almond_milk, ice_cream, sour_cream, cream_cheese, egg_noodles, chocolate_chips, orange_juice, chicken_broth, chicken_breast, bell_pepper, black_pepper, sweet_potato, olive_oil, honey_mustard, honey_ham, coffee_creamer, coffee_pod/k_cup, hot_dog, ground_beef, apple_cider_vinegar, butter_lettuce, potato_chip, garlic_bread, coconut_water... This one step handles both "butter ≠ peanut butter" and "chicken breast is chicken".
8. **Find the head noun:** drop words from the right end while they are general descriptors (fresh, organic, raw, large, boneless, white, roasted, decaf...) or this item's allowed tail words (honey: clover, wildflower, bear; apple: gala, fuji...). The word left at the right end is the head noun.
9. **Sort each product into a tier:**
   - exact: the head noun is the query or a direct synonym.
   - variant: an approved cut or relative (chicken_breast for chicken, mandarin for orange).
   - combo_ad: never #1.
   - derivative: the query is only a modifier or part of a compound.
   - mismatch: hidden.
   - Show derivatives in "Other products". Open that group automatically only when 0-1 stores have an exact or variant match.

Gemini gave 40 test cases. The key ones:
- honey: "Nature Nate's Raw Honey 16 oz" is exact. These are not honey:
  - Honey Smoked Ham, Honey Bunches of Oats, Honey Maid Graham Crackers;
  - Honey Mustard, Honey Roasted Peanuts, "Cereal with Real Honey";
  - Burt's Bees lip balm (mismatch).
- eggs: "No Yolks Egg Noodles", "Egg Bites" and "Cadbury Creme Eggs" are not eggs.
- chicken: "Chicken of the Sea Tuna" is not chicken. Neither are "Cream of Chicken Soup", chicken broth, nuggets or orange chicken. Chicken breast is a variant.
- orange: "Navel Oranges" is exact and "Cuties Mandarins" is a variant. These are not oranges: orange juice, "Orange Bell Peppers", "Orange Scent Dish Soap".
- butter: "Land O'Lakes Butter" is exact. These are not butter: peanut butter, butter lettuce, Butterball turkey.
- milk: almond milk is not milk.
- coffee: ground coffee is exact. Creamer and K-Cup pods are not coffee; they are their own item.
- apples: "Fuji, Gala or Granny Smith Apples" is exact. "Pick 4: Mangos, Apples, Potatoes" is a combo ad.

## B. Dictionary
About 158 items in 9 departments. Each has allowed tail words, compound names that mean something else, a usual pack size and a unit. Examples:
- eggs: 12 ct, per egg.
- milk: 1 gal, per fl oz.
- honey: 12 oz, per oz.
- apple: 3 lb, per lb.
- avocado: per each.

## C. Ranking
- **Size confidence:** verified > parsed > inferred (usual pack) > unknown.
  - Use an inferred size only if the price fits a sensible range for that pack. Give it a +5% penalty and an "est." label.
  - An unknown size is never #1 while sized items exist.
- **Produce:** keep a table of average weights (banana 0.26 lb, apple 0.40, navel orange 0.31, avocado 0.44...) to convert "each" prices to per lb.
- **Promotions:**
  - "2/$5" means $2.50 each.
  - "Must buy 4": +10% penalty for 3 or more, +15% for 5 or more.
  - BOGO: the price divided by 2, +3%.
  - "BOGO 50%": 0.75 × the price.
  - Digital coupon: +4%. Free loyalty card: 0%.
  - Prices that need a paid membership are left out.
- **Sale dates:** running sales are eligible. Upcoming sales are never #1; show them as "Drops to $X Wed". Expired sales are dropped.
- **4 checks before anything is shown as #1:**
  1. The tier is exact or variant.
  2. The deal is running today.
  3. The price per unit is inside realistic bounds for that item (eggs $0.08-1.25 each, milk $0.012-0.12 per fl oz, honey $0.12-2.50 per oz...).
  4. A parsed price under 35% of the median of the other stores gets a "Verify deal" label instead of #1.
- Also merge copies of the same item from the same store.

## D. Data (what to do with it)
- **Kroger:** official free API with 10,000 calls a day, store prices by locationId, promo and stock level. The secret key cannot sit inside the app, so a free Cloudflare Worker would hold it. → Needs Anass's yes and a free Kroger developer account.
- **Walmart:**
  - Add `&facet=fulfillment_method%3APickup` to the search page address to get local store items.
  - Skip sponsored items and items not sold by Walmart.com (marketplace sellers). [check: field names]
  - Set the store once at setup with a cookie.
- **Target:** Gemini suggests the RedSky API, read from inside the WebView. **Not used:** that path was refused earlier as unauthorized access to an embedded key. We keep reading the page itself.
- **Safeway/Albertsons:** one reader covers about 15 store names (safeway.com/shop/search-results.html?q=&loc=STORE). [check]
- **Publix:** Flipp only. **Costco:** Flipp coupon book only, marked "membership".
- **Speed:**
  - Block images, fonts, CSS and ad scripts in the hidden WebViews.
  - Catch the page's own JSON request instead of waiting for the page to draw.
  - Open 2 WebViews when the app starts.
  - On Wi-Fi, fetch the top 15 staples ahead of time.
  - Pause a store for 30 minutes after a robot check.
- **Later, needs a small server:** a shared price cache per ZIP from users' phones, so most searches skip the WebView, and store readers updated without an app review.

## E/F. Speed and mistakes
- Show the cache at once, Flipp in under 1 s, store pages as they arrive, and stop the spinner after 5 s.
- Never move cards under the user's thumb; show "Cheaper found at X" instead.
- Show tags like Organic, Pasture Raised or Must buy 4 on the card.
- Out-of-stock items are never #1.
