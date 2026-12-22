# The Dyeworks

[Watch the cloth catch fire](Changes.mp4) · [Opening board](Start.jpg) · [Fire](Fire.jpg) · [Cleared yards](After.jpg)

Run `npm start` and choose **Solo → Free Play → The Dyeworks**, or play board 6 from the atlas. Your chosen hero starts at level one. The eight-wave trial has no saves, rewards, telemetry or network play. Pause to jump to the fire with 100 extra gold per skipped wave. The clip shows a staged opening skirmish at normal speed and the start of wave 5 at double speed.

## Which cloth should come down?

Guard both crystals with ten shared slots and 170 starting gold. Each crystal has 1,000 HP. The middle entrance feeds both yards. Watch which way the attackers turn before leaving a bridge.

- **Waves 1–4**. Nineteen cloth racks break up the firing lanes. Silhouettes mark concealed enemies. Come within nine units to reveal them to your defenses. A rack directly between a tower and its target still blocks targeting unless they are within 4.5 units of one another. The cloth can also hide your defenses from enemy shooters.
- **During setup or battle**. Come within eight units of a rack and press **E** or tap **Cut**. You can remove one per wave. Try the last rack on the north bend when you have only two towers protecting that yard. Cutting the cloth also frees the ground underneath.
- **Wave 5**. Fire sweeps through the remaining racks over twenty seconds. Firing lanes open in sequence. The roads stay put. When the fire clears, each crystal recovers up to 100 HP and you get twelve seconds of free moves.
- **Waves 6–8**. Reposition ranged towers to cover the longer approaches. Watch for enemy archers now that your defenses have lost their cover too.

## Balance checks

[Full runs](runs.csv) · [Wave 4 comparisons](pairs.csv)

Each strategy used all six heroes and seeds 1867, 3734, 5601 and 7468. The script placed, repaired and upgraded during build phases. Active heroes cut cloth, patrolled the yards, fired and used their skill. Mixed builds used four tower types. Other builds used the first tower.

| Eight-wave strategy | Wins in 24 |
| --- | ---: |
| All defenses at the north crystal, stationary auto-attack | 0 |
| Split defenses, inactive hero | 20 |
| Split defenses, stationary auto-attack | 20 |
| Active patrol | 23 |
| Active patrol with mixed towers | 20 |

All concentrated defenses lost on wave 1. Alchemist accounted for all four losses with an inactive hero and one loss on active patrol. Summoner lost all four mixed runs on wave 8. Mean combat seconds for waves 1–8 across the four split strategies, including defeats, were **86 · 82 · 84 · 91 · 81 · 83 · 80 · 81**.

### Does one cut matter?

Start directly on wave 4 with five basic towers south. Keep the last north rack at the bend or cut it before combat. Return the hero to the same rear position outside scouting range. Use no upgrades, attacks or skills.

| North towers | Keep cloth | Cut cloth | Mean towers lost, keep → cut |
| --- | ---: | ---: | ---: |
| 2 | 7/24 | 22/24 | 1.58 → 0.54 |
| 3 | 24/24 | 24/24 | 0.67 → 0.17 |
| 5 | 24/24 | 24/24 | 0.33 → 0.17 |

The cut saved the weaker setup most often. With three or more north towers it still reduced replacement costs. These scripted runs test specific placements on four seeds. Human win rates remain unknown.

Run `BOARD=dye node scripts/country-balance.mjs` and `node scripts/country-pairs.mjs`. The second command covers both maps. With the server running, `node scripts/country-browser.js` checks both maps in Chromium using `CHROME` and `URL`.
