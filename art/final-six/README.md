# Changing maps 13–18

Open **Solo → Free Play → Changing maps** and choose a numbered board. Your chosen hero starts at level one with their own tower kit. The trials run for eight waves and leave campaign saves alone. **Pause** explains the board and lets you jump to wave 4 or 6 with 100 extra gold per skipped wave.

Press **G** to begin and **E** or the action button to use the map mechanic. A change normally takes eight seconds at the start of waves 4 and 6. Each surviving crystal recovers up to 100 HP. You have 12 seconds to move defenses freely. Towers that lose their footing keep their upgrades, health and slots. Select them in **Rescued** to place them again.

## 13 · The Roundhouse

200 gold · 10 slots · 2 crystals

Watch gate B. It starts out feeding crystal 1 alongside A, then turns toward 2 with C. The runaway train opens D to 1, closes C and switches A to 2. **Points** sends the next complete B column down the amber siding once per wave. Throw it during setup to delay the first column, or wait until the previous one has left to split up a later rush.

| Passenger line | Points reversed | Runaway train |
|---|---|---|
| ![Station approaches](roundhouse-1.jpg) | ![Turntable reversed](roundhouse-4.jpg) | ![Train and broken shed](roundhouse-6.jpg) |

## 14 · Old Man Hill

155 gold · 8 slots · 1 crystal

The village rests on the sleeping giant. His roll opens C in the north. Sitting up closes A and B and opens D and E. Ring **Lullaby** during setup to push the next change back one wave. Save the bell for wave 6 if the first breach is manageable. It only works once.

| Sleeping village | He rolls over | Wide awake |
|---|---|---|
| ![Sleeping giant](hill-1.jpg) | ![Open north pass](hill-4.jpg) | ![Village after he sits up](hill-6.jpg) |

## 15 · The Thaw

210 gold · 10 slots · 2 crystals

A and B trade targets as the ice splits. In the final drift the crystals move, D and E open and B keeps attacking 2. Stand on one floe during setup and choose **Pole** to steer it inward at the split or toward its bank at the final drift. Change your selection by walking to another floe and using Pole again. Your towers ride and turn with their ice. Check their facing as soon as the crystals settle.

| Winter market | Four floes | Adrift |
|---|---|---|
| ![Frozen market](thaw-1.jpg) | ![Split ice](thaw-4.jpg) | ![Drifting crystals](thaw-6.jpg) |

## 16 · The Long Bridge

200 gold · 10 slots · 2 crystals

After the western span collapses, A takes boats to the scaffold. Stand near the gold rope at crystal 1 and use **Rope** as a group approaches the foot of the stairs. The hero swings down and back in 1.8 seconds. Nearby rowing troops sink and a rowing boss is stunned. The rope recharges in 12 seconds. Keep an eye on crystal 2 when the logjam lets D bypass the bridge entirely.

| Shopkeepers’ row | Fallen span | Logjam |
|---|---|---|
| ![Town above the river](bridge-1.jpg) | ![Boats and scaffold](bridge-4.jpg) | ![Upstream logjam](bridge-6.jpg) |

## 17 · The Buried Palace

155 gold · 8 slots · 1 crystal

Ranged defenses on the dune get four extra reach. The storm moves the dune west and exposes a palace. The stairs replace gate C on wave 6. Tap **Seal W** or **Seal E**, or aim to either side of center and press **E**, to close one exit permanently. Troops already on the board keep marching. Future stair troops use the open door.

| Great dune | Uncovered courts | Open stairs |
|---|---|---|
| ![Great dune](palace-1.jpg) | ![Exposed palace](palace-4.jpg) | ![Two palace exits](palace-6.jpg) |

## 18 · The Lantern Fair

200 gold · 10 slots · 2 crystals

Two flickers warn of five seconds of darkness. Tap a gate or aim at it and use **Light** to see its new road while the tents move. A reveals both branches. The wheel breaks through the wall on wave 6 and opens E to crystal 1. C closes and D changes targets. Only the fork on A still leads to crystal 2.

| Festival night | Lights return | Loose wheel |
|---|---|---|
| ![Lanterns and rides](fair-1.jpg) | ![Rearranged tents](fair-4.jpg) | ![Road cut through the fair](fair-6.jpg) |

## Balance checks

[Download the 432 attempts, one row per wave](runs.csv). Each column contains 24 attempts per map across six heroes and seeds 1867, 3734, 5601 and 7468. The final column gives mean seconds by wave at 1×, rounded to the nearest second. The clock includes transitions and unsuccessful waves and excludes setup.

| Map | Towers alone | Active hero | Mixed kit | Waves 1–8 |
|---|---:|---:|---:|---|
| The Roundhouse | 16 | 19 | 24 | 75 · 74 · 72 · 71 · 79 · 73 · 74 · 74 |
| Old Man Hill | 16 | 23 | 18 | 69 · 70 · 70 · 73 · 66 · 67 · 67 · 68 |
| The Thaw | 4 | 20 | 20 | 66 · 77 · 76 · 74 · 79 · 61 · 65 · 63 |
| The Long Bridge | 17 | 23 | 17 | 60 · 67 · 71 · 75 · 64 · 80 · 71 · 78 |
| The Buried Palace | 16 | 20 | 20 | 66 · 76 · 76 · 76 · 70 · 71 · 73 · 71 |
| The Lantern Fair | 6 | 24 | 16 | 63 · 71 · 70 · 71 · 66 · 67 · 71 · 71 |
| **Wins out of 144** | **75** | **129** | **115** | |

All strategies build near objectives, upgrade, repair and return rescued towers between waves. Towers alone uses the first defense in the kit with no hero inputs during combat. Active hero uses the same defense with attacks, bursts, map actions and immediate rescues. Mixed kit uses the first three defenses with the same hero behavior. Both active strategies can move up to four towers after each ice shift, at most once every two seconds. The bots can see all enemies and paths, so the fair test measures combat outcomes and cannot assess how well a player can read the blackout.

Every hero won at least once on each map with an active strategy. The Thaw showed the biggest benefit from active intervention. The Long Bridge and Old Man Hill still allowed many wins with unattended defenses. These are repeatable strategy comparisons. Human playtesting is needed to judge difficulty.

Run the following from the repository root. The browser check uses a local server started separately with `npm start` and accepts `URL` and `CHROME` overrides.

```sh
node scripts/survey-coast.mjs
node --test --test-isolation=none test/atlas.test.js test/coast.test.js
BOARD=roundhouse,hill,thaw,bridge,palace,fair node scripts/coast-balance.mjs
BOARD=roundhouse,hill,thaw,bridge,palace,fair node scripts/coast-browser.js
node scripts/atlas-browser.js
```
