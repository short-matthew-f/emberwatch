# Mill Pond

[32-second recording with sound](Changes.mp4) · [Lake](Lake.jpg) · [Breach](Breach.jpg) · [Bridge](Bridge.jpg) · [Drawdown](Drain.jpg) · [Crossing](Crossing.jpg) · [Parish](Parish.jpg) · [Construction study](reference.png)

Based on pages 2, 8 and 9 of *Emberwatch Eighteen Maps*. Start Emberwatch with `npm start` and choose **Solo → Free Play → Mill Pond**. The solo test uses a level-one hero, nine tower slots, one crystal and eight waves. Pause lets you jump to waves four and six with extra setup gold. This prototype has no campaign rewards, multiplayer or telemetry.

## What to play

- **Waves 1–3**. Gate A takes the 193-unit southern road and B cuts through the forest. The pink lines trace direct flights. The island grants four extra units of tower reach. Walk to the winch at the mill and press **E** or tap **Turn sails**. Once per wave, the first flyer in reach starts a twelve-second sweep. Watch the leaks and submerged roofs.
- **Wave 4**. The wall strains and breaks at 4.4 seconds. The torrent reaches the wooden bridge one second later. Any tower on the washed-out strip returns to hand with its upgrades and slot. At eight seconds the horn marks the new buildable ground. A now takes a 104-unit crossing. Redeploy to the mud while guarding B. Wave five keeps these routes.
- **Waves 6–8**. The bell rings and C opens at the drowned church, about 40 units from the crystal. Stand by its doors and press **E** or tap **Brace** to delay future C arrivals by eight seconds once each wave. Enemies already outside keep marching. The other two columns keep their original schedules.

Each change restores up to 100 lost crystal health and grants twelve seconds of free moves at normal speed. With reduced motion the board still changes and towers are rescued on the same ticks. The bridge, dam and water use rigid parts, a moving surface and a pool of airborne droplets. The clip uses staged placements, a close replay at 13 seconds, and the church opening at 19 seconds. The sound uses the same cues and simulation times as the game.

## Paired checks

Run `node scripts/pond-balance.mjs` to reproduce [144 standalone wave starts](paired.csv). Each condition uses all six heroes and four seeds, a stationary hero at the mill on auto-attack, and only the first tower in each kit. These are placement comparisons. The full-run comparison below covers a different strategy. Human reaction times and co-op remain unmeasured.

| Wave | Baseline | Change | Clears before and after |
| --- | --- | --- | --- |
| 1 | Four towers by the crystal | Arm the sails | 24/24 → 24/24 |
| 4 | Five by the bridge, four on the forest road | Recover and move the five to the crossing | 0/24 → 24/24 |
| 6 | Five at the crossing and four in the forest, six upgraded | Move one from the crossing and two from the forest to C | 0/24 → 20/24 |

The wave-four move starts at 9.5 seconds with one tower per second. The same timing applies to wave six, with no door brace. The original opening setup waited by the crystal and averaged 123 seconds. With the new march speed and group spacing this setup averages 99 seconds. The 193-unit road remains deliberately long.

[Compare full runs across all four solo maps](../market/README.md#first-four-maps). The recordings above predate the latest march speeds and formations.
