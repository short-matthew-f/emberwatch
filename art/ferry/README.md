# Ferry Landing

Solo prototype based on pages 2–5 of *Emberwatch Eighteen Maps*. Start Emberwatch with `npm start`, then choose **Solo → Free Play → Ferry Landing**. The selected hero enters at level one. The test runs locally in a separate page and does not change campaign progress, equipment or checkpoints. Open Pause to switch heroes or start directly at wave 4 or 6. Those shortcuts grant 100 extra gold per skipped wave.

[Watch both changes with sound in 20 seconds](Changes.mp4) · [Orchard Hill coverage](Range.jpg) · [Flood warning](Warning4.jpg) · [Spring tide](Tide.jpg) · [Ferry aground](Ferry.jpg) · [Construction reference](reference.png)

The clip uses two staged starts in the playable game at normal simulation speed with game sound cues rendered against the same clock. It shows a level-two Longbow rescued from the flood and a tower moved to the southern approach. The screenshots with 870 crystal health use deliberately staged damage to exercise the repair rule.

## What to try

1. On the west side of Orchard Hill, preview a Longbow. Both mint strips should be in reach. The two roads meet again under the fish sign. The hill grants ranged towers six extra units here.
2. Place and upgrade a defense on the upper marsh road. During wave 4, use the cyan bank line to anticipate which ground will flood. The horn sounds eight seconds into the wave. Dry towers may move for twelve seconds by dragging. Click a rescued tower in hand, then click dry ground. Its gold investment, damage, level, branch and slot survive even when the countdown expires.
3. Stand near the west mooring and press E during wave 4 or 5 to hold one incoming skiff for eight seconds. The same button works by touch.
4. At eight seconds into wave 6, B opens and C arrives on the grounded ferry. Move some defenses to B. Aim directional towers back along the incoming road. The original A route continues to carry enemies.

Both changes restore up to 100 missing crystal health. The scramble forces normal speed. The numbers, wave compositions, nine slots, reused Hollow King encounter and shifted fish arch are prototype choices. The three stages share the same route indices to preserve troops already on the field. The west path remains open, the northern path retires and changes to boats, then the boats retire. The southern road and ferry approaches are each over 50 units long. A [breaking wave](Surge.jpg) follows the shoreline of the next stage. On wave six the mooring strains and snaps. The [ferry swings round](Wake.jpg), [strikes the bank](Impact.jpg) and settles. Audio follows the simulation clock. The ordinary motion and shake settings apply. Reduced motion keeps the warning lines and the two timed changes.

## What the simulation tests

Run `node scripts/ferry-balance.mjs` to reproduce [96 paired runs](paired.csv). These are wave 6 starts with a level-one hero standing by the arch on auto-attack. Each hero uses nine copies of the first defense in their kit. The same four seeds repeat for each condition. At seconds 11, 12 and 13 the script moves up to three of those defenses to the south approach and aims them toward the pier. No upgrades, active skills, spending or hero movement during combat.

| Towers moved | Wave 6 clears out of 24 |
| --- | ---: |
| 0 | 0 |
| 1 | 4 |
| 2 | 10 |
| 3 | 20 |

A single concentrated position makes the southern detour consequential. This experiment does not estimate the average player's win rate. A Warden with three Ballistas facing the pier cleared all four seeds. The original comparison with east-facing Ballistas predates these timing changes.

## Next experiments

[Kiln Yard](../kiln/README.md), [Mill Pond](../pond/README.md) and [Market Cross](../market/README.md) are playable from the same menu. The eight campaign maps remain available.

| Next question | Maps that test it | First check |
| --- | --- | --- |
| Can a visible reward justify a risky placement? | Mill Pond | Do people notice the leaking dam before the horn? |
| Can a party predict the new target? | Twin Hearths, The Long Bridge, The Roundhouse | Can each player identify the newly exposed crystal and relocate their own towers? |
| Can players read a loss of visibility or a change to the sky? | The Dyeworks, The Glasshouse, The Lantern Fair | Keep targets and danger readable at phone scale through smoke, roof loss and darkness. |
| Can the hero commit the team to a route? | Market Cross, Salt Pans, The Shipyard, The Buried Palace | Make irreversible choices clear before a player launches the ship or closes a door. |
| Can players track moving ground? | Harvest Road, Old Man Hill, The Thaw | Test a broad front, a moving landmark and towers attached to floating ice separately. |
| Can players retreat in stages? | Beacon Shore, The Dead Lighthouse | Check the final safe area, warning time and recovery of every displaced defense. |

Before extending the prototype to co-op, the server needs to own stage changes, synchronize the countdown and restore each builder’s hand on reconnect. Validate personal budgets, reserved and lent slots, paired light towers, and recovery across the exact transition tick. The current solo test does not send state to a room or collect telemetry.

[Compare full runs across all four solo maps](../market/README.md#first-four-maps). The recordings above predate the latest march speeds and formations.
