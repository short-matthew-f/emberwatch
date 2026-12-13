// Match the same heroes and gear across paths. Mixed pairs use the same
// hero on both sides, so a path must work without a different class.
import { run } from "./party.js";
import { heroes, maps } from "../public/campaign.js";
import { pathLabel } from "../public/paths.js";
const seeds = Number(process.argv[2] ?? 2);
if (!Number.isInteger(seeds) || seeds < 1)
  throw Error("Pass a positive seed count");
const bonus = Number(process.argv[3] ?? 4);
const ids =
  process.argv[4] === undefined ? [...maps.keys()] : [Number(process.argv[4])];
if (!Number.isInteger(bonus) || bonus < 0 || bonus > 35)
  throw Error("Pass a shared gear bonus from 0 to 35");
if (ids.some((id) => !Number.isInteger(id) || !maps[id]))
  throw Error("Unknown map ID");
console.log(
  "Nightmare, +" +
    bonus +
    "% stats, " +
    ids.map((id) => maps[id].name).join(", "),
);
for (const [hero, h] of heroes.entries()) {
  const rows = [];
  for (const specs of [
    [0],
    [3],
    [4],
    [5],
    [6],
    [9],
    [10],
    [3, 5],
    [4, 6],
    [3, 9],
    [6, 10],
  ]) {
    let wins = 0,
      hp = 0,
      losses = [];
    for (const map of ids)
      for (let n = 1; n <= seeds; n++) {
        const party = specs.map(() => hero);
        const r = run(
          party,
          map,
          2,
          1867 * n,
          true,
          Array(5).fill(bonus),
          false,
          0,
          0,
          specs,
        );
        wins += r.win;
        hp += r.hp;
        if (!r.win) losses.push(map);
      }
    const total = seeds * ids.length;
    rows.push({
      build: specs.map((v) => pathLabel(hero, v) || "Base").join(" + "),
      clears: wins + "/" + total,
      health: Math.round(hp / total) + "%",
      losses: losses.join(","),
    });
  }
  console.log(h.name);
  console.table(rows);
}
