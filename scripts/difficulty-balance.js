// One pass through each prior tier, then earlier chapters of this tier.
// Players share a strategy but earn and equip their own loot.
import { chapters } from "../public/progression.js";
import { heroes, maps, settings } from "../public/campaign.js";
import { parties } from "./party.js";
import { night } from "./first-night.js";
const seed = Number(process.argv[2] ?? 1867);
const sites = Number(process.argv[3] ?? 6);
const full = process.argv[4] === "full";
const style = {
  0: "Heroes only",
  6: "Six, intermittent fire",
  9: "Nine, intermittent fire",
}[sites];
console.log(
  "Difficulty,Stage,Map,Size,Heroes,Sites,Win,Wave,Seconds,WeakestHP,Downs,Lost,Seed,Hunts,Talents",
);
for (const mode of sites === 0 ? [0] : sites === 9 || full ? [2] : [0, 1, 2])
  for (const [index, map] of chapters.entries()) {
    if (!sites && index >= 4) continue;
    for (const size of sites === 0 ? [4] : [1, 4]) {
      for (const team of parties(size)) {
        if (![1, size].includes(new Set(team).size)) continue;
        const g = night(team, map, seed, style, true, mode, full);
        console.log(
          [
            settings[mode],
            index + 1,
            maps[map].name,
            size,
            team.map((h) => heroes[h].name).join(" + "),
            sites,
            g.win,
            g.wave,
            g.time,
            g.hp.toFixed(1),
            g.downs,
            g.lost,
            seed,
            g.hunts,
            full ? "All earned" : "Valor only",
          ].join(","),
        );
      }
    }
  }
