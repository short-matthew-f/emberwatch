# Emberwatch · Personal slots and the cost of building

20 December 2026 · Adventure · Local balance experiments

**First playtest candidate** — Protect every player's equal share, leave the map remainder open to everyone and let each person's first two light defenses share one slot. Offer voluntary sharing for players who prefer combat. Reduce placement prices by about 30%, preserve total cost through the level-three path and charge more for higher upgrades.

The clearest result came from the four-player mixed layouts. With the paired slots, the 30% staged discount left room for a second build in **24 of 24** cases and filled the field by wave two in all 24. Half-price staging filled all 24 before the first enemy appeared. Both cleared 21 maps. The 30% version leaves players one wave to see a weakness and decide how to spend their remaining space.

The tradeoff is maintenance. In that same four-player comparison the suggested combination lost 3.54 defenses per map, up from 1.50 under today's slots and prices. It also made top-level purchases less frequent. In a human session, watch whether the second build feels like a useful decision and whether a player wants to spend on level four or five.

**Scope.** 5,728 slot-rule outcomes and 4,832 economy outcomes, for 10,560 in total. These are scripted, matched scenarios. No player data was collected and no game rules were deployed.

## Who gets to build?

The map still defines the base budget. Emberfall Keep, Hollow Mines, Frostspire Pass, Sunken Citadel and Skyreach Temple have nine slots. Sunfall Vale and The Ashen Crown have ten. Moonrift Bastion has eleven. With four players that is two protected slots each plus one, two or three shared slots. With three players it is three each plus zero, one or two shared. With two it is four or five each plus any remainder.

The table shows 256 matched Adventure scenarios for each rule with everyone participating in construction. The four-player subset contains 96 scenarios. The other columns cover all party sizes in this test. **Stranded** means that during a build phase one builder had an affordable, placeable option denied by another player’s reservation and finished without placing anything. They could still spend on upgrades. The percentage uses all active builder turns, one per builder per build phase. Destruction is the average number of defenses lost per attempted map.

| Test | Four friends at the Keep | Clears / 256 | Four / 96 | Stranded | Destroyed |
|---|---|---:|---:|---:|---:|
| Current · `live` | 2 each, 1 shared | 185 | 84 | 0.59% | 2.74 |
| `pair` | 2 each, 1 shared, first two lights share a slot | **196** | 86 | 0.63% | 4.31 |
| `pocket` | 2 each, 1 shared, first light has its own extra slot | **196** | 86 | 1.86% | 4.35 |
| `strict` | 2 each, no remainder | 186 | **87** | 1.14% | 2.02 |
| `strictPair` | 2 each with the light pair, no remainder | 192 | **87** | 1.14% | 3.54 |
| `strictLight` | 2 each plus a dedicated light, no remainder | 191 | 86 | 3.69% | 3.52 |
| `ceil` | Equal shares rounded up, 3 each | 189 | 86 | 3.28% | 3.29 |
| `grow` | 2 each, then 3 each at wave five | 191 | 85 | 1.34% | 3.99 |
| `latePair` | Current, light pairing unlocks at wave five | 191 | 85 | 0.51% | 4.29 |
| `flex` | 1 each, 5 shared, light pairing | 195 | 86 | 0% | 4.22 |
| `sharedPair` | All 9 shared, light pairing, separate wallets | 194 | 86 | 0% | 4.21 |

Every light still costs gold. The paired discount applies once per player, to the first two simultaneous lights. After a loss either survivor keeps the slot. A third light takes a full slot. Light means Spikes, Decoy, Well, Bramble, Bones or Oil. The shared Wall occupies a full slot.

- **Who gained?** Paired lights with the shared remainder gained 14 clears and lost three against current rules. Duos moved from 56 to 63 clears out of 96, trios from 45 to 47 out of 64, and quartets from 84 to 86 out of 96. Strict pairing got 58, 47 and 87 respectively. The small four-player difference is poor evidence of a real advantage.
- **How crowded?** In four-player runs, pairing with the shared remainder averaged 12.17 defenses at peak and 3.57 lost per map. Strict pairing averaged 10.02 and 2.09 respectively. The current rule averaged 9.43 and 1.27. The extra interaction has a maintenance cost.
- **What if everybody races to build?** In a separate test with ample gold, the other three players spent every ordinary slot they could before the fourth tried. The pair rule left two places for that player at the Keep. Flex left one. A fully shared pool left zero. A zero reservation-conflict rate alone can therefore hide a bad experience for the last builder.
- **Can someone take my half-slot?** All 864 full-board tests of an immediately available light pair let its owner replace a sold light after rivals tried to build. There were 1,872 late-builder cases across eight maps, three party sizes, six hero positions and thirteen rules. In 1,584 cases the last person retained a regular slot, sold a regular defense and could rebuild it even after rivals attempted to take it. These are tests of the proposed placement gate. They do not exercise network reconnects.
- **Where did difficulty come from?** With pairing and a shared remainder, both the Mines and Temple cleared 32/32. The Citadel cleared 18/32 and Bastion 5/32. The corresponding results under existing rules were 32, 32, 16 and 4. Adjusting the slot policy alone left considerable map-specific variation.

