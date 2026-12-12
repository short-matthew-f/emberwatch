import { parties, run } from "./party.js";
import { heroes, maps, settings } from "../public/campaign.js";
const repeats = Number(process.argv[2] ?? 2);
if (!Number.isSafeInteger(repeats) || repeats < 1)
  throw Error("Supply a positive seed count");
for (const mode of [0, 1, 2]) {
  const results = [];
  for (const [h, hero] of heroes.entries()) {
    let wins = 0,
      total = 0,
      losses = [];
    for (const [m, map] of maps.entries())
      for (let i = 1; i <= repeats; i++) {
        const result = run([h], m, mode, 1867 * i, true, undefined, true);
        wins += result.win;
        total++;
        if (!result.win) losses.push(map.name + " w" + result.wave);
      }
    results.push({
      hero: hero.name,
      clears: wins + "/" + total,
      losses: losses.join(", "),
    });
  }
  console.log(settings[mode]);
  console.table(results);
}
let wins = 0,
  total = 0;
for (const n of [2, 3, 4])
  for (const party of parties(n))
    for (const [m, map] of maps.entries()) {
      const match = run(party, m, 0, 1867, true, undefined, true);
      if (!match.win) console.log("Lost", party, map.name, match.wave);
      wins += match.win;
      total++;
    }
console.log("Adventure co-op", wins + "/" + total);
