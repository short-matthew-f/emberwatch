# Emberwatch · Six ways to defend the Keep

Each hero has five defenses. The numbers below are the build keys, with the gold price in parentheses. Key **4** is always a light defense. In Personal Gold your first two light defenses share one slot. Solo and Shared Gold charge one slot for each. Personal gold, lending slots, helping pay for upgrades and repairing a teammate’s towers still work.

| Hero      | 1                    | 2                    | 3                    | 4                  | 5                         |
| --------- | -------------------- | -------------------- | -------------------- | ------------------ | ------------------------- |
| Ranger    | Longbow Perch (35)   | Volley Platform (55) | Hunter’s Blind (40)  | Briar Snare (20)   | Falconry (100)            |
| Warden    | Great Ballista (40)  | Warhammer (55)       | Iron Barricade (40)  | Pike Battery (20)  | Trebuchet (100)           |
| Arcanist  | Arc Spire (40)       | Meteor Crucible (55) | Leyline Obelisk (40) | Gravity Well (25)  | Astral Lens (95)          |
| Mystic    | Spirit Lantern (35)  | Resonance Bell (45)  | Winter Shrine (40)   | Hourglass (20)     | Sanctuary (100)           |
| Summoner  | Grave Archers (30)   | Stone Titan (40)     | Hound Kennel (45)    | Bone Garrison (15) | Necromancer’s Crypt (100) |
| Alchemist | Venom Dispenser (40) | Acid Mortar (40)     | Flame Projector (50) | Oil Sprayer (20)   | Volatile Cannon (100)     |

## Try these openings

- **Ranger · Hunter.** Put a Snare near the far end of a Longbow’s range, where shots hit hardest. Cover the turn with a Volley. Place a Blind where the party can focus fire on its mark. Falconry hunts flyers and support units.
- **Warden · Engineer.** Catch a charge on an Iron Barricade. Aim Pikes through the queue and let the Warhammer strike as the group stalls. Leave room for the Trebuchet’s minimum range. A Great Ballista can cover the air route.
- **Arcanist · Architect.** Cross a road with two of your own Obelisks. A single stone only pulses nearby. Pull enemies together under a Meteor with a Gravity Well. A Spire handles scattered targets and the Lens builds damage while it stays on a boss.
- **Mystic · Timekeeper.** Place the Shrine before the Bell so enemies arrive chilled and take 65% more damage from the pulse. An Hourglass sends stragglers back through the pair. Place a Lantern at a quiet gate to store shots and a Sanctuary close enough to repair both lanes.
- **Summoner · Commander.** Rally the Garrison forward and station Archers behind it. Hounds chase leaks, a Titan stops charges and a Crypt raises up to four temporary soldiers from nearby kills. Units can fall without costing you the building.
- **Alchemist · Chemist.** Slow a group with oil, then aim fire across the bend to leave burning ground. Strip armor with Acid and spread Venom through packs. The Cannon detonates coated enemies, with a cap of three secondary blasts per shot.

**Controls.** Press and drag to aim the Volley Platform, Great Ballista, Pike Battery or Flame Projector. Drag the placed tower to turn it again. Drag from any Summoner structure to set a rally point within five units. Right-click cancels the preview. Wheel zoom still works.

**Earlier saves.** Old solo checkpoints refund validated purchase and upgrade costs for the retired shared Wall. Other defenses take the corresponding new identity in their hero’s kit. A restored rally point belongs to its structure. Moving the structure clears the rally.

## Balance checks

[Individual runs](tower-kits.csv) use the [progression model](journey.md). Each hero earns gear, levels, talents and upgrades from one clear of each preceding chapter. The same lineup, player order, seed, starting gear and training policy recur across comparisons. The control uses the previous tower roster with the same enemy formations. The first pass used all six new kits, then the tuning pass adjusted their performance, including the Summoner’s opening Archers.

| Party   | Previous roster |  First pass |       Tuned |
| ------- | --------------: | ----------: | ----------: |
| Solo    |         133/144 |     134/144 |     136/144 |
| Two     |           72/72 |       68/72 |       71/72 |
| Three   |           46/48 |       48/48 |       47/48 |
| Four    |         137/144 |     135/144 |     137/144 |
| **All** |     **388/408** | **385/408** | **391/408** |

The tuned roster gained eight clears and lost five against the previous one. Adventure and Veteran each held at 131/136. Nightmare rose from 126 to 129/136. Across all 408 attempts, objective damage fell from 133,980 to 118,593 and defenses lost fell from 861 to 671. **Heroes went down more often**, rising from 547 to 595. Moonrift Bastion accounted for 11 of the 17 losses.

Of the 3,230 waves cleared with the tuned roster, 91% lasted 60–90 seconds. The median was 73.8 seconds. Mean combat times for waves 1 through 8 were 66, 74, 77, 74, 76, 82, 71 and 77 seconds.

## Opening choices

A second comparison used the same 144 solo and 144 four-player scenarios. Both strategies watched the scout forecast, adjusted targeting, moved a blocker when available and sent a hero to interrupt siege casts. Only the order of defense purchases differed between the two strategies.

| Solo hero        | Ordinary patrol | Respond to threats | Respond with hero-specific opening |
| ---------------- | --------------: | -----------------: | ---------------------------------: |
| Ranger           |           24/24 |              24/24 |                              24/24 |
| Warden           |           21/24 |              24/24 |                              24/24 |
| Arcanist         |           21/24 |              22/24 |                              20/24 |
| Mystic           |           22/24 |              24/24 |                              24/24 |
| Summoner         |           24/24 |              24/24 |                              24/24 |
| Alchemist        |           24/24 |              24/24 |                              23/24 |
| **Solo total**   |     **136/144** |        **142/144** |                        **139/144** |
| **Four players** |     **137/144** |        **141/144** |                        **141/144** |

The hero openings gained four matches and lost seven versus the same response strategy with ordinary purchases. Four-player wins held steady, though individual maps changed. The clearest case to try by hand is the Arcanist. A pair of Obelisks costs 80 gold. The bot used existing build sites and did not optimize the beam angle. Try crossing a bend where the lane turns back on itself before committing both slots.

## What these checks cover

The [CSV](tower-kits.csv) has 1,800 rows. Each row lists the team in player order, its gear and training policies, seed, outcome, wave count, objective damage, hero downs, defenses lost, damage split and combat duration. The 408 matched scenarios use six solo heroes, three duos, two trios and three four-player lineups across eight maps and three difficulties. The two seeds alternate by chapter and lineup, with both seeds played for each four-player lineup. Only solos and four-player teams appear in the two additional response strategies.

These are scripted local runs. Small differences in wins can reflect one map, a particular seed or a build site. The high clear rates leave little room to separate the strongest kits. The results do not establish player win rates or whether a tower is fun to use.

Run `npm run balance:formations -- 8` with Node 22.15+ or 23.5+ to repeat the current rules. The `formations` and `middle` runs correspond to `tuned`, `adaptive` keeps its name and `screen` corresponds to `hero_opening`. The command also tests siege interruption alone. The `previous` and `first_pass` rows preserve earlier runs.

Run `npm test` for gameplay, saves and networking. With a local game server and Chromium, use `npm run test:aim`, `npm run test:towers`, `npm run test:combat` and `npm run test:gold` for pointer controls, display, combat feedback and the four-browser wallet check.

![Summoner and Alchemist defending the central approach at Emberfall Keep in the local renderer test.](tower-kits.jpg)
