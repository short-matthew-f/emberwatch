# Playing the war table

Start the game with `npm start` and choose **Play**. The War Table opens Campaign, The Long Night and Free Play. Classic remains accessible from the title. All three war table modes use the same controls and support solo or a party of up to four.

## Desktop controls

The hero cards explain each role. Road previews mark objectives in blue and entrances in gold. Open Scout with **N** during the first build to find the busiest approach and a suggested first defense. Hover over terrain, enemies and defenses to inspect them. Keys **1–5** select a defense. Drag to aim directional defenses. Right-click or Escape cancels a placement.

Move with **WASD** or the arrows. Tap **Shift** to toggle auto-attack. **Space** dashes, **Q** uses a skill, **E** operates a map feature and **F** pings. The wheel zooms, middle drag pans and **X** follows your hero. **G** readies up. **P** toggles double speed during solo combat. Use Keyboard to reassign commands across the War Table and Classic.

## Campaign

Each row in the results table below is a playable road. When two or three roads have the same chapter number, clear one on Adventure to continue. The alternatives stay open. An Adventure victory unlocks Veteran and Nightmare on that road. Harder replays are single-map challenges. Returning players keep the roads behind their last classic campaign victory.

* Eight waves per map. Adventure repairs up to 35 health on every surviving objective between waves. A defeated party can replay the failed Adventure wave if its roster stays intact.
* Each Adventure wave grants 22 XP, with 41 XP for the finale in place of the 22. An uninterrupted clear earns 195 XP. One hero completing a 17-chapter route without replays reaches level 30 before the last chapter. Splitting time among heroes splits that investment.
* Run rewards go to the selected hero on the browser's active Main or Friends save. The current battle keeps the loadout it started with. Use **Armory & paths** before a new map to review equipment and spend training points. Free Play grants loot and XP without campaign credit.
* Guests can help on an advanced road. Their own story advances only if the road is unlocked for them. Road marks and the night journal are browser-local and separate from classic save exports. Solo stores one build checkpoint per mode and active save. Reloading during combat restarts that wave from the last build, with purchases and drafts intact. Starting another solo road in that mode replaces its checkpoint.

## The Long Night

The seed controls the road offers, hazards, gifts and power drafts. Combat still has random crits and other random events. Choose one of three roads in each act. The first offers calm weather. The others trade a hazard for a different gift and relic.

A gift applies to its current map. A victory relic stays with the whole party through the remaining acts. A repeat relic gives 45 extra starting gold on the next map instead of a second copy of its effect. For example, earning the Signal Horn rewards two tower types firing into the same group. The Dawnstone instead heals surviving objectives between waves.

Each hero drafts a power at entry and after the second wave on each map. All ten choices persist through the run. Choose one of three hero-specific paths at the first draft. Its evolution appears from the fifth draft until taken. The remaining pool includes three signature powers and fifteen common powers. For example, Ranger can mark high-value targets for the whole team with Quarry, then extend the mark with King’s hunt. Or take Outrider to slow groups on a dash and later expose them. Harvester leaves the pool in the final act. The journal tracks 69 discoveries across six heroes and records who reaches dawn. Campaign gear and XP remain untouched.

Strongholds play waves 1, 4, 7 and 8. Most changing boards play 1, 4, 6 and 8. The Dyeworks uses 1, 3, 5 and 8. The Glasshouse, Old Man Hill and The Buried Palace keep waves 5 and 7 as well so a delayed transformation or a tunneling attack still happens. The party can retry one failed wave across all five maps.

## In a room

Choose **Host party** on the War Table and start the room. Copy the link from the lobby. Friends can choose **Join Friends**, paste the link or six-character code beginning with R and select a hero. The host starts building when everyone is present. New players cannot join after this point. Gold is personal. Owners can lend spare slots and party members can give gold, repair defenses and fund upgrades. Owners choose upgrade branches. The room keeps running with Party or Scout open. Solo menus pause combat.

Every connected player votes after victory. A tie goes to the earliest seated player who voted for a tied road. A reload can recover a seat for 30 seconds using the same tab. A room lives in one server process and ends if that process restarts. The party checks below used a local server. They do not verify routing across multiple Fly Machines.

## How to read the checks

The scripted player spends its budget on the first tower, upgrades and repairs, moves toward threats and uses hero powers. It also uses selected board actions, including steering the ice on The Thaw. The bot has instant placement and full information. Its win rate measures how far this particular strategy gets. Human difficulty, enjoyment and controller comfort require live play.

