# Emberwatch

A real-time, one-to-four-player tower defense game. Six heroes, eight maps, six-wave expeditions and endless survival. Desktop Chrome, Firefox or Safari with WebGL 2 and a keyboard and mouse are recommended. Touch controls work best in landscape.

## Party loot · v3.4.0-beta.1

- **Between waves** everyone sees the party’s Rare, Epic and Legendary finds. Click the map or press a gameplay key to dismiss the banner. Open **Party camp → Wave finds** to review them until the next battle. Your personal preview shows changes after stat caps, including set bonuses and charm runes you would lose.
- **After a boss victory** compare the new relic with your weapon. Choose **Equip relic** and **Restore previous** to try the swap before the host continues. Empty weapon slots fill automatically. If the pack is full, the card shows what was salvaged and how many shards you received. After a refresh you can change saved equipment in the Armory.
- **Game Night** celebrates each victory with a five-map tracker and a preview of the next destination. The run keeps its own draft and never grants permanent gear.

Only a short summary of each notable drop travels with the party between battles. Equipment, XP and campaign credit still use individual reward messages. Drop odds, stats, inventory rules and difficulty are unchanged.

Run `npm run test:rewards` against a running server with Playwright installed for the four-player browser replay. Run `npm run test:claims` for a live disconnect and recovery check.

## Chargers and Hexers · v3.3.0-beta.1

Scout with **N** before the wave. These enemies replace regular troops, so the total number of enemies and the gold budget stay the same. They appear in Campaign, Game Night, Free Play and Endless.

- **Charger · wave 2 onward.** When a Charger reaches the last 14 units around its objective, an orange ring contracts for 1.3 seconds. It then rushes along the road at 2.65 times its normal speed. The first hit deals double damage. A slow, root or stun cancels the rush. A wall absorbs the hit and stuns it for 1.6 seconds. Every hero can build a Wall on **4**. Twin-boss waves keep their usual ground troops in the Charger slots.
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

The signature skill stays on **Q**. The second combat skill uses **B** or its HUD button. It costs 25 mana and has its own 14-second cooldown. Choose which skill to carry in **Armory → Skills** before readying up. Each hero's first defense also has a special form available at tower level 3. It costs the same as Haste or Reach, and the choice stays with that structure.

| Hero | Level 8 · B | Level 14 · alternate B | Level 3 tower option |
|---|---|---|---|
| Ranger | Heartseeker targets the toughest nearby foe | Briar net snares a group | Bolt → Splitshot hits a second target |
| Warden | Rally guards allies and repairs structures | Fault line stuns a line of enemies | Ballista → Harpoon pins its lead target |
| Arcanist | Gravity well groups and burns enemies | Discharge casts from nearby defenses | Arc → Sun arc focuses on one target and burns it |
| Mystic | Springtide heals, revives and slows | Ice echo deals double damage to slowed or frozen foes | Spirit → Bloom heals an ally or deals extra damage |
| Summoner | Soul harvest drains health and collects souls | Grave call commands a strike or prepares the next legion | Crypt → Reaper hits healthy foes harder and splashes against wounded foes |
| Alchemist | Pitch flood coats a pack in oil | Flash boil ignites oil and applies acid | Flask → Vitriol splashes acid |

At **level 12**, equip a Charm and choose its rune in Skills. Every successful B cast triggers it. Wind refreshes Dash, Bell readies two nearby defenses and Tide heals nearby heroes. The rune stays on that particular Charm when you take it off. Binding a different rune replaces the old one for free.

Game Night offers both B choices after three waves and a temporary rune after nine. They replace two generic boon choices. Your permanent equipment stays home.

## Choosing a mode

- **Campaign** keeps your heroes, equipment and eight ordered chapter clears. In Armory → Talents, equip one combat dash. At levels 10, 15, 20, 25 and 30 you unlock healing, local repairs, slowing enemies, shorter skill cooldowns and mana recovery, respectively. You can change it for free. Your active combat level tops out at 30. Renown keeps counting every 300 XP beyond 2,900. Each new rank pays six forge shards. Older saves show their earned rank, with no retroactive shard payout.
- **Game Night** is a fresh five-map run for 1–4 heroes. Pick it from Play Solo or Multiplayer before starting or creating a room. Friends can join by code as usual. Guests follow the host's rules. The route goes from Emberfall Keep to Frostspire Pass, Sunfall Vale, Moonrift Bastion and The Ashen Crown. Plan for 70–90 minutes including building and decisions. Actual duration depends on the group.
- **Free Play** keeps the existing open map and difficulty selection with persistent hero rewards.

