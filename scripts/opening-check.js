import { night } from "./first-night.js";
const teams = [
  [0],
  [1],
  [2],
  [3],
  [4],
  [5],
  [0, 1],
  [2, 3],
  [4, 5],
  [0, 1, 2],
  [3, 4, 5],
  [0, 1, 2, 3],
  [0, 2, 4, 5],
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [3, 3, 3, 3],
];
const seeds =
  process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1867, 3734];
if (!seeds.every((n) => Number.isSafeInteger(n) && n > 0))
  throw Error("Supply positive integer seeds");
console.log(
  "seed,map,style,heroes,players,won,lastWave,crystalHP,afterWave1,afterWave2",
);
for (const seed of seeds)
  for (const map of [0, 1, 2, 3]) {
    for (const style of [
      "Heroes only",
      "Two towers",
      "Six, intermittent fire",
    ]) {
      for (const team of teams) {
        const r = night(team, map, seed, style, true);
        console.log(
          [
            seed,
            map,
            style.replace(",", ""),
            team.join("+"),
            team.length,
            Number(r.win),
            r.wave,
            r.core,
            ...r.health.slice(0, 2),
          ].join(","),
        );
      }
    }
  }
