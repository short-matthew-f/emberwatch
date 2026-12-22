# Emberwatch · Campaign formations

> **Historical playtest.** These tactics and results use the roster before the six hero redesigns. See [current defenses and results](tower-kits.md) for the new openings. The current `screen` experiment uses hero-specific openings in place of the shared Wall.

**Scout before wave 4.** Press **N** or tap the forecast. Each named attack lists the gate and time its first enemy leaves. Tap a gate to inspect individual departures. Inside the wave, the HUD calls out the group and its gates as it spawns. The client derives these cues from the existing wave schedule.

![Four heroes scout two armored columns at Emberfall Keep. The center gate opens for the first column at 42 seconds and the right gate for the second at 54 seconds.](formation-scout.jpg)

| Wave                 | What to watch for                                                                                                 | One response                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 4 · Armored column   | Two Brutes lead a Healer, a Herald and two Runners. Fast escorts break away when the lead Brute meets resistance. | Put a blocker on the road. Set a tower to Disrupt or use the Ranger to pick off the support units. Slow Runners before their final sprint. |
| 5 · Demolition crew  | Two Chargers lead Saboteurs, a Hexer and a Grunt toward the defenses.                                             | Move a Wall in front of expensive towers. A Decoy can interrupt the charge. Stand in the pink ring to protect a tower from silence.        |
| 6 · Divided assault  | Wyverns and Wraiths attack three routes. On siege maps the attack follows the Invoker.                            | Cover the flight paths, slow the Wraiths and leave one hero free for the siege cast.                                                       |
| 7 · War of attrition | Brutes and Grunts get repeated Healer support on one road.                                                        | Repair the line and use burn or acid to suppress healing.                                                                                  |
| 8 · Finale           | A map-specific group joins the boss wave. Moonrift and the Crown keep their twin-boss schedules.                  | Check which gate will need help while fighting the boss.                                                                                   |

These groups use existing spawn slots. The first three waves, Free Play, Endless and Game Night keep their previous rules. Larger parties can face a second column. We eased the overlap on split maps, particularly for trios in Sunken Citadel. In the separate trio check across Citadel, Sunfall and the Crown, full party pressure yielded 21 clears in 36 attempts. The tuned version yielded 31. Moonrift also gets lighter non-boss enemies after wave 3 to offset the three active objectives. Solo Adventure gets smaller adjustments in the Keep, the Mines and the Crown.

## What each hero can do

- **Ranger** deals 35% more basic attack damage to Healers, Heralds and Hexers.
- **Warden** can hold a road with a Bulwark. It shares the Wall and Golem's ability to intercept nearby Saboteurs. A non-boss that strikes one of these blockers at close range takes 25% more damage for 1.25 seconds.
- **Arcanist** can burn a pack to suppress healing or stun a Wraith with Rift to remove its resistance.
- **Mystic** can stop a sprint with Chill and repair the line by walking past damaged defenses.
- **Summoner** can send a Golem to hold a road. Summoned defenses bypass Wraith resistance.
- **Alchemist** can apply acid to bypass the armor penalty and suppress healing.

Brute armor absorbs 55% of the first ordinary tower hit before it breaks. Spikes and Catapults bypass the penalty. Healers give uncoated Brutes extra recovery. Healing pulses cannot stack on one enemy within 1.5 seconds. Burn or acid reduces recovery to a quarter of the normal pulse. Wraiths take 45% less damage from ordinary towers until controlled or within eight units of their objective. Heroes can always hit them for full damage.

## Balance checks

[Results by party size, strategy and difficulty](formations.csv) come from seeded, active bot runs. The [progression model](journey.md) uses earned levels, gear, talents and upgrades at each chapter. The 408 matched cases cover eight maps, three difficulties, six solo heroes, three duos, two trios and three quartets. Quartets play both seeds. Other lineups alternate seeds. Each comparison holds the starting profile, team order and seed constant.

| Party     | Previous rules | New rules, same strategy |
| --------- | -------------: | -----------------------: |
| Solo      |        130/144 |                  133/144 |
| Two       |          71/72 |                    72/72 |
| Three     |          43/48 |                    46/48 |
| Four      |        136/144 |                  137/144 |
| **Total** |    **380/408** |              **388/408** |

Thirteen previous losses became wins and five wins became losses. The new rules cost more defenses across these runs, up from 795 to 861. Mean active combat was **75.4 seconds** with 2,924 of 3,244 recorded waves (90.1%) lasting 60–90 seconds. These durations include failed attempts and exclude build time.

## Do counters help?

The comparison below uses the same 144 solo and 144 four-player starts for each strategy. Damage is total HP lost across all objectives. Tower losses include expendable Walls.

| Strategy                                |  Clears | Objective damage | Towers lost | Hero downs |
| --------------------------------------- | ------: | ---------------: | ----------: | ---------: |
| Usual patrol and build                  | 270/288 |           98,892 |         562 |        329 |
| Interrupt siege casts                   | 270/288 |           39,178 |         571 |        363 |
| Also move blockers and adjust targeting | 272/288 |           32,553 |         554 |        370 |
| Also reserve an early build for a Wall  | 276/288 |           30,596 |         582 |        346 |

The interrupt sends the nearest available hero when an Invoker starts channeling. The next strategy also moves an available blocker onto the forecast road and changes selected towers to First, Flyers or Disrupt. The last strategy replaces one builder's second planned defense with a Wall. This changes spending as well as tower coverage.

**Interrupting the Invoker made the biggest difference to damage.** It saved 59,714 objective HP with no net change in wins. Adjusting defenses as well saved another 6,625 HP and added two wins. With the early Wall, teams took 22% less objective damage than in the interrupt-only runs and won six more games. The differences in wins are small. Hero downs increased against the original patrol strategy.

**Keep an eye on four-player Nightmare.** The usual strategy won 45/48 compared with 43/48 for the Wall strategy. The latter lost twice at Sunfall Vale and three times at Moonrift Bastion. One loss came before formations started. Keeping several objectives covered still matters. Duos won all 72 fixed cases, so these runs tell us little about how hard duos will find the game.

## Reproduce

Run `npm run balance:formations -- 8` with Node 22.15+ or 23.5+ to run 1,272 simulations on the current rules. The script writes JSONL under `scratch/journey-*` and reports by party size and difficulty. The previous-rules column comes from saved campaign runs with the upgrade settings adopted in `cb8e8e8`. It is separate from the current-rules command.

`npm test` checks the game rules, including formation timing, routes, boss and hunt preservation, targeting and combat interactions. With a local server running, `npm run test:gates` checks the four-player scout interface in Chromium on desktop and phone layouts. These are local simulations and browser fixtures. Human play, live latency and other team compositions may change the results.
