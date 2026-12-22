# Underground attacks on the changing maps

[Preview both wave 5 encounters with sound](../art/eruptions/Emberwatch-Eruptions.mp4) · [528 full-run results](eruptions.csv)

In **Solo → Free Play**, open either trial and choose **Pause** to jump to wave 5 or 7. The preview uses the game renderer at a controlled 20 frames per second with the HUD hidden and eruption sounds isolated. Impacts land at 0:08 and 0:20.

| Trial | Wave 5 | Wave 7 | What to try |
| --- | --- | --- | --- |
| The Glasshouse | Six more enemies erupt at the western bend | Six emerge at the same bend, led by a plated enemy | Save an area attack for the cluster. Keep crystal 2 covered after the roof breaks. |
| The Buried Palace | Four enemies bypass the courts on road B | Six emerge closer to the crystal on road A, led by a plated enemy | Leave a rear guard even after sealing a door. Watch for the change of side. |

The build marker gives the exit and count. Knocking starts eight game seconds before contact. Cracks spread with five seconds left and the road heaves for the last two. After impact the group surfaces at quarter-second intervals. The next gate keeps its original schedule. Reduced motion retains the countdown, cracks and opening while suppressing the shake, debris and enemy bounce.

## Balance

Each cell counts victories in 24 solo runs, one for each combination of six level-one heroes and four seeds (1867, 3734, 5601, 7468). Runs start on wave 1 and end on defeat or after wave 8. The baseline uses the game at `8f48fc8`. The last three strategies use the new warning and only ran on the new build.

| Scripted strategy | Glasshouse before | Glasshouse after | Palace before | Palace after |
| --- | ---: | ---: | ---: | ---: |
| `hold` · build at crystals and skip map actions | 23 | 24 | 20 | 20 |
| `tactics` · defend crystals and use map actions | 24 | 23 | 20 | 20 |
| `combined` · use map actions and mix tower types | 24 | 23 | 20 | 19 |
| `picket` · move half the tower budget forward and guard threatened crystals | 15 | 9 | 6 | 4 |
| `intercept` · keep towers at home and send the hero to the rupture | — | 24 | — | 20 |
| `reserve` · move two towers forward and send the hero | — | 17 | — | 12 |
| `patrol` · move half forward and send the hero | — | 3 | — | 7 |

**A home defense remains strong.** The ambush costs the standard map-action defense one Glasshouse win and no Palace wins. In that strategy, every defeat came on wave 8 with the Alchemist. Sending the hero to the rupture recovered the Glasshouse win. Palace wins stayed level even when the hero ignored the alarm.

**The Glasshouse punishes overcommitment.** With half the defenses forward and the hero guarding threatened crystals, average wave 7 damage rose from 110 to 414. In the Palace the same strategy was already struggling before the change. All 20 losses with that formation after the change came on wave 8. A final-wave defeat alone tells us little about how dangerous the breach felt.

The hero responds from eight seconds before impact until four seconds after. Forward layouts move towers at setup for waves 5 and 7 and leave them out through the finale. The two-tower script reuses surviving towers. These are fixed strategies with perfect timing and repeated seeds. A human playtest should check whether the cue draws attention without luring players away from the other crystal, especially at 2× speed.

## Reproduce

```sh
BOARD=glass,palace POLICIES=tactics,hold,combined,intercept,picket,patrol,reserve SEEDS=4 node scripts/coast-balance.mjs
node --test test/eruption.test.js
```

With the local server running and `CHROME` set to your Chromium executable, run `npm run test:eruptions`. Set `URL` for a custom server and `SHOTS` for a screenshot directory. The browser checks both waves on both maps, with reduced motion on wave 7. The CSV leaves unreached waves blank.