### Playing Game Night

Choose any hero, including duplicates. Everyone begins with just their basic kit. Each wave raises your run level up to 30. Click **Choose reward** or press **G** before readying up when a choice is due. Your first decisions are a path and its perk. A second active skill, a technique, a boss relic, a rune and six temporary boons make up the other ten decisions. Press **I** between waves to review. Late arrivals make their catch-up choices before readying up. The room server owns the draft and ignores persistent stats, gear and campaign unlocks.

A new map refreshes the shared gold and defenses. The party keeps its choices. Defeat ends the run. Starting again resets everyone, including the host. Game Night has no solo checkpoint and never changes campaign saves. A lost online connection has the regular brief reconnect window. Solo pause still works.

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

Install the Fly CLI. Pick a unique app name in place of `your-emberwatch-name` and set `primary_region` in fly.toml to a region close to your group. The default is Northern Virginia (`iad`). Run these commands in the extracted project folder.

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

- Pick a region near the group. The default `iad` is Ashburn, Virginia. In a test room each player can read their region and round-trip time under the room code. Compare the slowest player's normal readings across candidate regions between matches. Choosing a closer region can help more than buying a larger CPU when latency comes from distance.
- The server runs the simulation at 20 Hz and sends shared binary updates. Full snapshots arrive at least once per second, on join and after backpressure. Between full snapshots, matching byte runs are reused. Unchanged rooms drop to one update per second. Missed ticks trigger at most four simulation steps per callback. A slow connection skips stale updates and receives current state when writable.
- The local hero predicts movement only. The server decides damage, purchases and outcomes. Remote motion uses an 80 ms interpolation buffer. The displayed ping measures WebSocket round-trip time, excluding that buffer. A dropped connection or a refresh in the same tab triggers automatic reconnection. The server holds a disconnected hero for 20 seconds. A refresh reuses the seat key stored in that tab. Leaving the room releases the seat. A server restart loses the room.
- The container precompresses JavaScript, HTML and CSS at build time. Fly checks `/healthz`. Idle shutdown is enabled. Leave it on for occasional games. If first-load latency matters, setting `min_machines_running = 1` keeps a Machine running at additional cost.

**Measure after deploying.** Check `fly status --app YOUR_NAME` for one Machine and `fly checks list --app YOUR_NAME` for passing checks. In Fly's Grafana, watch CPU Quota Balance and Throttling, memory, and restarts while testing later waves. A shared vCPU gets 5 ms per 80 ms at baseline plus accumulated burst time. If throttling repeatedly coincides with hitching, try a second shared vCPU on the same Machine or a performance CPU. Restart between matches. Adding replicas requires room-aware routing first.

**Reproduce the benchmarks.** Run `npm run waves` to compare the old and new state encodings on the same seeded six-wave battle. For a live test, start a dedicated server, then run `npm run bench` from another terminal or `npm run bench -- wss://YOUR_NAME.fly.dev/` for your own deployment. This starts a four-client room, idles for four seconds, plays 15.5 seconds of wave one and disconnects. The gap figures measure time between state arrivals, not ping.

In the local seeded replay, binary updates used 1.87 MB per player versus 5.33 MB for full JSON snapshots across 212.3 seconds of combat. Wave six averaged 13.3 KB/s per player, down from 31.7 KB/s. Figures exclude HTTP assets, framing, TLS, keepalives and any time between waves. The simulation uses stationary rangers, automatic fire and a fixed build strategy. Actual usage varies. These are local measurements. The test environment's Docker engine did not enforce the requested Fly-style CPU quota or memory limit.

