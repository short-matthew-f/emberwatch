# Emberwatch

A real-time, one-to-four-player tower defense game. Six heroes, 26 maps, a five-act campaign, branching Long Night runs and classic endless survival. Desktop Chrome, Firefox or Safari with WebGL 2 and a keyboard and mouse are recommended. Touch controls work best in landscape.

## Five Acts and The Long Night

Choose **Five Acts · The Long Night** on the title screen to open the [war table](public/realm.html). Campaign follows 17 chapters with branching roads. Free Play opens every board. The Long Night starts everyone together with fresh heroes for five seeded battles. The classic campaign, Game Night and the original map trials remain accessible through Play Solo and Multiplayer.

For co-op, choose **Host party**, start the map and open **Party → Copy invite**. Wait for friends to join before building. They can also enter the six-character code on the war table. These rooms are separate from the original five-character rooms. Use Scout (N) to inspect the incoming lanes, Space to dash, Shift to toggle auto-attack, X to ping and E for the map action. Open the [rules and balance report](playtests/war-table.md) for progression, rewards, recovery and the test commands.

## Original changing maps in solo Free Play

Start the local game with `npm start` and choose **Solo → Free Play**. The links above the normal map selector open [Ferry Landing](art/ferry/README.md), [Kiln Yard](art/kiln/README.md), [Mill Pond](art/pond/README.md), [Market Cross](art/market/README.md), [Twin Hearths](art/hearths/README.md) and [The Dyeworks](art/dye/README.md). [Maps 7–12](art/road-to-light/README.md) add Harvest Road, The Glasshouse, Salt Pans, The Shipyard, Beacon Shore and The Dead Lighthouse. [Maps 13–18](art/final-six/README.md) finish the set with The Roundhouse, Old Man Hill, The Thaw, The Long Bridge, The Buried Palace and The Lantern Fair. All eighteen are standalone eight-wave trials with a level-one version of your chosen hero. They leave your saves and campaign progress untouched. **Pause** lets you jump to the map changes. The [map atlas](art/atlas/README.md) shows the layouts and transitions for boards 4–18 and links directly to each trial.

Gold dashes preview the routes affected by a change. On Mill Pond and Old Man Hill, look for a diamond and interrupt the Invoker to stun its escort. [Forward defense tests](playtests/forward.md) compare keeping towers at home with moving one or two to the new road.

Each of the other sixteen boards rewards a different move. Look for the tip above the abilities before a wave, or open Pause. The [tactical guide and balance checks](playtests/opportunities.md) cover all sixteen moves, comparisons with defensive play, and the limits of the scripted runs.

On **The Glasshouse** and **The Buried Palace**, open **Pause** to jump to wave 5 or 7. Watch for the marked tunnel exit and listen for knocking eight seconds before the ground breaks. See the [eruption preview and balance results](playtests/eruptions.md).

## Playing with friends

In the hero picker, choose **Save · Main → Switch to Friends** to start six level-one heroes. Each save has its own campaign progress, equipment and solo checkpoint on this browser. Switch back from **Save · Friends** to continue your original heroes. Switching keeps both saves. Settings imports and exports apply to the active save.

**Reset** in the same menu permanently resets the selected hero in the active save after confirmation. Campaign clears, the other heroes and the other save are preserved.

## The watch · v4.8.0-beta.1

Choose a hero for how you want to fight. All six can play solo. Friends can choose the same hero. See [all 30 defenses, opening combinations and balance results](playtests/tower-kits.md).

| Hero | What to do in combat | Tradeoff |
| --- | --- | --- |
| Ranger | Aim at a caster to interrupt siege and hexes. Automatic towers in range focus your marked enemy. | Keep moving when melee troops close in. |
| Warden | Stand in front of the line. Intercept Chargers, break plates with a swing and shield nearby barricades. Earthshatter mends blockers. | Aim Ballistas carefully. Many other defenses only hit ground units. |
| Arcanist | Lead a pack with the cursor and press Q. A meteor lands after 0.85s. A ping takes priority. Chain lightning punishes burning foes. | Both caster and towers are fragile. |
| Mystic | Walk through damaged towers to repair them. Q cleanses and mends a remote group at your ping. Target the Crystal to restore 16 HP. | Burst damage depends on slows and stuns. |
| Summoner | Ping a spare gate before or after Q to station your skeletons. They hold it until recast, defeat or wave end. | Unassigned skeletons normally last six seconds. |
| Alchemist | Strip plates with acid. Ping and use Q for a remote oil pool. Ignite it with fire, or detonate oiled targets anywhere in tower range. | Time the throw around the road bend and the next fire hit. |

**Aim with a ping.** Point at a location and press F, or open the tactical map, choose Defend and tap a location. The Arcanist, Mystic, Alchemist and Summoner can use Q at their own marker while it lasts. Ping again to reposition an active legion.

**Build and recover.** Placement costs 10 mana and an upgrade costs 5. Marked stone plinths block foundations. Move for free between waves and confirm a sale with a second click. Desktop auto-attack starts on and remembers your Shift toggle. Solo 2× carries across waves. Watch for the alert and arrow when a defense falls or a base takes damage.

**Tower prices** favor placing a defense early. For example, the Longbow Perch costs 35 gold to place. Upgrades cost 45, 90, 115 and 160. The level 3 path still brings the total to 170 gold. Reaching level 5 costs 445 in all. Saved defenses retain their actual purchase totals for sale refunds.

**Adventure** repairs 35 HP at each surviving objective between waves. The host can retry a lost wave with the same roster. This restores the build phase, including team contributions and wallets. A Game Night party has one such retry across all five stages. A full restart remains available.

**Campaign bosses** block tower damage until their counter succeeds. Heroes can still hit them. Dodge the King's circle, bait the Tyrant into the cave-in, step into the Winter Maw's mint eye, intercept the Citadel pool, dodge the Temple lightning, jump to the Vale bloom, approach each Moonrift twin, and dodge the violet volleys on the Crown. The shield stays down once broken.

## Eight-wave expeditions

Campaign and Free Play aim for 60–90 seconds of fighting per wave. Reinforcements arrive in groups with short breaks between them. The wave ends when you clear the last enemy, even if the fight takes longer. Rush shortens the gaps. Game Night keeps its six-wave draft schedule and Endless brings a boss every six waves.

- **Wave 6** starts an alternating air assault. Each later chapter changes the escorts. Watch for Saboteurs in the Mines and Hexers in the Bastion.
- **Wave 7** concentrates pressure on the rear approaches. The King sends a Royal Guard. In the Temple, Wyverns fly over the armored column. In the Vale, Heralds accelerate it.
- **Wave 8 · Boss** brings the map’s final attack and legendary reward. Press **N** before readying up to scout the gates.

**Emberfall Keep** has six entrances. In Campaign and regular Free Play, the first two waves teach the northern crossroads. Campaign sends three scouts through the south gate on wave three. Wave four shifts the rear attack to one flank. Wave five opens the opposite flank, and wave six opens the south gate. Wave seven comes entirely from behind the crystal. The last wave uses all six gates. Watch the gate counts in **Scout wave** before spending your last slots. Move towers for free between waves, keeping their upgrades. Selling returns 80% of the investment. Game Night and Endless keep their three original entrances.

**Campaign flanks** start on wave four. Hollow Mines and Frostspire Pass open one southern road and then the other. The southeast causeway at Sunken Citadel targets the Crystal. The southwest entrances at Skyreach Temple and The Ashen Crown threaten the Crystal and Ward respectively. Check Scout for next wave’s openings. The siege Invoker still follows the orange rune. In Sunfall Vale and Moonrift Bastion, the southwest gate leads to the Ward and the southeast gate leads to the Crystal. Moonrift also has a northeast gate to the Spire. One new entrance opens on wave four, and the others join on wave five. The Royal Guard concentrates on one approach before changing targets.

**Campaign slot limits** are nine through Skyreach Temple, ten in Sunfall Vale and The Ashen Crown, and eleven in Moonrift Bastion. Previously saved defenses stay in place. New placements use the current cap. In Adventure, levels 2 and 3 each add 72% of base hit damage. Levels 4 and 5 add 82% and 100% of the level 1 hit, respectively, at every party size. Veteran, Nightmare, Endless, Free Play and Game Night keep the existing 72% increase per level. The lower prices apply in all modes. Durability and range gains are unchanged. From wave 5, the main assault after the Keep pays two gold per basic troop and four per specialist in Campaign.

**Adventure waves 6–8** arrive in tighter groups with longer gaps to recover. Expect Chargers under the Wyverns, Saboteurs and Wraiths among the Royal Guard, and armored columns ahead of the boss. The columns use existing spawn slots.

Emberfall Keep and Frostspire Pass have longer approaches and two extra elevated build sites each. To aim a Volley Platform, Great Ballista, Pike Battery or Flame Projector, press where you want its base, drag to preview the firing arc, then release to build. Drag a placed directional tower to turn it. Drag a Summoner structure to move the troops’ rally point. Right-click or Escape cancels. The wheel still zooms.

### Campaign balance and gear

The [progression and tower comparison](playtests/journey.md) uses all four training and equipment strategies on each chapter of Adventure, Veteran and Nightmare. It also compares a level-30 guest with three newcomers. One hero who clears every prior tier once reaches Nightmare with 7,040 XP, level 30 and Renown 13. Clearing an individual Adventure map unlocks its harder modes immediately, so earlier entry is possible.

Use `npm run balance:journey -- 8` for the full local comparison with eight worker processes. Allow time for several thousand games. `node test/journey.test.js` checks reward history, loadouts and unlocks without a full combat run. For intended campaign difficulty use the journey results. The older Free Play, fixed-stat and Valor-only runs below are historical controls.

### Checking the pacing

Run `npm run balance:pacing` for simulated Adventure matches on all eight maps with six solo heroes and two four-player lineups per map. Use `npm run balance:pacing -- keep` to compare intermittent hero fire with unattended defenses across four seeds. The report counts all wins and uses winning matches for wave times, waves with breaches, and the defense share of damage. Times run from the first spawn to the last enemy. These scripts run locally and collect no player data. Use `npm run test:aim` with the local server and Playwright to check mouse placement.

## Optional playtest reports

**Settings → Game options → Share match reports** is off by default. Each browser chooses separately. Turn it on before starting a new map. Online reporting requires every seat, including guests who join late. If anyone declines or turns it off, the whole map’s pending report is discarded. Opting back in takes effect on the next map. Previously submitted reports cannot be linked back to a player.

- A report covers one map from the first build through victory, defeat or leaving after combat starts. A Game Night stage counts as one map. Restored solo checkpoints skip that map. Closing a tab, a server restart or a network failure can lose a report. A room is considered abandoned after the final seat leaves, including the reconnect grace period.
- Wave times run from the first spawn. The dashboard averages cleared waves and separates Rush. Breaches count different enemies that damaged a base by lane. HP loss counts all their hits. Left counts exits during a wave or in the following build phase. Endless retains the last 64 waves and whole-run totals.
- Damage, ability casts, placements, failed or canceled builds, gross defense costs and earned gold are totals. Starting budgets, transfers and refunds do not count as earnings. Network figures cover unexpected disconnects and average server ping in online rooms. Party size is the largest roster during the map.
- Reports have a UTC day, a build fingerprint, a source and game settings. They contain no names, room codes, IPs, player IDs, chat, saves, cursor coordinates or raw inputs. Normal network infrastructure can still see connection metadata. Solo reports come from a browser and can be inaccurate. Online combat comes from the server. Cancellations and blocked placement previews come from the client.
- The database keeps the latest 5,000 reports within 30 UTC days. Expired entries are excluded from queries and removed on startup, hourly while running and after inserts. Automatic Fly volume snapshots are disabled for this configuration. There is no backup or failover for this playtest data.

### Local setup

Use Node 24 for reporting. Plain `npm start` keeps reports unavailable unless both `REPORT_TOKEN` and `REPORT_DB` are configured. The database worker uses Node’s built-in SQLite. It runs separately from gameplay.

```sh
npm run reports:setup
npm run reports:local
```

Open the game at `http://127.0.0.1:3000`. From a second terminal use `npm run reports:dashboard -- --local` and open the loopback URL it prints. Close the dashboard with Ctrl+C. Only use it on a trusted computer. Other processes on that computer can reach its local port. The key and local test database live outside the checkout in `~/.config/emberwatch/`. Keep `reports.key` private and out of chat, git, screenshots, shell history and URLs.

### Enable reporting on the Emberwatch Fly app

