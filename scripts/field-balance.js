// Matched campaign progression. Field heroes play without manual pings.
import { DISRUPT } from "../public/threats.js";
import { night } from "./first-night.js";
import { heroes, maps } from "../public/campaign.js";
import { pathLabel } from "../public/paths.js";
import { chapters } from "../public/progression.js";
import { parties } from "./party.js";
const seed = Number(process.argv[2] ?? 1867);
if (!Number.isSafeInteger(seed) || seed < 1)
  throw Error("Supply a positive seed");
const disrupt = process.argv[3] === "disrupt";
const controls = process.argv[3] === "no-towers";
function trial(mode, map, team, specs) {
  const r = night(
    team,
    map,
    seed,
    controls ? "Heroes only" : "Six, intermittent fire",
    true,
    mode,
    true,
    undefined,
    specs,
    disrupt ? DISRUPT : 0,
  );
  console.log(
    [
      seed,
      mode ? "Nightmare" : "Adventure",
      maps[map].name,
      team.length,
      team.map((i) => heroes[i].name).join("+"),
      specs.join("+"),
      team.map((i, j) => pathLabel(i, specs[j])).join("+"),
      Number(r.win),
      r.core,
      r.downs,
      r.lost,
    ].join(","),
  );
}
console.log(
  "seed,tier,map,players,heroes,codes,builds,win,crystalHP,downs,towersLost",
);
if (controls) {
  for (const map of chapters.slice(0, 4))
    for (const team of parties(4))
      if ([1, 4].includes(new Set(team).size))
        for (const specs of [
          [3, 5, 4, 6],
          [9, 10, 9, 10],
        ])
          trial(0, map, team, specs);
} else
  for (const mode of disrupt ? [2] : [0, 2])
    for (const map of mode ? chapters.slice(-2) : chapters) {
      for (const hero of heroes.keys()) {
        for (const spec of [3, 4, 5, 6, 9, 10])
          trial(mode, map, [hero], [spec]);
        for (const pair of [
          [3, 9],
          [5, 10],
        ])
          trial(mode, map, [hero, hero], pair);
      }
      if ([chapters[3], chapters.at(-1)].includes(map)) {
        for (const team of parties(4)) {
          if ([1, 4].includes(new Set(team).size))
            for (const specs of [
              [3, 5, 4, 6],
              [9, 10, 9, 10],
            ])
              trial(mode, map, team, specs);
        }
      }
    }