Campaign loadouts come from playing out the rewards of the preceding chapters on an independent random stream. At forks the script assumes the first road. It equips gear and trains between drops. Long Night tests reconstruct a legal prior draft and relic set for each act, adjusting the seed upward until the requested board is offered. Each case starts on its own map. The results count wins on individual maps. They do not estimate the chance of surviving a complete run.


## Desktop balance checks

Ten roads now send gold-shielded troops during selected changes. Scout names a map-specific counter. A hero hit breaks the shield at any distance. Two different defense types can also break it while the enemy is at least 10 units from every objective. Breaking a shield exposes the attacker for 1.5 seconds. A defense on the drained lake bed can break a shield by itself on wave four at Mill Pond.

The table compares the same six solo heroes and three seeds (1867, 3734, 5601) per road on Campaign Adventure. Parked heroes use auto-attack at spawn. Active heroes chase threats and use abilities, selected map actions and mid-wave returns. Both buy only the first defense in their kit. The first two columns come from the v25 review.

| Road | Earlier parked | Earlier active | New parked | New active |
|---|---:|---:|---:|---:|
| Ferry Landing | 18 | 18 | 17 | 18 |
| Mill Pond | 16 | 17 | 15 | 18 |
| Market Cross | 18 | 18 | 18 | 18 |
| Twin Hearths | 18 | 18 | 15 | 17 |
| Harvest Road | 18 | 18 | 15 | 18 |
| The Glasshouse | 18 | 18 | 8 | 18 |
| Old Man Hill | 18 | 18 | 6 | 16 |
| The Long Bridge | 18 | 18 | 18 | 18 |
| The Buried Palace | 18 | 15 | 18 | 15 |
| The Lantern Fair | 18 | 18 | 15 | 18 |
| **Wins out of 180** | **178** | **176** | **145** | **174** |

* Substituting a complementary tower every third placement yielded 170 parked and 176 active wins. Passive play remains especially effective on Market Cross and The Long Bridge. At Buried Palace the script that stayed home outperformed the one that chased threats.
* In separate matched active runs, steering the ice on The Thaw raised wins from 6/18 to 18/18 with the same moving and rebuilding logic. At the Fair both strategies won 18/18. Lighting a gate took total wave-four objective damage across those runs from 605 to zero.
* Across all 26 roads, the three four-player groups below won 75/78 Campaign battles and 72/78 individual Long Night battles using seed 1867. The totals include a repeat of Twin Hearths after changing the party start.
* At Twin Hearths all four players used to start on the west bank. On six seeds with the same three groups, that arrangement won 4/18 Long Night battles. Alternating arrivals between banks won 18/18 in The Long Night and 18/18 in Campaign. Enemy strength stayed the same. These bots do not ride the ropes, so real players may see a smaller difference.

## Earlier v25 local results

The sweep used seed 1867, all six solo heroes and three parties of four. The parties were Ranger/Warden/Arcanist/Mystic, Arcanist/Mystic/Summoner/Alchemist and Ranger/Warden/Summoner/Alchemist. Combat time excludes building and menus. The median includes failed waves.

| Mode | Party size | Map wins | Median wave |
|---|---:|---:|---:|
| Campaign | 1 | 141 / 156 | 76.5 s |
| Campaign | 4 | 75 / 78 | 85.0 s |
| Long Night | 1 | 147 / 156 | 72.8 s |
| Long Night | 4 | 74 / 78 | 81.7 s |

Wins out of six solo attempts and three party attempts per road follow. Chapter numbers apply to Campaign.

