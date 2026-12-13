// Reconstruct only legitimately earned campaign gear, then switch to the
// second option when it unlocks. The room tests exercise the draft separately.
import { chapters } from "../public/progression.js";
import { heroes, maps } from "../public/campaign.js";
import { parties } from "./party.js";
import { night } from "./first-night.js";
console.log("Stage,Map,Size,Heroes,Sites,Win,Wave,Seconds,WeakestHP,Downs");
for (const [index, map] of chapters.entries()) {
  for (const size of [1, 4]) {
    for (const team of parties(size)) {
      if (![1, size].includes(new Set(team).size)) continue;
      const g = night(team, map, 1867, "Six, intermittent fire", true);
      console.log(
        [
          index + 1,
          maps[map].name,
          size,
          team.map((h) => heroes[h].name).join(" + "),
          6,
          g.win,
          g.wave,
          g.time,
          g.hp.toFixed(1),
          g.downs,
        ].join(","),
      );
    }
  }
}
