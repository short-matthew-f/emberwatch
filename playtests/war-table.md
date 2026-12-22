# Playing the war table

Start the game with `npm start` and choose **Five Acts · The Long Night**. All three war table modes use the same controls and support solo or a party of up to four.

## Campaign

Each row in the results table below is a playable road. When two or three roads have the same chapter number, clear one on Adventure to continue. The alternatives stay open. An Adventure victory unlocks Veteran and Nightmare on that road. Harder replays are single-map challenges. Returning players keep the roads behind their last classic campaign victory.

* Eight waves per map. Adventure repairs up to 35 health on every surviving objective between waves. A defeated party can replay the failed Adventure wave if its roster stays intact.
* Each Adventure wave grants 22 XP, with 41 XP for the finale in place of the 22. An uninterrupted clear earns 195 XP. One hero completing a 17-chapter route without replays reaches level 30 before the last chapter. Splitting time among heroes splits that investment.
* Run rewards go to the selected hero on the browser's active Main or Friends save. The current battle keeps the loadout it started with. Use **Armory & paths** before a new map to review equipment and spend training points. Free Play grants loot and XP without campaign credit.
* Guests can help on an advanced road. Their own story advances only if the road is unlocked for them. Road marks and the night journal are browser-local and separate from classic save exports. There is no mid-battle solo autosave for these modes.

## The Long Night

The seed controls the road offers, hazards, gifts and power drafts. Combat still has random crits and other random events. Choose one of three roads in each act. The first offers calm weather. The others trade a hazard for a different gift and relic.

A gift applies to its current map. A victory relic stays with the whole party through the remaining acts. Identical relics do not stack. For example, earning the Signal Horn rewards two tower types firing into the same group. The Dawnstone instead heals surviving objectives between waves.

Each hero drafts a power at entry and after the second wave on each map. All ten choices persist through the run. A hero can draw from three signature powers and nine common powers. The journal records discoveries and heroes that reach dawn. Campaign gear and XP remain untouched.

Strongholds play waves 1, 4, 7 and 8. Most changing boards play 1, 4, 6 and 8. The Dyeworks uses 1, 3, 5 and 8. The Glasshouse, Old Man Hill and The Buried Palace keep waves 5 and 7 as well so a delayed transformation or a tunneling attack still happens. The party can retry one failed wave across all five maps.

## In a room

Open Party before building to copy an invite. The room code starts with R. Choose a hero before joining. Gold is personal. Owners can lend spare slots and party members can give gold, repair defenses and fund upgrades. Owners choose upgrade branches. The room keeps running with Party or Scout open. Solo menus pause combat.

Every connected player votes after victory. A tie goes to the earliest seated player who voted for a tied road. A reload can recover a seat for 30 seconds using the same tab. A room lives in one server process and ends if that process restarts. The party checks below used a local server. They do not verify routing across multiple Fly Machines.

## How to read the checks

The scripted player spends its budget on the first tower, upgrades and repairs, moves toward threats and uses hero powers. It also uses selected board actions, including steering the ice on The Thaw. The bot has instant placement and full information. Its win rate measures how far this particular strategy gets. Human difficulty, enjoyment and controller comfort require live play.

Campaign loadouts come from playing out the rewards of the preceding chapters on an independent random stream. At forks the script assumes the first road. It equips gear and trains between drops. Long Night tests reconstruct a legal prior draft and relic set for each act, adjusting the seed upward until the requested board is offered. Each case starts on its own map. The results count wins on individual maps. They do not estimate the chance of surviving a complete run.


## Local results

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
npm run test:realm-party
npm run test:realm
npm run test:realm-travel
STORY=1 npm run test:realm-travel
npm run balance:realm
```

The party harness sends commands through the room protocol, ticks the server without waiting for real time, checks four copies of the state, then votes and reconnects on the second map. The browser sweep opens all boards, uses Scout and placement controls, starts combat and connects four independent browser sessions. The travel checks accelerate simulation through the page with legal build commands. They verify a five-act run and the first campaign victory. None of these checks requires player telemetry.

For the Nightmare comparison, run the following command alone and then with either `MIXED=1` or `PAIR=1` in the environment.

```sh
TIER=2 KINDS=story TEAMS=0,2,4,0123 MAPS=keep,ferry,market,pass,dye,light,citadel,thaw,temple,palace,bastion,crown npm run balance:realm
```
