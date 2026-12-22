# Twin Hearths

[Watch the rockfall and raft crossing](Changes.mp4) · [Opening board](Start.jpg) · [Rockfall](Rockfall.jpg) · [Rafts](Rafts.jpg)

Run `npm start` and choose **Solo → Free Play → Twin Hearths**, or play board 5 from the atlas. Your chosen hero starts at level one. The eight-wave trial has no saves, rewards, telemetry or network play. Pause to jump to either change with 100 extra gold per skipped wave. The clip shows staged excerpts of waves 4 and 6 at double speed, then the crossing at normal speed.

## How to steer the north column

Both crystals must survive. Each has 1,000 HP. You have ten slots across the two banks and 190 starting gold. The extra 20 gold lets even the most expensive pairing open with one of each of the first two defenses on each bank.

- **Waves 1–3**. Cover the west and east roads. The north gate sends groups of six to the bank opposite your hero. Watch the forecast in the last eight seconds. When the first unit appears, all six commit to that bank. Cross early to send them toward your strongest towers, or cross just after they commit to help fight.
- **Crossing the ravine**. Approach a gold post at either rope, press **E** or tap **Ride**. The trip takes 1.25 seconds. Leave both landings clear. Build on the open grass and roads between cottages and trees.
- **Wave 4**. Eight seconds in, a rockfall shortens the approach. You have less time to cover a mistake at the fork.
- **Wave 6 onward**. Eight seconds in, the flood makes a crossing. You can walk across it and build on it. Enemies that strike one crystal now head across the rafts and can hit the other once. Try aiming a Ballista back across the crystal so it can keep firing as enemies pass through.
- **After each change**. Each crystal recovers up to 100 HP. You get twelve seconds to move defenses for free.

## Balance checks

[Full runs](runs.csv) · [Crossfire runs](crossfire.csv) · [Wave 4 comparisons](pairs.csv)

Each strategy used all six heroes and seeds 1867, 3734, 5601 and 7468. The script placed, repaired and upgraded during build phases. The inactive hero gave no combat input. Active heroes patrolled, rode the rope, fired and used their skill. Mixed builds used four tower types. Other builds used the first tower.

| Eight-wave strategy | Wins in 24 |
| --- | ---: |
| All defenses at the west crystal, stationary auto-attack | 0 |
| Split defenses, inactive hero | 20 |
| Split defenses, stationary auto-attack | 20 |
| Active patrol | 20 |
| Active patrol with mixed towers | 21 |
| Active patrol facing towers back across each crystal | 24 |

The Warden lost all four active patrol runs on wave 8. Aiming inward with the same sites and spending rules won all four. Every concentrated defense lost on wave 1. Mean combat seconds for waves 1–8 across the four original split strategies, including defeats, were **90 · 81 · 84 · 70 · 82 · 79 · 73 · 83**.

### Does the rope matter?

Start directly on wave 4 with six basic towers west. Use no upgrades, attacks or skills. Stay at the west post or ride east before the wave and stay there. The second choice directs north groups west.

| East towers | Stay west | Ride east |
| --- | ---: | ---: |
| 2 | 8/24 | 17/24 |
| 3 | 20/24 | 24/24 |
| 4 | 24/24 | 24/24 |

Position mattered most when the east bank was short on defenses. The fully staffed banks rarely needed help. These are repeatable tactics on four seeds, not estimates of player win rates.

Run `BOARD=hearths node scripts/country-balance.mjs`, then `BOARD=hearths POLICIES=crossfire node scripts/country-balance.mjs`. Run `node scripts/country-pairs.mjs` for both maps' wave 4 comparisons. With the server running, `node scripts/country-browser.js` checks both maps in Chromium using `CHROME` and `URL`.
