# Motor City Empire 2.0 — outstanding bugs and limitations

Written 1 January 2027, against `chapter-2`. Nothing here is a release blocker
in my judgement, but none of it is hidden either: if any line changes your mind
about shipping, say so and it gets fixed first.

## Not verified on a physical device

I have no Android device in this session, so everything below the web layer was
checked by reading the build and the resources, not by running the app:

- How the icon looks in your launcher, in recents and in the Play listing
- Whether the splash timing feels right, and whether the handover to the first
  frame is as seamless in practice as it now is in the code
- Touch accuracy, frame pacing under real thermal load, and battery behaviour
- Whether the system back gesture behaves on your launcher

The debug APK is built for exactly this. Your phone is the check.

## Known and unfixed

**The 48 px icon is muddy.** The artwork is detailed, and at mdpi it reduces to
a bright blur. Most phones draw the launcher icon at 96–192 px where it reads
properly, so this affects old or low-density devices only. A simplified mark for
the small densities is a half-hour job if you want it.

**Telugu and Hindi wrap the top buttons onto two rows at 360 dp.** Nothing is
clipped and nothing overflows the screen — the buttons wrap inside their own
59% column, which is what that column is for. It is tighter than English but
correct. Measured, and looked at, at 360×780.

**The Arabic chapter line wraps.** "Shine & Tune · Fuel & Go · Buy & Sell
(قريباً)" is longer than a 360 dp title card, so it takes two lines. The order
is now right — it used to read as though "soon" applied to Shine & Tune — but it
is still two lines on a narrow phone.

**22 strings are identical to their English.** Almost all are correct: the
chapter names are proper nouns, "Plazas" is a Spanish word, "Menu" is the
Portuguese and Indonesian word. I went through the list rather than assuming;
the genuinely untranslated ones (Spanish and Portuguese "(soon)", the five
Indonesian forecourt names) are fixed in this build.

**A pump can be mended on credit when the player is stuck.** If the last
working pump breaks while the till is empty, the supplier mends one on credit
and the cost is added to the debt, repaid out of the next collections. Without
this, persisting breakdowns would trap a player with no way to earn the repair
fee. It only fires when nothing on the plaza can take another customer, so it
cannot be farmed.

**The save can still be edited by anyone who can reach it.** The chapter gate
now refuses a save naming a locked chapter, and refuses a raised `maxP`, so
progress cannot be skipped that way. But coin totals and upgrade flags are
plain numbers in `localStorage`: on a rooted device they can be changed. For a
free offline game with no purchases and no leaderboard this costs nothing but
the cheat's own enjoyment, so it is deliberate rather than overlooked.

**Chapter 3 is a coming-soon row.** Buy & Sell appears in the plaza sheet
marked as not built. The chapter registry carries all eight planned ids so
saves survive, but only Shine & Tune and Fuel & Go have plazas.

## Carried over from before this work

**1.6 is still unsubmitted.** It sits in the Play Console's publishing overview
with "Submit 1 change for review" unpressed, as version code 7. 2.0 carries the
same offline fix, so if 1.6 is never submitted nothing is lost.

**The store listing's support email was never changed** to the address set up
for it, and the live listing's screenshots still show 1.0 gameplay. Both are
fixed by the rebranding upload, whenever that happens.

**An Android backup change was written and never shipped** (commits `7e1f973`
and part of `88a429f`). It is still reachable in git if you want it.

## What the numbers are, so nothing is taken on faith

| | |
| --- | --- |
| Tests | 89 in the push suite, 102 in the release suite, both run in CI |
| Chapter 1 | 30.4 hours across six plazas |
| Chapter 2 | 39.7 hours across five forecourts |
| Busiest frame | 0.019 ms simulated |
| Release bundle | 3.8 MB |
| Languages | 7, all 179 keys present, none blank |
