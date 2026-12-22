# Emberwatch tower balance follow-up

The strongest automated plan is still to aim well and build only each hero’s first defense. The biggest gain for mixed kits came from taking less damage and losing fewer towers. The tactical mixed bot now loses 164 fewer defenses over 408 runs. Its clear count rose by only two.

## Paired campaign results

Each cell gives the previous result followed by the updated result. Totals cover 408 games per row. The last column counts games with at least one level 5 defense.

| Strategy | Clears | Crystal damage | Hero downs | Towers lost | Reached level 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard mixed | 391 → 393 | 118,593 → 117,740 | 595 → 576 | 671 → 671 | 153 → 199 |
| Standard starters | 396 → 398 | 94,477 → 90,730 | 248 → 246 | 397 → 402 | 183 → 237 |
| Tactical mixed | 387 → 389 | 50,355 → 40,398 | 524 → 505 | 960 → 796 | 144 → 189 |
| Aimed starters | 406 → 406 | 11,618 → 9,937 | 210 → 205 | 386 → 392 | 187 → 241 |

| Updated clears | Solo | Duo | Trio | Four players |
| --- | ---: | ---: | ---: | ---: |
| Standard mixed | 138/144 | 71/72 | 46/48 | 138/144 |
| Standard starters | 138/144 | 71/72 | 48/48 | 141/144 |
| Tactical mixed | 133/144 | 72/72 | 48/48 | 136/144 |
| Aimed starters | 144/144 | 72/72 | 48/48 | 142/144 |

The tactical mixed bot picks hero-specific builds, considers the forecast, aims along busy lanes, places pairs, rallies summons and intercepts enemies. The aimed starter bot uses the same movement and targeting support with only the first defense from each hero. Standard bots use fixed build orders. All four spend on repairs and upgrades. Lower damage totals can reflect shorter runs after a defeat. These scripted matches measure particular strategies, with no human telemetry or estimate of human win rates.

## Decisions

- Give the Leyline Obelisk a more forgiving link. Enemies crossing the beam take the full hit. Each end can arc to one nearby straggler within 5.5 units. Show link coverage in the build preview.
- Reward combinations. Gravity Well adds 75% to a Meteor hit while its effect lasts. In campaign formations, a Warhammer slam leaves enemies vulnerable for 1.25 seconds. Sanctuary can clear a hex. Oil and fire, deep chill and bells, and pins and Harpoons give players reasons to pair defenses.
- Make formations demand different answers. Divided assaults send faster flyers. Attrition healers pulse every two seconds. Armored columns resist ordinary fire starting at Skyreach Temple on Adventure and earlier on harder difficulties. Applying that resistance immediately broke opening-night checks. The eased version passed all ten checks.
- Reduce the last two upgrade costs to 2.3 and 3.2 times the original cost basis, rounded to five gold. A 35-gold starter now costs 445 total to max, down from 490. Level 4 provides a free infusion affecting up to three targets within four units every three seconds. Level 5 reaches five within five every two seconds. Standard solo runs reaching level 5 rose from 24 to 30 of 144.
- Keep starter damage unchanged. In an exploratory replay of 144 saved waves, reducing it by 15% or 30% produced 136 and 134 clears against 135 at full damage. Crystal damage rose from 17,519 to 18,556 and 20,620. This did little to establish a reason to build a specialist.

In an exploratory set of 24 late-wave Arcanist replays, the revised Obelisk pair cleared 18 on the original sites, up from 16. Two Arc Spires cleared 21. These probes preceded the opening-map adjustment. The next useful comparison is to replace just one starter with a specialist against its intended formation, holding spending, hero activity and all other sites constant. Forced mixed decks still give up too much reliable coverage.

## Reproduce the current build

Run `npm run balance:kits` at the repository root. The runner saves the wave records in a new scratch directory and checks player order, starting profiles, starter restrictions and 408 unique cases per strategy. The [paired CSV](tower-tactics.csv) retains both versions. Party members are numeric hero IDs in seat order. Map IDs follow the save format, with campaign order 0, 1, 2, 3, 4, 6, 7, 5.

The four strategies each cover 136 games per difficulty across eight chapters of Adventure, Veteran and Nightmare. Seeds 12923 and 41621 alternate for smaller parties. Four-player teams use both. Profiles earn equipment and levels from one clear of each prior chapter. The final totals combine the rerun of all 272 affected opening games with the 1,360 unchanged cases. No network or player accounts are involved.