1. Use an authenticated Fly CLI in the checkout on the machine holding the reader key. Run `npm run reports:setup -- --fly` once. This uses the existing key or generates a new one if absent, then [stages the secret over standard input](https://docs.fly.io/flyctl/cmd/fly_secrets_import). Staging leaves active games running. The command and reader target the **emberwatch** app specifically.
2. Check `fly volumes list --app emberwatch`. The supplied [Fly mount](https://fly.io/docs/reference/configuration/#the-mounts-section) uses one 1 GB volume named `emberwatch_reports` in the Machine’s region. [Fly charges for volume storage](https://fly.io/volumes/). For an existing app without this volume, create it once with `fly volumes create emberwatch_reports --region iad --size 1 --app emberwatch` if the Machine is in iad. Avoid creating a second volume.
3. Deploy between games using the usual manual process, or `fly deploy --app emberwatch --ha=false`. Check that one Machine has the mount. The configuration stores reports at `/data/reports/matches.sqlite`. A deploy can end active rooms.
4. Check `npm run reports` for a JSON summary, then `npm run reports:dashboard` for the private dashboard. An empty result before the first opt-in match is expected. These commands read aggregates on demand. No service automatically sends them to anyone.

The dashboard and CLI authenticate with a read-only bearer key. The dashboard is served only from loopback and keeps the key on the Node side. Use the same key in a separate analysis environment via a secure file transfer to `~/.config/emberwatch/reports.key` with owner-only permissions or a secret environment variable named `REPORT_TOKEN`. A fresh key on a second computer will not match the server. To rotate, stage a new 32-byte random hex key and redeploy. To disable server reporting, remove the Fly secret and restart between games.

For example, `npm run --silent reports -- days=7 source=online map=0 party=4` summarizes four-player rooms on Emberfall Keep. Other filters include `game=campaign`, `mode=0`, `personal=true` and `build=<fingerprint>`. Run `npm run test:reports` with Chromium and Playwright for a temporary local opt-in, restart and dashboard check.

## Multiplayer gold

New rooms default to **Personal Gold** in Campaign, Free Play and Game Night. Choose **Shared Gold** when creating a room to use the original team purse and let anyone manage any defense. Guests follow the host’s choice. Solo play is unchanged.

**Invite everyone before spending.** On Emberfall Keep, each player starts with 170 gold alone, 100 in a pair, 80 in a trio or 70 in a full room. On other chapters, split the extra starting gold above 170 across the party. For example, four players get 85 each on Moonrift Bastion in Campaign.

- Select a teammate’s defense to repair it or buy an upgrade with your own gold. The builder alone can move, rotate, sell, change targeting, infuse or choose a path.
- At level 2, **Fund Lv 3** reserves the full gold cost. The builder chooses the path and spends 5 mana. You can withdraw your gold until then. Selling or losing the defense releases unused funding in full, as does either player leaving permanently.
- Selling returns 80% of the build and upgrade costs, rounded down once per defense. The panel shows how much each contributor gets back. Repairs and path changes add no resale value. The team splits any share owed to a player who permanently left.
- The game reserves an equal number of slots for each builder. Anyone can use the remainder. With four players and nine slots, each builder has two reserved slots and the party has one flexible slot.
- In Personal Gold, your first two light defenses (key **4**, Snare, Pikes, Well, Hourglass, Garrison or Oil) share one slot. You pay for both. A third uses another slot. Even on a full field you can replace a missing half. Solo and Shared Gold keep one slot per defense.
- If a builder leaves permanently, a teammate takes control of both halves of their pair. Together they still occupy one slot. The replacement player can start sharing a slot between their own lights once either inherited half is gone. Inherited singles use one slot each.
- During Build select the slot count below your gold to lend one unused protected slot at a time to the team. Personal and shared slots are used first. You can take back an unused offer. A used slot returns when the defense is sold or destroyed, or when the last light in a pair is gone. A reconnect keeps loans. A new player, permanent departure or new map resets them without removing existing defenses on the field.
- Pickups, wave rewards, beacons, hunts and Rush bonuses split evenly, whoever collects the coins or lands the last hit. Leftover coins rotate through the roster.
- Open **Party** and select a teammate to give 10, 25 or 50 gold, or request help. A request sends a private notification and never transfers gold on its own.
- The first purchase, gift or wave start locks existing balances. After that, a new second seat adds 30 gold and a new third or fourth seat adds 40 each. A replacement seat starts at zero and shares all future income. Existing towers stay in place if the roster grows. Players can always gift gold to a late arrival.
- A reconnect keeps the original wallet and defenses during the 20-second grace period. After a permanent departure, the team splits remaining committed gold and assigns each tower to the player with the fewest defenses. A new chapter resets the starting budget.

Run `npm run test:gold` with a local server for four browser clients. Run `npm run balance:gold` for 32 pairs of scripted Adventure matches across all eight maps.

## Elements, battlefields and awakened relics · v4.7.0-beta.1

### Tower combinations

- **Arcanist** · Place two of your own Obelisks within link range. Mint road markings show where both stones sweep every crossing. The thin violet strip shows where each end can strike one more target for half the crossing damage. Pull a group with Gravity Well to slow it and increase Meteor Crucible damage by 75% for 1.5s.
- **Warden** · Catch Brutes with a Warhammer. From campaign wave four, each slammed target takes 25% extra damage for 1.25s. A Harpoon can follow up on the pin.
- **Mystic** · Winter Shrine stacks chill. A Resonance Bell hits slowed targets for 165% damage, rising to 210% and 255% with the second and third chill stacks. Sanctuary cleanses one nearby hex per pulse.
- **Alchemist** · Oil Sprayer primes one quadruple hit from a Flame Projector. The Volatile Cannon can trigger secondary blasts from burning targets even after the oil is gone. A shot can still trigger at most three secondary blasts.

The [tower balance study](playtests/tower-tactics.md) compares four bot strategies. Run `npm run balance:kits` to repeat it on the current build.

Choose an existing path at level 3. From level 4, select a defense and choose **Infuse** between waves. Changing or clearing the infusion is free. It stays with the tower through path changes and solo checkpoint recovery. Level 4 marks up to three enemies within 4 units every three seconds. Level 5 marks up to five within 5 units every two seconds. Walls, traps and support towers also project this effect.

- **Cinder** increases defense damage against marked enemies by 8% for 2.5 seconds.
- **Rime** slows targets for 0.8 seconds and leaves a cold mark for 2.5 seconds.
- **Steam** consumes opposite marks for 24 base damage, or 36 if the triggering defense is level 5. A target needs 2.5 seconds to take another mark. Two players can set this up together. A solo player can do it with any two upgraded defenses.

### Battlefield controls

Press **Y** or tap the named button while building to cycle the team setting. Press **N** for the forecast. All four mechanisms start off, cost no gold and work automatically each wave until changed. Your solo save remembers the setting. **E** remains the bridge, floodgate or jump shortcut where available.

| Map | What to try |
| --- | --- |
| Hollow Mines | Set a minecart on the longest approach. Every 16 seconds it travels outward along the chosen road and hits each eligible ground enemy once per pass. |
| Sunfall Vale | Restore the Sun shrine on the side you intend to leave. It strikes up to three targets within 7 units every four seconds. |
| Moonrift Bastion | Pick a base. The first eligible arrival opens a 10-second window for all roads to that base. Affected enemies return to an earlier point on the same road once. Bosses, flyers and siege Invokers pass through. |
| The Ashen Crown | Pick a vent lane. The crater moves each wave. Its first eruption at 6 seconds hits ground enemies and pauses defenses inside for three seconds. It erupts again every 12 seconds. You cannot build inside the active site. Move existing towers for free during building. |

### Boss hunts and music

Veteran and Nightmare boss clears grant an **awakened** variant of the local legendary weapon in Campaign and Free Play. Each keeps its usual activation condition and adds a second effect. For example, Rimeheart strengthens defenses against slowed foes and Tidecaller repairs your weakest defense from anywhere. Browse all eight effects under **Armory → Relics**. Compare gear and filter the pack by Awakened, Locked or Unlocked. The first awakened copy of each weapon is automatically locked if there is room. A completely locked full pack still converts new spares into shards. Game Night keeps its own draft.

### Metal soundtrack

The default soundtrack includes eight tracks by archeosans. Build rotates between **Metal Lullaby** and **Metal Calm**. Battle rotates through **Metal Circus**, **Metal Bluegrass**, **Metal Retro** and **Metal Fugue**. The map determines the opening song in each rotation. The music crossfades to **Metal Big** for bosses and **Metal Duet** for victory. Songs load as needed and resume when their phase returns.

In **Settings → Sound & music**, choose **All phases** or a specific phase under **Apply to**, then select a song or **Original score** under **Soundtrack**. Phase choices take priority. Built-in choices persist in this browser. **Local file** overrides a choice for the current tab. **Clear slot** removes the override. To restore the default rotation, clear any phase choices and select **Metal · Automatic** for All phases.

### Checks for this version

- Run `npm run balance:works` for paired Adventure runs on all four maps with six solo heroes and three seeds. The scripted tower strategies won 72/72 with mechanisms off and 72/72 with them enabled. Run `npm run balance:works -- --no-towers` for the one-seed control with mechanisms enabled. Those heroes won 0/24. These figures check specific strategies and cannot predict human difficulty.
- Run `npm run stress:works` for four simulated clients with active mechanisms and mixed level-four infusions at 100 and 150 ms round trips, including intermittent stalls. The 16 local runs recorded zero hard snaps. They do not measure production latency or GPU frame rate.
- With Chromium installed and a local server running, use `npm run test:works` for the map controls, tower menu, local music switching and equipment comparison.
- Use `npm run test:music` to check all eight songs, rotation, saved settings and playback in the opening wave.

## Drawbridge and floodgate · v4.6.0-beta.1

- [Frostspire Pass](https://github.com/short-matthew-f/emberwatch/blob/campaign-atlas/docs/maps/README.md#3-frostspire-pass) has a drawbridge. Send the center column west to share a kill zone with the left road. A wave-one Grunt takes about 10 extra seconds to reach the Crystal.
- [Sunken Citadel](https://github.com/short-matthew-f/emberwatch/blob/campaign-atlas/docs/maps/README.md#4-sunken-citadel) has a floodgate. Send the center column around the eastern wall to buy about 11 seconds at wave-one Grunt speed. The road returns to the throne hall. Keep an eye on the separate Ward.

Both are optional. Press **E** or tap the named control during building to switch **Auto** on for the map. This choice survives solo checkpoint recovery. For manual control, leave Auto off and press **E** once during combat from anywhere. The whole team shares one free use each wave.

The first eligible center enemy to reach the fork after arming starts the 10-second window. Follow the teal arrows on the field or the tactical map. Troops already on a detour finish it even after the countdown ends. Enemies past the fork and all bosses, flyers and siege Invokers keep their original routes.

Run `npm run balance:diversions` for 96 simulated solo Adventure runs with six heroes, two maps, four seeds and two settings. The same scripted builds and controls cleared 46 of 48 trials without activation and 47 of 48 with Auto. Each hero cleared both maps in both settings. These are repeatable strategy checks, not player win-rate estimates. Use `npm run test:diversions` with the server running and Chromium installed for browser checks.

## Skyreach crossing · v4.5.0-beta.1

[See the crossing in the atlas](https://github.com/short-matthew-f/emberwatch/blob/campaign-atlas/docs/maps/README.md#5-skyreach-temple). Follow the teal arrows up the east or west ramp. Walk north or south through the trench for the lower route. The rails guide dashes along the bridge.

Any player can place or move a defense onto a teal **+**. Each post takes one defense at its usual cost and range. Click in the center to build on the lower road. Traps, barriers, basic melee attacks, collecting gold and helping a downed teammate respect the two levels. Ranged fire can cover both. Build-phase saves remember which road you were on.

## High ground · v4.4.0-beta.1

Look for gold double chevrons in Hollow Mines, Sunken Citadel, Skyreach Temple and The Ashen Crown. Each has three terraces. Place a ranged tower on the flat top to add **2 units of range** after upgrades. Moving off the top removes the bonus. Check the range and road markings before building. Rock shelves still block direct shots.

- In **Hollow Mines**, follow the rails down the eastern cutting. Use either ramp to enter or leave.
- In **Sunken Citadel**, the cutaway castle hall frames the fast route. The pillars along the walls leave the red carpet in view.
- In **Skyreach Temple**, the southeast gate sends troops around a pool to the bridge. Both side columns pass above the short north road. The bridge fades when the underpass needs to be visible. Save traps and barriers there for the north column. Ranged fire can cover both levels.
- In **The Ashen Crown**, the eastern gate opens inside the keep. Watch for troops marching north before they turn back toward the objectives.

## Split fronts · v4.3.0-beta.1

[Browse all eight maps](https://github.com/short-matthew-f/emberwatch/blob/campaign-atlas/docs/maps/README.md). Each base has its own health. Losing any one ends the run. Open **N** to inspect the spawn order and destinations. Tap a health bar to ping the party or press **M** to check threats at every base.

| Map | Ward roads | Crystal roads | Spire roads |
| --- | ---: | ---: | ---: |
| Sunken Citadel | 59 | 39, 41 and 99 | — |
| Sunfall Vale | 45, 51 and 86 | 57, 59 and 94 | — |
| Moonrift Bastion | 51, 64 and 112 | 49 and 82 | 44 and 70 |

Distances follow the bends in world units. Sunken Citadel and Sunfall Vale each retain one boss. Moonrift has three bases and two bosses. The east column can threaten the Spire while you fight the twins elsewhere. Old solo checkpoints keep their previous health and start newly added bases at full health.

## Long roads · v4.2.0-beta.1

Select a gate, then **View gate** to plan an opening defense. **X** returns to your hero and **V** shows the island. The gate report estimates travel from spawn for an unopposed Grunt, including Rush. Its queue lists spawn times.

- **Hollow Mines** and **Sunken Citadel** have long switchbacks around deep pits and flooded courtyards. You can shoot across the openings. Foot traffic and foundations need solid ground. Tall ridges still block direct fire.
- **Sunfall Vale** has an orchard Ward and a lakeside Crystal. **Moonrift Bastion** splits the northern wave around a central rift. Guard the fork early or build a separate fallback at each objective.
- **The Ashen Crown** sends its western column around a spiral, with a shorter central approach and a long eastern arc. Each boss can target heroes within 17 units.
- On these five maps, the first defense hit against a ground enemy ends its faster march. That hit also deals 50% extra damage against non-boss ground troops. An early trap buys time for the entire downstream defense. Towers at a late junction can cover more routes.
- Old solo saves retain legal building positions. A displaced defense moves to the nearest available half-unit grid point.

Run `node scripts/moonrift-layouts.js` to compare four six-site plans over eight matching Adventure seeds. The simulated heroes guard the objectives even when some towers cover the north gate. A human team patrolling the fork may get different results.

## Smoother co-op · v4.1.0-beta.1

Press **F2** during play or open **Settings → Game options → Performance overlay**. Your choice stays on this device. The panel updates twice a second and accepts no clicks.

- **FPS, ms/frame and Peak** show how often frames arrive, their average interval and the longest interval in the sample. At 60 FPS each frame has about 16.7 ms. Draw calls and triangles describe the last rendered frame. If turning or moving at high zoom spikes frame time in solo play too, try Graphics → Performance.
- **Ping** measures a WebSocket round trip. **Jitter** measures variation in incoming update timing and includes browser stalls. **Buffer** is the target delay for other heroes and enemies. It rises during uneven delivery and gradually falls on stable connections. Your hero responds locally.
- **Server peak** is the most expensive simulation step for this room since the previous ping probe, normally about three seconds. It excludes network transit, serialization and waiting for CPU time. The simulation runs every 50 ms.
- **Correction** is the largest positional adjustment applied to the local hero in a single render frame during the sample, in map units. Large discontinuities such as warps show up separately as **Hard snaps**.

The server acknowledges the sequence and first simulation tick of the controls it applies. The browser subtracts movement already simulated, ignores redundant held-direction updates and replays recent changes. A camera filter dampens small corrections while following online. Panning, fast travel and reduced motion bypass the filter. The server still decides movement, combat and spending. Deploy server and client together for acknowledgements. Older rooms fall back to clock-based prediction.

### Reproducing the performance checks

- `npm run stress` runs four local clients through the eighth-wave boss fight on Emberfall Keep, Frostspire Pass, Sunken Citadel, Skyreach Temple and Moonrift Bastion. On Frostspire and Citadel each client must see approaching enemies, diverted troops and timer expiry. On Skyreach each client must see both heroes crossing on separate levels and receive enemy traffic on both roads. Each pair uses the same seed, a 60 Hz virtual display, a 20 Hz simulation, either 100 or 150 ms round trips, variable delay and periodic 125 ms stalls in both directions. The harness compares acknowledgement replay with the same build's clock fallback. When acknowledgements are unavailable, replay across recent turns is limited to one round trip, with a floor of one tick and a cap of 300 ms. It uses real control scheduling, binary deltas, decoding and movement prediction. This is an accelerated simulation. It does not render or contact Fly.io.
- `errorP95` measures the 95th percentile of the distance between local movement and the replay target before smoothing. `correctionMax` is the largest adjustment after smoothing. The two quantities can differ substantially during a stall. The reported server cost includes simulation, packing and binary encoding. Download estimates exclude transport overhead.
- With the server running and Chromium installed, run `npm run test:performance` for nine camera positions and a 24-frame pan at 2× zoom with four heroes. The test compares a translated terrain image with a fresh render at the same position. Run `npm run test:combat` for a 180-frame four-hero boss fight and `npm run test:overlay` to verify F2, settings and a compact screen.

The renderer groups visible character and tower parts by geometry and shading. While the camera follows a hero, it reuses a small border of previously drawn terrain. Fast jumps draw the new view directly. Adaptive graphics lowers resolution after two consecutive seconds averaging over 35 ms per frame, then restores it in steps after five consecutive seconds averaging below 20 ms. Performance and High keep fixed resolution limits.

These are per-frame averages compared with `6acb732`. The camera tests use 960 × 540 in Performance mode and combat uses 1152 × 648 in High. The numbers measure work submitted to WebGL. Frame rate depends on the device.

| Scene | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Emberfall Keep, nine positions | 126 → 56 | 50,106 → 44,380 |
| Moonrift Bastion, nine positions | 120 → 57 | 60,102 → 56,718 |
| Emberfall Keep, smooth pan | 134 → 24 | 56,971 → 7,654 |
| Moonrift Bastion, smooth pan | 151 → 33 | 61,889 → 9,095 |
| Four-hero boss fight | 376 → 36 | 12,287 → 11,972 |

In the ten matched network cases, acknowledgements reduced the 95th-percentile prediction mismatch by 37–50% with the previous byte-delta format. The compact format also includes these acknowledgements. Peak mismatch during a stalled turn could be higher with acknowledgements. No hard snaps occurred, and the largest single walking correction was 0.05 units at the simulated 60 Hz.

## Living battlefields · v4.0.0-beta.1

Try a Longbow Perch on the inside of the western bend in Hollow Mines. Slide it along the bend before building. **Mint dashes** mark the road it can hit. **Red crosses** mark ground targets inside its reach that a raised shelf hides. A single step can open a second firing lane. Shelves also block movement and construction. Lobbed shots can clear them, and flyers can be targeted above them.

Starting on wave three in Hollow Mines, Frostspire Pass, Sunken Citadel and Skyreach Temple, check the gate marked **!**. A siege Invoker stops on the orange rune for three seconds. Shoot it during the cast to interrupt it. Rangers can interrupt it on approach. Killing it also works. A completed cast costs 110 base HP, increasing to 220 on Adventure waves 6–8 after the Keep. In the Mines, match the freight track with **Y** before waves 2–5 or intercept the protected convoy yourself. Lowering the Frostspire drawbridge speeds up the rear ice roads while the diversion is active.

Gates open for incoming groups. Enemies round corners in staggered files, and their strides follow the distance they travel. Watch for colored reaction names when attacks combine and for changes to a tower's silhouette as it ranks up.

**Returning solo players** can resume older checkpoints. If terrain covers a former tower site, the game moves that tower to the nearest valid half-unit grid position and keeps its upgrades. Check firing angles before readying up.

### Layout and testing notes

We studied the overhead plans for [The Deeper Well](https://dundefplanner.com/images/map/The_Deeper_Well.png), [The Ramparts](https://dundefplanner.com/images/map/The_Ramparts.png), [Glitterhelm Caverns](https://dundefplanner.com/images/map/Glitterhelm_Caverns.png) and [The Summit](https://dundefplanner.com/images/map/The_Summit.png) on DunDefPlanner. The useful measure of scale was how many approaches a single firing position could cover. Emberwatch uses original terrain and routes, from the Keep's compact 38 × 26 bounds to Moonrift's 72 × 46 split front.

Run `node scripts/placement.js 3` for 324 solo Adventure simulations. The script compares courtyard, road and split positions across three maps, all six heroes, two site limits and three seeds. Each comparison holds the starting budget, kit order and upgrade policy fixed. The `hp` column gives remaining crystal health as a percentage. Run `npm run test:battlefields` with the local server running and Chromium installed to render all eight maps and the Mines placement preview.

## Gate previews and formations · v3.9.0-beta.1

Select an active gate during the build phase for a list of incoming enemies, spawn times and destinations. The number beside the gate name counts enemies. Icons show priority threats and **+** counts additional enemy types. The markers step aside while you place or manage a defense. You can always press **N** during the build phase and select an active gate name in the Scout table.

Times start when combat begins. The preview updates when the party changes or everyone agrees to Rush. It covers scheduled spawns, including elite traits, optional hunts and both branches of the Moonrift center gate. The bosses in Hollow Mines and Skyreach Temple can summon extra enemies during combat.

- **Armored convoy** appears from wave four. A Healer keeps behind a Brute on the same road and holds its pulse until a nearby enemy is injured. The pulse restores 10% health in solo and 14% in co-op. Use Disrupt to target the Healer or catch both enemies in an area attack.
- **Ghost vanguard** joins from wave five. A Herald speeds up a Wraith that can cross barricades. Stop the Herald early or slow the pair and cover the road behind the barricade.

These formations use existing troops. They take different gates and stay on opposite fronts on maps with two objectives. No additional enemies, rewards or network messages are required.

## Tower paths · v3.8.0-beta.1

Every defense now has three level 3 paths. **Armory → Skills** lets you browse all five defenses for the selected hero. Select a defense you control during a build phase to compare its paths side by side. Level 1 lets you preview. At level 2, **Choose path** buys the level 3 upgrade for the displayed gold and 5 mana. During combat the three purchase buttons appear directly on the tower panel.

- The first two paths combine a shorter firing cycle or longer range with a kit-specific action every two seconds. Ranger towers slow or mark, Warden towers mend or interrupt, and Arcanist towers ignite or fork. Mystic towers heal or cleanse, Summoner towers harvest souls or chill, and Alchemist towers oil or strip armor. Iron Barricades retain **Thorns** and **Fortify**.
- The third path is unique to each defense. Try a Meteor Crucible upstream of a Leyline Obelisk with Rupture to double its pulse damage against burning enemies. On a short road, place Oil with Caustic tar before a Volatile Cannon with Meltdown.
- At levels 3–5 use **Change path** between waves for half the original build price, rounded up. In Personal Gold only the owner can change paths. In Shared Gold any teammate can spend the shared gold. The defense keeps its level, health percentage rounded down to whole HP (minimum 1), owner, targeting, damage and kills. Changing paths adds nothing to resale value.

<details>
<summary>All 30 signature forms</summary>

| Hero | Defense | Form | Effect |
| --- | --- | --- | --- |
| Ranger | Longbow Perch | Splitshot | Longbow hits a second target in range for 75% damage. |
| Ranger | Volley Platform | Broadheads | Every arrow in the cone deals 40% more damage. |
| Ranger | Hunter’s Blind | Quarry | Repeated hits on the marked target build up to 45% extra damage instead of 30%. |
| Ranger | Briar Snare | Giant slayer | Briar Snares deal double damage to Brutes and bosses. Wear stays at 8 HP per trigger. |
| Ranger | Falconry | Talon | The falcon marks its prey for 2s. Marked targets take 10% more damage from all sources. |
| Warden | Great Ballista | Harpoon | Ballista pins the lead target for 0.8s. Hits on rooted or pinned targets gain 30% damage. Bosses slow instead. |
| Warden | Warhammer | Aftershock | Deal 75% extra slam damage when at least three ground enemies are in reach. |
| Warden | Iron Barricade | Shield bash | Every sweep stuns ground enemies for 0.55s. Stops charging foes. |
| Warden | Pike Battery | Barbed points | Slow ground enemies for 1.6s with every thrust. |
| Warden | Trebuchet | Quake | Stun every ground enemy caught in the blast for 0.7s. Bosses recover sooner. |
| Arcanist | Arc Spire | Sun arc | Arc trades chains for a double hit and a 2s burn. Deals 30% extra impact damage to bosses. |
| Arcanist | Meteor Crucible | Meteor | Direct hits deal double damage. Nearby enemies still take normal splash and burn. |
| Arcanist | Leyline Obelisk | Rupture | Deal double pulse damage to burning enemies. Pair with Meteor Crucible or Sun arc. |
| Arcanist | Gravity Well | Vortex | Pull twice as far toward the center. Deal double damage to bosses instead of moving them. |
| Arcanist | Astral Lens | Refraction | At three or more charges, split a second beam to a nearby foe for 60% of the charged hit. |
| Mystic | Spirit Lantern | Bloom | Spirit heals the most wounded nearby hero by 6 HP per shot, or hits 40% harder if nobody needs healing. |
| Mystic | Resonance Bell | Orchard | Each damaging pulse also repairs the most damaged defense in range for 18 HP. |
| Mystic | Winter Shrine | Winter veil | Nearby defenses take 20% less damage from attacks. Multiple veils do not stack. |
| Mystic | Hourglass | Lost time | Rewind enemies up to 4 units instead of 2.4. Bosses are slowed. |
| Mystic | Sanctuary | Restoration | Repair up to three other defenses per pulse instead of one. |
| Summoner | Grave Archers | Reaper | Archers hit 38% harder above half health, then splash 75% damage below half. |
| Summoner | Stone Titan | Granite | Regenerate 36 HP per second during battle instead of 12. Holds long engagements. |
| Summoner | Hound Kennel | Frost nova | Hound attacks chill nearby foes and splash 80% damage within 2.8 units. |
| Summoner | Bone Garrison | Gravedigger | The skeleton deals double damage to targets below half health. |
| Summoner | Necromancer’s Crypt | Soul link | Each raised warrior restores 5 HP to a nearby wounded hero on hit. |
| Alchemist | Venom Dispenser | Vitriol | Venom coats its whole cloud in acid for 2s, amplifying follow-up hits. |
| Alchemist | Acid Mortar | Solvent | Acid slows targets for 1.25s and lasts 4s instead of 2s. |
| Alchemist | Flame Projector | Backdraft | Coat unoiled targets for 3s after each hit. The next fire hit can ignite them for double damage. |
| Alchemist | Oil Sprayer | Caustic tar | Also coat enemies in acid for 2s. They take 12% more damage while coated. |
| Alchemist | Volatile Cannon | Meltdown | Igniting oil deals triple damage instead of double. Place Oil before the blast zone. |

</details>

For a repeatable balance check, run the following from the project root. The first command compares four upgrade plans on the same eight maps and 14 solo or co-op parties. The last plan uses the original six signature choices and defaults to Haste or Thorns elsewhere. The second command tests every solo hero on each Game Night stage independently.

```sh
node scripts/tower-share.js 1867 0 "Six signatures" "Six reach" "Six haste" "Six with upgrades"
node scripts/night-balance.js 1867 6 1 continuous signatures
```

## Rush waves and gate reports · v3.7.0-beta.1

On waves **2 and 4** open **Scout** with **N** during the build phase. Select Rush for a harder, shorter wave. Solo players can enable it directly. In co-op everyone must vote for it, then use **G** or Ready as usual. A split vote starts the standard wave when everyone is ready. Unready to change your vote. Disconnecting clears your vote and readiness. Once combat begins the choice is locked for that wave. Each new wave starts with Rush off.

- Spawn gaps shrink by 40% and enemies move 20% faster. Some regular enemies become shielded Bastions. Counts, routes and ordinary kill rewards stay the same.
- Bastions take half damage until a living hero gets within five units. Move up to break the orange shield and let towers finish the job. Any class can do it.
- Clear wave 2 for **35 extra team gold** or wave 4 for **55** if the crystal and ward take no damage that wave. Past damage does not count. A breach costs only the bonus. Enemies keep their speed and normal wave rewards still apply.
- Open Scout or Party camp after combat for the last wave’s defense share, lost defenses and HP lost by gate. Coral rings mark the entrances that fed a breached front on the previous wave. The damage total covers the whole front. The defeat screen shows the same breakdown. Solo saves keep the report, and a resumed game always starts with Rush off.

### Verify Rush

Run `npm test` and `npm run test:rush-online`. The latter starts a local server and checks all four votes, an offline seat, reconnection and the separate ready check. With Playwright, Chromium and a running server, `npm run test:rush` checks the voting interface and payouts at three viewport sizes using simulated multiplayer packets.

Compare strategies with `node scripts/tower-share.js 1867 0 "Six with upgrades" "Six unattended" "Six with Rush" "Six unattended with Rush"`. Repeat with seed 3734. Each Rush column records a successful bonus (1), a breach (−1), a standard wave (0), or an unreached wave (blank). For a solo Game Night sample use `node scripts/night-balance.js 1867 6 1 continuous forms --rush`. Set the party size to 4 for mixed teams and teams of four identical heroes. Game Night simulations test stages independently.

## Defense balance · v3.6.0-beta.1

- **Control the lane.** Ranged towers gain 1.2 units of starting reach and another 0.45 per upgrade. The Ballista has a wider firing arc. Placement and relocation previews show the new coverage. Defense damage and enemy health scale together as players join. Each enemy keeps its original scaling for its lifetime. The flooded Citadel has a gentler party health ramp.
- **Move between fronts.** Hero damage stays constant along a road. Forward towers can still break a forced march, interrupt armored enemies and hold a target in place.
- **Read the lane.** Saboteurs pick valuable defenses and can attack bridge posts from below. Veteran and Nightmare Saboteurs sprint below half health. Nightmare elites leave delayed blasts.
- **Check your setup.** Open Party camp between waves, or look at the results after a victory or defeat. The two colors show cumulative damage on this map. The totals exclude overkill and keep credit for lingering effects and lost defenses. Individual player totals combine personal damage and owned defenses. Older solo checkpoints start tracking the split when resumed.

### Reproduce the balance checks

Run `npm run --silent balance:towers -- 1867 0` for CSV results. The first number is the random seed and the second selects Adventure (0), Veteran (1) or Nightmare (2). The default sample covers all eight maps with six solo heroes, two pairs, one trio and five four-player parties. Each run independently simulates earlier map rewards and invests in hero damage first. The team builds at up to six planned sites, upgrades between waves and keeps attacking with basic attacks and available skills.

Use `node scripts/tower-share.js 1867 0 "Heroes only" "Two towers" "One tower each" "Six unattended" "Six with upgrades" "Heroes on patrol" "Six on patrol"` to compare strategies. The two- and four-site controls skip upgrades. The unattended team still builds between waves. Patrols chase enemies within 22 units of the objective instead of the usual 11. The CSV uses stable map and hero IDs, zero-based. Damage is measured at impact. No rule forces the damage split or the outcome. For Game Night, use `node scripts/night-balance.js 1867 6 4 continuous forms` and change the party size from 4 to 1 for solo runs. These runs test specific strategies and do not estimate human win rates.

## Playtest update · v3.5.0-beta.1

- **Ranger audio** uses five quieter releases and separate recordings for tower bolts, Ballista shots and volleys. The music is unchanged. Listen in Settings or tap Shift near the practice target.
- **Hero upgrades** appear in camp and on your portrait between waves. Click the portrait to open the first available choice. Press **I** to go directly to equipment. Gold diamonds mark Armory tabs with outstanding points or choices. New skill and dash alternatives clear when viewed. Unspent points, unpicked paths and perks, unbound runes and missing dash choices stay visible.
- **Weapons** appear side by side when selecting a replacement, previewing a forged weapon or comparing a boss drop. Select an equipped weapon to preview its next temper rank and the actual change after stat caps before spending shards.
- **Co-op** requires every player to press **G** or tap Ready each wave. Repeat to withdraw before the last player confirms. An offline seat blocks starting until the player returns or the seat expires.
- **Camera** follows the same interpolated hero position you see in solo play. Online movement prediction now uses server tick timing to smooth over variations in packet arrival.
- **Ground traps** include Briar Snare, Hourglass and Oil Sprayer. They cannot be targeted, hexed or damaged by attacks. Hitting a group costs 8 HP once per trigger. Empty lanes and flying targets cost nothing. Inspect the remaining triggers and repair a trap before the last one fires. Upgrading restores its health. Decoys still draw attacks.
- **Adventure** in the first four campaign chapters has earlier armored enemies, shorter spawn intervals, tougher troops and stronger bosses. The extra Brutes replace ordinary enemies and pay the same gold as the enemies they replace. Other modes retain their wave schedules.

Run `npm run --silent balance:opening` for per-run CSV results across two seeds, four opening chapters, 16 team compositions and three play styles. Each map starts with independently rolled gear from earlier chapters. The two-tower strategy uses no upgrades. The six-site strategy upgrades defenses and attacks intermittently. The hero IDs follow the order on the selection screen. These simulations compare strategies. Human win rates may differ. Use `npm run test:advancement`, `npm run test:forge` and `npm run test:rewards` with a running server and Playwright to check the menus.

## Party loot · v3.4.0-beta.1

- **Between waves** everyone sees the party’s Rare, Epic and Legendary finds. Click the map or press a gameplay key to dismiss the banner. Open **Party camp → Wave finds** to review them until the next battle. Your personal preview shows changes after stat caps, including set bonuses and charm runes you would lose.
- **After a boss victory** compare the new relic with your weapon. Choose **Equip relic** and **Restore previous** to try the swap before the host continues. Empty weapon slots fill automatically. If the pack is full, the card shows what was salvaged and how many shards you received. After a refresh you can change saved equipment in the Armory.
- **Game Night** celebrates each victory with a five-map tracker and a preview of the next destination. The run keeps its own draft and never grants permanent gear.

Only a short summary of each notable drop travels with the party between battles. Equipment, XP and campaign credit still use individual reward messages. Drop odds, stats, inventory rules and difficulty are unchanged.

Run `npm run test:rewards` against a running server with Playwright installed for the four-player browser replay. Run `npm run test:claims` for a live disconnect and recovery check.

## Chargers and Hexers · v3.3.0-beta.1

Scout with **N** before the wave. These enemies replace regular troops, so the total number of enemies and the gold budget stay the same. They appear in Campaign, Game Night, Free Play and Endless.

- **Charger · wave 2 onward.** When a Charger reaches the last 14 units around its objective, an orange ring contracts for 1.3 seconds. It then rushes along the road at 2.65 times its normal speed. The first hit deals double damage. A slow, root or stun cancels the rush. An Iron Barricade or Stone Titan absorbs the hit and stuns it for 1.6 seconds. Every hero can build a Wall on **4**. Twin-boss waves keep their usual ground troops in the Charger slots.
- **Hexer · wave 4 onward.** A pink line points to a defense. Hold the ring until it closes after 2.4 seconds. Mint means someone is guarding it. You can also defeat or stun the Hexer, or pull it more than nine units away from the defense. A missed cast silences the defense for three seconds. Step into the pink ring to restore it immediately. Each Hexer gets one attempt. Basic Walls cannot be hexed. Free Play allows starting directly at the last chapter, so its twin-boss finales get one Hexer instead of two.
- **Disrupt.** Inspect a targeting tower and choose **Disrupt** or cycle orders with **T**. Try it on one tower with a good view of the approach. Keep another on **First** to catch enemies that get through. Switching orders costs nothing.

Run `npm run test:tactics` against a running server with Playwright installed to check the forecast, orders and counterplay. Compare `node scripts/field-balance.js 1867 disrupt` with the Nightmare rows from `node scripts/field-balance.js 1867`. For four-player Game Night use `node scripts/night-balance.js 1867 6 4 intermittent forms second fields` and repeat with `disrupt` at the end.

## Field specializations · v3.2.0-beta.1

Each hero now has three paths, each with two perks. Choose one of 36 builds in **Armory → Paths** or draft a path and perk after the first two Game Night waves. Existing choices and saves carry over.

**Cover a second lane.** With a field path selected, point at the ground and press **F**, then **Q** while your ping is visible. On a large map, use a signal on the tactical map and activate your skill. Your field stays there for four seconds even if you ping again. Other players’ pings never aim your skill. The four jewels on its rim count down the remaining seconds. Both maps show the area.

**You can also press Q directly.** The Marshal and Oracle center the field on themselves. The other four target the nearest enemy in attack range, falling back to their own position. Your base skill still fires as usual. The Ferryman’s legion starts beside the lantern and takes normal orders again once the field ends.

| Hero | New path | Field | Level 3 perk choices | Level 6 upgrade |
|---|---|---|---|---|
| Ranger | Falconer | Strike the foe with the most health each second | Rake hits a second foe or Pinion slows the main target | Hunting Cry marks the main target for 10% more damage from all sources |
| Warden | Marshal | Heroes and defenses take 20% less damage | Rally heals heroes or Fortify repairs defenses | Last Stand strikes up to three foes each second |
| Arcanist | Starbinder | Pull ordinary ground foes inward and strike four enemies | Wide Orbit extends reach or Gravity slows pulled enemies | Collapse triples the last pulse and hits up to six foes |
| Mystic | Oracle | Defenses recharge 20% faster | Clarity restores mana or Rewind heals heroes | Second Dawn takes half a second off both hero skill cooldowns per pulse |
| Summoner | Ferryman | Summon at the lantern, drain two enemies and recover souls | Tribute heals you or Undertow slows drained foes | Soul Passage drains a third target and scales with spent souls |
| Alchemist | Botanist | Heal heroes and coat enemies in acid | Briars slows ordinary enemies or Graft repairs defenses | Full Bloom strikes four foes each second |

For example, one Ranger can take Hawkeye and finish wounded enemies at range. Another can take Falconer and ping the far gate before casting Arrow storm. The falcon marks the toughest enemy at the gate while the arrows land around the Ranger. Overlapping banners and time fields each grant their mitigation or recharge bonus only once. The same limit applies to overlapping Second Dawn cooldown refunds.

Run `npm run test:paths` and `npm run test:night` against a running server with Playwright installed. Run `node scripts/field-balance.js 1867` for seeded campaign trials. Add `no-towers` for four-player runs on the opening chapters without defenses. Use `node scripts/night-balance.js 1867 6 4 intermittent forms second fields` for four-player Game Night trials drafting the new paths.

## Gear sets · v3.1.0-beta.1

Every hero can wear two matching pairs or one complete set. Find patterns on Fine or better helms, armor, boots and charms in Campaign and Free Play. The hero who earned the drop remembers its pattern permanently, even after automatic salvage. Weapons stay separate, so every set works with every boss relic. Game Night still starts fresh with its own draft.

| Set | Two pieces at level 3 | Four pieces at level 10, in addition to the pair |
|---|---|---|
| Kestrel | Dash, then land a basic attack within three seconds for 60% extra damage to the main target. | Slow that target for 1.5 seconds and strike up to two other enemies within five units for 75% damage. |
| Foundry | Use Q to repair your two most damaged defenses for 8% of their maximum health, even on the other side of the map. | Your defenses recharge 25% faster for four seconds. |
| Moonwell | Every sixth basic hit heals you and the most injured nearby ally for 5% of each hero’s maximum health. | The sixth hit slows enemies near the target for one second and takes 0.75 seconds off Q and B. |

**At level 5**, open **Armory → Sets**, select a pattern and a piece you are wearing, and review what changes. Imprinting costs four shards the first time on each item. It locks the item against salvage and makes future pattern changes on it free. Your stat, temper ranks and Charm rune stay intact. Older gear and newly crafted items can be imprinted too. You can unlock an item manually to salvage it. Filter the pack by set to compare spares.

The map picker and Sets tab show where to hunt for each pattern. Two thirds of eligible drops favor the local set. Each other set gets one sixth. Emberfall Keep favors Kestrel, Hollow Mines favors Foundry and Frostspire Pass favors Moonwell. Any of the three can drop on any chapter.

### Verifying set builds

Run `node scripts/sets-balance.js 1867` and repeat with `3734` for matched Nightmare trials on Moonrift Bastion and The Ashen Crown. Each six-site build uses earned equipment, patterns and shards, all earned talent points, both skills and the same dash logic. The tests sample every solo specialist plus every distinct four-hero team and every four-of-a-kind team. All teammates use the same layout for each test. Run `node scripts/sets-balance.js 1867 opening` to check the first four Adventure maps with every unordered quartet using continuous hero attacks and no defenses. Run `npm run test:sets` with the server running and Chromium installed to check imprinting and the live HUD.

## Campaign hunts

Select **Campaign**, choose a chapter and check its starting gold and shared defense limit. Upgrades use no extra slots. A pre-v3 solo save keeps any existing defenses above the new limit. Sell down below the limit before adding more.

| Chapter | Team gold | Defense slots |
|---|---:|---:|
| Emberfall Keep | 170 | 9 |
| Hollow Mines | 175 | 10 |
| Frostspire Pass | 180 | 11 |
| Sunken Citadel | 190 | 11 |
| Skyreach Temple | 185 | 10 |
| Sunfall Vale | 200 | 12 |
| Moonrift Bastion | 230 | 14 |
| The Ashen Crown | 210 | 12 |

On waves **3 and 5**, press **N** before battle to scout an optional hunt. A gold gate marks the approach. Intercept the enemy carrying a gold diamond before it comes within ten units of its destination. The ring shows which crystal matters even when the road forks. Missing the hunt has no effect on victory or chapter progress. If you complete the hunt and survive the wave, the party earns **40 team gold** and each hero receives forge shards with their normal reward.

| Campaign tier | Shards per hunt | Enemy tactics |
|---|---:|---|
| Adventure | 2 | One marked elite on each hunt wave |
| Veteran | 4 | A rotating elite trait on every wave |
| Nightmare | 6 | Two traits in each wave. Fallen elites leave a red circle that explodes after 1.7 seconds. Spread out defenses and dodge. |

- **Gale** accelerates below half health. Finish it before switching targets.
- **Bastion** halves incoming damage until a living hero comes within five units. Get close once to break its guard for the rest of the wave.
- **Mender** begins healing after two seconds without taking damage. A steady stream of hits or a burn will interrupt recovery.

A new expedition rolls the hunt gates and trait rotation. Everyone in the room shares the same roll. Reloading a solo build restores it. Boss health scales with the party, with a smaller individual health pool on two-boss maps. Free Play keeps the open practice rules. Endless has no hunts. Game Night keeps its own route, economy and draft. The Arc tower now starts at 175 HP and Sun Arc deals 30% extra impact damage to bosses across all modes.

### Reproducing the balance trials

Run `node scripts/difficulty-balance.js 1867 6` and repeat with seed `3734`. This samples all six solo heroes, all 15 distinct four-hero parties and the six identical-hero teams. Each map starts independently with gear from earlier chapters and prior tiers. The six-site strategy upgrades towers, uses skills and skips one second of shooting in every three. It spends up to ten points on Valor. Add `full` after the site count for a Nightmare run that also spends earned Craft and Spirit points. Set sites to `0` for continuous hero attacks on the first four Adventure maps or `9` for a wider Nightmare build. Simulated players defend their crystals without pursuing hunts. These runs compare strategies and cannot predict human win rates.

Use `npm run test:difficulty` against a running local server with Chromium installed. Update both client and server together and reload open tabs after deployment.

## Second skills and tower forms

The signature skill stays on **Q**. The second combat skill uses **B** or its HUD button. It costs 25 mana and has its own 14-second cooldown. Choose which skill to carry in **Armory → Skills** before readying up. Every defense can choose its signature form at level 3. The table shows each hero’s first defense.

| Hero | Level 8 · B | Level 14 · alternate B | Level 3 tower option |
|---|---|---|---|
| Ranger | Heartseeker targets the toughest nearby foe | Briar net snares a group | Longbow Perch → Splitshot hits a second target |
| Warden | Rally guards allies and repairs structures | Fault line stuns a line of enemies | Ballista → Harpoon pins its lead target |
| Arcanist | Gravity well groups and burns enemies | Discharge casts from nearby defenses | Arc → Sun arc focuses on one target and burns it |
| Mystic | Springtide heals, revives and slows | Ice echo deals double damage to slowed or frozen foes | Spirit → Bloom heals an ally or deals extra damage |
| Summoner | Soul harvest drains health and collects souls | Grave call commands a strike or prepares the next legion | Grave Archers → Reaper hits healthy foes harder and splashes against wounded foes |
| Alchemist | Pitch flood coats a pack in oil | Flash boil ignites oil and applies acid | Venom Dispenser → Vitriol spreads acid |

At **level 12**, equip a Charm and choose its rune in Skills. Every successful B cast triggers it. Wind refreshes Dash, Bell readies two nearby defenses and Tide heals nearby heroes. The rune stays on that particular Charm when you take it off. Binding a different rune replaces the old one for free.

Game Night offers both B choices after three waves and a temporary rune after nine. They replace two generic boon choices. Your permanent equipment stays home.

## Choosing a mode

- **Campaign** keeps your heroes, equipment and eight ordered chapter clears. In Armory → Talents, equip one combat dash. At levels 10, 15, 20, 25 and 30 you unlock healing, local repairs, slowing enemies, shorter skill cooldowns and mana recovery, respectively. You can change it for free. Your active combat level tops out at 30. Renown keeps counting every 300 XP beyond 2,900. Each new rank pays six forge shards. Older saves show their earned rank, with no retroactive shard payout.
- **Game Night** is a fresh five-map run for 1–4 heroes. Pick it from Play Solo or Multiplayer before starting or creating a room. Friends can join by code as usual. Guests follow the host's rules. The route goes from Emberfall Keep to Frostspire Pass, Sunfall Vale, Moonrift Bastion and The Ashen Crown. Plan for 70–90 minutes including building and decisions. Actual duration depends on the group.
- **Free Play** keeps the existing open map and difficulty selection with persistent hero rewards.

### Playing Game Night

Choose any hero, including duplicates. Everyone begins with just their basic kit. Each wave raises your run level up to 30. Click **Choose reward** or press **G** before readying up when a choice is due. Your first decisions are a path and its perk. A second active skill, a technique, a boss relic, a rune and six temporary boons make up the other ten decisions. Press **I** between waves to review. Late arrivals make their catch-up choices before readying up. The room server owns the draft and ignores persistent stats, gear and campaign unlocks.

A new map refreshes the starting gold and defenses. The party keeps its choices. The host can retry one failed wave per run. A second loss ends the run. Starting again resets everyone, including the host. Game Night has no solo checkpoint and never changes campaign saves. A lost online connection has the regular brief reconnect window. Solo pause still works.

For a repeatable, single-seed sample, run `node scripts/night-balance.js 1867`. Optional arguments after the seed specify allowed sites, party size and continuous fire. For example, `node scripts/night-balance.js 1867 0 4 continuous` tests four heroes without defenses. Each map starts independently with earlier choices reconstructed. Browser checks use `npm run test:night` with the local server running and Chromium installed.

### Reproducing the skill checks

Run `node scripts/arts-balance.js` for Adventure tests with earned equipment and level-gated abilities. Run `node scripts/night-balance.js 1867 6 4 intermittent forms second` to play five simulated maps per sampled four-person party using the new tower branches and the second B option. Use `first` for the other skill. The standard draft takes the first path, perk, technique, relic and boons, cycling the three runes by class. Simulated teams use predefined sites. Results describe each map independently, including if the group lost an earlier one. For browser checks use `npm run test:arts` with Chromium and the server running.

## First game and recovery

Choose **Play Solo → Emberfall Keep** in Campaign. First Watch recommends a starting defense for your hero, marks where the roads converge and walks you through your skill and first loot. Try another strategy at any time. Skip hides the guide and Settings lets you turn it back on.

**Resume solo** returns to the last build phase. Use **Settings → Save & leave** to take a break. Starting a wave saves the defenses, targeting orders, gold and crystal health. A refresh or exit during combat restarts that wave from construction. Combat changes become permanent when you clear the wave. Returning uses your current hero gear, restores mana and resets hero cooldowns.

One solo checkpoint is stored in this browser on this site, separately from your portable hero and campaign export. Outside Game Night, victory, defeat or starting another solo run clears or replaces it. Multiplayer leaves it untouched. Keep a single game tab open to avoid competing saves.

## Run locally

The downloadable ZIP includes runtime dependencies. Install Node.js 22 or newer, then run `node server.js` in the extracted folder. For a source-only checkout or to install development tools, use the following commands instead.

```sh
npm ci
npm start
```

Open http://localhost:3000. The server listens on all interfaces. On a trusted home network, friends can use the host machine's LAN IP in place of localhost if the firewall allows TCP port 3000. Everyone must connect to the same server.

## Play over the internet

Deploy the project to **one** persistent Node.js web service that supports WebSocket upgrades. Static hosting and short-lived serverless functions cannot run the match server.

### Fly.io

The supplied Fly configuration requests a persistent volume. Review **Optional playtest reports** before deploying. If you do not want storage, omit the mounts section and REPORT_DB setting. Install the Fly CLI. Pick a unique app name in place of `your-emberwatch-name` and set `primary_region` in fly.toml to a region close to your group. The default is Northern Virginia (`iad`). Run these commands in the extracted project folder.

```sh
fly auth login
fly apps create your-emberwatch-name
fly deploy --app your-emberwatch-name --ha=false
fly status --app your-emberwatch-name
```

Check that one Machine is listed. Share `https://your-emberwatch-name.fly.dev` and a room code. The site is public. HTTPS and secure WebSockets use the same address.

For updates, repeat the deploy command between games. Each Machine stores its own rooms, so always use one Machine and keep `--ha=false`. A restart or deployment ends active matches. Fly can stop the Machine when idle to reduce costs. The first visit after an idle period may take a few seconds. Fly usage charges can apply.

### Release from GitHub

The Emberwatch workflow runs the Node tests and compresses the web assets on pull requests and pushes to main. Deployments are manual. Use the Fly CLI commands above for initial setup and check that the app has a single Machine.

1. In GitHub under **Settings → Secrets and variables → Actions**, add the repository variable `FLY_APP_NAME` with your app name.
2. Run `fly tokens create deploy --app your-emberwatch-name -x 720h` locally and store the result as the repository **secret** `FLY_API_TOKEN`. This token is limited to the app and expires after 30 days. Renew it when needed. Keep it out of source control.
3. Between sessions, choose **Actions → Emberwatch → Run workflow**, select **main**, and check **Deploy to Fly.io and end active rooms**. The deploy job waits for the checks, runs the remote build and checks the public health endpoint. Unchecked runs only perform the tests and compression.
4. Confirm the Machine count in the status output. Test creating and joining a room from two devices before game night.

### Fly.io performance and synchronization

For a group of four, start with **one shared vCPU, 512 MB RAM, one Machine**. This is a starting configuration for a private game. The number of HTTP connections is not a tested limit on simultaneous rooms. Keep the app in one region while room state lives in the Node process. Fly Proxy routes requests based on load and proximity and does not know which process owns a room code.

- Pick a region near the group. The default `iad` is Ashburn, Virginia. Open **Party** to see the region and round-trip time beneath the room code. Compare the slowest player's normal readings across candidate regions between matches. Choosing a closer region can help more than buying a larger CPU when latency comes from distance.
- The server runs the simulation at 20 Hz. The browser and server negotiate compact updates when joining or resuming. Each changed row carries a bit mask identifying the changed fields. Small numeric changes take one byte. The server shares the encoded update across the room. A slow connection skips stale updates and receives a full snapshot when writable again. Other players can continue with the shared updates. New players get a full snapshot, and the server sends one every second, even in idle rooms. Missed ticks trigger at most four simulation steps per callback. Older clients can still use byte deltas or JSON.
- Keyboard changes go out directly from the key event. Held controls refresh every 200 ms. The compact control packet uses seven bytes, or eleven with manual aim. The server still validates sequence numbers, clamps directions and expires stale inputs. Remote movement catches up gradually after short network stalls, with a maximum playback speed of 1.3× until it catches up. Longer gaps can reset the timeline.
- The local hero predicts movement only. The server decides damage, purchases and outcomes. Remote motion starts with an 80 ms interpolation buffer and adapts between 65 and 175 ms. The displayed ping measures WebSocket round-trip time, excluding that buffer. A dropped connection or a refresh in the same tab triggers automatic reconnection. The server holds a disconnected hero for 20 seconds. A refresh reuses the seat key stored in that tab. Leaving the room releases the seat. A server restart loses the room.
- The container precompresses JavaScript, HTML and CSS at build time. Fly checks `/healthz`. Idle shutdown is enabled. Leave it on for occasional games. If first-load latency matters, setting `min_machines_running = 1` keeps a Machine running at additional cost.

**Measure after deploying.** Check `fly status --app YOUR_NAME` for one Machine and `fly checks list --app YOUR_NAME` for passing checks. In Fly's Grafana, watch CPU Quota Balance and Throttling, memory, and restarts while testing later waves. A shared vCPU gets 5 ms per 80 ms at baseline plus accumulated burst time. If throttling repeatedly coincides with hitching, try a second shared vCPU on the same Machine or a performance CPU. Restart between matches. Adding replicas requires room-aware routing first.

**Reproduce the benchmarks** with `npm run waves`. It encodes the same seeded eight-wave battle three ways, verifying the decoded data against JSON on each step. Four stationary Rangers use automatic fire and a fixed build plan.

| Per player | Full JSON | Byte delta | Compact |
| --- | ---: | ---: | ---: |
| Eight waves (562.9 seconds of combat) | 16.67 MB | 6.04 MB | 1.71 MB |
| Wave eight average | 36.0 KB/s | 14.2 KB/s | 3.6 KB/s |

Use `npm run bench` for localhost, `npm run bench:fly` for the live Emberwatch app at `emberwatch.fly.dev`, or `npm run bench -- wss://YOUR_NAME.fly.dev/` for another deployment you control. The benchmark creates its own four-client room, idles for four seconds, plays 15.5 seconds of wave one and disconnects. It can wake a stopped Machine. Run it from the same location before and after a release. Check the reported region and look for `compact: true` after deploying the updated server. Use `BYTE_DELTA=1 npm run bench:fly` to compare the previous format on that same deployment.

The benchmark reports round-trip ping across four clients and the gaps between state updates on the first client. A missing server timing appears as `null`. One local comparison recorded 4.00 versus 1.49 KB/s down and 0.293 versus 0.035 KB/s up per player, with a 51 ms 95th-percentile update interval for both formats. These figures cover game payloads only. Music, other HTTP assets, WebSocket framing and TLS add traffic.

Official Fly references include [CPU performance](https://fly.io/docs/machines/cpu-performance/), [regions](https://fly.io/docs/reference/regions/), [load balancing](https://fly.io/docs/reference/load-balancing/), [app configuration](https://fly.io/docs/reference/configuration/), [autostop](https://fly.io/docs/launch/autostop-autostart/) and [pricing](https://fly.io/docs/about/pricing/).

### Other hosting options

- **Render** — Push this folder to a new Git repository. In Render, create a Blueprint from the repository using the included render.yaml. Alternatively, create a Node web service using `npm ci --omit=dev` and `npm start`. Free instances can sleep, so the first load may take a minute.
- **Docker** — Build with `docker build -t emberwatch .` and run with `docker run --rm -p 3000:3000 emberwatch`. Use HTTPS and pass WebSocket upgrades through your reverse proxy.

The app uses the platform's PORT variable and serves the game and sockets on the same port. The service URL is the link to share. The host chooses Multiplayer → Create Room and clicks the five-character code to copy an invitation link. Guests choose Multiplayer → Join Room. Players can join mid-match. Codes are invitations, not authenticated access. This is designed for small groups of friends. Rooms live in memory and disappear when the last player leaves or the process restarts. The first remaining player becomes host when the creator leaves or their reconnect window expires.

## Campaign and replays

Campaign is the default in solo and multiplayer. Finish all eight Adventure waves in each chapter to open the next one. All six heroes share these unlocks. Hero gear, experience and talents remain individual.

1. Emberfall Keep
2. Hollow Mines
3. Frostspire Pass
4. Sunken Citadel
5. Skyreach Temple
6. Sunfall Vale
7. Moonrift Bastion
8. The Ashen Crown

Each Adventure victory also opens **Veteran** (+40% enemy health), **Nightmare** (+95%) and **Endless** on that map. Both harder eight-wave modes offer better loot. The difficulty menu marks each victory with a check. Endless has no final wave or completion mark. On the victory screen, **Continue** starts the first unfinished chapter on Adventure, even after replaying an earlier map. The host can also start a harder replay with the same party and room code.

Open **Journal** from solo or multiplayer setup to see all 24 campaign victories. Gold stars mark completed difficulties. Choose a star to replay that challenge or a green triangle to attempt an open one. Selecting a cell returns to setup with that map and difficulty selected. Hero, name and room code are preserved.

The host's save sets the room's starting chapters. Friends can join any invited room. Everyone who plays through the victory gets a personal clear if their own save meets the prerequisite. A friend who joins ahead of their campaign still earns XP and gear. Joining on the results screen awards no clear. Changing hosts keeps the room's progress.

### Playing with friends at different chapters

Open **Party camp** with **C**. Each player has eight segments for Adventure clears. The outline marks the selected chapter. Before anyone builds, the host can preview a map and difficulty to see who can advance, who is replaying a chapter and who still needs an earlier one. Use the suggested chapter button, then **Travel**, to play the furthest Adventure chapter open to the whole party. Players who are temporarily disconnected keep their place during the reconnect window.

If the party is still catching up after a win, **Play together** starts the suggested chapter in the same room. **Continue** follows the room's own campaign. For example, if the host is ready for Sunfall Vale and a friend has only completed Emberfall Keep, the party can play Hollow Mines together and then head to Frostspire Pass. The host keeps all existing clears.

Guests share their Adventure chapter count with the room. Counts are sent in build and results snapshots and omitted during combat. The room still uses the host's campaign record for access checks.

For a one-off game choose **Free Play** before launching or creating a room. It opens every map and mode. XP and loot carry over, while campaign progress stays unchanged.

## Your first expedition

On the hero screen, select a defense to inspect its damage, range and health. The small map beside the launch controls shows the actual roads, red enemy gates and crystal positions. It updates as you select chapters or change the map in Free Play.

The left build rail shows your spendable gold beside the tower prices. In Personal Gold, **open** counts slots you can use now and **Team** shows occupied slots out of the map limit. Tap the count to see which slots are yours, shared or offered. **Fits** on the fifth build button means your next light needs no extra slot. You still pay gold and mana. Solo and Shared Gold show team usage only. Open **Party** to copy the invite, check teammates’ health and skill readiness, or transfer personal gold. **Camp** stays beside it between waves.

Each active gate shows the total incoming and one threat to plan for. Bosses and siege attacks come first, then groups of healers and the largest group of specialist enemies. Select a gate to see the full mix and spawn order.

In combat, the marks under the wave number show progress to the next boss. Gold highlights the current wave. The bars below your hero’s health and mana show remaining resources. A thin bar on Dash or your skill fills during cooldown. Point at a defense on the build bar to inspect it, or tap it to see placement instructions. Dim icons with red prices cost more than the available gold.

Open **How to Play** for a first-wave walkthrough, controls, multiplayer rules and the Armory guide. **Settings** also opens this guide during a game. Solo play pauses while you read. Online matches continue.

Choose **Play Solo** or **Multiplayer**. Pick a hero and start with Emberfall Keep on Adventure. Press C to open Party camp. Before placing defenses the host can switch among unlocked maps and modes. In the opening build phase you can change hero after selling your own structures. Practice attacks on the striped dummy. It disappears when the wave starts.

| Hero     | Combat                                           | Q skill                                             | Class defenses and gold prices                            |
| -------- | ------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------- |
| Ranger   | High crit chance, every third hit pierces a line | Arrow storm hits nearby enemies                     | Longbow Perch 35, Volley Platform 55, Hunter’s Blind 40, Briar Snare 20, Falconry 100 |
| Warden   | Close-range sweeps, 35% damage resistance        | Earthshatter breaks plates, pushes, stuns and grants armor    | Great Ballista 40, Warhammer 55, Iron Barricade 40, Pike Battery 20, Trebuchet 100 |
| Arcanist | Chain to two more foes or focus lightning on one | Aim Meteor shower at a road or a ping. Impact after 0.85s| Arc Spire 40, Meteor Crucible 55, Leyline Obelisk 40, Gravity Well 25, Astral Lens 95 |
| Mystic   | Heal nearby allies, +30% against slow or stun    | Time freeze stops enemies and restores party health | Spirit Lantern 35, Resonance Bell 45, Winter Shrine 40, Hourglass 20, Sanctuary 100 |
| Summoner | Collect souls and fire ranged bolts | Raise three skeletons. Ping a post to hold it for the wave | Grave Archers 30, Stone Titan 40, Hound Kennel 45, Bone Garrison 15, Necromancer’s Crypt 100 |
| Alchemist | Cycle through acid, oil and fire with splash damage | Catalyst leaves a pool and detonates oil in tower range | Venom Dispenser 40, Acid Mortar 40, Flame Projector 50, Oil Sprayer 20, Volatile Cannon 100 |

All six are available from level one with no required picks. Solo players get the same roster as a room of four. There are 15 different four-hero parties with distinct picks and 126 when you count duplicates.

All heroes can recover health beside either crystal. Duplicate heroes are welcome. To cover a missing role, try these tactics.

- **Ranger** can clear a crowd by aiming down a long approach. Every third hit continues past the target for 85% damage. Pair a Briar Snare and Volley Platform to catch groups.
- **Warden** can defend a lane alone. His sweep reaches 4.9 units, or 5.7 with Vanguard. Earthshatter halves incoming damage for three seconds on top of passive resistance. Aim Ballistas along a road to pierce multiple foes. They can target flying enemies in any direction. Warhammer and Iron Barricade only affect ground enemies.
- **Arcanist** can finish a lone boss. If lightning finds no second enemy, part of the jump damage hits the first target instead. This also works for Arc towers.
- **Mystic** can set up its own bonus damage with Winter Shrine or Time freeze. The Shrine adds 12% damage to nearby defenses, once regardless of overlap. Resonance Bells hit slowed foes for 65% extra damage. Basic attacks heal the caster and nearby allies.

- **Summoner** collects up to three souls from kills within 10 units. Spend them with Q for 15% more skeleton damage per soul. You can cast with zero souls. Your skeletons cleave around the nearest target. Ping a position to station them there after the marker fades. Each Summoner controls a separate group. Legion attacks count as hero damage against armor.
- **Alchemist** coats enemies in acid (green ring) for 12% more damage from all sources. Oil (purple ring) slows foes and doubles the next fire flask, Flame Projector or Volatile Cannon hit. Catalyst deals double damage to enemies with either coating and consumes both. Run your own combo with Flask attacks or set one up with towers.

### Opening choices

Use keys 1–5. Key 4 is your light defense. Key 5 is your most expensive one. In co-op, a Warden can stop the front rank with an Iron Barricade while a Ranger aims a Volley Platform through the group. See [all 30 defenses, opening combinations and balance results](playtests/tower-kits.md).

Companions share their home tower's slot and upgrades and return home between waves. The server controls their movement and targeting in co-op.

### First night in v2.8

Start with Adventure at Emberfall Keep. Cover the crossroads with a few towers, then spend gold on upgrades as well as replacements. Watch the scout forecast for the first **armored Brute**. Cover both flanks before wave two.

Brutes with blue shoulder plates push past heroes. In the first four Adventure chapters they resist 86% of hero damage on wave one, 90% on waves two and three and 92% afterward. Elsewhere they resist 80% on wave three and 92% afterward. While armored, they take one full stun, then ignore further stuns for three seconds after it ends. A single damaging defense hit or a strike against a Barricade or Titan breaks the armor permanently and removes the stun protection immediately. The Warden intercepts Brutes and breaks armor with a swing or Earthshatter. Alchemist acid also strips plates. An Iron Barricade across the road buys time to finish the Brute. A ranged tower set to Heavy can strip armor before the Brute reaches your line. Look for the blue plates disappearing and a flash on contact.

Enemy health scales with party size, map and wave. The additional co-op health reaches its full value on wave four. On maps with two objectives, cover both approaches before wave three. Brutes now take roads to both crystals.

Ground enemies march 60% faster in Sunfall Vale and Moonrift Bastion and 35% faster in Hollow Mines, Sunken Citadel and The Ashen Crown. The bonus ends at the first defense hit or the last 22 units of road. From wave four, two grunts in each of the final three chapters are replaced by specialists. Expect Wraiths in Sunfall Vale, Saboteurs at Moonrift Bastion and armored Brutes at The Ashen Crown. Scout the wave with **N** to see the updated counts. Free Play and replays use the same map rules.

### Boss encounters in v2.5

Scout the boss wave with **N** for a map-specific tip. During battle the shrinking gold ring shows when an attack lands. Mint plus signs mark places to stand. Watch for overlapping red strikes even inside these zones. Every hero can use the counters below.

| Map | How to respond |
| --- | --- |
| Emberfall Keep | Dodge the Hollow King’s challenge. If nobody gets hit, the King is exposed. |
| Hollow Mines | Lure the Tyrant into the cave-in and step clear. Falling rocks expose him and stun nearby escorts. |
| Frostspire Pass | Hold the inner circle to expose the Maw or escape the entire ring. The outer band damages and chills heroes for two seconds. |
| Sunken Citadel | Intercept the mint pool to expose the Drowned Crown. A missed pool restores 20 health to each escort. |
| Skyreach Temple | Move across the line of lightning. Stormwing alternates east–west and north–south strikes. Each wyvern caught in a strike is stunned for 2.5 seconds. |
| The Ashen Crown | Dodge the violet volleys together. New embers stop forming while either Sovereign is exposed. |
| Sunfall Vale | Jump west or east to meet the bloom. It exposes the Hart and stuns nearby escorts even on a captured beacon. Missing it costs nothing. |
| Moonrift Bastion | Get within 10 units of each twin to shatter its shield. Nearby escorts are stunned for two seconds. One hero can do both in sequence. |

An exposed boss takes 125% of normal damage for two seconds. Look for a mint ring beneath its feet. The armor and speed thresholds on the single-boss health bar mark 68% and 30% health.

**Heralds** enter from wave five. Their gold circles give ordinary enemies within four units an 18% movement boost. The boost never stacks or affects bosses or other Heralds. Stun the flag bearer or take it down to stop the effect.

Run `npm run test:bosses` against the local server to check all eight models, their audio cues and the multiplayer countdown. To capture staged portraits and a sample HUD, run `node scripts/boss-browser.js bosses.jpg frost.jpg`.

### Tactical map and team calls in v2.4

Press **M** or select the wave number at any time during construction or combat. Solo play pauses while the map is open. In co-op the match continues and the map updates live. Close with **M** or Escape.

- **Focus** a location, objective or teammate to move your camera there. Select your own portrait or press **X** during play to return to your hero. Scouting never moves your hero.
- Choose **Defend**, **Build**, **Help** or **On my way**, then select a target on the map or in the side panel. Allies see your name and an arrow pointing to the call, even outside their camera. The call lasts five seconds. **F** still sends a three-second quick ping. Each player has one marker and a two-second cooldown shared across all pings.
- The map lists the number of enemies on the field and still to come, party health and downed allies. Stand within two units of a fallen hero to speed up recovery. A cross also marks the location on the minimap.
- The wave button turns red when an enemy comes within seven units of an objective. Nearby counts use distance, so they include flying enemies. If two objectives are close, only the nearer one counts that enemy.
- With the map focused, use the arrow keys to aim, Shift for larger steps, then Enter to confirm. Tab cycles through the map controls.

The team signals use the existing marker rows with an optional numeric call. Unmarked snapshots and ordinary pings keep their original format. The server validates the call, assigns the sender and removes their marker when the player leaves.

### Scouting and target priorities

Press **N** or click **Scout wave** during a build phase. The forecast shows which gates are active, how many enemies of each kind are coming, and where the team has built defenses. Gold dots mark towers. Roads show ground routes. Wyverns fly directly to their objective. Boss summons depend on time in battle and are extra. Counts adjust to the party size before the wave starts. Select a gate to ping it for everyone.

Select a defense to see health, lifetime damage and kills. A cyan ring marks its most recent living target or the enemy its companion is chasing. Damage counts actual HP removed, including splash, chain hits and lingering Meteor damage. Blocking, slowing, healing and other support effects can be valuable even when the damage counter is low.

Sixteen defenses offer target selection. Use the buttons or press **T** to change orders for free, even in combat. In Personal Gold, only the builder can change orders. Orders survive moves and upgrades.

| Order  | Behavior                                                                                                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Auto   | Preserves the tower's usual behavior. Most fire at the nearest enemy. Astral Lens holds a lock and Falconry favors flyers.                       |
| First  | Targets the shortest remaining route to the enemy's own objective. Useful against leaks near any base.                       |
| Heavy  | Favors the highest maximum HP, even as the enemy takes damage. Useful for sustained attacks on bosses.                                  |
| Flyers | Attacks airborne enemies first, then takes the nearest ground target. Available on Longbow, Ballista, Spire, Meteor, Lantern, Lens, Archers, Venom, Acid and Cannon. |
| Disrupt | Focuses casting Hexers, then winding up or rushing Chargers, then Healers and Heralds. Falls back to the nearest eligible enemy. |

Orders respect range, directional restrictions and the Trebuchet's inner ring. Area effects and passive defenses have no target selector. Try a Longbow on First near the crystal, a Lens on Heavy at a junction, and leave nearby splash towers on Auto.

### Camera and minimap

All eight maps start in full view for building. The five long-road maps switch to a scrolling follow camera scaled to the island when combat first starts unless you have already changed the zoom. Use the magnifier in the top right or press V to follow your hero at a closer zoom. The map icon or V returns to the overview. Use the mouse wheel or the Settings slider to choose a zoom level.

When zoomed in, drag the minimap to scout a lane. Its white outline shows the area in view. White and green dots show your hero and allies, red dots mark enemies, and yellow rings mark pings. Dragging the ground with the middle mouse button or Alt and the left mouse button also pans the view. Select Follow hero or press X to recenter without changing zoom. Camera changes are local, so teammates can monitor different lanes.

### Controls

| Action                | Key or gesture                                                               |
| --------------------- | ---------------------------------------------------------------------------- |
| Camera view           | V or the magnifier/map button                                                |
| Zoom                  | Mouse wheel or Settings                                                      |
| Scout                 | Drag the minimap, middle-drag, or Alt + left-drag                            |
| Follow hero           | X or the Follow hero button                                                  |
| Move                  | WASD or arrows                                                               |
| Attack                | Tap Shift to toggle auto-attack. Hold the left mouse button to aim manually |
| Signature skill       | Q                                                                            |
| Second skill          | B after unlocking or drafting a second skill |
| Dash and evade        | Space while moving                                                           |
| Solo wave speed       | P or the speed button by the enemy count. Speed persists between waves            |
| Build                 | 1–5, then click the ground. Hold Shift when clicking for repeated placements |
| Aim a directional tower | Drag during placement or drag the tower. R turns it in 45° steps       |
| Rally troops | Drag a Summoner structure toward the desired position within five units |
| Scout wave            | N during a build phase. Click an active gate button to ping it               |
| Target priority       | T while inspecting a defense that aims at individual enemies                 |
| Inspect               | Click a defense to upgrade or repair. Move and sell between waves            |
| Party camp            | C during build phases                                                        |
| Equipment and talents | I before readying up                                                         |
| Jump west or east     | Z for west or E for east on the two large maps. The HUD buttons also work.   |
| Tactical map and calls | M or select the wave number |
| Mark a location       | F at the cursor                                                              |
| Revive                | Remain within two units of a downed teammate                                 |
| Cancel                | Right-click or Escape                                                        |
| Ready                 | G. All players must be ready                                                 |
| Settings              | Escape with nothing selected. Solo pauses. Online play continues             |

Online parties use personal wallets by default and can choose Shared Gold. Campaign and Game Night set budgets per map. Free Play allows 18 defenses. Each hero has 100 mana. Construction costs 10 mana plus gold, and upgrades use 5 mana plus gold. Mana regenerates faster while building. During combat, newly placed towers take 1.5 seconds to come online. Collect coins immediately or wait until wave end. At defense level three choose faster attacks, more range or a special form on eligible towers. Iron Barricades can retaliate or gain extra durability. The maximum defense level is five.

### Large expeditions

Run `npm run balance:pacing -- flanks` to compare six fixed towers with the same opening and free moves before wave four. Each Adventure trial uses the same gear progression, intermittent fire and seed for both strategies. The run covers six solo heroes and two four-player parties with personal gold across four seeds. Wave durations and breach counts cover successful runs only.

Sunfall Vale has five gates and six roads. Moonrift Bastion has six gates and seven roads. Both start with three entrances in Campaign. Free Play, Game Night and Endless use only the original three. The center road forks after the gate and the two branches carry separate groups. During construction press **N** to see incoming totals by base, how the center column splits, and where each flank leads. Wyverns fly directly to their destination.

Use **Z** to jump to the west pad or **E** for the east pad from anywhere. Moonrift also has **J** for the Spire. These actions are available to every hero. Jumps are free during construction. In battle they share one cooldown per hero of three seconds solo or six seconds with friends. Choose V for an overview and X to resume following your hero when zoomed in.

#### Sunfall Vale · 104 × 72

The orchard loop, west fork and southwest trail end at the Ward. The mill road, east fork and southeast lakeshore lead to the Crystal. A tower north of the fork can miss both southern approaches. During battle, stand in either gold circle for 1.5 continuous seconds to earn 20 team gold and stun enemies within 10 units for three seconds. Bosses resist most of the stun. Both pads recharge between waves. Each pays once per wave, even if the whole team stands together. The two captures can happen at different times.

Solo, put a defense near each base. Aim Ballistas out along the incoming roads. You can ignore the pads while learning the map. In co-op, send a hero to each beacon as enemies arrive and use their combined gold to reinforce whichever approach needs help.

#### Moonrift Bastion · 116 × 78

Use **Z** for the gold Ward in the southwest, **E** for the blue Crystal in the southeast and **J** for the pink Spire in the northeast. The two center branches attack the Ward and Crystal. The two eastern roads converge near the Spire. Keep an eye on the southeast road to the Crystal when moving a defense back from the northern fork. Solo, cover both branches before the outer gates open. Jump to the Spire when the first east column arrives.

A boss approaches the Ward first, followed by another at the Crystal. Each shield reduces incoming damage by 65% until a living hero comes within 10 units of its boss. Each break lasts for the rest of that fight. In solo, break the west shield before jumping east. Violet rings target nearby heroes and a successful dodge creates an opening. Watch the boss meters for shield and exposure status.

### Expedition guide

- **Emberfall Keep** has three roads that meet at a junction above the crystal courtyard. Build on either side of the junction and keep a blocker in reserve for the stone approach. Stand by the crystal itself to heal.
- **Hollow Mines** has a western switchback and an eastern tunnel behind the crystal. Look for a spot that covers both legs of the switchback, then leave enough gold for the eastern merge.
- **Frostspire Pass** slows movement in the northern half. Take advantage of the choke point.
- **Sunken Citadel** has a western Ward, a quick route down the sluice and a long canal behind the Crystal. Floods slow towers in the lower courtyard for seven seconds at a time. Check how far an uphill tower can reach down that road.
- **Skyreach Temple** sends the two side columns across a high bridge above the center road. Wyverns take a direct route. Watch where the two routes overlap.
- **Sunfall Vale** rewards holding two beacons with extra gold. Decide whether to spend it at the fork or keep a reserve at each base.
- **Moonrift Bastion** splits the center gate between the Ward and Crystal while the east attacks the Spire. Use the jump pads to move between fronts, especially when playing solo.
- **The Ashen Crown** has two crystals, falling embers and two bosses. Losing either crystal ends the match. Tap the Ward or Crystal health bar to signal for help. Their gold and cyan colors match the rings under the bosses and the two boss health bars. In later phases each boss marks its nearest defense for a blast.

**On The Ashen Crown, dodge violet double rings together.** If a boss misses every living hero in a volley, the mint ring under that boss marks a two-second opening. Its melee strikes pause and it takes 125% of normal damage, even during its armored phase. Dash at impact or step outside the circles. Damage to buildings does not spoil the dodge. Red circles warn of other attacks and give no opening.

Bosses gain damage resistance below 68% health and enter a faster final phase below 30%. Bosses can be stunned for up to 0.6 seconds and recover for 1.2 seconds before another stun can land. Time freeze slows bosses for three seconds including the stun. A shorter stun never cancels a longer freeze. Leave danger zones before they collapse or dash at impact. Overlapping blasts on the same simulation tick only inflict the strongest hit per hero or structure. Veteran and Nightmare increase enemy health and loot quality. Endless continues past wave six with recurring bosses.

### Specialization paths

Choose **Paths** on the hero selection screen, or open **Armory → Paths** with **I** during a build phase before readying up. Each hero saves a separate choice. Switching or clearing a path is free and leaves equipment and Valor, Craft and Spirit points intact. Older saves start with no path selected.

- **Level 1** — Select one of three paths to gain its passive ability or field. The six new field paths are listed at the top of this guide.
- **Level 3** — Choose one perk on that path. Selecting a perk on another path switches you over.
- **Level 6** — With a perk selected, your **Q** skill upgrades automatically. The skill button shows its new name.

| Hero | Path | Perk choices | Skill upgrade |
| --- | --- | --- | --- |
| Ranger | Hawkeye | Finisher or Windstep | Skyfall extends Arrow storm and slows targets |
| Ranger | Trapper | Barbed Trail or Outposts | Net Volley roots ordinary enemies and slows bosses |
| Warden | Vanguard | Blood Oath or Hammerfall | Aftershock increases Earthshatter’s radius and damage |
| Warden | Bastion | Spite or Rampart | Rebuild repairs your nearby defenses |
| Arcanist | Stormcaller | Long Arc or Overload | Thunderclap stuns foes caught in Meteor shower |
| Arcanist | Runesmith | Conduit or Fireburst | Ignition readies your defenses to fire again |
| Mystic | Frostweaver | Shatter or Quick Thaw | Icebound adds five seconds of slow to Time freeze |
| Mystic | Lifekeeper | Sanctuary or Renewal | Safe Haven briefly halves incoming damage for the party |
| Summoner | Soul Reaper | Harvest or Leech | Fourth Rider adds a fourth skeleton |
| Summoner | Tomb Keeper | Deep Sleep or Second Wind | Grave Pact repairs your defenses |
| Alchemist | Volcanist | Wide Mouth or Quick Mix | Flashpoint increases Catalyst damage against coated foes |
| Alchemist | Distiller | Solvent or Tar | Resin coats targets with oil after Catalyst |

Open **Party Camp** with **C** to see everyone’s choices. Two Rangers can split duties. A Trapper with Barbed Trail can cover a junction with Briar Snares, while a Hawkeye with Finisher shoots wounded enemies from a distance. Defense perks follow the builder. Both Rangers keep their full tower kits.

### Saves and rewards

Each hero earns a personal item and XP per cleared wave. Your first item for each slot equips automatically. The pack keeps up to 40 additional items per hero. The boss on wave eight awards a legendary weapon tied to the map. In Endless, you earn one every six waves. Level up to 30 and allocate talent points to Valor, Craft and Spirit. At five points, Valor primes a piercing strike on dash, Craft readies a nearby tower and Spirit guards nearby allies. Reset reallocates talent points without deleting gear. Effective bonuses are capped at 75% hero damage, 75% defense damage, 95% vitality, 40% attack speed and 35 percentage points of additional critical chance.

Open **Armory** in hero selection or press **I** between waves. Select gear in your pack to see exactly which bonuses change after the stat caps. Compare the relic effects as well as the numbers. Your loadout applies to the next wave when you leave the armory.

- **Salvage** an unlocked spare for shards. Common, Fine, Rare, Epic and Legendary pieces give 1, 2, 3, 5 and 8 shards respectively. Each hero keeps their own supply.
- **Forge** a Rare piece with your choice of slot and +11% bonus for 12 shards. It equips if the slot is empty. Otherwise you need pack space.
- **Temper** any piece up to three times for 3, 6 and 9 shards. Each rank adds two percentage points up to 25% per item.
- **Lock** protects a piece from salvage. Forged items and your first copy of each relic arrive locked. A full pack salvages the lowest-value unlocked spare, including the incoming drop. If all 40 are locked, the incoming spare becomes shards even if it is a new relic.

#### Relics

All six heroes can earn every effect. Land a primary hit under the listed condition to activate a relic. It recharges for two seconds. The activation adds 50% damage unless a different multiplier appears below.

| Map | Relic | Trigger and effect |
| --- | --- | --- |
| Emberfall Keep | Sunfang, Kingsguard, Nightfall or Heartwood | Double damage against targets at or above 80% health. |
| Hollow Mines | Ironroot | Repair 5% of the maximum health of your most damaged defense within 8 units. |
| Frostspire Pass | Rimeheart | Hit an unslowed enemy to slow foes within 3 units of the target for 1.2 seconds. |
| Sunken Citadel | Tidecaller | Below 75% health, heal for 8% of your own maximum health. |
| Skyreach Temple | Stormsong | Arc to two more enemies within 4 units for half damage. |
| Sunfall Vale | Daybreak | Remove 0.6 seconds from an active skill cooldown. |
| Moonrift Bastion | Moonguard | Within 3 units, halve incoming damage for 0.6 seconds. |
| The Ashen Crown | Crownfall | Hit an elite for 1.5× or a boss for 2.5× damage. |

**Progress is local to this browser and site address.** Before moving to another browser or deploying on Fly.io, use Settings → Export save, then Settings → Import save on the destination. The backup includes your six heroes and campaign. A four-hero backup replaces only those four profiles and leaves your Summoner and Alchemist untouched. Import replaces the saved data after confirmation. Older saves only recorded your best wave, so existing heroes keep their gear and levels and begin the campaign at Emberfall Keep. Importing a legacy hero file preserves any current campaign progress. Keep a backup before clearing browser storage. Online loot is rolled by the room server. The server trusts local campaign history when a room is created and caps hero bonuses. This is a game for friends.

Open Settings to change graphics, adjust volume or play a local audio file in place of the synthesized score. The file stays in this tab. Restore original score resumes the adaptive soundtrack.

## Stereo sound in v2.3

Open **Settings → Sound & music → Hear Ranger**. Each press previews the next hero, the boss and finally a Legendary drop. Sound effects and music have independent levels. The speaker button mutes and restores the mix. Audio starts after a user gesture.

Your own attacks stay centered. Other attacks pan left and right relative to your hero, including when you pan the camera. Distant sounds fade. During heavy action the mixer leaves space for your hero, boss warnings and rewards. A rising double strike announces incoming hazard circles. A lower roar marks a boss arrival or phase change. As gear rarity rises, more notes join the coin sound.

The game plays music and event sounds without a looping background soundscape. The browser decodes the 386 KiB effects bank once per session and limits concurrent effects to 24. If the combat bank fails to load, a synthesized fallback plays. The WebSocket format and game simulation are unchanged.

## Combat feedback in v2.2

Heroes have separate attack poses and sounds. Look for the Warden’s blue sweep, the Ranger’s arrow trails, the Arcanist’s lightning and the Mystic’s green projectiles. Gold stars mark critical hits. Boss arrivals and phase changes have a banner and a low sound cue. Red circles still mark incoming enemy attacks.

**Settings → Combat motion** follows your device by default. Reduced simplifies impacts and trails, removes hit and defeat animations and disables screen shake. You can also turn off shake alone. **Graphics → Performance** limits the number of active effects and shortens trails. These settings are local to each player. Combat timing, balance and network messages are unchanged.

## Development

With the local game server running, use `npm run test:map` to exercise the tactical map at five screen sizes, camera controls, solo pause and a two-browser room exchanging calls in construction and battle. Map screenshots go to `/tmp/map24-*.jpg`.

Run `npm run test:audio` in a development checkout with the local server running. It checks audio decoding, stereo levels, loot, prioritization, cleanup and fallback playback in Chromium. To hear a scripted encounter, capture it with `npm run test:combat -- /tmp/arena` and then run `npm run test:audio -- /tmp/arena` to write `combat.wav` next to the frames. The recording captures combat effects from the Ranger’s listening position without music.

Run `npm run test:combat` with the server running for a scripted four-hero battle using the WebSocket snapshot format. The test checks boss cues, particle limits, motion controls and cleanup. Pass a directory with `npm run test:combat -- <directory>` to save a nine-second sequence of 20 fps JPEGs and the audio cue timeline. The capture includes the 3D arena and omits the HTML overlay.


Run `npm run test:ui` with the local server running to check the title menu, dialog focus, hero picker, all eight lane previews, compact widths, build bar and combat cooldowns. The script writes screenshots to `/tmp/ember-ui` or a directory passed with `npm run test:ui -- <directory>`.

Run `npm test` for gameplay and server checks. It includes solo Adventure clears for every hero on every map, plus three- and four-player runs omitting each hero on The Ashen Crown. Use `npm run test:claims` for a live wave with interrupted reward delivery. With the server running, use `npm run test:forge` for armory interactions, comparisons and portable saves, `npm run test:recovery` for guided placement, touch layouts, solo saves, same-tab refresh and room recovery, `npm run test:party` for the journal, two-browser travel and a scripted four-player catch-up victory, `npm run test:campaign` for chapter selection, scripted victories, replays and portable saves, `npm run test:frontiers` for large maps and travel, `npm run test:crown -- --moon` for the Moonrift boss display, `node smoke.cjs` for four-browser checks, `npm run test:tactics` for forecasts, pings and target controls, `npm run test:towers` for tower placement, models and compact layouts, `npm run test:keep` for camera and placement checks, `npm run test:crown` for a scripted two-boss display test at three screen sizes, and `node journey.cjs` for solo progression and map travel. It expects Chromium at /usr/bin/chromium or a CHROME environment variable pointing to the executable.

- public/forge.js defines item protections, recipes, costs and relic data. public/armory.js renders the four armory tabs.
- public/guide.js drives First Watch. public/recovery.js validates checkpoints and room recovery data.
- public/progression.js defines chapter prerequisites and clear records. public/chapters.js renders progression and replay choices.
- public/campaign.js defines classes, maps, item rolls and portable saves.
- public/combat.js translates existing events into animation and sound cues. public/battle-fx.js batches transient geometry. public/combat-audio.js mixes the clips indexed in public/sound-bank.js. public/synth-fallback.js handles missing combat audio.
- public/score.js sequences music with Web Audio.
- public/game.js contains the shared fixed-step simulation, cost and damage tables, routes, wave scaling, and hero abilities.
- public/tactics.js renders the forecast and defense orders. The forecast and real spawns use the same schedule in public/game.js.
- public/net.js encodes state snapshots, schedules inputs and smooths movement.
- public/camera.js calculates the visible area and pan limits. public/scout.js draws the interactive minimap.
- public/view.js generates the 3D models, arena, and combat effects with Three.js.
- public/app.js handles the menus, controls, sound effects, and local and online clients.
- server.js serves files and simulates rooms at 20 Hz. No external asset requests or accounts are required.

### Checking chapter balance

[Six blind AI playtests and 1,260 additional runs](playtests/watch-4.8-followup.md) cover the opening campaign, split objectives and mixed versus duplicate pairs. The report includes methods, interface changes and the remaining balance questions.

[Adventure balance results](playtests/watch-4.8.csv) for v4.8.0-beta.1 cover 416 scripted runs. Each map starts with independently earned gear from earlier chapters, so losing one run does not exclude that hero from a later chapter. These runs use the original speed and skip retries. The active and idle runs allow six upgraded sites. The idle hero neither attacks nor uses abilities.

| Chapter | Active wins | Idle wins | Mean cleared wave, active |
| --- | ---: | ---: | ---: |
| Emberfall Keep | 18/18 | 3/18 | 78 s |
| Hollow Mines | 15/18 | 0/18 | 69 s |
| Frostspire Pass | 16/18 | 0/18 | 73 s |
| Sunken Citadel | 18/18 | 0/18 | 72 s |
| Skyreach Temple | 18/18 | 1/18 | 71 s |
| Sunfall Vale | 15/18 | 0/18 | 76 s |
| Moonrift Bastion | 10/18 | 0/18 | 72 s |
| The Ashen Crown | 10/18 | 0/18 | 74 s |

Of 1,096 cleared active solo waves, 1,041 lasted 60–90 seconds, 35 were shorter and 20 were longer. The final chapters hit the intended 50–60% win rate with six sites. The Keep, Citadel and Temple still look forgiving. The Warden won 14 of 24 runs. Switching the freight track and filling out the Mines, or crossing Ballista arcs and defending the Ward separately on the Crown, gave the Warden three wins on each map with a fuller build. The tests in `test/watch.test.js` replay those layouts. On Moonrift, the Arcanist lost all three standard runs and won all three after equipping earned arts and runes and spending the remaining talent points. Across both sets of checks, every hero had at least one successful solo Adventure strategy on every map.

The co-op sample uses one seed. Mixed pairs won 42/48 and duplicate pairs won 43/48. With personal gold and intermittent attacks, mixed parties of four won 16/16 and duplicate parties won 12/16. The sample cannot establish a general advantage for mixing heroes. These are scripted outcomes. A fresh group should check whether they can anticipate the rear scouts, learn the freight switch, and tell which base needs help during a split attack.

In the CSV, `winsByTeam` follows hero selection order. Same pairs double each hero and mixed pairs add the next hero, wrapping at the end. Personal-gold parties use heroes 0123, 1345, 0000 and 4444 in that order, with Ranger at index 0. Solo seeds are 1867, 3734 and 5601. Parties use 1867.

Run `npm run balance:watch -- 3` for matched six-site Adventure runs with each hero active and idle. Add `pairs` for six same-hero and six mixed pairs, or `party` for four-player teams with personal gold. `CHAPTERS=7,8` limits the run to the final two chapters. CSV output includes wins per lineup, hero damage share, and timing for cleared waves. Pressure, repairs and interruption can change the outcome without adding damage.

Try a second layout with `node scripts/first-night.js 1 "Full defense"` for four-player parties in the first four chapters. For the Crown, use the `night` function in `scripts/first-night.js` with map ID 5 and the same strategy. The second layout crosses firing arcs on the eastern road and reserves a battery for the Ward.

### Comparing first-night strategies

Run `npm run first-night` to compare six strategies across all 126 four-player lineups on the first four Adventure maps. To reproduce a three-seed comparison, use this command.

```sh
npm run first-night -- 3 "Heroes only" "Four, intermittent fire" "Six, intermittent fire"
```

Each map starts independently. The simulation rolls rewards for the preceding chapters so a loss on one map cannot remove that party from later samples. Heroes use automatically equipped gear, their newest boss weapon, Valor points and the first offensive path. They collect actual drops between waves. The no-build group attacks continuously. The intermittent groups pause controls one second out of every three per player, staggered across the team. They use up to four unupgraded or six upgraded tower sites, replacing losses between waves as funds allow. The defenses-only preset builds and upgrades the usual nine-site layout while heroes stay at spawn without using attacks or skills.

The results measure these specific strategies with automated movement and aiming. They cannot estimate the chance of a real group winning on its first try. Change the seed count, placements or hero behavior in `scripts/first-night.js` and `scripts/party.js` to explore other groups.

### Comparing heroes

Run `npm run balance` for all 209 unique one-to-four-player lineups, including repeated heroes, on all eight maps. The default runs two seeds per lineup on Adventure, Veteran and Nightmare. Use `npm run balance -- 4 Veteran` for four seeds on just Veteran. The report lists solo and same-class performance, plus win rates with and without each hero at equal party size. It breaks out The Ashen Crown because the second crystal and simultaneous threats make it the hardest test.

The simulation uses the game's own 20 Hz combat rules, map-specific tower layouts, firing at the nearest enemy, movement to intercept threats, dodging warning rings and staggered ability timing. Seeds vary seating and build ownership. Adventure and Veteran use starter characters. Nightmare gives everyone the same simulated +16 to all five stats and a relic. The crystal figure is the mean percentage of health left on the weaker objective, including losses. These tests measure one strategy. Different placements, gear, player coordination and long Endless runs may change the rankings.

#### Version 2.8.0 · Campaign balance

Run `npm run campaign:balance` for all eight Adventure chapters in story order. Results use the same reward and skill assumptions as the first-night test. The default includes every distinct subset of the six heroes plus all six single-class four-player parties. It measures the weaker objective on split maps. Add a seed count and choose `small` for solo through trios, `four` for full rooms or `all` for both. Use `--repeats` to include every duplicate composition. The optional `--json` flag emits one JSON object per chapter, party size and strategy, including individual runs.

```sh
npm run campaign:balance -- 3 four
npm run --silent campaign:balance -- 1 all --repeats --json > runs.jsonl
```

With seed 1867 and six upgraded sites, all 496 lineups across eight chapters cleared with intermittent input. Four-player groups using no defenses cleared 0/168. The four-site comparison below uses 21 four-player parties, no upgrades, and intermittent input over three seeds (1867, 3734 and 5601). The same team can appear three times in a chapter. The bots replace destroyed towers.

| Chapter | Four sites, clears out of 63 |
| --- | ---: |
| Emberfall Keep | 56 |
| Hollow Mines | 57 |
| Frostspire Pass | 60 |
| Sunken Citadel | 51 |
| Skyreach Temple | 50 |
| Sunfall Vale | 46 |
| Moonrift Bastion | 24 |
| The Ashen Crown | 28 |

The main jump comes when the party must cover two objectives. With four unupgraded sites, groups of four Summoners won only 10/24 runs, while four Rangers won 21/24. In mixed teams of four different heroes, groups containing a given hero won 182–189 of 240 runs, depending on the hero. Well-placed upgraded defenses were very effective. Only four of the 496 six-site runs took objective damage. These are scripted outcomes. Human playtests are still needed to judge how forgiving the upgrade curve feels.

#### Version 2.7.0 · Six heroes

The first-night comparison with seed 1867 covered all 126 four-player parties, including repeats, on each of the four opening Adventure maps. Attacks and skills alone cleared 0 of 504 runs. With active attacks and six upgraded sites, parties cleared 504 of 504. Use `npm run first-night -- 1 "Heroes only" "Six with upgrades"` to repeat it. The latter is a strong scripted strategy. These results do not measure human difficulty. The older reports below used the four-hero roster.

#### Version 2.0.0 · Specialization paths

Run `npm run test:paths` with the server running to check all 36 builds, level locks, resets, export, compact layouts and a live two-Ranger party through a perk change, reconnect and skill use.

`npm run paths -- 4 4` runs four seeds per map at +4% in each stat. The bots use level 6 heroes with the Keep relic on Nightmare. Each hero gets an unspecialized baseline, six solo builds and four same-hero duos pairing opposite paths. The last optional argument is a map ID. Losses list those IDs, one per failed run.

Across eight maps the specialized solo builds cleared 506/512 runs and the duos cleared 243/256. The toughest matchup was two Arcanists at The Ashen Crown. Each duo cleared 3/12 with low gear (`npm run paths -- 12 4 5`) and 12/12 at the usual Nightmare bonus (`npm run paths -- 12 16 5`). The bots follow fixed building plans. These results help identify difficult matchups and do not predict human win rates.

#### Version 1.9.0 · Forge and relics

Use `npm run relics -- 8 4` for eight seeds per hero, relic and map with a deliberately modest +4% per stat on Nightmare. The first four seeds exposed a Ranger shortfall, particularly in Sunken Citadel and The Ashen Crown. Raising Ranger attack power from 26 to 29 and Bolt damage from 33 to 36 moved solo Ranger clears from 200/256 to 245/256. On seeds five through eight the same adjustment moved clears from 191/256 to 223/256.

With the usual starter and Nightmare loadouts, `npm run balance -- 1 Adventure Nightmare` cleared 552/552 Adventure and 548/552 Nightmare encounters across all 69 lineups. These are scripted outcomes using one seed for each lineup and map.

#### Version 1.5.0 · Large expeditions

Run `npm run frontiers` to test both large maps. All four solo heroes cleared eight seeds each on Adventure and Veteran with starter gear, and on Nightmare with simulated gear and a relic. The script cleared 192 of 192 solo matches and 130 of 130 Adventure co-op matches (one seed for each of 65 distinct lineups per map). Sunfall Vale used no beacon bonuses. Moonrift used a defense line on each side and solo jumps to intercept threats. The results reflect these particular layouts, movement and timing. They do not measure how challenging the maps will feel to new players.

#### Version 1.4.0 · Target priorities

Run `npm run tactics` for 828 matches on The Ashen Crown. Each run uses the specialist opening, one seed and one order on every eligible defense. Other defenses stay on Auto. Each cell counts clears across 69 lineups. These comparisons illustrate trade-offs for one build strategy. They do not predict human win rates.

| Priority | Adventure | Veteran | Nightmare |
| -------- | --------: | ------: | --------: |
| Auto     |        69 |      61 |        61 |
| First    |        69 |      61 |        59 |
| Heavy    |        69 |      57 |        63 |
| Flyers   |        68 |      63 |        62 |

The new network format puts stationary defenses at the beginning of each snapshot so that enemy spawns and changing enemy HP do not shift their byte offsets. Deploy the client and server together. Reload older game tabs after updating.

#### Version 1.3.0 · Specialist defenses

Run `npm run openings` to have one hero start with their two new defenses. Heroes fight actively, then add and upgrade defenses with later earnings. Across six maps, all 65 co-op lineups cleared Adventure on one seed each (390/390). Solo heroes cleared 142 of 144 runs across the three difficulties with two seeds each. Arcanist lost on wave six of The Ashen Crown once on Veteran and once on Nightmare. These results cover a specific opening and follow-up strategy. They do not establish equal power across all builds.

#### Version 1.2.0 · Emberfall Keep

The Keep crystal moved from (0, 6) to (0, 9.25), with all three paths now joining at (0, 3.5). Ground enemies have a shared final approach. Flying enemies still head straight to their target. Map travel, healing and tower restrictions use the map's own crystal position.

All 69 lineups cleared the revised Keep on two seeds each across Adventure, Veteran and Nightmare, for 414 scripted clears. This strategy was very effective on the introductory map, so results on the harder maps are more informative for hero balance.

#### Version 1.1.2 · Ashen Crown duos

Run `npm run duos` for 320 local matches. The same 16 seeds per lineup and difficulty were replayed before and after the changes to boss attacks and the Ranger's Bolt tower (31 to 33 damage). The two modes use different gear, so compare each lineup with others in the same column.

| Duo                 | 1.1.1 total | 1.1.2 Veteran | 1.1.2 Nightmare | 1.1.2 total |
| ------------------- | ----------: | ------------: | --------------: | ----------: |
| Ranger + Ranger     |       15/32 |         10/16 |           13/16 |       23/32 |
| Ranger + Warden     |       32/32 |         16/16 |           16/16 |       32/32 |
| Ranger + Arcanist   |       25/32 |         16/16 |           16/16 |       32/32 |
| Ranger + Mystic     |       20/32 |         13/16 |           10/16 |       23/32 |
| Warden + Warden     |       32/32 |         16/16 |           16/16 |       32/32 |
| Warden + Arcanist   |       28/32 |         16/16 |           16/16 |       32/32 |
| Warden + Mystic     |       26/32 |         16/16 |           15/16 |       31/32 |
| Arcanist + Arcanist |       24/32 |         15/16 |           15/16 |       30/32 |
| Arcanist + Mystic   |       21/32 |         12/16 |           14/16 |       26/32 |
| Mystic + Mystic     |       27/32 |         16/16 |           15/16 |       31/32 |

Teams without a Warden improved from 132/192 to 165/192 clears. Teams with one improved from 118/128 to 127/128. Ranger pairs and Ranger with Mystic had the least margin for error. A separate check of all 69 lineups on this map gave 138/138 clears on Adventure, 270/276 on Veteran and 129/138 on Nightmare. These runs include some of the same seeds as the duo comparison.

#### Version 1.1.1 checks

On Veteran, each hero played 96 scripted runs as the only class, across four party sizes, six maps and four seeds per setting. The before and after figures use the same strategy. The update also changes boss health on The Ashen Crown and overlapping damage, so the difference includes encounter tuning.

| Hero     | Previous clears | Updated clears | Updated solo clears |
| -------- | --------------: | -------------: | ------------------: |
| Ranger   |           29/96 |          90/96 |               24/24 |
| Warden   |           93/96 |          95/96 |               24/24 |
| Arcanist |           81/96 |          93/96 |               24/24 |
| Mystic   |           69/96 |          95/96 |               23/24 |

Across all lineups the scripts cleared 828/828 Adventure runs, 1,624/1,656 Veteran runs and 809/828 Nightmare runs. The latter used simulated gear. Most maps were easy for this build plan. The Ashen Crown accounted for all losses. Warden still helped there in Veteran duos, with 16/16 clears when present and 16/24 when absent. All ten duos beat that encounter on at least one seed.

### Credits

The title and portrait illustrations were generated for this game. Models and the synthesized score are original. The eight Metal tracks are credited to archeosans. The effects layer original synthesis with [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings by Kenney, rubberduck and artisticdude. [Audio credits](public/audio-credits.txt) list source packs and recordings. Three.js and ws are MIT licensed. Cinzel and Nunito Sans are supplied by Fontsource under the SIL Open Font License. Dependency licenses are included with the installed packages.