### When some friends just want to fight

In the first specialist group one player built in each duo and two built in each trio or quartet. Everyone fought, and fighters sent the same gold to builders in every variant. The final column pushes this further, with one builder and three fighters.

| Rule | Clears / 128 | Stranded | One builder in a quartet / 96 |
|---|---:|---:|---:|
| Current | 84 | 67.55% | 15 |
| Strict personal | 70 | 70.96% | 15 |
| Strict with pairs | 82 | 69.49% | 15 |
| One dedicated light with shared remainder | 87 | 62.18% | 20 |
| Pairs with shared remainder | 82 | 62.52% | 20 |
| Pairs, each fighter releases one | 90 | 54.69% | 70 |
| Pairs, each fighter releases all | 96 | 0% | 72 |
| Pairs, entirely shared | 96 | 0% | 72 |

**One released slot per fighter made the biggest difference with one builder.** In a four-player party at Emberfall Keep, the lone builder starts with two protected slots and can use the shared ninth. Three volunteered slots let the builder use six. Each friend still keeps one. This recovered 50 of the 52 net extra clears associated with releasing everything across all maps. Six cases on Sunfall Vale timed out with a lone Invoker in wave six. Dropping both affected scenarios from every rule still gave 20, 68 and 70 clears out of 94 for no release, one each and all slots respectively.

With two builders in a quartet, releasing every fighter's protected slots improved the paired rule from 35 to 42 clears out of 48. In trios the same change lowered 24 clears to 20 out of 32. The builders sometimes used the extra room to buy more defenses at the expense of upgrades. Avoid treating a fighter's current lack of purchases as automatic consent to give up slots.

A player who gives up one protected slot at the Keep can still count on a place for one regular tower. A player who gives them all up can be shut out until space opens. In the simulations the choice lasted for the map and only players doing no construction volunteered. For a playable version, offer a per-slot release during Build, label the remaining protected amount and return a loan when that defense is removed. The proposed return behavior still needs a player test.

## How much should construction and upgrades cost?

The game normally derives upgrade prices from the purchase price. Reducing one number also reduces the cost of every level. These trials price all five purchases independently, keeping income, combat stats and power gained per level fixed. The regular layout spends on placement first. A complementary mixed layout tries a combination of regular towers, utility and expensive options.

For a **Bolt** the price schedules below give the cost of each action in gold. Level three unlocks the path. The two staged schedules preserve its total investment and deliberately shift more of the cost to levels four and five.

| Schedule | Place | To 2 | To 3 | To 4 | To 5 | Through 3 | Through 5 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Current | 50 | 40 | 80 | 120 | 160 | 170 | 450 |
| Cheaper placement only · `cheap` | 35 | 40 | 80 | 120 | 160 | 155 | 435 |
| 30% off, staged · `steps` | 35 | 45 | 90 | 160 | 240 | 170 | 570 |
| 30% off, upgrades +25% · `premium` | 35 | 50 | 100 | 150 | 200 | 185 | 535 |
| Half price, upgrades +50% · `half` | 25 | 60 | 120 | 180 | 240 | 205 | 625 |
| Regular towers only · `core` | 35 | 45 | 90 | 160 | 240 | 170 | 570 |
| Half price, staged · `early` | 25 | 50 | 95 | 160 | 240 | 170 | 570 |

The discount is approximate because new placement prices are rounded to the nearest five gold. Staged schedules use the original tower price as a basis. The second level costs 90% or 100% of that basis, rounded to five. The third costs the balance required to match today's total. The fourth and fifth cost 320% and 480% respectively, rounded to five. This sometimes produces an odd third payment, such as 97 gold for a Ballista on the 30% schedule. The regular-only variant leaves lights and heavies at today's prices. The regular-only layouts therefore serve as a consistency check between `steps` and `core`.

### A four-player opening

