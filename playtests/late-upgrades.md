# Emberwatch · Are levels four and five worth buying?

Adventure · Eight maps · December 20, 2026 · Baseline [a3b93d0](https://github.com/short-matthew-f/emberwatch/commit/a3b93d01c25ce08852e0ada1b21a8ce11175342c)

**Original study.** See the [follow-up with developed heroes](journey.md) for the adopted changes. The aim is to make one late upgrade feel decisive on a busy approach while keeping broad coverage and path choices important. At the time of this comparison the game used the original prices and damage. All alternatives ran in isolated Node processes.

### What a player would buy

| Defense | Current level 4 | Proposed level 4 | Current level 5 | Proposed level 5 |
| --- | ---: | ---: | ---: | ---: |
| Bolt | 160 | 130 | 240 | 190 |
| Ballista or Arc | 175 | 145 | 265 | 210 |
| Wall | 95 | 80 | 145 | 115 |
| Spikes | 80 | 65 | 120 | 95 |
| Roost | 465 | 375 | 695 | 550 |

Each number is the additional gold for that step. The first three levels keep their current prices. A level-three Bolt would need another 320 gold to max out, down from 400. A player who instead wants to cover several roads can still buy multiple smaller upgrades with that money.

### Results with normal money

Each strategy ran the same 224 combinations. The **spread** strategy prioritizes reaching level three across a player's defenses. The **specialist** strategy brings defenses to at least level two, then saves for a single high-performing tower per player through level five. Both try to fill the field and replace losses first. Early waves one through three matched exactly across variants within each strategy.

| Upgrade rules | Spread clears | Specialist clears | Reached level 5, spread | Reached level 5, specialist | Specialist had level 5 by wave 7 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 187 | 190 | 26 | 34 | 5 |
| Lower price only | 189 | 188 | 39 | 85 | 31 |
| More damage only | 188 | 190 | 26 | 34 | 5 |
| Moderate combination | 189 | 189 | 36 | 66 | 20 |
| Aggressive combination | 189 | 189 | 41 | 85 | 31 |

- **Accessibility.** Saving for one specialist under the moderate combination nearly doubled level-five purchases and quadrupled how often teams could use one before the finale. The cheaper price alone helped more players reach five, but did little to improve the payoff once they got there.
- **Difficulty.** All five variants cleared between 187 and 190 maps per strategy. Under the moderate combination, spreading gained two wins and lost none. Specializing gained one and lost two. Those small differences cannot establish a winning strategy.
- **The final step.** Two additional sets stopped spread purchases at level four. In the current game, allowing level five changed zero outcomes across the 224 matched attempts. With the moderate combination, it changed one loss to a win. Players can still win by staying at four.

[Full comparison table](late-upgrades.csv) · `focus` means spread, `anchor` means specialist, `four` means spread capped at four. Reaching a level in this table requires a standing tower of that level or higher before a wave. Base damage is gross HP lost before healing, summed across sites and waves, then averaged per attempt.

### What changes for one tower

I replayed 616 matched situations from waves six to eight. Each started from a real level-three-capped build. I picked the standing level-three defense with the most damage last wave, cloned the board, then replayed the wave at levels three, four and five. I covered that tower's extra cost and mana in each clone to isolate its effect. This includes the normal full heal when upgrading. Every comparison starts with the same teammates, other towers, targets and random seed. The level-three runs matched across all three sets.

| Curve | Level | Tower damage vs. level 3 | Mean HP lost across bases | Waves without breaches | Waves cleared |
| --- | ---: | ---: | ---: | ---: | ---: |
| All | 3 | Baseline | 182.6 | 193 | 593 |
| Current | 4 | +15% | 180.1 | 201 | 594 |
| Current | 5 | +29% | 168.4 | 210 | 598 |
| Moderate | 4 | +25% | 173.9 | 205 | 595 |
| Moderate | 5 | **+49%** | 165.4 | 215 | **602** |
| Aggressive | 4 | +33% | 170.9 | 207 | 594 |
| Aggressive | 5 | +61% | 161.9 | **224** | 599 |

Damage percentages compare the mean damage of the selected tower with its level-three mean. These are measured results after range, targeting, durability, abilities and competition for the same enemies. They do not describe an increase in total team damage.

**Level four.** The current upgrade reduced damage to the bases in 52 situations and increased it in 51. The moderate variant improved that split to 65 and 40. It also saved nine towers that would otherwise have been lost, on net.

**Level five.** Going from four to five added 12% more tower damage today, 19% with the moderate combination and 21% with the aggressive version. The moderate fifth level turned seven level-four losses into wins without losing a previous clear. Compared with level three, it gained ten and lost one. In co-op alone the level-three to level-five comparison gained eight clears with none lost.

**Why start with the moderate option?** The aggressive version produced the most clean waves. It also made maximum upgrades more common, without clearing more maps than the moderate version. The moderate combination gives a visible payoff but still leaves an expensive last step. Most waves still had the same outcome, so these results support a playtest. Human players may value the extra reach, survivability or timing differently, especially when a tower's main role is support.

[Controlled tower results, including solo and co-op splits](late-upgrades-waves.csv)

### Slot and combat fixes tested alongside the experiment

- A departing builder's pair transfers intact. A new player cannot create another discount for that seat until the inherited pair breaks. A four-client replay stayed at 9/9, dropped to 8/9 on sale and allowed the new player to lend the freed slot for an immediate rebuild. The randomized test completed 360,000 iterations, 7,293 player replacements and 17,893 compact snapshot checks without exceeding the cap or finding a wallet discrepancy.
- The [build bar](slot-pair.jpg) shows personal availability, team usage and whether a second light fits. The [slot panel](slot-panel.jpg) separates protected, shared and offered space. The forecast uses the same personal count. Controls were checked at 1280×800, 960×600, 844×390 and 390×844 in desktop Chromium.
- Repair stays in place and disables at full health. The test held the pointer over Repair while a teammate healed the defense, then verified that the click spent nothing and that neither Repair nor Upgrade moved. The four-browser test covered gifting, loans, reconnect, paid upgrades, reserved path funding, sale refunds and combat.
- New wave recaps show the actual attacking gates, healing and automatic repairs. The Hollow King explains how to drop his shield, revive cues explain where to stand, active skeleton orders have a distinct label and the last enemy uses the singular.

### What was tested

Each batch covers eight Adventure maps, two seeds (12923 and 41621) and 14 lineups per map. The sample includes all six solo heroes, three duos, two trios and three quartets. Bots use map-specific sites, fixed free moves and earned progression from earlier chapters. They use path three, repair below 60% health and spend between waves. The healer, tank and crowd-control value of a tower can be greater than its recorded damage. The 224 combinations are repeatable cases, not independent human playtests.

| Plan | Level 4 price factor | Level 5 price factor | Added base hit at 4 | Added base hit at 5 |
| --- | ---: | ---: | ---: | ---: |
| Current | 3.2 | 4.8 | 52% solo, 28% co-op | 52% solo, 28% co-op |
| Lower price only | 2.4 | 3.4 | Current | Current |
| More damage only | 3.2 | 4.8 | 82% | 100% |
| Moderate combination | 2.6 | 3.8 | 82% | 100% |
| Aggressive combination | 2.4 | 3.4 | 125% | 165% |

Price factors multiply each tower's original base price and round to the nearest five. The percentage increases add to the level-one hit. A level-three Bolt hits for 2.44 times its original damage before party and skill modifiers. The moderate level-four and level-five hits would be 3.26 and 4.26 times that original damage. These changes affect attacks that use base hit damage. Walls and fixed-value support effects get no direct damage bonus. Durability, range, repairs on upgrade, enemy stats and income keep their normal rules.

### Reproduction

Use Node 22.15+ or 23.5+ with the repository dependencies installed. The test loader changes its own copy of the game module in memory. Run from the repository root. Each invocation of the runner produces a single matched batch. The two optional arguments after the strategy are the zero-based worker index and the number of workers.

```sh
mkdir -p scratch/upgrade-check
for plan in current price power mixed extreme
do
  for style in focus anchor
  do
    node scripts/late-upgrades/run.mjs "$plan" "$style" > "scratch/upgrade-check/$plan-$style.jsonl"
  done
done
for plan in current mixed
do
  node scripts/late-upgrades/run.mjs "$plan" four > "scratch/upgrade-check/$plan-four.jsonl"
done
for plan in current mixed extreme
do
  node scripts/late-upgrades/run.mjs "$plan" probe > "scratch/upgrade-check/$plan-probe.jsonl"
done
node scripts/late-upgrades/report.mjs scratch/upgrade-check/*.jsonl
```

The report checks for duplicate cases, mismatched openings and differences between unmodified level-three controls. The separate slot regressions run with `node scripts/slot-ledger.js` and `node scripts/slot-stress.js --departure`. With the local game server running, `node scripts/slot-browser.js` checks the repair controls, slot dialog, paired indicator and boss cue. `npm run test:gold` uses four separate browser sessions.
