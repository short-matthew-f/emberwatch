# Six-wave Adventure campaign

## Recommendation

Keep six waves for new Adventure campaign maps. The winning solo runs with starter towers saved about two and a half minutes of fighting per map. Median wave length stayed inside the 60–90 second target. The strongest scripted strategy still leans heavily on the first tower, so the next human playtest should check whether the other choices feel useful.

## Local simulation

The baseline is `610ecce`. Each version used seed 1867 across all 26 roads, six solo heroes and three four-player groups. The automated players fought, upgraded, and used map actions. The starter strategy uses the first tower for each hero. The mixed strategy adds several defenses from the hero's kit. Each map starts with a profile built from earlier chapter rewards. Combat times exclude building, menus and retries.

| Strategy | Players | Eight-wave wins | Six-wave wins | Median combat per win, eight waves | Median combat per win, six waves |
| --- | ---: | ---: | ---: | ---: | ---: |
| Starter | 1 | 138/156 | 144/156 | 617 s | 470 s |
| Starter | 4 | 74/78 | 76/78 | 689 s | 511 s |
| Mixed | 1 | 114/156 | 130/156 | 637 s | 479 s |
| Mixed | 4 | 70/78 | 71/78 | 696 s | 532 s |

Median completed wave times with starter towers went from 76.6 to 77.3 seconds solo and 85.7 to 86.2 seconds with four players. The sample covers one seed and two scripted building strategies. The bots can place and aim much faster than people.

Run the comparison on each checkout with the following commands. Each line of output describes one attempt.

```sh
KINDS=story SEEDS=1867 node scripts/realm-check.mjs
KINDS=story SEEDS=1867 MIXED=1 node scripts/realm-check.mjs
```

## Emberfall Keep

With six starter towers, intermittent fire and a stationary level-one hero, 12 of 24 runs won. Every loss happened on the last wave. Repeating the same setups with the hero moving sideways out of the King's circle gave 24 wins. The sample used six heroes and seeds 1867, 3734, 5601 and 7468. This measures the value of avoiding the strike. It cannot tell us whether a new player will notice the cue.

The Keep adds 45 starting gold and cuts enemy health by 15% for the first three waves and 10% afterward. The build notice and boss bar now explain how to break the shield. In a party, everyone needs to avoid the strike.

## Progression and compatibility

- All 26 Adventure campaign roads keep their boss and terrain changes. Glasshouse, Buried Palace and Old Man Hill use an earlier first change to retain tunnel events and bell delays.
- A clear awards 195 XP. Six loot rolls replace eight. The simulation uses the new drop schedule for earlier chapters. Watch item variety when players reach Veteran.
- Skipped waves grant 145 gold each to cover the missed clear bonus and part of the kill income. The Glasshouse scales down enemy health after its first transition for larger parties.
- Both rosters start fresh with new save keys. Classic and its five-character rooms have been retired. Veteran, Nightmare, Free Play and The Long Night keep their schedules.

## Browser checks

Local Chromium completed the Keep through its sixth wave with accelerated legal actions. The title screen kept both resume lines inside the button at five viewport sizes. The opening build phase on every Free Play map showed active entrances, opened Scout on the selected entrance and removed the badges when combat began.

A separate four-client Adventure campaign check reloaded one seat before starting construction. All four clients showed wave 1 of 6 and the same center entrance with one Brute and 51 Grunts. This verifies the lobby, reconnect and opening forecast. The full four-player victories above came from simulation.
