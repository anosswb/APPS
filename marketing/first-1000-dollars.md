# Plan: the first $1,000

Written 23 Dec 2026. Nothing here is a promise. Every number is marked: **seen** (checked on 23 Dec), **our research** (dated file in `research/`), **calculated**, or **guess**.

## The answer first
1. **Today we cannot earn $1, because no app is in a store.** The accounts come before any marketing: Google Play $25 once, Apple $99 a year. Total $124.
2. **Lead app: the Shift app on iPhone.** It needs the fewest customers.
3. **Second: Paper Pines on Android.** It brings downloads and small ad money, and starts Google's 14-day test clock.
4. **Dinkline** follows in spring, when people play outside. **Snag** waits until Anass decides on its price sources.

## How many customers is $1,000?
Apple keeps 15% in the Small Business Program (our research). Calculated:

| What we sell | We keep | Sales for $1,000 |
|---|---|---|
| Shift app Plus, $24.99 a year | $21.24 | **48 people** |
| Paper Pines full edition, $4.99 once | $4.24 | 236 people |
| Dinkline full, $4.99 once | $4.24 | 236 people |
| Shift app Plus, $3.99 a month | $3.39 | 295 monthly payments |

The Plus prices are placeholders until Anass says yes.

**Downloads for 48 yearly buyers** (the share that buys is a guess):

| Share that buys | Downloads | Days at 15 a day | at 30 a day | at 60 a day |
|---|---|---|---|---|
| 1% | 4,800 | 320 | 160 | 80 |
| 2% | 2,400 | 160 | 80 | 40 |
| 3% | 1,600 | 107 | 53 | 27 |

**Ads on Android are slow.** Paper Pines at 50 downloads a day, mostly from the US, adds up to about $160 after 2 months, $420 after 4 and $750 after 6 (calculated with `tools/roi.py` values; the downloads and the number of people who stay are guesses). At 20 a day it is about $300 after 6 months.

**Honest view (guess):** the first $1,000 in total takes 3 to 6 months after launch if videos bring steady downloads. $1,000 every month needs much more: about 120 iPhone downloads a day, or about 210 a day on Android, and people who stay.

## Who else is there (US App Store search, seen 23 Dec 2026)
| App | Search | What we saw | So |
|---|---|---|---|
| Shift app | "shift work calendar overtime" | Strong leaders (9,699 ratings at 4.73; 4,742 at 4.36) and many new small ones | People want this, and it is crowded. Do not sell "a shift calendar". Sell the thing others miss: no fixed pattern, your own overtime percentages, check your pay stub |
| Paper Pines | "tents and trees puzzle" | One established app (549 ratings at 4.55), about 6 new ones with almost no ratings | Small niche with room, but copies arrive fast. The newspaper look and "One pot of ink" are what is different |
| Dinkline | "pickleball open play queue" | Direct rivals are tiny (0, 4 and 13 ratings) | Open space, or few people search for it. Only a launch tells |
| Snag | "grocery price comparison weekly ads" | Flipp has 541,937 ratings at 4.77, and Snag reads Flipp's data | Hardest one. Last |

Google Play was not checked this time. No search volumes: the keyword tool had no credits left.

## The message for each app
- **Shift app:** "Your schedule has no pattern. Your calendar should not need one." Proof on screen: next rest day, days worked in a row, pay with your own overtime rules.
- **Paper Pines:** "One puzzle a day. No timer. Feels like the Sunday paper."
- **Dinkline:** "Who's next? One phone runs the whole open play."

## Calendar
**Week 1 (24 to 31 Dec): accounts**
- Anass: Google Play account, Apple account, AdMob account, a support email made only for the apps.
- Anass: collect 15 to 20 people with Android phones for the test. Google wants 12 people who stay in for 14 days in a row (our research). The same people can test two apps.
- The app sessions: listings, screenshots, privacy pages, purchase code.

