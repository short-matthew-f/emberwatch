# Kiln Yard

[Watch the rupture and cooling with sound](Changes.mp4) · [Initial yard](Yard.jpg) · [Rupture](Rupture.jpg) · [Slag advancing](Flow.jpg) · [Glass road](Glass.jpg) · [Model reference](reference.png)

This solo prototype follows pages 2, 6 and 7 of *Emberwatch Eighteen Maps*. Run `npm start` and choose **Solo → Free Play → Kiln Yard**. Pause lets you change maps or heroes and jump to wave 4 or 6 with extra setup gold. These tests grant no campaign rewards and send no telemetry. The clips show staged placements in the running game, captured at 20 frames per second with the game cues rendered against the same clock.

## Playing the yard

- **Waves 1–3**. Try ranged defenses along the south rim of the cracked kiln. It speeds attack cooldowns by 55% within ten units. Other lit kilns give 30%. Overlaps use the stronger bonus. The bronze guild terrace gives two extra units of reach. Stand at the northeast bellows and press **E** or tap **Stoke** to light the cold kiln for the rest of the run.
- **Waves 4–5**. Eight seconds into wave 4 the Great Kiln bursts. Gate B turns south to join C. A herald accompanies the long detour and a ram comes up the shorter road. Slag advances for ten seconds inside the dashed boundary. A defense that the flow reaches returns to your hand with its level, investment and slot. Click its name and choose a new position. The slag blocks construction. Heroes can still cross it.
- **Waves 6–8**. Steam rolls back along the cooling slag. At the horn the black glass becomes buildable and B takes a shortcut. Traffic from B moves 45% faster along the center section. Try redeploying a few defenses before the runners arrive.

Each change restores up to 100 crystal health and starts twelve seconds of free tower moves. The game stays at normal speed through the buildup and relocation window. Reduced motion retains the hazard boundary and ground changes. Timings, percentages, nine slots, wave compositions and the Hollow King finale are prototype choices.

## Paired checks

Run `node scripts/kiln-balance.mjs` for [144 trials](paired.csv). Each wave starts independently with a level-one hero near the terrace on auto-attack. Each condition uses the same four seeds for each of six heroes. Each defense is the first tower in that hero's kit. No upgrades or skills. In the CSV, condition 0 is the first column of results below and condition 1 the second.

| Wave | Baseline clears | Changed clears |
| --- | --- | --- |
| 3, seven towers | Heat disabled 20/24 | Heat enabled 20/24 |
| 4, nine towers | Leave four in hand 17/24 | Move or recover four to the south 24/24 |
| 6, nine towers | Keep the southern defense 4/24 | Move four onto the glass 24/24 |

Heat changes the attack timer, but did not change clear counts in this opening layout. The two relocations mattered, especially the shortcut. These cases measure specific positions. They leave the value of stoking, other tower combinations and co-op open for playtesting.

[Compare full runs across all four solo maps](../market/README.md#first-four-maps). The recordings above predate the latest march speeds and formations.
