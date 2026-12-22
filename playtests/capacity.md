# Emberwatch · What should a tower cost in build space?

Adventure on main at `28585d0` · 20 December 2026 · local simulations only

**Try a pair of light defenses in one slot per builder.** Keep the current map caps and gold prices. Each player can put their first two light defenses in one slot. Both still cost gold. A third light takes a regular slot. A regular tower or a heavy always takes one slot.

This gives a player a reason to use a second trap without competing with a teammate for room. In four-player runs it produced the fewest cases where an affordable choice hit a teammate’s reservation. It also limits how much rebuilding a team can take on. The main downside is that the second light can be hard to discover. Show two small icons inside the occupied slot, with the remaining gold price visible even at a full team cap. When either light falls, make the empty half visible again.

If the goal is to make the first light easy to discover, the runner-up is a dedicated light slot per player. If every tower needs a fixed point value, try **1/2/2**. The heavy already carries a large gold premium. Requiring three points as well made several heavy choices hard to justify.

## What three points buy

A 145-gold Catapult competes with a 55-gold Ballista and a 25-gold Decoy. Upgrading both to level two costs 44 + 20 gold, for **144 gold and three points** under 1/2/3. That is the trade a Warden can make on the spot. The Catapult never beat the upgraded pair in 48 isolated steady lanes. It tied nine. Grouping enemies into tight packs gave it one win, 35 losses and 12 ties. This geometry favors the piercing Ballista. A road bend or a junction with several approach angles is a separate test.

Measured against a single light, a heavy removed at least three times as much enemy HP in **231 of 280** isolated comparisons with nonzero light output. Eight more lights did zero. Compared directly with three equal-level lights the heavy won **247 of 288** times. Even after giving the three lights the heavy’s gold budget for upgrades, it won 201 times.

**The harder comparison was a regular plus a light.** After buying as many upgrades as the same gold budget allowed, this pair beat the heavy 177 times, lost 78 and tied 33. A heavy generally wins on durability. With no repairs, in the same 288 cases the heavy fell 26 times and the pair lost at least one piece 117 times. Losing a cheap trap can be a worthwhile exchange, so these counts describe upkeep and risk, not the value of gold lost.

### By hero

Numbers are the average percentage of incoming health removed before enemies reached the cutoff. Higher is better. Each short and long column uses 48 matched, unassisted tests per hero. All pairs in this table can buy upgrades up to the heavy’s gold cost. The longer attack triples the number of entrants without repairs.

| Heavy | Alternative | Heavy, 24 | Pair, 24 | Heavy, 72 | Pair, 72 | What to try |
|---|---|---:|---:|---:|---:|---|
| Roost | Bolt + Spikes | 67% | 81% | 54% | 70% | Show the value of mobile coverage across separate roads before raising its point cost. |
| Catapult | Ballista + Decoy | 64% | 89% | 54% | 78% | Check junctions and minimum range first. Players should see exactly where a full volley can land. |
| Prism | Arc + Well | 56% | 61% | 44% | 48% | It does better into armor. Favor a clear sustained-target role over a blanket damage increase. |
| Guardian | Spirit + Bramble | 62% | 60% | 54% | 48% | The best case for a premium. Strong into long ground pushes, still needs air cover. |
| Lich | Crypt + Bones | 73% | 81% | 69% | 59% | Staying power pays off on extended attacks. Keep this distinction. |
| Reactor | Flask + Oil | 70% | 77% | 64% | 63% | Competitive over time. Test reactions with teammates before applying a premium. |

### Where the result changes

| Matched lane | Heavy | Upgraded pair | Heavy wins / pair wins / ties |
|---|---:|---:|---:|
| 24 steady arrivals, isolated | 65.4% | 74.6% | 78 / 177 / 33 |
| 24 arrivals grouped by six, isolated | 65.1% | 72.6% | 87 / 164 / 37 |
| 24 steady arrivals, regular tower and Wall already present | 87.8% | 88.5% | 46 / 69 / 173 |
| 24 clustered, same support | 87.1% | 86.9% | 49 / 71 / 168 |
| 72 steady arrivals, isolated | 56.6% | 61.0% | 122 / 155 / 11 |
| 72, armored group with healers only | **57.1%** | 46.1% | **57 / 15 / 0** |

