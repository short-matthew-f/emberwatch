# Emberwatch · Expedition playtest

**v4.8.0-beta.1** · [Game source and setup](../../README.md) · [Playtest script](../../scripts/playtest.js)

These close-ups use the game renderer and staged build-phase positions at extra zoom. The test script gives the party enough gold to show several upgrades together.

## Emberfall Keep

![Ranger, Warden, Arcanist and Mystic in front of upgraded defenses](keep.jpg)

The row of studs shows tower rank. The colored panels appear at level three. Heroes have distinct crests and moving cloaks. Watch the Charger lower its head, the Herald’s banner move and the Hexer raise its staff.

On Adventure, parties of three or four now face a siege Invoker on the Keep’s fifth wave. Open **N** to check the gate. A forward tower can interrupt the siege before the Invoker hits the crystal for 110 damage. The Keep, Mines and Temple also put more pressure on larger groups from wave three.

Hexers prefer exposed defenses and weigh upgrades, past damage and distance. Two Hexers split their targets. Move into the pink ring before the cast finishes to protect a tower. Saboteurs favor expensive installations, especially damaged ones. Ground traps remain untargetable.

## Sunfall Vale

![Mystic, Summoner, Alchemist and Ranger crossing the lake on foot](vale.jpg)

Turquoise footbridges cross the water in Sunken Citadel and Sunfall Vale, the lava in the Ashen Crown and the southern chasm in Moonrift. You can dash across and fire over the gap. Keep defenses on the banks. The tactical report and minimap mark these shortcuts.

## Moonrift Bastion

![The party holding a gold terrace on Moonrift’s western approach](bastion.jpg)

Ten new gold terraces give ranged defenses two extra units of reach. Frostspire and Sunfall each have three. Moonrift has four. Try the western approach above the Ward, then use the jump pads to help at the other bases.

**One Game Night puzzle** came from seed 4829. The Warden, Mystic, Summoner and Alchemist lost the Ward with six planned sites. With twelve they lost the Spire. With nine and the rift set to the Ward, they finished the expedition. The weakest base on Moonrift had 15% left. The same nine-site party without the rift lost. Use **Y** while building to try different portals.

## Game Night

Waves two and four of every map bring different five-enemy columns. The scout report names the gate and the counter. Keep all bases unharmed for the wave to collect 30–40 extra team gold. After map two, each player picks one of three pacts drawn from four possibilities. Pacts last until the run ends.

| Pact | Effect |
| --- | --- |
| Slipstream | Dashing in battle cuts 1.5 seconds from B’s cooldown. |
| Echo bell | Casting B removes four seconds from Q’s cooldown. |
| Field workshop | Casting B repairs 12% of every nearby defense’s maximum health. |
| Cold snap | Casting B slows nearby enemies for two seconds. Bosses are immune. |

### How long does a win take?

These seeded runs used the game’s actual continue action to carry the same party and drafts across all five maps. Each used six planned sites with upgrades, intermittent attacks and no Rush votes. The estimates add 30 seconds for each of four map transitions, plus the indicated time to build, choose rewards and ready up on each wave.

| Heroes on seed 1867 | Combat | 15s builds | 30s builds | 45s builds |
| --- | ---: | ---: | ---: | ---: |
| Ranger | 60m 53s | 70.4 min | 77.9 min | 85.4 min |
| + Warden | 61m 24s | 70.9 min | 78.4 min | 85.9 min |
| + Arcanist | 62m 29s | 72.0 min | 79.5 min | 87.0 min |
| + Mystic | 66m 46s | 76.3 min | 83.8 min | 91.3 min |

Before tuning, the same solo setup projected 67.6 minutes with 30-second builds. The four-player sample ended in defeat on wave 24. On a second seed, 4829, the solo Warden lost Moonrift with six sites and won with nine. The other four solo heroes sampled on that seed cleared with six. A live group can spend longer discussing builds or finish faster with Rush.

### Does the campaign reward building?

Adventure, seed 1867. The Keep sweep covers all 209 unordered parties of one to four heroes, including duplicates. The campaign harness rolls gear from earlier chapters independently, so a loss never excludes a team from a later test.

| Strategy | Keep wins | Wins with crystal damage |
| --- | ---: | ---: |
| Active patrol, no defenses | 0/209 | 0 |
| Inexact placements, upgrades from wave four | 209/209 | 14 |
| Six planned sites with upgrades | 209/209 | 52 |

Defenses dealt an average of 91.5% of damage in the planned six-site sweep. The inexact strategy sometimes put a tower closer to the siege rune. It still follows a plan and spends on upgrades. These results leave the tutorial forgiving for groups that learn to build. In a separate sample, four unupgraded sites and intermittent attacks lost all 32 attempts across the opening four maps. That sample used two mixed parties and six parties of identical heroes.

Each solo hero cleared all eight Adventure maps with the six-site strategy, 48 of 48 independent trials. Ranger solo and a four-person party also cleared the Keep, Frostspire and Crown on Veteran and Nightmare with earned progression. These scripted trials show that viable strategies exist. Human difficulty and the range of real session times still need a live group.

### Reproduce the checks

Run from the repository root after installing dependencies. Hero IDs 0 through 5 correspond to Ranger, Warden, Arcanist, Mystic, Summoner and Alchemist.

```sh
npm run playtest -- all 0 assault,learning,regular 1867
npm run playtest -- solo all regular 1867
npm run playtest -- 0123,1345,0000,1111,2222,3333,4444,5555 0,1,2,3 sparse
npm run playtest -- sample all bare,regular,veteran
npm run playtest -- sample 0,2,5 regular 1867 2
npm run playtest -- 0,01,012,0123 night 6 1867
npm run playtest -- 1345 night 9 4829 1
```

Campaign CSV columns are map, strategy, hero IDs, seed, difficulty, victory, final wave, weakest base percentage, final planned defenses actually standing at ready-up, defenses lost, hero downs and defense damage percentage. The last campaign argument selects Adventure (0), Veteran (1) or Nightmare (2). The bare profile removes equipment and stat bonuses. The veteran profile uses nine planned sites, continuous fire, dashes and a longer patrol.

For Game Night the arguments after the party select night, site count, seed and optional Moonrift portal (0 off, 1 Ward, 2 Crystal, 3 Spire). JSON output includes combat seconds, the three estimates, weakest base percentages and the final map’s crystal, Ward and Spire HP.
