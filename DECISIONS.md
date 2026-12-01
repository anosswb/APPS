# DECISIONS.md — what we decided and why

Newest at the bottom. One row per decision. "Who" is Anass unless it says Claude (then Anass can overrule).

| Date | Decision | Why | Who |
|---|---|---|---|
| 2026-11-13 | Every app gets its own world and one signature. Gobblo is a source of lessons, not a template. | "I need each app to have its special thing… something better." | Anass |
| 2026-11-13 | Default money split: Android = ads, iPhone = purchases. | Morocco has no Google merchant account (research/). | Claude, from the Gobblo money plan |
| 2026-11-13 | ~~One repo per app~~ → **one repo (APPS) for everything:** the playbook at the root, each app in `apps/<name>/`, idea briefs in `briefs/`. Gobblo stays in its own repo. | Anass created one repo, APPS, and asked for the work to run there. One place is simpler for him. | Anass (repo), Claude (layout) |
| 2026-11-13 | Order proposed: ship Gobblo, then daily paper puzzles, then the shift app, then a work tool for US trades. | Three different ways to earn; see IDEAS.md. Waiting for Anass's pick from the 20. | Claude |
| 2026-11-13 | **US first, English only. No Arabic, no Darija, no app built around Morocco.** Eight ideas removed, eight US ideas added. | "No Arabic, no Darija. We target the US." US users are worth the most. | Anass |
| 2026-11-13 | One fixed path for every new app: `CHEATSHEET.md` (15 steps, 9 stop points). | "If I ask for an application, you have a roadmap to go. That's what I need Opus to follow." | Anass |
| 2026-11-13 | Commits are in Anass's name, with no AI credit lines; work is pushed on plain-named branches and Anass merges the pull requests himself. | His repo and his GitHub activity. | Anass |
| 2026-11-13 | **First app: daily paper puzzles** (working title Paper Pines), built in `apps/paper-puzzles/`. Details in that folder's `DECISIONS.md`. | "Choose the best app and start. You decide." It earns on both stores, can be tested on Android, and its levels are made by code. | Claude, as asked by Anass |
| 2026-11-21 | **Third app: pickleball open play** in `apps/pickleball/` (working title Dinkline; "Next Up" and "Paddle Stack" are taken by other apps). | Highest proven score (30/40). Reviews found no strong free app that does queue + rotation + score on one phone. Details in that folder's `DECISIONS.md`. | Anass (idea), Claude (name) |
| 2026-11-21 | Anass approved the whole path to a downloadable Android test APK overnight without him: research, look, build, workflows, pull requests and merges. Still no spending, no accounts, no store, no real ad IDs. | "I approve everything, start building and build everything. I need to wake up and find a ready APK." | Anass |
| 2026-12-01 | **Server rule changed:** small, cheap servers are allowed (for example to hide an API key or fetch store prices). Only a big server (around $1,000 or more) needs Anass's yes. Paying for a server still needs his yes like any spending. | "By server I mean something real big. I need to spend $1,000. Not some easy or small server like this." | Anass |
| 2026-12-01 | Firecrawl budget is larger: 10,822 credits left (1,000 free a month + 10,400 one-time). Bigger research rounds are possible; the Claude usage limit, not credits, is now the main cap. | Anass shared his Firecrawl balance. | Anass |
| 2026-12-01 | App 22 (grocery compare) takes prices automatically from Walmart, Trader Joe's and Flipp weekly ads through Firecrawl, despite the terms risk (unofficial sources; Apple rule 5.2.2 needs permission to show third-party content, so rejection or removal is possible). Sources must be swappable. | "I don't have a problem to risk it, I just need prices for top 5 and a comparison tool." Claude warned about the risk. | Anass |