At Emberfall Keep each player has 70 gold. With paired lights and half-price construction every class can start with two copies of its primary or with a primary and both lights. These are two ways to fill the two personal slots. The party still has to decide who gets the ninth slot.

| Hero | Two primaries | Primary + two lights | Heavy alone |
|---|---:|---:|---:|
| Ranger | 50 | 55 | 75 |
| Warden | 60 | 60 | 75 |
| Arcanist | 60 | 70 | 70 |
| Mystic | 50 | 55 | 70 |
| Summoner | 40 | 40 | 70 |
| Alchemist | 60 | 60 | 75 |

**Opening-heavy check.** Across 96 four-player comparisons the nominated hero could afford a heavy first in 72. The other 24 fell back to regular play and produced identical records. In the affordable set the ordinary opening won 62 maps and the heavy opening also won 62. Four losses became wins and four wins became losses. Seven flips were on Moonrift Bastion. The Keep itself was a ceiling case with six clears out of six per opening. There is no strong evidence of a general opening advantage in this sample. This small check cannot establish class parity.

### Does a full field still need investment?

The cleanest check uses the same 112 regular layouts and active heroes with repairs enabled and all upgrades disabled. At current prices, only 49 of the 112 filled by the third wave and **one** cleared the map. At 30% off, 110 filled by wave three and **three** cleared. At roughly half price, all 112 filled by wave two and **four** cleared. The few clears in all three groups occurred on The Ashen Crown. No-upgrade performance is sensitive to the exact placement script.

### Regular layouts

Each schedule has 336 campaign outcomes, from 112 matched layouts played with each of three upgrade strategies. The 30% staged schedule filled the field by wave three in 330 cases. With today's prices, **111** reached that point. The 50% staged schedule filled by wave two every time. At both discounts, many more layouts could buy their first path before wave four started even though a level-three defense cost the same overall.

| Purchase and upgrade schedule | Full by wave 2 | Full by wave 3 | Path by wave 4 | Ever reached level 5 | Clears |
|---|---:|---:|---:|---:|---:|
| Current | 0 | 111 | 131 | 90 | 241 |
| Cheaper placement only | 120 | 330 | 229 | 108 | 251 |
| 30% off, staged | 120 | 330 | 225 | 68 | 247 |
| 30% off, upgrades +25% | 120 | 330 | 189 | 76 | 241 |
| Half price, upgrades +50% | 336 | 336 | 190 | 62 | 236 |
| Regular towers only | 120 | 330 | 225 | 68 | 247 |
| Half price, staged | 336 | 336 | 225 | 74 | 247 |

**The opening looks different by party size.** With the 30% staged schedule, all 72 four-player layouts filled by wave two. Only 6 of 144 solo layouts did. By wave three that solo count reached 141. The 30% discount provides a longer solo opening and still gives four friends a fast start.

The 30% staged schedule cleared 100/144 solo attempts versus 91 today, and 147/192 in co-op versus 150 today. The four-player subset was 59/72 versus 62 today. With half-price staging it was 64/72. These small groups use the same parties across maps and spending policies. A few hero or route changes can easily change the ranking.

**Watch the final levels.** With the 30% staged schedule, hero damage was 28.7% and a cleared wave averaged 75.7 seconds, essentially unchanged. A level-five tower was a rarer purchase. Only layouts that deliberately banked for a top tower ever reached level five in this regular sample. The policy that spreads level-three paths across productive lanes had the best aggregate result and never bought level five. This is a reason to check whether the final two upgrades still feel worth saving for.

### Mixed kits

This second set covers 112 layouts with two spending styles. It includes both cheap and expensive options. No single regular tower represents a hero's whole kit.

| Schedule | Full by wave 2 / 224 | Full by wave 3 / 224 | Ever reached level 5 / 224 | Even clears / 112 | Focus clears / 112 |
|---|---:|---:|---:|---:|---:|
| Current | 16 | 118 | 24 | 88 | 89 |
| Cheaper placement only | 110 | 220 | 41 | 92 | 93 |
| 30% off, staged | 110 | 220 | 15 | 87 | 95 |
| 30% off, upgrades +25% | 110 | 220 | 19 | 85 | 95 |
| Half price, upgrades +50% | 212 | 218 | 6 | 84 | 90 |
| Regular towers only | 60 | 212 | 54 | 85 | 92 |
| Half price, staged | 212 | 218 | 16 | 89 | 93 |