The last row is a subset of the previous row. On that long armored push, zero heavies fell and 48 of 72 pairs lost a piece. Against 72 air-heavy arrivals, the pair instead removed 80.8% to the heavy’s 66.3%. A useful way to earn a premium is to make those distinctions legible in Scout. Seeing armor and healers on the same road should give a reason to save for a heavy. This preserves the importance of wave composition and where the player builds.

## Eight construction rules

Capacity prices are light / regular / heavy. The starting cap is nine at Emberfall Keep, Hollow Mines, Frostspire Pass, Sunken Citadel and Skyreach Temple. Sunfall Vale and The Ashen Crown start at ten and Moonrift Bastion at eleven. Multiply by the regular price, then add two for the expanded variant. Each row uses the same 448 scenarios. The 192 solo and 96 four-player columns are subsets. The full comparison also has 96 two-player and 64 three-player cases.

| Rule | Keep cap | Clears / 448 | Solo / 192 | Four / 96 | Four-player reservation blocks | Destroyed per map, all parties |
|---|---:|---:|---:|---:|---:|---:|
| Current flat slots (`flat`) | 9 | 318 | 135 | 70 | 4.5% | 3.09 |
| 1/2/3 (`wide`) | 18 | 327 | 134 | 78 | 17.7% | 4.11 |
| 1/2/3 expanded (`extra`) | 20 | 319 | 127 | 78 | 23.8% | 4.79 |
| 2/3/4 (`soft`) | 27 | 317 | 132 | 76 | 16.2% | 3.39 |
| 1/2/2 (`light`) | 18 | 321 | 126 | 77 | 14.8% | 4.56 |
| 2/3/3 (`mild`) | 27 | 318 | 130 | 75 | 14.8% | 3.72 |
| First two lights share a slot per builder (`pair`) | 9 | 314 | 128 | 75 | **2.9%** | 4.15 |
| Dedicated first light per builder (`pocket`) | 9 + one each | 318 | 128 | 75 | 6.7% | 4.33 |

A reservation block means the **first** capacity refusal for an otherwise affordable choice in a build phase was caused by another player's protection while the team had enough total space. The denominator is all build phases for that party size. This is a lower bound on how often the script encountered the issue. It is neither a count of clicks nor a survey of frustration. Players could try a different tower. The paired-light rule only discounts the second simultaneous light. Its first one still needs a slot. A dedicated light can go down even if every regular slot is full.

### What the win rates hide

- **Four friends saving for four heavies.** After one regular per player, 1/2/3 needs 4 × (2 + 3) = 20 points. Eighteen give each person four protected points and leave two flexible points. The first two players to reach five points can finish. The other two each have two points left. Gifting gold cannot solve it. The expanded cap fits this exact plan, but gave the highest reservation block rate across all four-player plans. With 20 points each player gets five and no remainder. A player trying three regular towers now needs six.
- **A higher win rate can hide fewer heavies.** With four players spending as they went, 1/2/3 cleared 31/48 versus 23/48 today. None of those 48 experimental layouts had a heavy at the last build phase. With four players deliberately saving, both rules cleared 47/48, yet 1/2/3 averaged 2.67 heavies at the last build versus 3.73 today.
- **Awkward remainders.** In 18.0% of all 2/3/4 build phases and 21.3% of 2/3/3 phases the team ended with positive points that no player could use even ignoring gold. Four-player 2/3/3 reached 37.2%.
- **Overbuilding.** In 72 stress cases per rule the script opened with three core choices, then bought only lights and fought intermittently. Current slots lost 4.5 defenses per map. Both 1/2/3 and 1/2/2 lost 12.7. Expanded 1/2/3 lost 16.2. Both limited discounts lost 6.8. Wins ranged from 15 to 21 out of 72. The main risk was replacing disposable defenses repeatedly.
- **Shared Gold.** In 80 separate co-op scenarios per rule, current slots won 50, 1/2/3 and 1/2/2 won 51, and the two limited discounts each won 53. This mode has different income as well as no personal reservations.
- **Solo and co-op diverge.** The paired discount flipped 9 four-player defeats into clears and 4 clears into defeats. In solo it gained 5 and lost 12. A single extra slot can divert scarce gold from upgrades. This is a real cost to check before shipping. The dedicated slot also scaled with party size, averaging 13 peak defenses with four players versus 9.5 today.
- **Pacing held.** Across the eight primary comparisons the mean cleared wave was 75.6–75.8 seconds from first enemy to completion. Roughly 92% of cleared waves landed in the 60–90 second target. Heroes supplied 30.4–30.7% of damage.

