# Harvest Road to The Dead Lighthouse

Run `npm start` and choose **Solo → Free Play**. Select a hero and use the map links above the campaign selector. You can also play boards 7–12 from the atlas. These are eight-wave solo trials with level-one heroes. They leave saves, campaign rewards and reporting untouched.

Press **G** to start. Use **E** or the named action button for the map mechanic. **Pause** explains the current map and lets you restart on wave 1, 4 or 6 with 100 extra gold per skipped wave. Each major change restores up to 100 HP per surviving crystal and gives twelve seconds of free tower moves. A displaced tower keeps its slot, level, branch and damage. Select it in **Rescued** to place it again.

The screenshots show the actual game with the clock stepped forward to show each layout. The later shots start from the wave selector and leave the field clear of player defenses.

| Map | Gold | Slots | Opening | Wave 4 | Wave 6 |
| --- | ---: | ---: | --- | --- | --- |
| 7 · Harvest Road | 265 | 12 | [Golden fields](harvest-1.jpg) | [Trampled wheat](harvest-4.jpg) | [Open front](harvest-6.jpg) |
| 8 · The Glasshouse | 190 | 10 | [Long gallery](glass-1.jpg) | [Root tunnel](glass-4.jpg) | [Broken roof](glass-6.jpg) |
| 9 · Salt Pans | 245 | 12 | [Sluices](pans-1.jpg) | [High tide](pans-4.jpg) | [White crust](pans-6.jpg) |
| 10 · The Shipyard | 245 | 12 | [Launch slips](yard-1.jpg) | [Jammed hull](yard-4.jpg) | [Ironclad](yard-6.jpg) |
| 11 · Beacon Shore | 235 | 12 | [Five villages](shore-1.jpg) | [The sea retreats](shore-4.jpg) | [The sea returns](shore-6.jpg) |
| 12 · The Dead Lighthouse | 200 | 10 | [Three terraces](light-1.jpg) | [Courtyard](light-4.jpg) | [Last light](light-6.jpg) |

## What to try

**Harvest Road.** Cover the fork with area attacks. Twice the usual number of enemies arrive. Point up the lane and roll a burning bale through the crowd every 13 seconds. The button aims automatically. Wave 4 opens a shortcut to the lower crystal. Twelve files spread across the valley on wave 6. The gilt hilltops grant ranged defenses nine extra units of reach.

**The Glasshouse.** Prune once during setup to delay the root tunnel until wave 5. That gives you another wave in the long gallery but only one wave with the east crystal quiet. The roof falls on wave 6 either way. Use the raised walks for four extra units of reach. When the Thorn Guard arrives, stand opposite your towers. His shield faces you and cuts tower damage from that side to 13%. The other side takes 140%.

**Salt Pans.** Tap a red sluice to open it, then close another. Each of the three rows has four switches. Up to four can be closed across the board. A breach 17 seconds into each early wave can be patched. Only future arrivals change roads. The tide takes the south on wave 4. Keep a foothold on the white heaps and narrow east quay. On wave 6 the crust sets. Stand in a crossing and break the ground to slow enemies for nine seconds.

**The Shipyard.** Pull ground troops into open water. Launch the ship during the first eight seconds of wave 4 to crush the troops on C. Wait too long and it launches automatically. Gate E opens along the jammed hull, and the ironclad opens F on wave 6. Try aiming Ballistas along the incoming roads.

**Beacon Shore.** Keep at least two fires lit. Move within nine units of village 1 or 5 and lead its residents to 2 or 4 respectively. Each evacuation gives 55 gold and restores up to 220 HP to the receiving fire. You can do both in the opening build phase. Watch for reef bombardments, ground troops on the exposed sand on wave 4, and the loss of both outer villages on wave 6. A destroyed beacon stays out.

**The Dead Lighthouse.** Attackers that strike a lower crystal climb to the next one. Rebuild on the courtyard after the harbor sinks, then on the lamp terrace after the second flood. During wave 8, point at the Long Dark and press E or tap Light. The beam stays where you aim. Re-aim when the boss turns. Towers can damage him inside the beam. The hero can attack through the darkness.

## Balance

[Download all 504 attempts, one row per wave](runs.csv). Each cell below gives wins across six heroes and four seeds (1867, 3734, 5601, 7468). The scripts used normal gold, slots and mana, repaired and upgraded between waves, and played until victory or defeat. The averages include losing waves. They exclude setup and the three additional tactics below.

| Board | Inactive hero | Active hero | Active mixed build | Mean combat seconds for waves 1–8 |
| --- | ---: | ---: | ---: | --- |
| Harvest Road | 20/24 | 24/24 | 24/24 | 81 · 80 · 81 · 86 · 84 · 79 · 83 · 80 |
| The Glasshouse | 20/24 | 24/24 | 24/24 | 83 · 74 · 78 · 84 · 86 · 71 · 80 · 83 |
| Salt Pans | 10/24 | 24/24 | 23/24 | 89 · 84 · 88 · 84 · 86 · 79 · 85 · 85 |
| The Shipyard | 8/24 | 20/24 | 20/24 | 74 · 86 · 88 · 90 · 79 · 83 · 73 · 72 |
| Beacon Shore | 13/24 | 16/24 | 7/24 | 80 · 78 · 78 · 73 · 75 · 71 · 77 · 70 |
| The Dead Lighthouse | 0/24 | 18/24 | 13/24 | 76 · 84 · 85 · 81 · 84 · 71 · 78 · 74 |

The inactive and active strategies use the hero's first tower. The inactive hero stays still and gives no combat input, including no emergency redeployment. Active heroes patrol threatened objectives, fire automatically, use skills, return displaced towers and use combat interactions. The mixed strategy cycles through kit positions 1, 2, 1, 3, 1, 2. None of the baseline strategies prunes, edits the initial dike layout or escorts villagers.

- **Shipyard approach** won 24/24. The only change was pointing directional towers toward the incoming road. Warden went from 0/4 to 4/4.
- **Beacon Shore escort** won 18/24. Both villages were evacuated during opening setup. Arcanist cleared three seeds. Alchemist still lost all four.
- **Beacon Shore heavy** won 14/24. After both evacuations the script cycled through kit positions 1, 1, 5, 2, 1, 5. Alchemist won 4/4 with Volatile Cannons in the mix. Summoner and Arcanist lost all four each.

Every hero cleared every map with at least one tested strategy. These are scripted runs. Instant redeployment and repeated beam aiming favor the scripts. Harvest Road and the Glasshouse are still forgiving when defenses sit near the crystals. Beacon Shore is particularly sensitive to the tower mix.

## Reproduction

Run the following from the repository root.

```sh
BOARD=harvest,glass,pans,yard,shore,light node scripts/coast-balance.mjs
BOARD=yard POLICIES=approach node scripts/coast-balance.mjs
BOARD=shore POLICIES=escort,heavy node scripts/coast-balance.mjs
node --test --test-isolation=none test/coast.test.js
```

Regenerate `public/coast-survey.js` with `node scripts/survey-coast.mjs` after changing the boards' geometry. With the server running, use `node scripts/coast-browser.js` to exercise the UI. It accepts `URL` and `CHROME`. Set `SHOTS` to an existing directory for desktop and landscape phone screenshots. The browser check uses a stepped game clock and emulates touch. The evacuation check positions the hero at each end of the walk. The balance script walks the actual route.