The 30% staged discount kept both reasons to invest visible. Every tower could reach its path for today's total, but the choice of which lane to prioritize changed ten outcomes, nine in favor of focusing and one in favor of even spending. The uniform 25% upgrade surcharge widened that difference to twelve gains and two losses. It delayed the first path in more layouts. Cheaper placement with unchanged upgrades yielded the most total mixed wins, but the choice between spending styles changed only five results.

### Does the upgrade decision matter?

Same opening plan, active hero script, map and seed. Each column shows clears out of 112. The last column counts layouts where at least one strategy won and another lost. It measures sensitivity to the decision, including the risk of a weak strategy.

| Regular layout | Raise evenly | Busiest to level 3 | Save for level 5 | Outcome depended on strategy |
|---|---:|---:|---:|---:|
| Current | 84 | 85 | 72 | 18 |
| Cheaper placement only | 84 | 90 | 77 | 20 |
| 30% off, staged | 86 | **89** | 72 | **27** |
| 30% off, upgrades +25% | 81 | 87 | 73 | **27** |
| Half price, upgrades +50% | 81 | 85 | 70 | 22 |
| Regular towers only | 86 | 89 | 72 | 27 |
| Half price, staged | 86 | 88 | 73 | 17 |

Under the 30% staged schedule the level-three strategy gained seven wins over even spending and lost four. Most of the wider difference came from banking for level five. In 16 scenarios, both other strategies cleared the map and banking failed. That is a warning against making a top-level tower a trap. The script banks aggressively and may leave a useful upgrade elsewhere unbought.

One example was a solo Ranger on Emberfall Keep, seed 7717. With 30% staged pricing all strategies put down four towers for wave one, seven for wave two and nine for wave three. Even investment lost on wave eight. Prioritizing busy lanes bought two paths for wave four and cleared the map. Banking for a single tower also cleared it.

Six outcomes in the regular sweep timed out with a lone Invoker on the last wave in the same solo Mystic case on Frostspire Pass. All six counted as failures. Excluding that entire layout across all strategies and price rules changed 247 versus 247 clears for the two staged schedules to 245 versus 244 out of 333. The conclusion does not rest on a one-win difference.

### Checking the two changes together

These are 64 matched co-op layouts per combination. All use mixed kits and prioritize productive towers to level three. The paired rows are a subset of the mixed test above. The original and strictly personal slot controls use the same orders, maps, seeds and wallets. The standard co-op teams include 24 duos, 16 trios and 24 quartets.

| Rule | Schedule | Full before wave 1 | Full by wave 2 | Clears | Defenses lost per map |
|---|---|---:|---:|---:|---:|
| Current | Current | 0 | 25 | 49 | 2.53 |
| Current | 30% staged | 4 | 63 | 50 | 2.56 |
| Current | Half staged | 41 | 61 | 49 | 2.38 |
| Pairs, shared remainder | Current | 0 | 8 | 53 | 2.98 |
| **Pairs, shared remainder** | **30% staged** | **0** | **50** | **54** | **3.47** |
| Pairs, shared remainder | Half staged | 29 | 59 | 51 | 3.11 |
| Strict pairs | Current | 0 | 21 | 53 | 2.70 |
| Strict pairs | 30% staged | 12 | 56 | 54 | 3.33 |
| Strict pairs | Half staged | 33 | 59 | 50 | 2.73 |

The suggested combination filled 63 of 64 layouts by wave three. Compared with current slots and prices it gained three duo wins and two trio wins, with no reverse flips. The quartet clear count stayed at 21/24. These results support a test of earlier field completion, with extra attention to a trio or a quartet losing too many defenses. The comparisons do not establish that higher win rates are inherently better.

## How to read the experiments

Local Adventure simulation at `28585d0`. No human playtests or live telemetry were used. These are controlled comparisons of scripted players. The scripts share identical battle histories until a physical or financial state differs. The counts are rule outcomes on matched situations. Repeated parties, maps and overlapping configurations are correlated.

**Map and party model.** All eight campaign maps use the shipped starting funds and income, previous-chapter loot, 20 Hz combat, personal gold and scripted active heroes. Hero order is seeded. The base lineup set uses three duos, two trios and three quartets, covering all six heroes. The economy tests add every solo hero. Solo uses one full-budget wallet, which has no party bonus or competing reservation. Bots guard objectives, use abilities and move select placements on scripted waves. Builds are attempted before combat. Repairs below 60% health precede upgrades. The scripts choose path three, without optimizing individual tower paths. Repositioning is limited and these combat runs exclude selling, mid-wave building, voluntary mid-map role swaps, and other difficulties.