## Where a rule matters

Clears out of 56 per map, with both spending plans and all party sizes.

| Map | Current | 1/2/3 | 1/2/2 | Light pair | Dedicated light |
|---|---:|---:|---:|---:|---:|
| Emberfall Keep | 42 | 43 | 40 | 38 | 39 |
| Hollow Mines | 54 | 55 | 54 | 55 | 54 |
| Frostspire Pass | 52 | 55 | 55 | 55 | 54 |
| Sunken Citadel | 26 | 25 | 22 | 23 | 24 |
| Skyreach Temple | 56 | 56 | 56 | 56 | 56 |
| Sunfall Vale | 43 | 46 | 48 | 46 | 45 |
| Moonrift Bastion | 16 | 18 | 16 | 12 | 15 |
| The Ashen Crown | 29 | 29 | 30 | 29 | 31 |

Skyreach Temple hit the ceiling in every configuration. Moonrift Bastion and Sunken Citadel stayed difficult. The differences between maps dwarf the overall difference between budgets. In particular, the light pair needs attention on solo Keep and Bastion before adopting it. Keep the current gold costs for the first player test so changes in map pressure can be attributed to build space.

## Price and damage experiments

These 48 matched cases use 1/2/3 and deliberate saving, with twelve cases apiece on Keep, Citadel, Bastion and Crown. The primary reference is a subset of the 448. Buffs multiply the raw weapon damage of each heavy, which need not translate into equal changes in delivered damage. Cheaper prices normally reduce upgrades too. Two further runs kept upgrade prices at the shipped values.

| Change | Clears / 48 | Citadel / 12 | Gained / lost vs base | Heroes’ share of damage |
|---|---:|---:|---:|---:|
| Current 135–145 gold | 28 | 5 | — | 28.3% |
| 1.5× heavy damage | 30 | 5 | 2 / 0 | 26.2% |
| 3× heavy damage | 35 | 5 | 7 / 0 | 23.9% |
| All heavies at 125 gold | 33 | 9 | 6 / 1 | 28.1% |
| 125, original upgrade costs | 33 | 9 | 7 / 2 | 28.1% |
| All heavies at 110 gold | 37 | 12 | 11 / 2 | 26.4% |
| 110, original upgrade costs | 37 | 12 | 10 / 1 | 27.1% |

Earlier access made a particular difference on the Citadel. Price can also alter other purchases, upgrade order and Saboteur targeting. Seven of the nine net extra wins at 110 gold came from this one map. Holding upgrades fixed preserved the totals but changed two specific outcomes at each price. The 125 option is worth testing on an underperforming individual tower if specialist positioning still feels weak.

In a separate idle-hero test on Keep, Mines, Temple and Bastion, the standard, 1.5× and 3× damage versions cleared 1, 0 and 3 of 48 maps respectively. Tripling the stat made active runs easier and left less damage for heroes. It did not make unattended wins routine in this sample.

## Method and limits

These are scripted tests of the local game simulation. Player feel is inferred from choices, reservation conflicts, losses and combat contribution. There were no human ratings or live telemetry in this experiment.