Official Fly references include [CPU performance](https://fly.io/docs/machines/cpu-performance/), [regions](https://fly.io/docs/reference/regions/), [load balancing](https://fly.io/docs/reference/load-balancing/), [app configuration](https://fly.io/docs/reference/configuration/), [autostop](https://fly.io/docs/launch/autostop-autostart/) and [pricing](https://fly.io/docs/about/pricing/).

### Other hosting options

- **Render** — Push this folder to a new Git repository. In Render, create a Blueprint from the repository using the included render.yaml. Alternatively, create a Node web service using `npm ci --omit=dev` and `npm start`. Free instances can sleep, so the first load may take a minute.
- **Docker** — Build with `docker build -t emberwatch .` and run with `docker run --rm -p 3000:3000 emberwatch`. Use HTTPS and pass WebSocket upgrades through your reverse proxy.

The app uses the platform's PORT variable and serves the game and sockets on the same port. The service URL is the link to share. The host chooses Multiplayer → Create Room and clicks the five-character code to copy an invitation link. Guests choose Multiplayer → Join Room. Players can join mid-match. Codes are invitations, not authenticated access. This is designed for small groups of friends. Rooms live in memory and disappear when the last player leaves or the process restarts. The first remaining player becomes host when the creator leaves or their reconnect window expires.

## Campaign and replays

Campaign is the default in solo and multiplayer. Finish all six Adventure waves in each chapter to open the next one. All six heroes share these unlocks. Hero gear, experience and talents remain individual.

1. Emberfall Keep
2. Hollow Mines
3. Frostspire Pass
4. Sunken Citadel
5. Skyreach Temple
6. Sunfall Vale
7. Moonrift Bastion
8. The Ashen Crown

Each Adventure victory also opens **Veteran** (+40% enemy health), **Nightmare** (+95%) and **Endless** on that map. Both harder six-wave modes offer better loot. The difficulty menu marks each victory with a check. Endless has no final wave or completion mark. On the victory screen, **Continue** starts the first unfinished chapter on Adventure, even after replaying an earlier map. The host can also start a harder replay with the same party and room code.

Open **Journal** from solo or multiplayer setup to see all 24 campaign victories. Gold stars mark completed difficulties. Choose a star to replay that challenge or a green triangle to attempt an open one. Selecting a cell returns to setup with that map and difficulty selected. Hero, name and room code are preserved.

The host's save sets the room's starting chapters. Friends can join any invited room. Everyone who plays through the victory gets a personal clear if their own save meets the prerequisite. A friend who joins ahead of their campaign still earns XP and gear. Joining on the results screen awards no clear. Changing hosts keeps the room's progress.

### Playing with friends at different chapters

Open **Party camp** with **C**. Each player has eight segments for Adventure clears. The outline marks the selected chapter. Before anyone builds, the host can preview a map and difficulty to see who can advance, who is replaying a chapter and who still needs an earlier one. Use the suggested chapter button, then **Travel**, to play the furthest Adventure chapter open to the whole party. Players who are temporarily disconnected keep their place during the reconnect window.

If the party is still catching up after a win, **Play together** starts the suggested chapter in the same room. **Continue** follows the room's own campaign. For example, if the host is ready for Sunfall Vale and a friend has only completed Emberfall Keep, the party can play Hollow Mines together and then head to Frostspire Pass. The host keeps all existing clears.

Guests share their Adventure chapter count with the room. Counts are sent in build and results snapshots and omitted during combat. The room still uses the host's campaign record for access checks.

For a one-off game choose **Free Play** before launching or creating a room. It opens every map and mode. XP and loot carry over, while campaign progress stays unchanged.

## Your first expedition

On the hero screen, select a defense to inspect its damage, range and health. The small map beside the launch controls shows the actual roads, red enemy gates and crystal positions. It updates as you select chapters or change the map in Free Play.

In combat, the six marks under the wave number show progress to the next boss. Gold highlights the current wave. The bars below your hero’s health and mana show remaining resources. A thin bar on Dash or your skill fills during cooldown. Point at a defense on the build bar to inspect it, or tap it to see placement instructions. Dim icons with red prices cost more than the available gold.

Open **How to Play** for a first-wave walkthrough, controls, multiplayer rules and the Armory guide. **Settings** also opens this guide during a game. Solo play pauses while you read. Online matches continue.

Choose **Play Solo** or **Multiplayer**. Pick a hero and start with Emberfall Keep on Adventure. Press C to open Party camp. Before placing defenses the host can switch among unlocked maps and modes. In the opening build phase you can change hero after selling your own structures. Practice attacks on the striped dummy. It disappears when the wave starts.

| Hero     | Combat                                           | Q skill                                             | Class defenses and gold prices                            |
| -------- | ------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------- |
| Ranger   | High crit chance, every third hit pierces a line | Arrow storm hits nearby enemies                     | Bolt 50, Blaze 75, Frost 60, Spikes 25, Roost 145         |
| Warden   | Close-range sweeps, 35% damage resistance        | Earthshatter pushes and stuns, then grants armor    | Ballista 55, Rotor 65, Bulwark 45, Decoy 25, Catapult 145 |
| Arcanist | Chain to two more foes or focus lightning on one | Meteor shower burns enemies                         | Arc 55, Comet 75, Rift 55, Well 35, Prism 135             |
| Mystic   | Heal nearby allies, +30% against slow or stun    | Time freeze stops enemies and restores party health | Spirit 50, Grove 65, Chill 55, Bramble 30, Guardian 140   |
| Summoner | Collect souls and fire ranged bolts | Raise legion summons three skeletons for six seconds | Crypt 50, Golem 70, Wisp 65, Bones 30, Lich 140 |
| Alchemist | Cycle through acid, oil and fire with splash damage | Catalyst blasts enemies within 11 units | Flask 55, Acid 55, Still 70, Oil 25, Reactor 145 |

All six are available from level one with no required picks. Solo players get the same roster as a room of four. There are 15 different four-hero parties with distinct picks and 126 when you count duplicates.

All heroes can build Walls and recover health beside either crystal. Duplicate heroes are welcome. To cover a missing role, try these tactics.

- **Ranger** can clear a crowd by aiming down a long approach. Every third hit continues past the target for 85% damage. Pair Frost and Blaze to catch groups.
- **Warden** can defend a lane alone. Earthshatter halves incoming damage for three seconds on top of passive resistance. Aim Ballistas along a road to pierce multiple foes. They can target flying enemies in any direction. Rotor and Bulwark only affect ground enemies.
- **Arcanist** can finish a lone boss. If lightning finds no second enemy, part of the jump damage hits the first target instead. This also works for Arc towers.
- **Mystic** can set up its own bonus damage with Chill or Time freeze. Chill adds 12% damage to nearby defenses, once regardless of overlap. Spirit towers hit slowed foes for 65% extra damage. Basic attacks heal the caster and nearby allies.

- **Summoner** collects up to three souls from kills within 10 units. Spend them with Q for 15% more skeleton damage per soul. You can cast with zero souls. Your skeletons cleave around the nearest target. Ping a position to send them there for the life of the marker. Each Summoner controls a separate group. Legion attacks count as hero damage against armor.
- **Alchemist** coats enemies in acid (green ring) for 12% more damage from all sources. Oil (purple ring) slows foes and doubles the next fire flask, Still or Reactor hit. Catalyst deals double damage to enemies with either coating and consumes both. Run your own combo with Flask attacks or set one up with towers.

### Opening choices

Keys 1–3 build the original class defenses. Key 4 is always a Wall for 30 gold. Key 5 buys a low-cost defense and 6 buys the most expensive one. Each new pair costs exactly 170 gold, the entire starting budget at Emberfall Keep. In co-op, consider splitting that budget across lanes. For example, a Ranger and Warden can open with Spikes, Frost, Ballista and a Wall.

| Hero     | Key 5                                                                                  | Key 6                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Ranger   | Spikes repeatedly hit ground enemies. Place them where a Wall holds a crowd.           | Roost sends a falcon to hunt enemies within range. It prioritizes flyers and deals 50% extra damage to them.                               |
| Warden   | Decoy diverts ordinary ground foes for 1.35 seconds. Bosses ignore the lure.           | Catapult hits groups on the ground up to 10 units away. Put the Decoy outside the red inner ring so the Catapult can aim at the group.     |
| Arcanist | Well pulls smaller enemies together for a Comet strike. Bosses resist the pull.        | Prism builds up to 2.5× damage after six consecutive hits. Switching targets resets the bonus. Place it where tough enemies stay in range. |
| Mystic   | Bramble briefly roots ground enemies. They can still attack, and bosses escape sooner. | Guardian sends a spirit that strikes groups on the ground and restores 14 health to the most damaged nearby defense on each hit.           |
| Summoner | Bones sends a skeleton after nearby ground enemies. | Lich drains a crowd, restoring 4 HP per target to itself. |
| Alchemist | Oil slows ground enemies and sets up an ignition. | Reactor blasts a cluster and ignites oil for double damage. |

Companions share their home tower's slot and upgrades and return home between waves. The server controls their movement and targeting in co-op.

### First night in v2.8

Start with Adventure at Emberfall Keep. Cover the crossroads with a few towers, then spend the shared gold on upgrades as well as replacements. The first wave uses one road, the second opens the flanks and the third introduces **armored Brutes**.

Brutes with blue shoulder plates push past heroes. They resist 80% of hero damage on wave three and 92% afterward. While armored, they take one full stun, then ignore further stuns for three seconds after it ends. A single damaging defense hit or a strike against a wall breaks the armor permanently and removes the stun protection immediately. Every hero has both options. A cheap Wall across the road buys time to finish the Brute. A ranged tower set to Heavy can strip armor before the Brute reaches your line. Look for the blue plates disappearing and a flash on contact.

Enemy health scales with party size, map and wave. The additional co-op health reaches its full value on wave four. Solo enemy health and spawn cadence stay the same. On maps with two objectives, cover both approaches before wave three. Brutes now take roads to both crystals.

Ground enemies cross the first three road segments of Sunfall Vale and Moonrift Bastion 45% faster. They return to normal speed on the approach. From wave four, two grunts in each of the final three chapters are replaced by specialists. Expect Wraiths in Sunfall Vale, Saboteurs at Moonrift Bastion and armored Brutes at The Ashen Crown. Scout the wave with **N** to see the updated counts. Free Play and replays use the same map rules.

### Boss encounters in v2.5

Scout wave six with **N** for a map-specific tip. During battle the shrinking gold ring shows when an attack lands. Mint plus signs mark places to stand. Watch for overlapping red strikes even inside these zones. Every hero can use the counters below.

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

Select a defense to see health, lifetime damage and kills. A cyan ring marks its most recent living target or the enemy its companion is chasing. Damage counts actual HP removed, including splash, chain hits and lingering Comet damage. Blocking, slowing, healing and other support effects can be valuable even when the damage counter is low.

Sixteen defenses aim at individual targets. Use the buttons or press **T** to change orders for free, even in combat. Any teammate can do this. Orders survive moves and upgrades.

| Order  | Behavior                                                                                                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Auto   | Preserves the tower's usual behavior. Most fire at the nearest enemy. Prism holds a lock and Roost favors flyers.                       |
| First  | Targets the shortest remaining route to the enemy's own objective. Useful against leaks near the Ward or Crystal.                       |
| Heavy  | Favors the highest maximum HP, even as the enemy takes damage. Useful for sustained attacks on bosses.                                  |
| Flyers | Attacks airborne enemies first, then takes the nearest ground target. Available on Bolt, Blaze, Ballista, Arc, Comet, Spirit, Prism, Crypt, Flask, Acid and Reactor. |
| Disrupt | Focuses casting Hexers, then winding up or rushing Chargers, then Healers and Heralds. Falls back to the nearest eligible enemy. |

Orders respect range, directional restrictions and the Catapult's inner ring. Area effects and passive defenses have no target selector. Try a Bolt on First near the crystal, a Prism on Heavy at a junction, and leave nearby splash towers on Auto.

### Camera and minimap

All eight maps start in full view for building. Sunfall Vale and Moonrift Bastion switch to a scrolling 2× follow camera when combat first starts unless you have already changed the zoom. Use the magnifier in the top right or press V to follow your hero at a closer zoom. The map icon or V returns to the overview. Use the mouse wheel or the Settings slider to choose a zoom level.

When zoomed in, drag the minimap to scout a lane. Its white outline shows the area in view. White and green dots show your hero and allies, red dots mark enemies, and yellow rings mark pings. Dragging the ground with the middle mouse button or Alt and the left mouse button also pans the view. Select Follow hero or press X to recenter without changing zoom. Camera changes are local, so teammates can monitor different lanes.

### Controls

| Action                | Key or gesture                                                               |
| --------------------- | ---------------------------------------------------------------------------- |
| Camera view           | V or the magnifier/map button                                                |
| Zoom                  | Mouse wheel or Settings                                                      |
| Scout                 | Drag the minimap, middle-drag, or Alt + left-drag                            |
| Follow hero           | X or the Follow hero button                                                  |
| Move                  | WASD or arrows                                                               |
| Attack                | Hold Space for the nearest target or hold the left mouse button to aim       |
| Signature skill       | Q                                                                            |
| Second skill          | B after unlocking or drafting a second skill |
| Dash and evade        | Shift while moving                                                           |
| Build                 | 1–6, then click the ground. Hold Shift when clicking for repeated placements |
| Turn a Ballista       | R before placement or Rotate after selecting it                              |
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

All modes share team gold. Campaign and Game Night set budgets per map. Free Play allows 18 defenses. Each hero has 100 mana. Construction costs 10 mana plus gold, and upgrades use 5 mana plus gold. Mana regenerates faster while building. During combat, newly placed towers take 1.5 seconds to come online. Collect coins immediately or wait until wave end. At defense level three choose faster attacks, more range or a special form on eligible towers. Walls can retaliate or gain extra durability. The maximum defense level is five.

### Large expeditions

Both large maps have three gates and four ground routes. The center road forks after the gate and the two branches carry separate groups. During construction press N for the projected split. Numbers beside the fork show how the center gate's enemies divide. Wyverns still take direct flights. The minimap, camera, build zone and movement limits fit each map.

Use **Z** to jump to the west pad or **E** for the east pad from anywhere. These actions are available to every hero. Jumps are free during construction. In battle they share one cooldown per hero of three seconds solo or six seconds with friends. Choose V for an overview and X to resume following your hero when zoomed in.

#### Sunfall Vale · 62 × 40

Both roads converge at a single crystal. During battle, stand in either gold circle for 1.5 continuous seconds to earn 20 shared gold and stun enemies within 10 units for three seconds. Bosses resist most of the stun. Both pads recharge between waves. Each pays once per wave, even if the whole team stands together. The two captures can happen at different times.

Solo, start with a defense on either side of the last junction. Aim Ballistas out along the incoming roads. You can ignore the pads while learning the map. In co-op, send a hero to each beacon as enemies arrive and use their combined gold to reinforce the junction.

#### Moonrift Bastion · 72 × 46

The Ward in the west and the Crystal in the east are 32 units apart. Losing either ends the expedition. Health bars can be clicked to ping, and the jump buttons highlight nearby enemies. Each front has a long straight approach below its junction. Solo, start with a ranged defense beside each approach. Stand on one side and jump to help the other when a group gets through. In a party, station one hero at each objective.

A boss approaches the Ward first, followed by another at the Crystal. Each shield reduces incoming damage by 65% until a living hero comes within 10 units of its boss. Each break lasts for the rest of that fight. In solo, break the west shield before jumping east. Violet rings target nearby heroes and a successful dodge creates an opening. Watch the boss meters for shield and exposure status.

### Expedition guide

- **Emberfall Keep** has three roads that meet at a junction above the crystal courtyard. Build on either side of the junction and keep a wall in reserve for the stone approach. Stand by the crystal itself to heal.
- **Hollow Mines** has long switchbacks and early saboteurs. Protect expensive towers.
- **Frostspire Pass** slows movement in the northern half. Take advantage of the choke point.
- **Sunken Citadel** floods the lower courtyard for seven seconds at a time, reducing the firing speed of affected towers.
- **Skyreach Temple** introduces flying attackers early. They bypass walls.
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

Open **Party Camp** with **C** to see everyone’s choices. Two Rangers can split duties. A Trapper with Barbed Trail can cover a junction with Spikes, while a Hawkeye with Finisher shoots wounded enemies from a distance. Defense perks follow the builder. Both Rangers keep their full tower kits.

### Saves and rewards

Each hero earns a personal item and XP per cleared wave. Your first item for each slot equips automatically. The pack keeps up to 40 additional items per hero. Each sixth wave awards a legendary weapon tied to the map. Level up to 30 and allocate talent points to Valor, Craft and Spirit. Reset reallocates talent points without deleting gear. Effective bonuses are capped at 75% hero damage, 75% defense damage, 95% vitality, 40% attack speed and 35 percentage points of additional critical chance.

Open **Armory** in hero selection or press **I** between waves. Select gear in your pack to see exactly which bonuses change after the stat caps. Compare the relic effects as well as the numbers. Your loadout applies to the next wave when you leave the armory.

- **Salvage** an unlocked spare for shards. Common, Fine, Rare, Epic and Legendary pieces give 1, 2, 3, 5 and 8 shards respectively. Each hero keeps their own supply.
- **Forge** a Rare piece with your choice of slot and +11% bonus for 12 shards. It equips if the slot is empty. Otherwise you need pack space.
- **Temper** any piece up to three times for 3, 6 and 9 shards. Each rank adds two percentage points up to 25% per item.
- **Lock** protects a piece from salvage. Forged items and your first copy of each relic arrive locked. A full pack salvages the lowest-value unlocked spare, including the incoming drop. If all 40 are locked, the incoming spare becomes shards even if it is a new relic.

#### Relics

All six heroes can earn every effect. Only landed primary attacks count toward the fifth hit. Spells, practice attacks, towers and extra targets cannot trigger the effect. The Keep weapon doubles damage on every fifth attack. The other relics add 50% damage on that attack and apply their own effect.

| Map | Relic | Fifth hit |
| --- | --- | --- |
| Emberfall Keep | Sunfang, Kingsguard, Nightfall or Heartwood | Double damage. Older saves keep this ability. |
| Hollow Mines | Ironroot | Repair 5% of the maximum health of your most damaged defense within 8 units. |
| Frostspire Pass | Rimeheart | Slow enemies within 3 units of the target for 1.2 seconds. |
| Sunken Citadel | Tidecaller | Heal for 8% of your own maximum health. |
| Skyreach Temple | Stormsong | Arc to two more enemies within 4 units for half damage. |
| Sunfall Vale | Daybreak | Remove 0.6 seconds from an active skill cooldown. |
| Moonrift Bastion | Moonguard | Halve incoming damage for 0.6 seconds. |
| The Ashen Crown | Crownfall | Deal 2.5 times normal damage when targeting a boss. |

**Progress is local to this browser and site address.** Before moving to another browser or deploying on Fly.io, use Settings → Export save, then Settings → Import save on the destination. The backup includes your six heroes and campaign. A four-hero backup replaces only those four profiles and leaves your Summoner and Alchemist untouched. Import replaces the saved data after confirmation. Older saves only recorded your best wave, so existing heroes keep their gear and levels and begin the campaign at Emberfall Keep. Importing a legacy hero file preserves any current campaign progress. Keep a backup before clearing browser storage. Online loot is rolled by the room server. The server trusts local campaign history when a room is created and caps hero bonuses. This is a game for friends.

Open Settings to change graphics, adjust volume or play a local audio file in place of the synthesized score. The file stays in this tab. Restore original score resumes the adaptive soundtrack.

## Stereo sound in v2.3

Open **Settings → Sound & music → Hear Ranger**. Each press previews the next hero, the boss and finally a Legendary drop. Sound effects, music and map ambience have independent levels. The speaker button mutes and restores the mix. Audio starts after a user gesture.

Your own attacks stay centered. Other attacks pan left and right relative to your hero, including when you pan the camera. Distant sounds fade. During heavy action the mixer leaves space for your hero, boss warnings and rewards. A rising double strike announces incoming hazard circles. A lower roar marks a boss arrival or phase change. As gear rarity rises, more notes join the coin sound.

Each arena has a looping soundscape, from the birds at Emberfall Keep to the water at Sunken Citadel. Two locally served MP3 files total about 722 KiB. The browser decodes them once per session and limits concurrent effects to 24. If the combat bank fails to load, a synthesized fallback plays. The WebSocket format and game simulation are unchanged.

## Combat feedback in v2.2

Heroes have separate attack poses and sounds. Look for the Warden’s blue sweep, the Ranger’s arrow trails, the Arcanist’s lightning and the Mystic’s green projectiles. Gold stars mark critical hits. Boss arrivals and phase changes have a banner and a low sound cue. Red circles still mark incoming enemy attacks.

**Settings → Combat motion** follows your device by default. Reduced simplifies impacts and trails, removes hit and defeat animations and disables screen shake. You can also turn off shake alone. **Graphics → Performance** limits the number of active effects and shortens trails. These settings are local to each player. Combat timing, balance and network messages are unchanged.

## Development

With the local game server running, use `npm run test:map` to exercise the tactical map at five screen sizes, camera controls, solo pause and a two-browser room exchanging calls in construction and battle. Map screenshots go to `/tmp/map24-*.jpg`.

Run `npm run test:audio` in a development checkout with the local server running. It checks audio decoding, stereo levels, loot, map switching, prioritization, cleanup and fallback playback in Chromium. To hear a scripted encounter, capture it with `npm run test:combat -- /tmp/arena` and then run `npm run test:audio -- /tmp/arena` to write `combat.wav` next to the frames. The recording uses the Ranger's listening position and includes the Keep ambience without music.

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

The title and portrait illustrations were generated for this game. Models and score are original. The effects and soundscapes layer original synthesis with [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings by Kenney, rubberduck and artisticdude. [Audio credits](public/audio-credits.txt) list source packs and recordings. Three.js and ws are MIT licensed. Cinzel and Nunito Sans are supplied by Fontsource under the SIL Open Font License. Dependency licenses are included with the installed packages.
