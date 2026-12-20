# Emberwatch playtest · 4.8 beta

Six independent AI players tested the local campaign. Each saw the game through a separate Chromium browser. They had no access to the source, simulation results or each other’s feedback. Their ratings describe this sample. Human difficulty, live co-op and moment-to-moment timing still need a separate test.

**The most consistent finding was that planning felt better than fighting on Skyreach Temple.** Two different players reached a late wave with 100% of the damage coming from defenses. The Citadel had the opposite problem. A costly fourth wave could leave the Ward so weak that retrying the next wave gave little room to recover.

## Browser sessions

The first two players started fresh. The other four started at level 11 with no equipment and could choose talents and paths. Each selected placements, upgrades, movement and skills using the actual controls. The game clock paused between inputs, audio was muted and the players could advance several seconds at a time. They could miss short cues or spend longer planning a response. The sessions covered the same combat rules while the interface fixes below were being checked.

| Hero | Map | What happened |
| --- | --- | --- |
| Alchemist | Emberfall Keep | Lost wave 4 with Rush while covering the rear. Switched back to standard pace, held the crossroads with Catalyst and reached wave 5 with full Crystal health. Wanted a way to aim the oil pool. |
| Warden | Emberfall Keep | Held four waves without a breach. Died once trying to stop several Brutes. Ended up with eight Ballistas and a Wall. Unsure which defenses could attack flyers. |
| Mystic | Hollow Mines | Cleared the first three waves at full health. Completed the hunt. Lost three defenses and 240 HP on the left during wave 4 Rush. The 35 HP repair left 795 HP and was easy to miss. |
| Ranger | Sunken Citadel | Moved a tower after seeing zero damage on it. Entered wave 5 with the Ward at 120 HP and lost it three times. Wanted to reconsider wave 4. |
| Summoner | Skyreach Temple | Took no breaches on wave 7 with no combat input. Lost to Stormwing, then cleared the boss on retry with 343 HP after moving forward and using Grave Pact. Missed how to station skeletons. |
| Arcanist | Skyreach Temple | Nearly lost the Crystal on wave 4. Used Fork, Sun Arc and Disrupt. Defenses supplied 99% and 100% of damage on waves 5 and 6 respectively. Entered wave 7 with 607 HP. |

### Player ratings out of ten

| Hero | Distinctiveness | Clarity | Challenge | Fun | Would continue |
| --- | ---: | ---: | ---: | ---: | ---: |
| Alchemist | 8 | 7 | 6 | 8 | 8 |
| Warden | 7 | 7 | 4 | 7 | 7 |
| Mystic | 8 | 6 | 6 | 8 | 8 |
| Ranger | 8 | 7 | 8 | 7 | 7 |
| Summoner | 8 | 7 | 5 | 7 | 7 |
| Arcanist | 8 | 7 | 4 | 7 | 7 |
| **Mean** | **7.8** | **6.8** | **5.5** | **7.3** | **7.3** |

Hero and chapter differ across sessions. These scores cannot rank classes or establish a direct change from an earlier build.

## What changed after testing

- Scout now shows the prior wave’s losses, damage split and Adventure repair rule above the upcoming wave. The Keep briefing introduces the three southern scouts before wave 3.
- Skills that use a ping now explain F and the tactical map. The Ballista tooltip mentions flyers. Skyreach advice works for every kit and explains where an Invoker crossing the bridge will cast.
- Boss instructions, tide notices and defense alarms now share a vertical layout. A duplicate boss introduction yields to a simultaneous alert. The regression check covers 1280 × 800, 667 × 375 and 390 × 844.

![The previous wave report appears above the Rush decision in a staged four-player forecast.](watch-4.8-scout.jpg)

![Boss instructions and a breach warning remain visible together on a landscape phone.](watch-4.8-alert.jpg)

## Separate simulation checks

[Results by map and strategy](watch-4.8-followup.csv) cover 1,260 seeded Adventure runs. None of these are production telemetry. The browser sessions above and a separate fixed opening with all six heroes are excluded.

| Strategy | Mixed pairs | Duplicate pairs |
| --- | ---: | ---: |
| Six sites with upgrades, shared gold | 431/480 (89.8%) | 85/96 (88.5%) |
| Six mobile sites, personal gold, intermittent attacks | 412/480 (85.8%) | 80/96 (83.3%) |

Both strategies gave mixed pairs a small overall edge. On Moonrift, duplicate pairs won 11/12 under each strategy, while mixed pairs won 45/60 and 43/60. Both types won every Skyreach pairing. Each strategy changes attack timing as well as funding, so the gap between rows cannot be attributed to personal gold. The samples share seeds and strategies. They give little reason to restrict duplicate heroes.

On each of Sunken Citadel and Skyreach Temple, the active six-site solo strategy won 18/18, and the unattended strategy won 0/18. The full-defense strategy won 17/18 on the Citadel and 18/18 on the Temple. The active six-site strategy lost 2.61 defenses per run on the Citadel and 0.11 on the Temple. Full-map win rates alone hide the difference between a costly clear and an uneventful one.

### Reproduction

Use `night(team, mapId, seed, strategy)` from [scripts/first-night.js](../scripts/first-night.js) with its default optional arguments. Each chapter rolls gear independently. Count one win per cleared map, omit the final failed wave from durations and include lost runs in damage totals.

- For each of the eight campaign maps, run every ordered pair of hero IDs 0–5, including duplicates. Use seeds 7717 and 12923 for both `Six with upgrades` and `Six mobile, personal gold`. This gives 1,152 runs.
- For map IDs 3 and 4, run all six individual heroes with seeds 7717, 12923 and 19889. Use `Six with upgrades`, `Six unattended` and `Full defense`. This gives 108 runs.

## Next experiment

Try a visibly telegraphed attack on the Temple’s existing bridge posts before the boss. Check whether moving to intercept it protects the outer defenses. Track the share of runs with no hero actions on waves 5–7 as well as the final win. On the Citadel, test earlier feedback about a vulnerable Ward before raising pressure. Keep duplicate heroes available.