- The eight rules each faced 448 main situations, 72 light-heavy stress situations and 80 Shared Gold situations. Six extra price or damage variants each replayed 48 active situations, plus 3 × 48 idle situations. That gives **5,232 campaign outcomes**. Each scenario plays an Adventure map until victory, defeat or timeout. Identical histories share combat until they diverge. The outcomes are matched and correlated.
- The main sweep uses both seeds 7717 and 12923, all eight chapters, all six solo heroes, three pairs, two trios and three quartets. Hero order is shuffled deterministically. Each map uses simulated previous-chapter rewards. Co-op uses personal wallets unless explicitly shared. Team reservations use the current equal share rounded down, with the remainder available to anyone. Flat slot calculations are checked against the game.
- The mixed plan spends on any affordable fit in a fixed order. The saving plan opens with one primary per seat, two in solo, and saves for one heavy per seat, two in solo, through wave four if space exists. The plans also differ in placement sequence. They achieved 139 and 179 clears respectively out of 224 on the current rules. That contrast cannot isolate the effect of saving alone. Heroes guard objectives and fire automatically, use abilities and follow scripted repositioning. Builders try repairs below 60% health and one upgrade per existing defense per build phase when available. They never sell or negotiate. Repeated hero parties are included in the utility stress set.
- A five-minute wave timeout counts as uncleared. One active dedicated-light case timed out on Vale wave eight. Each idle variant had the same three four-player Mines wave-three timeouts. A lone Invoker remained in each of those cases. These are observations about scripted parties and deserve a manual check.
- Light is Spikes, Decoy, Well, Bramble, Bones or Oil. The six heavies appear above. Everything else, including Wall, is regular. This is an experiment in capacity pricing. All placements still cost gold. Reconnects, ownership transfers, mid-wave construction, Rush and higher difficulties were outside scope.
- **10,656 lane trials** consist of 576 setups × 13 steady variants, the same 576 × 4 clustered variants, and 288 × 3 extended variants. Each uses the Keep’s center road, wave-five stats, one of six position and random-seed combinations, a starting level of one or three, and one of four packs. Packs emphasize runners, Brutes with healers, Wyverns, or a mix including Saboteurs, Chargers and Hexers. Level three uses the signature path and a faster spawn interval. Compare choices within each setup. The regular in a pair is always the hero’s first tower. The supported tests add that primary and a Wall to both choices.
- Lane score is one minus remaining enemy HP divided by spawned HP, measured 1.8 units before the Crystal. This credits control that helps nearby defenses and discounts damage erased by healing. Each setup receives equal weight. Survivors remaining at timeout count against the score. One supported steady test had a Saboteur still alive at 120 seconds. Other limitations include cooldowns, overkill, support value beyond a lane, and different targeting geometry. Equal funding means a common ceiling with leftover gold allowed. The scripts try upgrades in order and do not search every possible allocation.

## Reproduce

Use Node 22.15+ on the 22.x line or Node 23.5+ with Bash and a Linux shell. Tested on Node 23.7.0. From the repository root, run the following command.

```bash
WORKERS=4 bash scripts/capacity/replay.sh
```

The [test loader](../scripts/capacity/lab.mjs) changes placement checks only inside the benchmark process. The [campaign driver](../scripts/capacity/run.mjs), [lane driver](../scripts/capacity/lane.mjs) and [report generator](../scripts/capacity/report.mjs) write through the replay script to `scratch/points/`. No deployment or external services are needed. The report checks matched scenario keys, run counts, lane HP, and choice counts. A second full steady-lane run matched all 7,488 records, and a repeated four-player Keep sample matched 16 campaign outcomes across both plans and all eight rules.

- [Campaign results](capacity-results.csv) include group totals and splits by chapter, solo hero, party size, spending plan and stress condition. Groups overlap. `gained` and `lost` are flips against current slots in the main groups and against unchanged 1/2/3 in stress groups.
- [Lane results](capacity-lanes.csv) use percentages for HP removed and counts for wins, ties and losses of defenses. `boost` is the funded regular plus light, `duo` the equal-level pair and `fund-3` the funded three lights. `backed` means the support primary and Wall were present. Empty fields indicate an untested combination.