**Space sweep.** The first 11 rules each face 256 co-op situations, from eight lineups × eight maps × two seeds × two plans. The spread plan prioritizes a primary, a light, another regular and a second light. The saving plan protects a heavy purchase after one primary through wave four when space allows. Each player has their own order, and first placement priority rotates by wave. Each defense gets at most one upgrade attempt per build. This differs from the earlier capacity study's single team order, so compare totals within this sweep. It also differs from the economy experiment below. Stranding counts each builder at most once per phase and is stricter than counting any refused request.

**Specialist sweep.** Thirteen rules each face 128 scenarios with one builder in a duo and two in a trio or quartet, followed by 96 more with one builder in a quartet. The first set assigns play styles by seat and seed. The second runs the spread and saving plans. The non-builders send their gold in existing 50, 25 and 10 gold gifts. Small remainders stay in their own wallets. The same transfers happen across all candidate rules, so the comparison measures the effect of making space available given that teammates already share gold. It does not measure willingness to do so. All heroes remain active.

**Price sweep.** For each price schedule the regular test runs 112 layouts × three strategies. Mixed kits run 112 × two. The regular layout buys from the first three class defenses. The mixed layout includes wish lists with lights and heavies, with an affordable fallback. These layouts use different seeds, so differences between them do not isolate a single cause. Co-op uses paired lights with the shared remainder and solo uses current capacity. Three no-upgrade variants repeat the regular test. Two further sets rerun 64 co-op mixed layouts with alternative slot rules for three schedules. The 96 opening comparisons each run both an ordinary start and an attempt to open with a heavy. The selected player falls back to ordinary play if they cannot afford it.

- A full field means all regular capacity is occupied. One half of an existing light pair can still be free. Wave numbers refer to the build before that wave. A run that ends before a milestone counts as missing it.
- Upgrade spending begins **after** buying every affordable planned placement that fits. Multiple upgrades are allowed subject to mana and gold. The even strategy prefers the lowest level first. Focus prioritizes towers below level three by damage dealt in the last wave, then higher levels. Both try the next affordable option. Stack prioritizes the previous wave’s top damage dealer all the way to level five, waiting if necessary. This can leave idle gold. Damage can undervalue crowd control and other support.
- A timeout at five minutes without wave completion counts as uncleared. Mean duration measures completed waves from the first enemy. Any outcome differences comparable to the number of timeouts should be read cautiously. Wave-eight investment means also depend on which layouts survived. The CSV files include timeouts and denominators.
- The purchasing model runs inside Node only. It applies the actual game's placement, upgrade, repair, gift and income functions. It does not change the live client, server or save data. The placement hook checks the live reservation calculation against the game's implementation on every control query.

### Reproduction

Use Bash on Linux with Node 22.15+ on the 22.x line or 23.5+. Tested on 23.7.0. From the repository root run the following.

```bash
SEAT_PRICES=1 node scripts/capacity/seat-checks.mjs
WORKERS=4 bash scripts/capacity/seat-sweep.sh main roles one core kits base control personal opening
node scripts/capacity/seat-report.mjs
```

Raw records and regenerated summaries are written under `scratch/seats/`. The report checks row counts and matched keys. It also checks that the regular-only test gives identical wave histories when the only price differences apply to excluded lights and heavies. Independent repeats matched 11 slot variants and 21 price and strategy combinations. All 16 sampled records from the earlier test harness still matched after extracting common placement logic.

| Results | Contents |
|---|---|
| [Space](personal-seat.csv) | Every slot rule by team size, map and applicable plan. `main`, `roles` and `one` identify the three sweeps. |
| [Economy](personal-money.csv) | Filling time, upgrade milestones, wins, losses, timeouts, spending, breaches and hero contribution. `core` is the regular layout, `kits` the mixed layout and `base` the no-upgrade test. `control` and `personal` change the co-op capacity rule. |
| [Strategy](personal-choices.csv) | Wins by upgrade strategy. `gained` and `lost` compare focus against even. `sensitive` counts layouts in which at least one tested strategy wins and another loses. |
| [Price book](personal-ladders.csv) | All 31 defenses under seven schedules. Each upgrade column is an additional payment. |
| [Opening test](personal-openers.csv) | Early heavy versus ordinary opening among cases where the heavy is affordable. Early breach damage covers the first three waves. |

For the space and economy tables, `gained` and `lost` count changes versus the corresponding current control. Rows for maps, party sizes and strategies overlap. Avoid summing across groups.
