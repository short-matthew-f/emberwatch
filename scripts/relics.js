// Matched Nightmare replays. Only the fifth-hit effect changes within a seed.
import { run } from "./party.js";
import { heroes, maps } from "../public/campaign.js";
import { relics } from "../public/forge.js";
const seeds = Number(process.argv[2] ?? 2);
if (!Number.isInteger(seeds) || seeds < 1)
  throw Error("Use a positive seed count");
const bonus = Number(process.argv[3] ?? 16);
if (!Number.isInteger(bonus) || bonus < 0 || bonus > 35)
  throw Error("Use a bonus between 0 and 35");
console.log("Nightmare solo with +" + bonus + "% in each stat");
const rows = [];
for (const [origin, relic] of relics.entries()) {
  const row = { relic: relic.name };
  let hp = 0,
    wins = 0;
  for (const [hero, h] of heroes.entries()) {
    let cleared = 0;
    for (const map of maps.keys())
      for (let i = 1; i <= seeds; i++) {
        const result = run(
          [hero],
          map,
          2,
          1867 * i,
          true,
          Array(5).fill(bonus),
          false,
          0,
          origin,
        );
        hp += result.hp;
        cleared += result.win;
      }
    wins += cleared;
    row[h.name] = cleared + "/" + maps.length * seeds;
  }
  const total = seeds * maps.length * heroes.length;
  rows.push({
    ...row,
    cleared: wins + "/" + total,
    remaining: Math.round(hp / total) + "%",
  });
}
console.table(rows);
