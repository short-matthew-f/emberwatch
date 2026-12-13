// Matched Nightmare runs. Each build spends only shards and patterns obtained
// from the same prior clears. Use identical dash logic with every layout.
import { night } from "./first-night.js";
import { parties } from "./party.js";
import { heroes, maps } from "../public/campaign.js";
import { sets } from "../public/sets.js";
const seed = Number(process.argv[2] || 1867);
if (process.argv[3] === "opening") {
  console.log("Map,Heroes,Win,Wave");
  for (const map of [0, 1, 2, 3])
    for (const team of parties(4)) {
      const g = night(team, map, seed, "Heroes only", true);
      console.log(
        [
          maps[map].name,
          team.map((i) => heroes[i].name).join(" + "),
          g.win,
          g.wave,
        ].join(","),
      );
    }
} else runSets();
function runSets() {
  const groups = [1, 4].flatMap((size) =>
    [...parties(size)].filter((team) => [1, size].includes(new Set(team).size)),
  );
  console.log("Map,Size,Heroes,Sets,Win,WeakestHP,Downs,Lost,Seconds,Seed");
  for (const map of [7, 5])
    for (const team of groups) {
      for (const [a, b] of [
        [1, 1],
        [2, 2],
        [3, 3],
        [1, 2],
        [1, 3],
        [2, 3],
      ]) {
        const g = night(
          team,
          map,
          seed,
          "Six, intermittent fire",
          true,
          2,
          true,
          [a, a, b, b],
        );
        console.log(
          [
            maps[map].name,
            team.length,
            team.map((h) => heroes[h].name).join(" + "),
            a === b ? sets[a].name : sets[a].name + " + " + sets[b].name,
            g.win,
            g.hp.toFixed(1),
            g.downs,
            g.lost,
            g.time,
            seed,
          ].join(","),
        );
      }
    }
}