| Chapter | Road | Campaign solo | Campaign party | Long Night solo | Long Night party |
|---:|---|---:|---:|---:|---:|
| 1 | Emberfall Keep | 6 | 2 | 6 | 3 |
| 2 | Ferry Landing | 6 | 3 | 6 | 3 |
| 2 | Kiln Yard | 5 | 3 | 6 | 3 |
| 3 | Market Cross | 6 | 3 | 6 | 3 |
| 4 | Hollow Mines | 6 | 3 | 6 | 3 |
| 5 | Harvest Road | 6 | 3 | 6 | 3 |
| 5 | Mill Pond | 6 | 3 | 6 | 3 |
| 6 | Twin Hearths | 6 | 3 | 6 | 3 |
| 6 | The Dyeworks | 5 | 3 | 5 | 1 |
| 7 | Frostspire Pass | 5 | 3 | 6 | 3 |
| 8 | Salt Pans | 4 | 3 | 5 | 3 |
| 8 | The Shipyard | 5 | 3 | 5 | 3 |
| 9 | Beacon Shore | 4 | 2 | 6 | 3 |
| 9 | The Dead Lighthouse | 6 | 3 | 5 | 3 |
| 10 | Sunken Citadel | 2 | 3 | 6 | 3 |
| 11 | The Glasshouse | 6 | 3 | 6 | 2 |
| 11 | The Roundhouse | 6 | 3 | 5 | 2 |
| 12 | Old Man Hill | 6 | 3 | 5 | 3 |
| 12 | The Thaw | 6 | 3 | 5 | 3 |
| 13 | Skyreach Temple | 6 | 3 | 6 | 3 |
| 14 | The Long Bridge | 6 | 3 | 6 | 3 |
| 14 | The Buried Palace | 6 | 3 | 4 | 3 |
| 14 | The Lantern Fair | 6 | 2 | 6 | 3 |
| 15 | Sunfall Vale | 6 | 3 | 6 | 3 |
| 16 | Moonrift Bastion | 3 | 3 | 6 | 3 |
| 17 | The Ashen Crown | 6 | 3 | 6 | 3 |

## Changes driven by the checks

* **Wave pacing.** An earlier pass lost 26 of its 34 failed maps on wave 8. Raising enemy health by 12% in waves 4–7 and lowering it by 8% in the finale on Adventure and Long Night reduced that to 18 of 31. The short schedules only apply the change to waves that actually run.
* **Co-op.** A flat increase late in a match pushed all three parties over the edge on the Bridge in Campaign and on Market Cross and the Dyeworks in Long Night. After local adjustments, the three-board check across seeds 1867, 3734 and 5601 cleared 24/27 in Campaign and 23/27 in Long Night before the final wave change.
* **Ice.** In a separate earlier check on The Thaw, the campaign teams lost six of six without steering and won six of six with it. The game now calls out where and when to use the pole and how long the frost effect lasts.
* **Nightmare.** With equipment from previous clears, the single-tower policy won 19/36 solo trials. Cycling through a mixed kit won 9/36. Placing a complementary damage tower every third purchase won 18/36. Those runs used only three heroes across twelve roads. They used the same near-crystal placement pattern for every tower. They cannot tell us how much stronger the mixed kits would be with custom aim and placement.
* **Remaining concerns.** The default opener remains strong under automated play. The Citadel and Bastion merit another human solo pass. Check whether players understand the boss counters and can recover when two lanes break at once.

## Reproduce locally

Run the following from the project root with dependencies installed. The Chromium scripts use Playwright and accept a local Chrome executable via `CHROME`. The browser checks expect a running `npm start` server on port 3000. Set `URL` with a trailing slash for another local port.

```sh
npm test
npm run test:desktop
npm run test:realm-party
npm run test:realm
npm run test:realm-travel
STORY=1 npm run test:realm-travel
npm run balance:realm
```

The party harness sends commands through the room protocol, ticks the server without waiting for real time, checks four copies of the state, then votes and reconnects on the second map. The browser sweep opens all boards, uses Scout and placement controls, starts combat and connects four independent browser sessions. The travel checks accelerate simulation through the page with legal build commands. They verify a five-act run and the first campaign victory. None of these checks requires player telemetry.

To repeat the ten-road comparison, run the following with `STYLE=parked` and `STYLE=active`. To check paired towers, add `PAIR=1`. For the action comparisons use `STYLE=active` and replace the map list with `thaw` or `fair`. Compare the default run with `SKIP_POLE=1` on The Thaw or `IGNORE=1` at the Fair.

```sh
STYLE=parked SEEDS=1867,3734,5601 KINDS=story TEAMS=0,1,2,3,4,5 MAPS=ferry,pond,market,hearths,harvest,glass,hill,bridge,palace,fair npm run balance:realm
```

For the Nightmare comparison, run the following command alone and then with either `MIXED=1` or `PAIR=1` in the environment.

```sh
TIER=2 KINDS=story TEAMS=0,2,4,0123 MAPS=keep,ferry,market,pass,dye,light,citadel,thaw,temple,palace,bastion,crown npm run balance:realm
```
