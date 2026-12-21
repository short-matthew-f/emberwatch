# Emberwatch · Field test of tower prices and personal slots

20 December 2026 · [Live game](https://emberwatch.fly.dev/) · Fly release 17 in IAD · [a3b93d0](https://github.com/short-matthew-f/emberwatch/commit/a3b93d01c25ce08852e0ada1b21a8ce11175342c) · Adventure

**Keep the cheaper towers and voluntary lending. Fix what happens when a player leaves before making another price change.** Most scripted teams filled the field by wave three. A highlight of the live game was noticing a weak defense, moving it for free, and seeing the difference next wave. The weakest part was understanding who could build and why.

## A player leaving can cost the party a slot

Reproduced independently on the local server and in a private Fly room. Four Summoners each built two Bones and a Wall. Each pair occupied one slot. All four tried to spend their last 20 gold on the ninth slot at once. One succeeded and paid. The others kept their gold. We also verified that selling half of a pair protected the owner's replacement, a temporary disconnect preserved a loan, and selling the borrowed defense returned the slot.

| Next action on the full field | Defenses | Slots used | Result |
| --- | ---: | ---: | --- |
| Four owners, each with a pair | 13 | 9/9 | Correct |
| One owner leaves permanently | 13 | **10/9** | All defenses remain, one pair discount disappears |
| A replacement joins | 13 | **10/9** | No slot opens |
| A remaining player sells a Wall | 12 | 9/9 | Still no room |
| That player tries to rebuild at the same site | 12 | 9/9 | “Team defense limit reached” with 22 gold for a 20-gold Wall |

[closeWallet and usage](../public/economy.js) transfer ownership one defense at a time and count at most one discounted pair per current owner. With four pairs and three owners, the team loses a discount. The cap protects against further placements, so the first sale simply absorbs the excess.

**Suggested fix.** Preserve the inherited pair as one occupied slot across a handoff. Retire its discount when the pair breaks. Test selling either half, destruction, repeated turnover, a pending path pledge and a borrowed defense. Joining and leaving repeatedly must never create extra discounted pairs. Preserve the reconnect behavior.

## Six fresh AI players in three live games

All six used the visible controls in separate browsers on Emberfall Keep. I hosted as a seventh player, a Ranger, in the quartet. The six testers had no source or simulation results. The co-op sessions used Personal Gold. I left match reporting off and closed the test rooms. These are observations from AI agents using browser controls. Delays between commands limited their reactions, especially at 2×. Audio, touch and human response time were outside this test.

| Group | What happened | Most useful observation |
| --- | --- | --- |
| Solo Alchemist | Built 5, then 7, then 9 defenses. Reached wave eight at full crystal health. Lost to the Hollow King with 52% boss health left. | Towers dealt 85% of damage. The player missed how to break the shield, played at 2× and had three unused talent points. |
| Ranger and Warden | Cleared four waves and stopped before wave five at 1,000 HP. A 17 HP breach healed. The team filled all nine slots by wave four. | The players shared gold and lent a slot. A Ballista reached 72 kills. The loan was useful once the players found the control. |
| Ranger, Arcanist, Mystic and Summoner | Cleared three waves and stopped before wave four. The first two waves were clean. Wave three secured the Hunt but cost four defenses and left 744 HP. | A loan enabled Comet. Arc had zero damage through wave two. After a free move, a 50-gold upgrade and switching to Disrupt, it dealt 36,488 damage and scored 19 kills in wave three. |

| AI player | Distinctiveness | Clarity | Challenge | Fun | Wanted to continue |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solo Alchemist | 8 | 6 | 5 | 7 | 7 |
| Duo Ranger | 8 | 7 | 4 | 7 | 7 |
| Duo Warden | 8 | 7 | 5 | 7 | 7 |
| Quartet Arcanist | 8 | 7 | 5 | 8 | 8 |
| Quartet Mystic | 8 | 6 | 6 | 8 | 8 |
| Quartet Summoner | 8 | 6 | 5 | 7 | 8 |
| **Mean out of ten** | **8.0** | **6.5** | **5.0** | **7.3** | **7.5** |

The [earlier playtest](watch-4.8-followup.md) used different chapters, party sizes and timing. These ratings describe this group only.

### What to change first in the interface

1. **Keep Repair, Move and Upgrade in fixed positions.** Two testers saw their target shift when a defense healed. One got “Need more gold” after trying to repair. Disable Repair in place and show the gold coin beside its cost. A Mystic mistook the aqua icon for mana, spent 16 gold and fell one gold short of an upgrade.
2. **Put the slot rules by the build bar.** Show “You 2/2 · Team 9/9” with “Second Bramble fits” when eligible. Show “Lend 1 slot” when possible. Players found “+1 light” and the changing number of open spaces hard to explain.
3. **Teach the Hollow King's shield during the wind-up.** Try “Everyone dodge the King's strike to break his tower shield.” A successful dodge removes the shield and exposes him for two seconds. Give the hostile circle a distinct shape from the Hexer's ring that players should enter. [See the solo boss screenshot](slot-stress-king.jpg).
4. **Explain damage and healing together.** Our recap showed 307 damage on the center front. The Mystic restored 16 HP and the wave repair added 35, leaving 744 of 1,000. Two players thought attackers came from the south. The game records a front rather than an exact road, and the Keep's regular rear spawns start on wave four. The recap alone cannot establish the route. Show gross loss, healing and final HP on one line.
5. **Separate summon commands from calls for help.** The Summoner's targeting ping also told allies to look there. The Mystic liked using the ping to aim a group heal. Preserve that targeting option.

![The four-player forecast after wave three shows the loss, the repair allowance and the team slot count.](slot-stress-forecast.jpg)

## When does the field fill up?

I ran **2,272 local Adventure attempts covering 15,974 waves entered**. The main comparison replayed the same 224 combinations on the earlier and current rules. Placement prices, upgrade costs and the co-op rules changed together. These results measure the package.

| Matched sample | Earlier 28585d0 | Current a3b93d0 |
| --- | ---: | ---: |
| Mean defenses before wave one | 4.94 | 6.86 |
| Filled all slots by wave two | 50/224 | 108/224 |
| Filled all slots by wave three | 143/224 | **221/224** |
| Had a level-five defense before a wave | 76/224 | 26/224 |
| Solo clears | 76/96 | 80/96 |
| Duo clears | 37/48 | 42/48 |
| Trio clears | 19/32 | 23/32 |
| Quartet clears | 42/48 | 42/48 |
| **All clears** | **174/224** | **187/224** |

Twenty-one previous losses became wins and eight wins became losses. In the quartet sample, two changed each way. Four-player teams filled the field before wave one only once, by wave two in 46 of 48 attempts and by wave three in all 48. They lost an average of 3.17 defenses per attempt, up from 1.75. The first two waves leave time to set up and later waves still force rebuilding.

Of the 1,694 waves cleared under the current standard strategy, **1,524 (90%)** lasted 60–90 simulated seconds from first enemy to finish. The medians for waves one through eight were 66, 76, 77, 73, 75, 77, 75 and 78 seconds. This excludes build time, defeats and solo speed-up.

### Which spending decisions paid off?

Each row uses the same 224 combinations. A clear requires beating the map.

| Strategy | Solo /96 | Duo /48 | Trio /32 | Quartet /48 | Clears /224 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Active heroes, no upgrades | 5 | 5 | 1 | 2 | 13 |
| Stop at level two | 41 | 33 | 12 | 28 | 114 |
| Stop at level three | 80 | 42 | 23 | 43 | **188** |
| Reach paths first, then buy higher levels | 80 | 42 | 23 | 42 | **187** |
| Save for the recent damage leader | 61 | 36 | 20 | 44 | 161 |
| Only the first three defenses in each kit | 78 | 43 | 21 | 44 | 186 |
| Only the fifth, light defense | 2 | 1 | 0 | 4 | 7 |
| Standard purchases, heroes idle in combat | 5 | 6 | 1 | 0 | 12 |

**Level three is the main decision.** The level-three cap and standard strategy played identically through wave four. By the end, 106 paired attempts differed, yet only one outcome changed, a Moonrift victory with the cap. In the standard runs, level five first appeared before wave seven. There was little time for it to pay back.

Saving aggressively put at least one level-five defense on the field in 129 attempts, compared with 26 under standard play. It gained five wins and lost 31. There may be room for a specialist in four-player groups. The two extra wins there are too few to establish that strategy as better. Before changing prices, test whether a single carefully chosen late upgrade makes a visible difference to one boss or one vulnerable lane. Keep the other purchases matched.

The basic three defenses could clear almost as often as the full kit, with 14 gains and 15 losses. Light-only spam did poorly. The paired discount appears useful for coverage without replacing the core towers.

### What if only one person wants to build?

All other players fought and donated affordable gifts in both versions. For the lending runs, each also offered one unused slot at a time and could offer it again after a loss.

| Party | Gold alone | Gold and slot lending | Normal distributed building |
| --- | ---: | ---: | ---: |
| Duo | 26/48 | 33/48 | 42/48 |
| Trio | 2/32 | 25/32 | 23/32 |
| Quartet | **4/48** | **40/48** | 42/48 |
| All co-op | **32/128** | **98/128** | 107/128 |

Lending turned 68 losses into wins and two wins into losses. This is the strongest reason to make lending easy to find. These were coordinated parties that deliberately supported one builder.

### Which maps need attention?

| Map | Earlier /28 | Current /28 |
| --- | ---: | ---: |
| Emberfall Keep | 26 | 28 |
| Hollow Mines | 25 | 27 |
| Frostspire Pass | 28 | 28 |
| Sunken Citadel | 19 | 24 |
| Skyreach Temple | 28 | 28 |
| Sunfall Vale | 24 | 25 |
| **Moonrift Bastion** | **2** | **5** |
| The Ashen Crown | 22 | 22 |

Moonrift accounts for 23 of 37 standard losses. Five attempts ended on wave four, four on six, eight on seven and six on eight. Neither single-builder variant cleared it in 16 attempts each. Test the three-base layout and travel choices with fresh players before tuning the whole economy around this map. The scripted movement policy could be a large part of the problem.

## Network and economy stress

The live site passed its health check and 13 served assets matched the checkout, including the simulation, economy and networking code. Only ordinary private rooms were used on Fly. The large load tests used a temporary server on the local machine.

| Sample | Players | Updates per player per second | Mean payload per player | 95th percentile update gap | Worst gap | Tick jumps |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fly, 1 room, 15 s | 4 | 19.98 | 2.60 KB/s | 61 ms | 88 ms | 0 |
| Local, 16 rooms, 20 s | 64 | 19.93 | 2.70 KB/s | 76 ms | 121 ms | 0 |
| Local, 32 rooms, 20 s | 128 | 19.91 | 2.66 KB/s | 87 ms | 262 ms | 187 |
| Local, 32 rooms repeated, 20 s | 128 | 19.95 | 2.77 KB/s | 60 ms | 76 ms | 0 |

These short samples used four clients per room in the opening wave. Each client sent movement and fire inputs every 50 ms. A tick jump is a gap in the sequence received by a client. Multiple clients can count the same stall. The repeat ran after other simulations ended. These measurements cover game snapshots, excluding protocol overhead, browser rendering and asset downloads. Fly capacity remains unmeasured.

- **Final wave under simulated latency.** 48 separate local runs across eight maps, with 100, 150 and 250 ms round trips, jitter, occasional extra 125 ms delays and input acknowledgements off and on. Each had four heroes, a full field of 13–15 level-two defenses, four light pairs, two loans and extra test gold. Peak population was 57 enemies. Across 33,408 simulation frames there were zero forced position snaps. Decoded wallet and defense records matched their source ticks. With acknowledgements enabled, the worst run's 95th percentile server step including encoding took 5.17 ms and the slowest single step took 79.24 ms. Peak run-average payload was 6.06 KB/s per player.
- **Randomized build actions.** 360,000 iterations included placements, repairs, upgrades, path funding, refunds, gifts, loans, simulated losses, rejected actions and roster changes. Extra gold and replenished mana allowed rapid turnover. Wallet totals including reserved funding reconciled throughout. All 17,896 sampled compact snapshots agreed on money and slot information. Of 7,264 roster replacements, 722 showed over-cap usage immediately after departure, at worst two slots over. An existing overage could persist across replacements. This deliberately extreme sequence cannot estimate the frequency in real games.

## Test details and files

The balance runs used 14 lineups per map, six solo heroes, three duos, two trios and three quartets, each with seeds 12923 and 41621. Map, seed and seat order identify a matched case. Earlier chapters supplied simulated progression rewards. Each attempt used map-specific sites, selected free moves and purchases before combat. Standard builders repaired below 60% health, prioritized getting defenses to level three, then spent according to recent damage and affordability. Path choice was fixed to branch three. Active heroes moved, fired and used skills. Idle heroes still bought defenses between waves. The server simulation ran in 50 ms steps. Thirteen attempts hit the five-minute wave cutoff and count as uncleared, 11 idle and two limited to the first three kit defenses. The main comparison had no timeouts.

- [All 2,272 attempts](slot-stress-results.csv) include opening cost in slots, physical defense count, first full wave, upgrades, spending, damage, losses and results. Fields for the first wave are blank when the milestone was never reached. Counts are measured after purchases before each wave. Damage taken is gross before healing.
- [WebSocket samples](slot-stress-network.csv) include the full load sweep. [Final-wave samples](slot-stress-boss.csv) contain one row per latency test.
- [WebSocket test script](../scripts/slot-stress.js) runs locally by default. The departure mode prints the observed overage and rebuild response. The optional live flag limits execution to one room.

```sh
node scripts/slot-stress.js --departure
node scripts/slot-stress.js 4 20
node scripts/slot-stress.js 32 20
```

The test used fresh browser profiles. I made no game changes and left GitHub and the Fly deployment untouched.
