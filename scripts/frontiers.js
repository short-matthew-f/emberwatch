import { parties, run } from "./party.js";
import { maps, heroes, settings } from "../public/campaign.js";
const seeds = Number(process.argv[2] ?? 8);
if (!Number.isInteger(seeds) || seeds < 1)
  throw Error("Use a positive number of seeds");
for (const m of [6, 7]) {
  console.log(maps[m].name);
  const rows = [];
  for (const mode of [0, 1, 2]) {
    for (const [h, hero] of heroes.entries()) {
      let hp = 0,
        wins = 0,
        losses = [];
      for (let j = 1; j <= seeds; j++) {
        const match = run([h], m, mode, 1867 * j);
        hp += match.hp;
        wins += match.win;
        if (!match.win) losses.push(match.wave);
      }
      rows.push({
        mode: settings[mode],
        hero: hero.name,
        wins: wins + "/" + seeds,
        hp: Math.round(hp / seeds) + "%",
        losses: losses.join(","),
      });
    }
  }
  console.table(rows);
}
for (const m of [6, 7]) {
  let wins = 0,
    losses = [];
  for (const n of [2, 3, 4])
    for (const team of parties(n)) {
      const match = run(team, m, 0, 1867);
      wins += match.win;
      if (!match.win) losses.push(match.team + " w" + match.wave);
    }
  console.log(maps[m].name, "Adventure co-op", wins + "/65", losses);
}
