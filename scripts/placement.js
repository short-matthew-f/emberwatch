// Matched positions. Same starting budget, upgrade policy, kit order, auto-attacks and seed.
import { simulate } from "./party.js";
import { heroes, maps } from "../public/campaign.js";
import { fresh, spot } from "../public/game.js";
const court = [
  [-2, 4],
  [2, 4],
  [0, 3],
  [-3, 6],
  [3, 6],
  [0, 9],
];
const layouts = {
  1: [
    [-4, 1],
    [4, 1],
    [0, 3],
    [-8, 4],
    [4, -4],
    [-4, 6],
  ],
  3: [
    [-2, 1],
    [2, 1],
    [0, 3],
    [-4, 6],
    [4, 7],
    [-2, 7],
  ],
  4: [
    [-2, -5],
    [2, -5],
    [0, -6],
    [-3, 3],
    [3, 3],
    [0, 1],
  ],
};
const flanks = {
  1: [
    [-2, 1],
    [2, 1],
    [0, 3],
    [-6, 7],
    [3, -2],
    [-2, 4],
  ],
  3: [
    [-2, 1],
    [2, 1],
    [0, 3],
    [-7, 6],
    [5.5, 10],
    [-3, 7],
  ],
  4: [
    [-2, 1],
    [2, 1],
    [0, 3],
    [-3, -4],
    [3, -4],
    [0, -8],
  ],
};
console.log("map,seed,hero,sites,layout,win,wave,hp,damage,lost");
for (const map of [1, 3, 4])
  for (const [name, points] of [
    ["Court", court],
    ["Roads", layouts[map]],
    ["Split", flanks[map]],
  ]) {
    const check = fresh(map);
    for (const [x, z] of points) {
      if (!spot(check, { x, z })) throw Error([map, name, x, z]);
      check.builds.push({ x, z });
    }
    const layout = points.map(([x, z], i) => [x, z, [0, 0, 2, 0, 0, 1][i]]);
    for (const sites of [4, 6])
      for (const [hero, h] of heroes.entries())
        for (let i = 1; i <= Number(process.argv[2] || 1); i++) {
          const seed = 1867 * i;
          const r = simulate([hero], map, 0, seed, {
            initial: fresh(
              map,
              0,
              maps.map(() => 7),
              seed % 9,
            ),
            layout,
            sites,
          });
          console.log(
            [
              maps[map].name,
              seed,
              h.name,
              sites,
              name,
              r.win,
              r.wave,
              r.hp,
              r.defenseDamage,
              r.lost,
            ].join(","),
          );
        }
  }