**Weeks 2 to 3 (January): tests and first videos**
- Paper Pines and the Shift app in Google's closed test on the same day.
- Shift app on iPhone through TestFlight (Apple's test app). It has never been built for iPhone, so expect surprises.
- Post one video a day. Links go to a simple waiting page until the stores are open.
- January is a good moment: people set up a new year's calendar.

**Weeks 4 to 6 (late January, February): launch**
- iPhone: Shift app. Android: Paper Pines, then the Shift app.
- Answer every review. One small update every 1 to 2 weeks.

**March and April:** Dinkline, with videos filmed or drawn around open play at the court.

## Where the downloads come from (budget: $0 for ads)
1. **Store search.** Title, subtitle and first 3 screenshots, one main phrase per app. Change one thing, wait two weeks, look again.
2. **Short videos** on TikTok, Reels and Shorts. Same video on all three. The app is on the screen in the first 3 seconds.
3. **Communities of the real users.** Read each group's rules first. Ask a question or ask for testers; say you made the app. Never pretend to be a customer, never buy or write fake reviews.

No paid ads until the app's own numbers show a customer is worth more than the ad costs (`playbook/07`).

## 14 video ideas
**Shift app** (make these first)
1. "My schedule has no pattern, so I built a calendar that doesn't need one."
2. "Day 6 in a row. When do I rest?" Tap: "Rest in 2 days".
3. "Type your own overtime percentage. Watch the week add up." Say it is an estimate.
4. "I work 12-hour shifts and I built this at night." The true story, no face needed.
5. "Does your pay stub match your hours?" Show the check with made-up numbers and say they are an example.
6. "Set up your 2027 shift calendar in 60 seconds." Real time, no cuts.
7. "Night shift people: your day starts at 6 PM. Your app should know."

**Paper Pines**
8. One puzzle solved in 20 seconds, only the pencil sound.
9. "You get this many drops of ink. That's it." Lose on purpose at the end.
10. "Find the next tent. You have 5 seconds." Answer in the comments.
11. "A phone game that looks like the Sunday paper."

**Dinkline**
12. "Every open play has this argument: who's next?"
13. Four names go up, the court opens, the next four move up.
14. "Paddle rack or phone?" Side by side.

Make 3 versions of the first 2 seconds for every idea. Keep the one that people watch to the end, and make more like it.

## Look at these numbers every Sunday (10 minutes)
| Number | Good | Bad, and what to fix |
|---|---|---|
| People who see the store page and install | over 25% (guess) | Change the first screenshot |
| People who come back the next day | over 35% | Fix the first minute of the app |
| iPhone people who buy | over 2% | Change when and how Plus is shown |
| Video watched to the end | rising each week | Change the first 2 seconds |

**30 days after launch** (rule from `playbook/07`): grow the app if day 1 is over 35% and day 7 over 12%, or over 2% buy. One round of fixes if day 1 is 25% to 35%. Below that after the fix, stop and put the time in the next app.

## What can go wrong
- **Google's test fails** if fewer than 12 people stay in. Get 20.
- **Apple may refuse** an app that looks like many others. Our review note must say what is different.
- **Apple's payment to a Moroccan bank is not confirmed.** Check it on the first day in App Store Connect, under Business.
- **One account holds every app.** Trouble with Snag's price sources could hurt the others too. That is why Snag is last.
- **Names are not trademark-checked.** Paper Pines and Dinkline showed no app of the same name in the first App Store results (seen 23 Dec). The Shift app has no name yet.

## Anass's steps
1. play.google.com/console: create a **personal** developer account and pay $25. Google checks your identity, which can take days, so do this one first.
2. developer.apple.com/programs: **Enroll** as an individual and pay $99.
3. admob.google.com: create a free account.
4. Write a list of 20 people with Android phones and their Gmail addresses. Keep it on your phone, not in this repo.
5. Say yes or no to the price of Plus, and pick the Shift app's name from the list its session makes.
