# Emberwatch victory and Crystal balance

Local comparison against v26, commit `a4a7e15`. All runs used the War Table rules. Classic and the live server were outside this experiment.

## What changed during tuning

A Crystal takes the first two strikes in 0.9 seconds in full. Later non-boss strikes in the same window deal progressively less damage, down to 62%. A one-use ward holds each Crystal at 15% on crossing that threshold and blocks hits for three simulation seconds. Beacon Shore retains its own village rules and has no ward.

The first pass reduced falls in under ten seconds from 106 to 58. It also raised parked solo Adventure wins from 97 to 107. In the final pass, Adventure campaign enemy strength on waves 5–7 went from 1.12× to 1.18×. Veteran and Nightmare shifted some pressure earlier with +8% on waves 5–7 and −4% on wave 8 compared with v26. From campaign wave 4, following a hit with a different tower type owned by the same player within two seconds deals 25% extra damage on that follow-up.

## Time to respond

These measurements cover 1,404 matched attempts per version, excluding Beacon Shore from Crystal statistics because villages follow different rules. Each objective is measured separately in each wave. Fallen objectives can differ across builds.

| Measure | v26 | Final |
| --- | ---: | ---: |
| Objective falls | 344 | 313 |
| Falls less than 10 seconds after the first hit that wave | 106 | 57 |
| Median first hit to fall | 16.9 s | 22.4 s |
| Largest observed HP loss over five seconds | 1,000 | 778 |
| Objectives that reached 20% HP or less and survived a cleared wave | 130 | 159 |
| Median completed solo Adventure wave, starter towers | 76.7 s | 76.6 s |
| Median completed four-player Adventure wave, starter towers | 86.0 s | 85.7 s |

The wave duration rows include all maps. Recoveries count all critical saves regardless of cause. The worst observed damage is a sample maximum. A neglected Crystal can still fall quickly.

In a separate check on Ferry Landing, Harvest Road, Twin Hearths and the Glasshouse, all 75 first hits observed across 96 solo attempts had an approach warning. The median continuous lead was 2.85 simulation seconds. At 2× speed that gives a person about 1.4 seconds. The check measures when the game can display an alert. It cannot establish whether players saw it.

## Map wins

Each row contains 156 solo attempts and 78 four-player attempts per version, including Beacon Shore. The Long Night row measures individual roads with previous drafts and relics simulated.

| Strategy | Solo v26 | Solo final | Four v26 | Four final |
| --- | ---: | ---: | ---: | ---: |
| Adventure, starter towers | 140 | 138 | 75 | 74 |
| Adventure, mixed towers | 99 | 114 | 66 | 70 |
| Adventure, parked with auto-attack | 97 | 104 | 29 | 28 |
| Veteran, starter towers | 112 | 117 | 69 | 74 |
| Nightmare, starter towers | 74 | 74 | 51 | 48 |
| The Long Night, starter towers | 150 | 150 | 72 | 75 |

With a second seed, mixed Adventure wins rose from 105 to 109 solo and from 64 to 69 in co-op. Across the two seeds, mixed builds gained 19 solo wins out of 312 attempts and nine co-op wins out of 156. The starter strategy still leads on the primary seed. This comparison measures the whole patch. It does not isolate the bonus.

The script buys breadth before upgrades. On the main seed, 17 of 156 final solo mixed attempts fielded a level 4 tower and none reached level 5. In co-op, 29 of 78 reached level 4 or higher and four reached level 5. These runs say little about focused level 5 builds.

**Remaining risks.** Parked solo Adventure still wins two thirds of maps. Four-player Nightmare has 24 of 30 losses on wave 8, down from 25 of 27. Four-player Veteran has four losses, all on wave 8. A human co-op session with bosses and a deliberate upgrade strategy would be the most useful next check.

## Method and reproduction

The primary matrix used seed 1867 across 26 maps, six solo heroes and three four-player parties (`0123`, `2345`, `0145`). Hero order is Ranger, Warden, Arcanist, Mystic, Summoner and Alchemist. Campaign profiles receive simulated drops from the preceding chapters and one prior campaign per completed difficulty. The Long Night advances the route seed until the requested road is offered. Active heroes move, attack, cast and use scripted map actions. Parked heroes retain auto-attack. Both spend gold, repair and upgrade. No retries.

The three versions account for 4,212 attempts. Two additional paired mixed-build sets add 468, and the warning check adds 96 for 4,776 attempts in total. These are deterministic simulations. They do not measure human win rates, camera awareness, network latency or enjoyment.

Run from the repository root. Each output line describes one map attempt. The first command includes both active Adventure and The Long Night. The second includes both mixed seeds.

```sh
node scripts/realm-check.mjs
KINDS=story MIXED=1 SEEDS=1867,3734 node scripts/realm-check.mjs
KINDS=story STYLE=parked node scripts/realm-check.mjs
KINDS=story TIER=1 node scripts/realm-check.mjs
KINDS=story TIER=2 node scripts/realm-check.mjs
KINDS=story,long MAPS=ferry,harvest,hearths,glass SEEDS=1867,3734 TEAMS=0,1,2,3,4,5 node scripts/realm-check.mjs
```

For baseline reproduction, use the same measurement code on v26 with the approach-warning probe omitted. The probe depends on the new display helper. All measurement output stays in the test process.
