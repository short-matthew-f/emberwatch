# Market Cross

[Watch the charge and rescue with sound](Collector.mp4) · [Opening square](Market.jpg) · [First target](Ready.jpg) · [Charge](Charge.jpg) · [Stolen tower](Chase.jpg) · [Design study](reference.png)

Run `npm start`. Choose **Solo → Free Play → Market Cross** or **Play Market Cross** on board 4 of the atlas. Both entries bring your chosen hero. The trial uses a level-one hero, nine slots, one crystal and eight waves. It has no saves, campaign rewards, telemetry or networked play. Pause lets you start again on wave 1, 4 or 6. Starting later adds 100 setup gold per skipped wave. Wave 6 starts with the atlas example for the first breach.

## Where to put your strongest tower

On this 108 × 72 board, your most expensive defense decides where a new enemy street will run. Spend includes upgrades. The oldest tower wins a tie. The red dashes show the Collector’s charge. The gold dashes show where troops will turn toward the crystal. If he charges through the crystal to reach your bait, his troops stop at the crystal.

- **Waves 1–3**. Defend the square from four sides. Flat gold rooftops grant ranged towers four extra units of reach. The mouse snaps to the roof. Pitched roofs, bell towers and stalls block construction. Open ground accepts defenses.
- **Waves 4 and 6**. The Collector starts from the northeast, then the southwest. Move, sell or upgrade during construction and for the first five seconds of combat to steer him. He locks, winds up, charges through buildings and grabs his target at eight seconds. The breach creates a permanent approach. Towers whose roofs collapse go straight to **Rescued**.
- **After the hit**. Get inside the moving gold ring and press **E** or tap **Knock loose**. Select the recovered tower from **Rescued** and place it. If he escapes you get the defense back after the wave. Its slot, upgrades, branch and damage stay with it. Each breach restores up to 100 crystal HP and gives twelve seconds of free moves at normal speed.
- **Waves 5, 7 and 8**. Cover the streets you created. The last two waves combine armored columns and demolition crews. The Hollow King is in the final wave.

The video uses a staged wave-four start with eight Longbows. The camera zooms in as the Collector charges. The rescue happens at 8.85 seconds on the wave clock and the tower returns at 10.4. The recording uses game audio cues timed to the same simulation ticks.

## Balance checks

[Wave-by-wave data](balance.csv) from `node scripts/market-balance.mjs`. Six heroes × four seeds × seven strategies gave 168 full solo attempts. Each starts on wave one with 170 gold. HP, gold, damage and towers carry forward. The script builds around the crystal, waits for mana in construction, repairs badly damaged towers and buys affordable upgrades. It uses the first tower in each kit unless the row specifies a mix.

| During combat | Clears | Mean final crystal HP including losses |
| --- | ---: | ---: |
| No hero inputs | 9/24 | 338 |
| Stationary auto-attack | 20/24 | 830 |
| Auto-attack and skill near home, ignore theft | 20/24 | 833 |
| Chase, recover and immediately redeploy | 22/24 | 850 |
| Mixed kit with recovery | 22/24 | 807 |
| Bait on the far side of the square and recover | 20/24 | 833 |
| Bait on a gold roof and recover | 21/24 | 828 |

Mean combat seconds by wave were **68, 69, 75, 71, 75, 78, 76 and 82**, including attempts ending in defeat. The scripted chases recovered both towers in every run that attempted them. Humans will take time to react and place the recovered piece. These results describe fixed strategies and a small seed set.

| Hero | Towers only | Stationary auto | Active rescue | Mixed rescue |
| --- | ---: | ---: | ---: | ---: |
| Ranger | 4 | 4 | 4 | 4 |
| Warden | 0 | 0 | 2 | 4 |
| Arcanist | 0 | 4 | 4 | 4 |
| Mystic | 1 | 4 | 4 | 4 |
| Summoner | 4 | 4 | 4 | 2 |
| Alchemist | 0 | 4 | 4 | 4 |

Each cell is wins in four attempts. Warden benefited from mixing defenses. Summoner did better with the first tower alone. Ranger and Summoner both cleared every towers-only run. Raising escort health or changing the escort lineup in four follow-up experiments left stationary auto-attack at 10/12 in every variant. The strongest remaining concern is that some kits can ignore the Collector with little cost.

## First four maps

Use `BOARD=ferry node scripts/market-balance.mjs` and repeat with `kiln` and `pond`. The earlier maps use the same crystal-relative placement pattern. During untimed setup their hero starts three units east and four south of the crystal. Each uses four strategies and skips the map interaction. The mixed strategy uses auto-fire and the hero skill near the crystal. Market Cross's mixed strategy also rescues towers.

| Board | Towers only | Stationary auto | Mixed | Mean seconds in waves 1–8 |
| --- | ---: | ---: | ---: | --- |
| [Ferry Landing](../ferry/continuous.csv) | 24/24 | 24/24 | 24/24 | 84 · 83 · 84 · 89 · 88 · 82 · 76 · 76 |
| [Kiln Yard](../kiln/continuous.csv) | 20/24 | 22/24 | 24/24 | 71 · 81 · 80 · 95 · 85 · 79 · 74 · 75 |
| [Mill Pond](../pond/continuous.csv) | 20/24 | 20/24 | 24/24 | 100 · 91 · 97 · 84 · 75 · 75 · 81 · 79 |
| [Market Cross](balance.csv) | 9/24 | 20/24 | 22/24 | 68 · 69 · 75 · 71 · 75 · 78 · 76 · 82 |

Before tuning, all 72 towers-only attempts on the first three boards ended without crystal damage. Ground troops now move faster when unengaged on the outer roads. The groups arrive closer together with longer gaps between them. The kilns keep their staggered detour. Armored columns and demolition crews share the last two waves with the ordinary troops. The first six arrivals on a change wave still allow the board to finish opening new gates.

Using a single tower type, Alchemist accounts for all eight towers-only losses on Kiln Yard and Mill Pond. Every mixed run succeeded there. Protecting the crystal directly is still very effective across those maps. The separate placement checks for [Ferry Landing](../ferry/README.md), [Kiln Yard](../kiln/README.md) and [Mill Pond](../pond/README.md) test forward positions and how much the two transitions reward relocation.

## Verification

Run `npm test` to check the schedules, building rules, route geometry, ownership, timing, and recovery. With a server running, use `node scripts/market-browser.js` for selection, placement, both charges, keyboard and touch recovery and the atlas link. The browser script accepts `CHROME` and `URL`. Run `node scripts/atlas-browser.js` to check the atlas and its build overlay separately.
