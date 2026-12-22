# Changing roads and forward defenses

On Mill Pond and Old Man Hill, waves 4–7 now send two escorted Invokers toward a marked diamond. On Old Man Hill the first attack waits for the arm to lift if the player rings the lullaby bell. Every cast that gets through costs 110 crystal HP. One well-placed defense can break the cast on the approach. Heroes can hit the caster during its three-second windup, and the Ranger can interrupt earlier. Breaking a cast stuns nearby susceptible enemies for 1.5 seconds.

## How much does moving a tower help?

[Wave-by-wave data](forward.csv) for 204 solo games. Each row below covers 24 runs, one for each hero and seed. All runs start with a level-one hero on wave 1. A loss contributes zero to final HP. Damage is gross damage before repairs and healing.

| Map | Strategy | Wins | Mean HP lost on waves 4–7 | Mean HP left |
|---|---|---:|---:|---:|
| Mill Pond | Original build, stay home | 24 | 0 | 1,000 |
| Mill Pond | Stay home | 24 | 880 | 236 |
| Mill Pond | Move one tower | 24 | 92 | 914 |
| Mill Pond | Move two towers | 24 | 0 | 1,000 |
| Old Man Hill | Original build, stay home | 21 | 0 | 869 |
| Old Man Hill | Stay home | 24 | 880 | 233 |
| Old Man Hill | Move one tower | 23 | 348 | 637 |
| Old Man Hill | Move two towers | 20 | 243 | 641 |

**Mill Pond** gives a strong return on the first move. A second move bought just 86 more HP on average. A player can stand their ground and still win, with little room for mistakes.

**Old Man Hill** rewards a more selective response. Two moves prevented more damage in the middle but cost four wins at the end. Every loss in the new runs was a Venom-only Alchemist on wave 8. A follow-up rotation of Venom, Acid, Cannon and Venom won all 12 Alchemist runs. With zero, one and two moves that kit finished at 220, 670 and 780 HP respectively on all four seeds. This small sample suggests testing combinations before raising an individual tower's damage.

The original build is commit `59309bb`. The pilot also changed ordinary enemy health and automatic target selection. Compare the three movement strategies on the same build to isolate the decision to move. The original comparison includes all changes.

## Reproduction

Run these commands from the project root. The CSV uses `59309bb` for the original first-tower control, `first` for the pilot, and `mixed` for the Alchemist follow-up.

```sh
npm run --silent balance:forward
BOARD=hill MIXED=1 HERO=5 npm run --silent balance:forward
```

To run the original control, put the same script in `scripts/` in a separate checkout of `59309bb` and set `GUARDS=0`. The seeds are 1867, 3734, 5601 and 7468. The script uses the actual simulation, budget, slot limit, repair and placement rules. The bot fills its slots with its first tower, repairs below 55% HP, and upgrades from the lowest tier up. The hero returns to the crystal, fires automatically and uses a skill when an enemy gets close. At 10 and 13 seconds into a change wave the bot can move up to two towers, aiming across the approach from six units away if the terrain allows. It brings surviving guards home for wave 8. All scheduled moves succeeded. The test keeps the same spending policy throughout. Tower losses and loot can alter purchases.

The bots play consistently and never need to read the interface. They do not use the sails, brace the church or ring the lullaby bell. They test one family of strategies. They cannot establish how hard the maps feel for players. A useful next playtest would track whether a player sees the diamond before the first cast and whether the stun makes chasing the Invoker worth leaving home.

With a local server running, `npm run test:trial-feedback` checks the warning, interruption, muted breach, defeat, compact upgrade panel and clean-wave streak in Chromium. Set `SHOTS` to a directory for screenshots.
