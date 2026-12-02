# Prompt for ChatGPT or Gemini: grocery product matching (2 Dec 2026)

Paste everything below the line into the model. Save its answer back here, under "Answer", so the next session can use it.

---

I build a US grocery price-compare phone app. The user types a plain item ("honey", "chicken", "orange", "cheese"). I get product names from weekly ads and store websites (Walmart, Target, Kroger, ALDI) and must keep only the products that ARE that item, then rank them by unit price.

Real failures:
- "honey" matched "Ruby or Honey Gold Bite-Size Potatoes", "Honey Smoked Ham" and "Post Honey Bunches of Oats". Only "Wild Spoon Multi Flower Honey" is honey.
- "orange" matched "Orange Chicken" and orange juice.
- "oil" matched motor oil.

My rule today: the query word must be the head noun, meaning the last content word after removing sizes, units and packaging words. Tail words that don't change the product are allowed: cuts (breast, thighs), forms (sliced, shredded) and descriptors (organic, large, boneless). For "X of Y", the head is Y.

Give me:
1. A list of 150 common US grocery head nouns. For each, give the tail words that keep the same product and the compound names that mean a different product (for example "peanut butter" for butter, "chocolate chips" for chips, "ice cream" for ice, "egg noodles" for eggs).
2. The 40 hardest edge cases you know for this head-noun rule in US product names, each with the right answer.
3. How to rank fairly when some products have a size (per oz, per count) and some don't.
4. Plain TypeScript, with no library, for `isHeadMatch(name: string, query: string): boolean`, plus 30 test cases.

Keep it practical and US-specific.

## Answer
(paste here)
