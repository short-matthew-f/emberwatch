import { night } from "./first-night.js";
import { heroes } from "../public/campaign.js";
import { chapters } from "../public/progression.js";
const teams = [
  ...heroes.map((_, i) => [i]),
  [0, 1],
  [4, 5],
  [1, 2, 3],
  [0, 1, 2, 3],
  [0, 2, 4, 5],
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [5, 5, 5, 5],
];
const seed = Number(process.argv[2] || 1867);
const tier = Number(process.argv[3] || 0);
const styles = process.argv.slice(4);
if (!styles.length) styles.push("Six with upgrades");
console.log(
  "seed,tier,map,heroes,players,style,win,weakestHP,defense,hero,defensePct,losses,seconds,rush2,rush4",
);
for (const map of chapters)
  for (const team of teams)
    for (const style of styles) {
      const r = night(team, map, seed, style, true, tier, true);
      console.log(
        [
          seed,
          tier,
          map,
          team.join("+"),
          team.length,
          style.replace(",", ""),
          r.win,
          r.hp.toFixed(1),
          r.defenseDamage,
          r.heroDamage,
          (
            (100 * r.defenseDamage) /
            Math.max(1, r.defenseDamage + r.heroDamage)
          ).toFixed(1),
          r.lost,
          r.time,
          r.reports[1]?.rush ?? "",
          r.reports[3]?.rush ?? "",
        ].join(","),
      );
    }
