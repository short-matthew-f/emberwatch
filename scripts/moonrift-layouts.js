// Match the same six tower slots and builder order across four placements.
// Players guard the objectives in every run, even with towers at the gate.
import { simulate } from "./party.js";
import { spot, fresh } from "../public/game.js";
import assert from "node:assert/strict";

const inner = [
  [-18, 7, 0],
  [15, -5, 0],
  [-14, 7, 0],
  [14, 7, 0],
  [-16, 8, 2],
  [20, -7, 2],
];
const gate = [
  [2, -27, 0],
  [-2, -24, 0],
];
const layouts = {
  inner,
  oneAtGate: [...inner.slice(0, 3), gate[0], ...inner.slice(4)],
  twoAtGate: [...inner.slice(0, 2), ...gate, ...inner.slice(4)],
  bends: [
    [-18, 4, 0],
    [14, -8, 0],
    [-14, 3, 0],
    [14, 3, 0],
    [-16, 6, 2],
    [20, -7, 2],
  ],
};
const trials = 8;
console.log("players,layout,trials,clears,meanTowerSharePct,meanDefensesLost");
for (const team of [[0], [0, 1, 2, 3]]) {
  for (const [name, layout] of Object.entries(layouts)) {
    const board = fresh(7);
    for (const [x, z] of layout) {
      assert.ok(spot(board, { x, z }), name + " needs a legal site");
      board.builds.push({ x, z });
    }
    let wins = 0,
      share = 0,
      lost = 0;
    for (let n = 1; n <= trials; n++) {
      const r = simulate(team, 7, 0, n * 1867, { layout });
      wins += r.win;
      share += r.defenseDamage / (r.heroDamage + r.defenseDamage);
      lost += r.lost;
    }
    console.log(
      [
        team.length,
        name,
        trials,
        wins,
        Math.round((share * 100) / trials),
        lost / trials,
      ].join(","),
    );
  }
}
